// Rain in screen space, drawn over everything. The summer of 1348 was a wet one.

import { palette, withAlpha } from '../core/palette.js'

export function createRain(count = 320) {
  const drops = Array.from({ length: count }, () => ({
    x: Math.random() * 1400,
    y: Math.random() * 700,
    len: 10 + Math.random() * 16,
    speed: 650 + Math.random() * 400,
  }))
  return {
    update(dt) {
      for (const d of drops) {
        d.y += d.speed * dt
        d.x -= d.speed * 0.25 * dt
        if (d.y > 640) {
          d.y = -d.len
          d.x = Math.random() * 1500
        }
      }
    },
    draw(ctx, alpha = 0.3) {
      ctx.save()
      ctx.strokeStyle = withAlpha(palette.get('rain'), alpha)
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
