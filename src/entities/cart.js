// Carts creaking back and forth along the long stretches of track:
// carriers, wool, other travellers. Later they bring news, and risk.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'

const SPEED = 28 // an ox cart's walking pace, in pixels a second

export function createCarts(level, rng) {
  return level.carts.map(({ route }) => ({
    route,
    pos: rng.next() * (route.length - 1), // how far along, in tiles
    dir: rng.chance(0.5) ? 1 : -1,
    x: 0,
    y: 0,
    angle: 0,
  }))
}

export function updateCarts(carts, riders, dt) {
  for (const c of carts) {
    // carts stop for a horse standing in the road just ahead
    const ahead = riders.some(
      (r) =>
        Math.hypot(
          r.x - (c.x + Math.cos(c.angle) * 18),
          r.y - (c.y + Math.sin(c.angle) * 18),
        ) < 14,
    )
    if (!ahead) c.pos += (c.dir * SPEED * dt) / TILE
    if (c.pos >= c.route.length - 1) {
      c.pos = c.route.length - 1
      c.dir = -1
    } else if (c.pos <= 0) {
      c.pos = 0
      c.dir = 1
    }
    const i = Math.floor(c.pos)
    const a = c.route[i]
    const b = c.route[Math.min(i + 1, c.route.length - 1)]
    const f = c.pos - i
    const nx = (a.tx + (b.tx - a.tx) * f) * TILE + 8
    const ny = (a.ty + (b.ty - a.ty) * f) * TILE + 8
    if (nx !== c.x || ny !== c.y) {
      const target = Math.atan2(ny - c.y, nx - c.x)
      // turn gently rather than snapping at each tile
      if (!c.placed) c.angle = target
      let d = target - c.angle
      while (d > Math.PI) d -= Math.PI * 2
      while (d < -Math.PI) d += Math.PI * 2
      c.angle += d * Math.min(1, dt * 6)
    }
    c.x = nx
    c.y = ny
    c.placed = true
  }
}

export function drawCarts(ctx, carts, cam) {
  const timber = palette.get('timber')
  const sacks = palette.get('parchment-dark')
  const ox = palette.get('pony')
  for (const c of carts) {
    const x = c.x - cam.x
    const y = c.y - cam.y
    if (x < -30 || y < -30 || x > cam.viewW + 30 || y > cam.viewH + 30) continue
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(c.angle)
    ctx.fillStyle = withAlpha('#000000', 0.35)
    ctx.fillRect(-10, -5, 34, 13)
    // the ox, in front
    ctx.fillStyle = ox
    ctx.beginPath()
    ctx.ellipse(16, 0, 7, 4, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillRect(22, -1.5, 4, 3)
    // the cart bed with wool sacks
    ctx.fillStyle = timber
    ctx.fillRect(-12, -7, 18, 14)
    ctx.fillStyle = sacks
    ctx.fillRect(-10, -5, 6, 4)
    ctx.fillRect(-10, 1, 6, 4)
    ctx.fillRect(-3, -5, 6, 4)
    // wheels
    ctx.fillStyle = '#1e1610'
    ctx.fillRect(-5, -9, 6, 2)
    ctx.fillRect(-5, 7, 6, 2)
    ctx.restore()
  }
}
