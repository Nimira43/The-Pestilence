// Sheep grazing in the hedged fields. They drift, pause, and shy away from horses.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { T } from '../world/tiles.js'

export function createFlock(level, rng) {
  return level.sheep.map(({ tx, ty }) => ({
    x: tx * TILE + 8,
    y: ty * TILE + 8,
    angle: rng.next() * Math.PI * 2,
    wait: rng.next() * 3,
    walk: 0,
  }))
}

export function updateFlock(flock, map, riders, dt) {
  for (const s of flock) {
    // shy away from a horse that comes close
    let fleeing = false
    for (const r of riders) {
      const d = Math.hypot(s.x - r.x, s.y - r.y)
      if (d < 40) {
        s.angle = Math.atan2(s.y - r.y, s.x - r.x)
        s.walk = 0.4
        fleeing = true
      }
    }
    if (!fleeing) {
      if (s.walk > 0) s.walk -= dt
      else if ((s.wait -= dt) <= 0) {
        s.angle += (Math.random() - 0.5) * 2
        s.walk = 0.5 + Math.random() * 1.5
        s.wait = 2 + Math.random() * 5
      }
    }
    if (s.walk > 0) {
      const speed = fleeing ? 45 : 10
      const nx = s.x + Math.cos(s.angle) * speed * dt
      const ny = s.y + Math.sin(s.angle) * speed * dt
      // sheep keep to the fields: no woods, tracks or water
      if (map.get(Math.floor(nx / TILE), Math.floor(ny / TILE)) === T.FIELD) {
        s.x = nx
        s.y = ny
      } else {
        s.angle += Math.PI * (0.5 + Math.random())
      }
    }
  }
}

export function drawFlock(ctx, flock, cam) {
  const fleece = palette.get('fleece')
  const head = palette.get('fleece-head')
  for (const s of flock) {
    const x = s.x - cam.x
    const y = s.y - cam.y
    if (x < -10 || y < -10 || x > cam.viewW + 10 || y > cam.viewH + 10) continue
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(s.angle)
    ctx.fillStyle = withAlpha('#000000', 0.3)
    ctx.beginPath()
    ctx.ellipse(1, 2, 5, 3.5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = fleece
    ctx.beginPath()
    ctx.ellipse(0, 0, 4.5, 3.2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = head
    ctx.beginPath()
    ctx.ellipse(4.5, 0, 1.8, 1.4, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}
