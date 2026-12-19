// Title screen: The Pestilence, in blackletter, over a rainy dark.

import { VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'

export function createTitleScene({ onStart }) {
  let t = 0
  const drops = Array.from({ length: 220 }, () => ({
    x: Math.random() * 1200,
    y: Math.random() * 700,
    len: 8 + Math.random() * 14,
    speed: 500 + Math.random() * 300,
  }))

  return {
    update(dt) {
      t += dt
      for (const d of drops) {
        d.y += d.speed * dt
        d.x -= d.speed * 0.25 * dt
        if (d.y > 620) {
          d.y = -d.len
          d.x = Math.random() * 1250
        }
      }
      if (t > 0.8 && input.anyPressed()) onStart()
    },

    draw(ctx) {
      const parchment = palette.get('parchment')
      const dim = palette.get('parchment-dark')
      ctx.fillStyle = '#0e0c0a'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)

      // a faint warm glow behind the title, like a window at night
      const glow = ctx.createRadialGradient(480, 250, 0, 480, 250, 420)
      glow.addColorStop(0, withAlpha(palette.get('rushlight'), 0.1))
      glow.addColorStop(1, withAlpha(palette.get('rushlight'), 0))
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)

      // rain
      ctx.strokeStyle = withAlpha(palette.get('rain'), 0.16)
      ctx.lineWidth = 1
      ctx.beginPath()
      for (const d of drops) {
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x - d.len * 0.25, d.y + d.len)
      }
      ctx.stroke()

      const fade = Math.min(1, t / 1.5)
      ctx.globalAlpha = fade
      ctx.textAlign = 'center'

      ctx.fillStyle = parchment
      ctx.font = `120px ${FONT.title}`
      ctx.fillText('The Pestilence', VIEW_W / 2, 250)

      // a ruled line with a small lozenge, as in a manuscript
      ctx.strokeStyle = withAlpha(dim, 0.7)
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(VIEW_W / 2 - 200, 292)
      ctx.lineTo(VIEW_W / 2 - 12, 292)
      ctx.moveTo(VIEW_W / 2 + 12, 292)
      ctx.lineTo(VIEW_W / 2 + 200, 292)
      ctx.stroke()
      ctx.fillStyle = dim
      ctx.save()
      ctx.translate(VIEW_W / 2, 292)
      ctx.rotate(Math.PI / 4)
      ctx.fillRect(-4, -4, 8, 8)
      ctx.restore()

      ctx.fillStyle = parchment
      ctx.font = `italic 36px ${FONT.heading}`
      ctx.fillText("A Merchant's World", VIEW_W / 2, 342)

      ctx.fillStyle = dim
      ctx.font = `italic 22px ${FONT.body}`
      ctx.fillText('Coventry, in the summer of 1348', VIEW_W / 2, 392)

      if (t > 1.5) {
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t * 2.2)
        ctx.font = `20px ${FONT.heading}`
        ctx.fillStyle = parchment
        ctx.fillText('Press any key to ride out', VIEW_W / 2, 500)
      }
      ctx.globalAlpha = 1
      ctx.textAlign = 'left'
    },
  }
}
