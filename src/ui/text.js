// Text helpers: wrapped paragraphs and parchment panels.

import { palette, withAlpha } from '../core/palette.js'

// Split text into lines no wider than maxW at the current ctx.font.
export function wrap(ctx, text, maxW) {
  const lines = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(' ')) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line)
        line = word
      } else line = test
    }
    lines.push(line)
  }
  return lines
}

export function drawParagraph(ctx, text, x, y, maxW, lineH) {
  const lines = wrap(ctx, text, maxW)
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH))
  return lines.length * lineH
}

// A parchment panel with a dark ink border.
export function drawPanel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.save()
  ctx.fillStyle = withAlpha('#000000', 0.4 * alpha)
  ctx.fillRect(x + 4, y + 4, w, h)
  ctx.fillStyle = withAlpha(palette.get('parchment'), alpha)
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = withAlpha(palette.get('ink'), 0.8 * alpha)
  ctx.lineWidth = 1.5
  ctx.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9)
  ctx.restore()
}
