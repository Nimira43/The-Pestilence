// A choice on a parchment card: up/down or number keys to pick, Enter to confirm.

import { VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { drawPanel, drawParagraph, wrap } from './text.js'

export function createChoice({ heading, prompt, options, onChoose }) {
  let sel = 0
  let t = 0
  return {
    update(dt) {
      t += dt
      if (t < 0.4) return
      if (input.pressed('ArrowUp') || input.pressed('KeyW'))
        sel = (sel + options.length - 1) % options.length
      if (input.pressed('ArrowDown') || input.pressed('KeyS'))
        sel = (sel + 1) % options.length
      options.forEach((_, i) => {
        if (input.pressed(`Digit${i + 1}`)) sel = i
      })
      if (input.pressed('Enter') || input.pressed('Space'))
        onChoose(options[sel].id)
    },
    draw(ctx) {
      const w = 600
      const x = (VIEW_W - w) / 2
      ctx.font = `21px ${FONT.body}`
      const promptH = wrap(ctx, prompt, w - 80).length * 27
      const h = 104 + promptH + 14 + options.length * 44 + 30
      const y = Math.max(40, (VIEW_H - h) / 2 - 40)
      ctx.fillStyle = 'rgba(0,0,0,0.4)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      drawPanel(ctx, x, y, w, h, 0.97)
      const ink = palette.get('ink')
      ctx.fillStyle = ink
      ctx.textAlign = 'center'
      ctx.font = `48px ${FONT.title}`
      ctx.fillText(heading, VIEW_W / 2, y + 62)
      ctx.textAlign = 'left'
      ctx.font = `21px ${FONT.body}`
      const used = drawParagraph(ctx, prompt, x + 40, y + 104, w - 80, 27)
      let oy = y + 104 + used + 14
      options.forEach((o, i) => {
        const on = i === sel
        if (on) {
          ctx.fillStyle = withAlpha(ink, 0.1)
          ctx.fillRect(x + 28, oy - 24, w - 56, 36)
        }
        ctx.fillStyle = on ? ink : withAlpha(ink, 0.6)
        ctx.font = `${on ? '' : ''}20px ${FONT.heading}`
        ctx.fillText(`${on ? '\u2767 ' : '   '}${o.label}`, x + 40, oy)
        oy += 44
      })
      ctx.textAlign = 'center'
      ctx.font = `italic 15px ${FONT.heading}`
      ctx.fillStyle = withAlpha(ink, 0.6)
      ctx.fillText('Up and down to choose \u00b7 Enter to decide', VIEW_W / 2, y + h - 18)
      ctx.textAlign = 'left'
    },
  }
}
