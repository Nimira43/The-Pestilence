// Draws Spon Street: fields, river, the bar, houses, yards, vats and tenter frames.
// A static layer pre-rendered once; window light added on top each frame.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { createRandom } from '../core/random.js'
import { T, isRoadish } from './tiles.js'

export function createSponRenderer(level) {
  const { map } = level
  const layer = document.createElement('canvas')
  layer.width = map.pxW
  layer.height = map.pxH
  const g = layer.getContext('2d')
  const rng = createRandom(level.seed ^ 0x5b0e)
  const C = (name) => palette.get(name)

  // ---------- Ground ----------
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.get(tx, ty)
      const x = tx * TILE
      const y = ty * TILE
      switch (t) {
        case T.FIELD:
          g.fillStyle =
            (Math.floor(tx / 6) + Math.floor(ty / 5)) % 2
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
          g.fillStyle =
            level.map.get(tx, ty) === T.TREE && tx > 50 ? C('yard') : C('wood-950')
          g.fillRect(x, y, TILE, TILE)
          break
        case T.YARD:
        case T.BUILDING:
        case T.VAT:
        case T.TENTER:
        case T.FENCE:
          // packed earth, scattered straw, puddles
          g.fillStyle = C('yard')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('yard-straw')
          g.globalAlpha = 0.35
          for (let k = 0; k < 3; k++)
            g.fillRect(x + rng.int(0, 13), y + rng.int(0, 14), 3, 1)
          g.globalAlpha = 1
          if (t === T.YARD && rng.chance(0.04)) {
            g.fillStyle = withAlpha(C('arden-puddle'), 0.7)
            g.beginPath()
            g.ellipse(x + 8, y + 8, 5, 3, 0, 0, Math.PI * 2)
            g.fill()
          }
          break
        case T.TRACK:
        case T.BAR:
          // the street: trodden mud, ruts, straw and muck
          g.fillStyle = C('arden-track')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('arden-rut')
          for (let k = 0; k < 5; k++)
            g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 2, 1)
          g.fillStyle = C('yard-straw')
          g.globalAlpha = 0.25
          g.fillRect(x + rng.int(0, 12), y + rng.int(0, 14), 4, 1)
          g.globalAlpha = 1
          g.fillStyle = C('arden-mud')
          if (!isRoadish(map.get(tx, ty - 1)) && map.get(tx, ty - 1) !== T.BRIDGE)
            g.fillRect(x, y, TILE, 2)
          if (!isRoadish(map.get(tx, ty + 1)) && map.get(tx, ty + 1) !== T.BRIDGE)
            g.fillRect(x, y + TILE - 2, TILE, 2)
          if (rng.chance(0.07)) {
            g.fillStyle = withAlpha(C('arden-puddle'), 0.8)
            g.beginPath()
            g.ellipse(x + 8, y + 8, rng.int(3, 7), rng.int(2, 4), rng.next() * 3, 0, Math.PI * 2)
            g.fill()
          }
          break
        case T.BRIDGE:
          g.fillStyle = C('stone')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = withAlpha('#000000', 0.18)
          g.fillRect(x + rng.int(0, 10), y + rng.int(0, 12), 5, 3)
          g.fillStyle = C('stone-dark')
          if (map.get(tx, ty - 1) === T.WATER) g.fillRect(x, y, TILE, 3)
          if (map.get(tx, ty + 1) === T.WATER) g.fillRect(x, y + TILE - 3, TILE, 3)
          break
        case T.WATER:
          g.fillStyle = C('arden-water')
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = C('arden-water-line')
          g.globalAlpha = 0.45
          g.fillRect(x + rng.int(0, 8), y + rng.int(2, 13), 6, 1)
          g.globalAlpha = 1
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

  // ---------- Fences: woven wattle between the plots ----------
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      if (map.get(tx, ty) !== T.FENCE) continue
      const x = tx * TILE
      const y = ty * TILE
      const horiz =
        map.get(tx - 1, ty) === T.FENCE || map.get(tx + 1, ty) === T.FENCE
      g.fillStyle = C('wattle')
      if (horiz) g.fillRect(x, y + 6, TILE, 4)
      else g.fillRect(x + 6, y, 4, TILE)
      g.fillStyle = withAlpha('#000000', 0.3)
      for (let k = 1; k < TILE; k += 3)
        horiz ? g.fillRect(x + k, y + 6, 1, 4) : g.fillRect(x + 6, y + k, 4, 1)
    }
  }

  // ---------- Dye vats and tanning pits ----------
  for (const v of level.vats) {
    const cx = v.tx * TILE + 8
    const cy = v.ty * TILE + 8
    g.fillStyle = withAlpha('#000000', 0.4)
    g.beginPath()
    g.arc(cx + 2, cy + 2, 7, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = v.dye === 'tan-pit' ? C('stone-dark') : C('timber')
    g.beginPath()
    g.arc(cx, cy, 7, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = C(v.dye)
    g.beginPath()
    g.arc(cx, cy, 5, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = withAlpha('#ffffff', 0.12)
    g.beginPath()
    g.arc(cx - 2, cy - 2, 2, 0, Math.PI * 2)
    g.fill()
  }

  // ---------- Tenter frames: posts, rails and dyed cloth stretched between ----------
  for (const f of level.tenters) {
    const x0 = f.x0 * TILE
    const x1 = (f.x1 + 1) * TILE
    const y = f.ty * TILE
    g.fillStyle = withAlpha('#000000', 0.35)
    g.fillRect(x0 + 3, y + 5, x1 - x0, 9)
    g.fillStyle = C(f.dye)
    g.fillRect(x0, y + 3, x1 - x0, 9) // the cloth
    g.fillStyle = withAlpha('#000000', 0.18)
    for (let x = x0 + 4; x < x1; x += 6) g.fillRect(x, y + 3, 1, 9) // sag lines
    g.fillStyle = C('timber')
    g.fillRect(x0, y + 2, x1 - x0, 1) // rails
    g.fillRect(x0, y + 12, x1 - x0, 1)
    for (let x = x0; x <= x1; x += TILE) g.fillRect(x - 1, y, 3, 16) // posts
  }

  // ---------- Buildings ----------
  for (const b of level.buildings) {
    const x = b.x * TILE
    const y = b.y * TILE
    const w = b.w * TILE
    const h = b.h * TILE
    g.fillStyle = withAlpha(C('soot'), 0.6)
    g.fillRect(x + 4, y + 4, w, h)
    const tiled = b.roof === 'tile'
    const roof = b.kind === 'hut' ? C('thatch-dark') : tiled ? C('roof-tile') : C('thatch')
    g.fillStyle = roof
    g.fillRect(x, y, w, h)
    // town houses have their ridge running along the street
    g.fillStyle = withAlpha('#000000', 0.25)
    if (b.side === 'south') g.fillRect(x, y, w, h / 2)
    else g.fillRect(x, y + h / 2, w, h / 2)
    g.fillStyle = withAlpha('#000000', 0.35)
    g.fillRect(x, y + h / 2 - 1, w, 2)
    g.fillStyle = withAlpha('#000000', tiled ? 0.2 : 0.13)
    if (tiled) {
      for (let yy = y + 3; yy < y + h; yy += 4) g.fillRect(x, yy, w, 1)
    } else {
      for (let xx = x + 2; xx < x + w; xx += 3) {
        g.fillRect(xx, y + 2, 1, h / 2 - 4)
        g.fillRect(xx + 1, y + h / 2 + 2, 1, h / 2 - 4)
      }
    }
    // a party line between neighbouring roofs
    g.fillStyle = withAlpha('#000000', 0.4)
    g.fillRect(x, y, 1, h)
    g.fillRect(x + w - 1, y, 1, h)
  }

  // ---------- The bar: posts each side of the street, the pole swung open ----------
  {
    const bx = level.bar.tx * TILE
    const by = level.bar.ty * TILE
    g.fillStyle = C('timber')
    g.fillRect(bx + 4, by - 8, 7, 7)
    g.fillRect(bx + 4, by + level.bar.h * TILE + 1, 7, 7)
    g.save()
    g.translate(bx + 8, by + level.bar.h * TILE + 4)
    g.rotate(0.45)
    g.fillStyle = C('thatch-dark')
    g.fillRect(0, -2, 58, 4)
    g.restore()
  }

  // ---------- Tree canopies ----------
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      if (map.get(tx, ty) !== T.TREE) continue
      const inYard = tx > 51
      const cx = tx * TILE + 8 + rng.int(-2, 2)
      const cy = ty * TILE + 8 + rng.int(-2, 2)
      const r = (inYard ? 9 : 10) + rng.int(0, 3)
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

  return {
    drawBase(ctx, cam) {
      ctx.drawImage(layer, cam.x, cam.y, cam.viewW, cam.viewH, 0, 0, cam.viewW, cam.viewH)
    },
    drawLights(ctx, cam) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (const l of level.lights) {
        const x = l.tx * TILE + 8 - cam.x
        const y = l.ty * TILE + 8 - cam.y
        if (x < -l.radius || y < -l.radius) continue
        if (x > cam.viewW + l.radius || y > cam.viewH + l.radius) continue
        const grad = ctx.createRadialGradient(x, y, 0, x, y, l.radius)
        grad.addColorStop(0, withAlpha(C('rushlight'), 0.3 * l.strength))
        grad.addColorStop(1, withAlpha(C('rushlight'), 0))
        ctx.fillStyle = grad
        ctx.fillRect(x - l.radius, y - l.radius, l.radius * 2, l.radius * 2)
      }
      ctx.restore()
    },
  }
}
