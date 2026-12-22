// Shared screen furniture: the date-and-place panel, the vignette, fades, end cards.

import { VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { drawPanel, drawParagraph, wrap } from './text.js'

// date (by feast), where you are, and what you're about
export function drawHud(ctx, date, place, goal) {
  drawPanel(ctx, 16, 16, 290, goal ? 84 : 62)
  ctx.fillStyle = palette.get('ink')
  ctx.font = `20px ${FONT.heading}`
  ctx.fillText(date, 30, 42)
  ctx.font = `italic 17px ${FONT.body}`
  ctx.fillText(place, 30, 64)
  if (goal) {
    ctx.fillStyle = withAlpha(palette.get('ink'), 0.65)
    ctx.font = `italic 15px ${FONT.body}`
    ctx.fillText(goal, 30, 86)
  }
}

export function drawVignette(ctx, strength = 0.55) {
  const v = ctx.createRadialGradient(
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95,
  )
  v.addColorStop(0, 'rgba(0,0,0,0)')
  v.addColorStop(1, `rgba(0,0,0,${strength})`)
  ctx.fillStyle = v
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)
}

export function drawFade(ctx, amount) {
  if (amount <= 0) return
  ctx.fillStyle = `rgba(14,12,10,${Math.min(1, amount)})`
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)
}

// a place name drifting in, large, as you arrive
export function drawArrival(ctx, time, name, sub) {
  if (time >= 4.5) return
  const a = time < 1 ? time : time > 3.5 ? 4.5 - time : 1
  ctx.save()
  ctx.globalAlpha = Math.max(0, a)
  ctx.textAlign = 'center'
  ctx.font = `44px ${FONT.heading}`
  ctx.fillStyle = withAlpha('#000000', 0.6)
  ctx.fillText(name, VIEW_W / 2 + 2, 152)
  ctx.fillStyle = palette.get('parchment')
  ctx.fillText(name, VIEW_W / 2, 150)
  if (sub) {
    ctx.font = `italic 18px ${FONT.body}`
    ctx.fillText(sub, VIEW_W / 2, 180)
  }
  ctx.restore()
}

// a parchment card with a blackletter heading, a paragraph and a footer
export function drawCard(ctx, heading, body, footer) {
  const w = 580
  const x = (VIEW_W - w) / 2
  ctx.font = `21px ${FONT.body}`
  const lines = wrap(ctx, body, w - 80).length
  const h = 160 + lines * 27
  const y = Math.max(40, (VIEW_H - h) / 2 - 30)
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)
  drawPanel(ctx, x, y, w, h, 0.96)
  ctx.fillStyle = palette.get('ink')
  ctx.textAlign = 'center'
  ctx.font = `52px ${FONT.title}`
  ctx.fillText(heading, VIEW_W / 2, y + 66)
  ctx.textAlign = 'left'
  ctx.font = `21px ${FONT.body}`
  drawParagraph(ctx, body, x + 40, y + 110, w - 80, 27)
  ctx.textAlign = 'center'
  ctx.font = `italic 16px ${FONT.heading}`
  ctx.fillStyle = withAlpha(palette.get('ink'), 0.7)
  ctx.fillText(footer, VIEW_W / 2, y + h - 22)
  ctx.textAlign = 'left'
}

// a little "…" over someone talking among themselves (not part of the main speech)
export function drawMurmur(ctx, x, y, alpha) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = palette.get('parchment')
  ctx.beginPath()
  ctx.ellipse(x, y, 11, 7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = palette.get('ink')
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath()
    ctx.arc(x + k * 4, y, 1.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
