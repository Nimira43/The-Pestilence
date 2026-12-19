// Draws Arden: a static layer pre-rendered once, plus rain and window light on top.
// Adapted from the Unfriþ country renderer.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { createRandom } from '../core/random.js'
import { T, isRoadish } from './tiles.js'

export function createArdenRenderer(level) {
  const { map } = level
  const layer = document.createElement('canvas')
  layer.width = map.pxW
  layer.height = map.pxH
  const g = layer.getContext('2d')
  const rng = createRandom(level.seed ^ 0xa7de)
  const C = (name) => palette.get(name)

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
          break
        case T.FOREST:
        case T.TREE:
          g.fillStyle = C('wood-950')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('wood-800')
          for (let k = 0; k < 3; k++)
            g.fillRect(x + rng.int(0, 13), y + rng.int(0, 13), 3, 2)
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
  {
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
