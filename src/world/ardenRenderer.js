// Draws Arden: a static layer pre-rendered once, plus rain and window light on top.
// Adapted from the Unfriþ country renderer. With { winter: true } the same land is drawn
// in hard frost: pale fields, bare hedges and trees, ice on the puddles and the river edges.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { createRandom } from '../core/random.js'
import { T, isRoadish } from './tiles.js'
import { drawCathedral } from './cathedral.js'

// winter colours in place of summer ones
const WINTER = {
  'arden-field': '#5f6a5c',
  'arden-field-2': '#667160',
  'arden-furrow': '#4d574a',
  'arden-hedge': '#2c3324',
  'arden-hedge-leaf': '#3f4832',
  'arden-mud': '#4a3e33',
  'arden-track': '#6b5a4a',
  'arden-puddle': '#b9c7cc',
  'arden-water': '#25384a',
  'arden-water-line': '#8fa6b0',
  'wood-950': '#3e372d',
  'wood-800': '#4d4538',
  'wood-600': '#4a3d2e',
  'wood-moss': '#7d8a86',
}

// high summer 1349: the corn standing ripe and uncut, the tracks dry
const HARVEST = {
  'arden-field': '#a08a3e',
  'arden-field-2': '#ad9748',
  'arden-furrow': '#8a7434',
  'arden-puddle': '#7d6749',
  'arden-mud': '#7d6749',
  'arden-track': '#8a7452',
}

export function createArdenRenderer(level, { winter = false, harvest = false } = {}) {
  const { map } = level
  const layer = document.createElement('canvas')
  layer.width = map.pxW
  layer.height = map.pxH
  const g = layer.getContext('2d')
  const rng = createRandom(level.seed ^ 0xa7de)
  const C = (name) => (winter && WINTER[name]) || (harvest && HARVEST[name]) || palette.get(name)
  const frost = (x, y, n, a = 0.45) => {
    g.fillStyle = withAlpha('#e8eef0', a)
    for (let k = 0; k < n; k++) g.fillRect(x + rng.int(0, 15), y + rng.int(0, 15), 1, 1)
  }

  // ---------- Ground ----------
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.get(tx, ty)
      const x = tx * TILE
      const y = ty * TILE
      switch (t) {
        case T.FIELD:
        case T.BUILDING:
        case T.EXIT:
          // pasture in irregular patches, with a faint grain of grass
          g.fillStyle =
            (Math.floor(tx / 7) * 3 + Math.floor(ty / 5)) % 3
              ? C('arden-field')
              : C('arden-field-2')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('arden-furrow')
          g.globalAlpha = 0.3
          for (let k = 0; k < 3; k++)
            g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 1, 2)
          g.globalAlpha = 1
          if (winter) frost(x, y, 7)
          if (harvest) {
            // ears of wheat, heavy and uncut
            g.fillStyle = withAlpha('#d8bd62', 0.7)
            for (let k = 0; k < 9; k++) g.fillRect(x + rng.int(0, 15), y + rng.int(0, 13), 1, 3)
            g.fillStyle = withAlpha('#5a4a20', 0.35)
            for (let k = 0; k < 3; k++) g.fillRect(x + rng.int(0, 15), y + rng.int(0, 14), 1, 2)
          }
          break
        case T.HEATH:
          // open heath and common: heather, dead bracken, gorse in clumps
          g.fillStyle = (tx * 7 + ty * 13) % 5 ? C('heath') : C('heath-2')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = withAlpha('#2a1e1a', 0.4)
          for (let k = 0; k < 4; k++)
            g.fillRect(x + rng.int(0, 13), y + rng.int(0, 13), 3, 2)
          if (rng.chance(0.06)) {
            g.fillStyle = C('gorse')
            g.beginPath()
            g.arc(x + 8, y + 8, rng.int(4, 7), 0, Math.PI * 2)
            g.fill()
          }
          if (winter) frost(x, y, 6, 0.35)
          break
        case T.FOREST:
        case T.TREE:
          if (t === T.TREE && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => map.get(tx + ox, ty + oy) === T.HEATH)) {
            g.fillStyle = C('heath') // a lone birch out on the heath
            g.fillRect(x, y, TILE, TILE)
            break
          }
          g.fillStyle = C('wood-950')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('wood-800')
          for (let k = 0; k < 3; k++)
            g.fillRect(x + rng.int(0, 13), y + rng.int(0, 13), 3, 2)
          if (winter) frost(x, y, 3, 0.3)
          break
        case T.TRACK:
        case T.BAR: {
          g.fillStyle = C('arden-track')
          g.fillRect(x, y, TILE, TILE)
          // cart ruts and hoof marks
          g.fillStyle = C('arden-rut')
          for (let k = 0; k < 4; k++)
            g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 2, 1)
          // muddy verges where the track meets grass
          g.fillStyle = C('arden-mud')
          if (!isRoadish(map.get(tx, ty - 1))) g.fillRect(x, y, TILE, 3)
          if (!isRoadish(map.get(tx, ty + 1)))
            g.fillRect(x, y + TILE - 3, TILE, 3)
          if (!isRoadish(map.get(tx - 1, ty))) g.fillRect(x, y, 3, TILE)
          if (!isRoadish(map.get(tx + 1, ty)))
            g.fillRect(x + TILE - 3, y, 3, TILE)
          // puddles: the summer of 1348 was a wet one
          if (rng.chance(0.08)) {
            g.fillStyle = C('arden-puddle')
            g.globalAlpha = 0.8
            g.beginPath()
            g.ellipse(
              x + 8,
              y + 8,
              rng.int(3, 7),
              rng.int(2, 4),
              rng.next() * 3,
              0,
              Math.PI * 2,
            )
            g.fill()
            g.globalAlpha = 1
          }
          if (winter) frost(x, y, 3, 0.25)
          break
        }
        case T.BRIDGE:
          // timber planks across the stream
          g.fillStyle = C('timber')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = withAlpha('#000000', 0.3)
          for (let k = 2; k < TILE; k += 4) g.fillRect(x + k, y, 1, TILE)
          g.fillStyle = C('thatch-dark')
          if (!isRoadish(map.get(tx, ty - 1))) g.fillRect(x, y, TILE, 2)
          if (!isRoadish(map.get(tx, ty + 1)))
            g.fillRect(x, y + TILE - 2, TILE, 2)
          break
        case T.WATER:
          g.fillStyle = C('arden-water')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('arden-water-line')
          g.globalAlpha = 0.45
          g.fillRect(x + rng.int(0, 8), y + rng.int(2, 13), 6, 1)
          g.globalAlpha = 1
          if (winter) {
            // ice creeping out from the banks
            g.fillStyle = withAlpha('#c8d6dc', 0.75)
            if (map.get(tx - 1, ty) !== T.WATER) g.fillRect(x, y, 5, TILE)
            if (map.get(tx + 1, ty) !== T.WATER) g.fillRect(x + TILE - 5, y, 5, TILE)
          }
          break
        case T.FORD:
          g.fillStyle = C('arden-water')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('arden-mud')
          g.globalAlpha = 0.5
          g.fillRect(x, y, TILE, TILE)
          g.globalAlpha = 1
          g.fillStyle = C('stone')
          g.beginPath()
          g.ellipse(
            x + 5 + rng.int(0, 5),
            y + 5 + rng.int(0, 5),
            3,
            2.5,
            0,
            0,
            Math.PI * 2,
          )
          g.fill()
          break
        case T.HEDGE:
          g.fillStyle = C('arden-hedge')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('arden-hedge-leaf')
          for (let k = 0; k < 6; k++)
            g.fillRect(x + rng.int(0, 13), y + rng.int(0, 13), 3, 3)
          if (winter) frost(x, y, 5, 0.4)
          break
        default:
          break
      }
    }
  }

  // ---------- Buildings ----------
  for (const b of level.buildings) {
    const x = b.x * TILE
    const y = b.y * TILE
    const w = b.w * TILE
    const h = b.h * TILE
    if (b.kind === 'cathedral') {
      drawCathedral(g, b, { frost: winter })
      continue
    }
    g.fillStyle = C('soot')
    g.globalAlpha = 0.6
    g.fillRect(x + 4, y + 4, w, h) // shadow
    g.globalAlpha = 1

    if (b.kind === 'church') {
      // stone nave with a west tower
      g.fillStyle = C('stone')
      g.fillRect(x + TILE, y, w - TILE, h)
      g.fillStyle = withAlpha('#000000', 0.22)
      g.fillRect(x + TILE, y + h / 2, w - TILE, h / 2)
      g.fillStyle = C('stone-dark')
      g.fillRect(x, y + 8, TILE + 8, h - 16) // tower
      g.fillStyle = C('stone')
      g.fillRect(x + 3, y + 11, TILE + 2, h - 22)
      // a small cross on the east gable
      g.fillStyle = C('limewash')
      g.fillRect(x + w - 6, y + h / 2 - 5, 2, 10)
      g.fillRect(x + w - 9, y + h / 2 - 2, 8, 2)
      continue
    }

    // thatched roofs; the barn darker and plainer
    const roof = b.kind === 'barn' ? C('thatch-dark') : C('thatch')
    g.fillStyle = roof
    g.fillRect(x, y, w, h)
    g.fillStyle = withAlpha('#000000', 0.25)
    g.fillRect(x, y + h / 2, w, h / 2) // the shaded slope
    g.fillStyle = withAlpha('#000000', 0.35)
    g.fillRect(x, y + h / 2 - 1, w, 2) // ridge
    // the straw grain of the thatch
    g.fillStyle = withAlpha('#000000', 0.14)
    for (let xx = x + 2; xx < x + w; xx += 3) {
      g.fillRect(xx, y + 2, 1, h / 2 - 4)
      g.fillRect(xx + 1, y + h / 2 + 2, 1, h / 2 - 4)
    }
    if (winter) {
      g.fillStyle = withAlpha('#e8eef0', 0.3) // frost on the thatch
      g.fillRect(x, y, w, h / 2)
    }
    // a smoke hole: no chimneys in 1348 cottages
    if (b.kind !== 'barn') {
      g.fillStyle = C('soot')
      g.fillRect(x + w / 2 - 3, y + h / 2 - 3, 6, 6)
    }
  }

  // window light: a gap in the wall with the hearth behind it
  for (const wdw of level.windows) {
    g.fillStyle = C('rushlight')
    g.fillRect(wdw.tx * TILE + 5, wdw.ty * TILE + 10, 6, 4)
  }

  // the farm door at Fillongley: the way in
  if (level.exitDoor !== false) {
    const e = level.exit
    g.fillStyle = C('timber')
    g.fillRect(e.tx * TILE + TILE - 5, e.ty * TILE, 5, e.h * TILE)
    g.fillStyle = C('rushlight')
    g.fillRect(e.tx * TILE + TILE - 4, e.ty * TILE + 12, 2, 4)
  }

  // Bishop's Bar: two posts and a pole swung open beside the road
  {
    const bx = level.bar.tx * TILE
    const by = level.bar.ty * TILE
    g.fillStyle = C('timber')
    g.fillRect(bx + 4, by - 10, 6, 6) // post north of the track
    g.fillRect(bx + 4, by + 2 * TILE + 4, 6, 6) // post south of the track
    g.fillStyle = C('thatch-dark')
    g.save()
    g.translate(bx + 7, by - 7)
    g.rotate(-0.5)
    g.fillRect(0, -2, 40, 4) // the pole, swung open
    g.restore()
  }

  // ---------- Tree canopies, drawn last so they overlap the ground ----------
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      if (map.get(tx, ty) !== T.TREE) continue
      const inHedge = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([ox, oy]) => map.get(tx + ox, ty + oy) === T.HEDGE)
      const cx = tx * TILE + 8 + rng.int(-2, 2)
      const cy = ty * TILE + 8 + rng.int(-2, 2)
      const r = (inHedge ? 13 : 9) + rng.int(0, 4) // hedgerow oaks spread wide
      if (winter) {
        drawBareTree(g, cx, cy, r, rng)
        continue
      }
      g.fillStyle = withAlpha('#000000', 0.35)
      g.beginPath()
      g.arc(cx + 3, cy + 3, r, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = rng.chance(0.5) ? C('wood-800') : C('wood-600')
      g.beginPath()
      g.arc(cx, cy, r, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = C('wood-moss')
      g.globalAlpha = 0.3
      g.beginPath()
      g.arc(cx - r * 0.3, cy - r * 0.3, r * 0.45, 0, Math.PI * 2)
      g.fill()
      g.globalAlpha = 1
    }
  }

  // ---------- Rain (screen space, drawn over everything) ----------
  const DROPS = 320
  const drops = Array.from({ length: DROPS }, () => ({
    x: Math.random() * 1400,
    y: Math.random() * 700,
    len: 10 + Math.random() * 16,
    speed: 650 + Math.random() * 400,
  }))

  return {
    drawBase(ctx, cam) {
      ctx.drawImage(
        layer,
        cam.x,
        cam.y,
        cam.viewW,
        cam.viewH,
        0,
        0,
        cam.viewW,
        cam.viewH,
      )
    },

    // window glow, added on top after the overcast tint
    drawLights(ctx, cam) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (const l of level.lights) {
        const x = l.tx * TILE + 8 - cam.x
        const y = l.ty * TILE + 12 - cam.y
        if (x < -l.radius || y < -l.radius) continue
        if (x > cam.viewW + l.radius || y > cam.viewH + l.radius) continue
        const grad = ctx.createRadialGradient(x, y, 0, x, y, l.radius)
        grad.addColorStop(0, withAlpha(C('rushlight'), 0.35 * l.strength))
        grad.addColorStop(1, withAlpha(C('rushlight'), 0))
        ctx.fillStyle = grad
        ctx.fillRect(x - l.radius, y - l.radius, l.radius * 2, l.radius * 2)
      }
      ctx.restore()
    },

    updateRain(dt) {
      for (const d of drops) {
        d.y += d.speed * dt
        d.x -= d.speed * 0.25 * dt
        if (d.y > 640) {
          d.y = -d.len
          d.x = Math.random() * 1500
        }
      }
    },

    drawRain(ctx, alpha = 0.3) {
      ctx.save()
      ctx.strokeStyle = withAlpha(C('rain'), alpha)
      ctx.lineWidth = 1
      ctx.beginPath()
      for (const d of drops) {
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x - d.len * 0.25, d.y + d.len)
      }
      ctx.stroke()
      ctx.restore()
    },
  }
}

// A tree in winter, seen from above: a dark trunk, limbs reaching out, a haze of twigs.
function drawBareTree(g, cx, cy, r, rng) {
  g.fillStyle = withAlpha('#000000', 0.18)
  g.beginPath()
  g.arc(cx + 3, cy + 3, r * 0.8, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = withAlpha('#8a7c68', 0.32) // the haze of twigs
  g.beginPath()
  g.arc(cx, cy, r, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#241d16'
  const limbs = 5 + rng.int(0, 3)
  for (let k = 0; k < limbs; k++) {
    const a = (k / limbs) * Math.PI * 2 + rng.next() * 0.6
    const len = r * (0.7 + rng.next() * 0.3)
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(cx, cy)
    const mx = cx + Math.cos(a) * len * 0.55
    const my = cy + Math.sin(a) * len * 0.55
    g.lineTo(mx, my)
    g.stroke()
    g.lineWidth = 1
    for (const da of [-0.5, 0.45]) {
      g.beginPath()
      g.moveTo(mx, my)
      g.lineTo(mx + Math.cos(a + da) * len * 0.5, my + Math.sin(a + da) * len * 0.5)
      g.stroke()
    }
  }
  g.fillStyle = '#2e261e'
  g.beginPath()
  g.arc(cx, cy, 2.5, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = withAlpha('#e8eef0', 0.25) // rime on the upper limbs
  g.beginPath()
  g.arc(cx - r * 0.3, cy - r * 0.3, r * 0.35, 0, Math.PI * 2)
  g.fill()
}
