// Speech you hear by standing close — one voice at a time, in parchment bubbles.
//
// Conversations are queued and played in order, one line at a time, so voices never talk
// over each other. Each line is shown in a bubble beside its speaker, with their name, and
// is always kept on screen. How much of a line the listener catches depends on distance:
// close up, every word; further off, words drop out and become "…"; out of earshot, just a
// small bubble showing someone is talking. A line can carry a `key`: hearing it clearly adds
// that key to what the household knows.

import { VIEW_W, VIEW_H } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { FONT } from '../core/fonts.js'
import { wrap } from './text.js'

const CLEAR = 70 // within this, every word
const FAINT = 190 // beyond this, nothing
const GAP = 0.45 // pause between lines, in seconds
const MARGIN = 12 // bubbles keep this far from the screen edge
const BUBBLE_W = 300

// areas of the screen bubbles must not cover (the HUD panel)
const KEEP_CLEAR = [{ x: 0, y: 0, w: 320, h: 108 }]

export function hearingQuality(distance, loudness = 1) {
  const d = distance / loudness
  if (d <= CLEAR) return 1
  if (d >= FAINT) return 0
  return 1 - (d - CLEAR) / (FAINT - CLEAR)
}

// Keep words whose fixed "audibility" is within the quality heard; the rest become "…".
// The same line heard at the same distance always comes out the same, so it never flickers.
export function garble(text, quality, seed = 0) {
  if (quality >= 0.97) return text
  if (quality <= 0) return ''
  const out = []
  text.split(' ').forEach((w, i) => {
    const h = hash(seed * 131 + i * 17 + w.length)
    const carry = w.length > 5 ? 0.25 : 0 // longer words carry further
    if (h < quality + carry) out.push(w)
    else if (out[out.length - 1] !== '\u2026') out.push('\u2026')
  })
  return out.join(' ')
}

function hash(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

// `carry` scales every voice: 1 out in the street, more round a table or a hearth.
export function createSpeech({ household, listener, carry = 1 }) {
  const queue = [] // conversations waiting: { lines, onDone }
  let convo = null // the one playing
  let i = 0 // current line
  let t = 0 // time on this line
  let gap = 0 // pause before the next line
  let best = 0 // best hearing of the current line
  let seed = 1
  const log = [] // { label, text, full }

  const lineHold = (line) => line.hold ?? 1.6 + line.text.length * 0.042

  const startNext = () => {
    convo = queue.shift() ?? null
    i = 0
    t = 0
    best = 0
    gap = 0.2
  }

  return {
    log,

    // Queue a conversation. lines: [{ who, label, text, key?, loud?, hold? }]
    play(lines, { onDone } = {}) {
      queue.push({ lines, onDone, seed: seed++ })
      if (!convo) startNext()
    },

    busy: () => !!convo,

    // Space or Enter: move on to the next line once the current one has been on screen a
    // moment (it still counts as heard as well as it was heard)
    advance() {
      if (!convo || gap > 0) return
      if (t > 0.5) t = lineHold(convo.lines[i])
    },

    // who is speaking right now (or null)
    current() {
      if (!convo || gap > 0) return null
      return convo.lines[i] ?? null
    },

    update(dt) {
      if (!convo) return
      if (gap > 0) {
        gap -= dt
        return
      }
      const line = convo.lines[i]
      const d = Math.hypot(line.who.x - listener.x, line.who.y - listener.y)
      const q =
        line.who === listener ? 1 : line.who.hidden ? 0 : hearingQuality(d, (line.loud ?? 1) * carry)
      best = Math.max(best, q)
      t += dt
      if (t < lineHold(line)) return
      // the line is over: remember what was caught of it
      if (best > 0)
        log.push({
          label: line.label,
          text: garble(line.text, best, convo.seed * 7 + i),
          full: best >= 0.97,
        })
      if (line.key && best >= 0.75) household.heard.add(line.key)
      i++
      t = 0
      best = 0
      gap = GAP
      if (i >= convo.lines.length) {
        const done = convo.onDone
        startNext()
        if (done) done()
      }
    },

    draw(ctx, cam) {
      if (!convo || gap > 0) return
      const line = convo.lines[i]
      const who = line.who
      if (who.hidden) return
      const d = Math.hypot(who.x - listener.x, who.y - listener.y)
      const q = who === listener ? 1 : hearingQuality(d, (line.loud ?? 1) * carry)
      const sx = who.x - cam.x
      const sy = who.y - cam.y
      const onScreen = sx > 0 && sy > 0 && sx < VIEW_W && sy < VIEW_H

      if (q <= 0) {
        // too far to hear: a small bubble shows someone is talking
        if (onScreen) drawBubble(ctx, sx, sy, null, '\u2026', 0.55, 0.6)
        return
      }
      const fade = Math.min(1, t / 0.25) // ease in
      const text = garble(line.text, q, convo.seed * 7 + i)
      drawBubble(ctx, sx, sy, line.label, text, Math.max(0.55, q) * fade, q, onScreen)
    },
  }
}

// A parchment bubble with the speaker's name, a tail pointing at them, kept on screen.
function drawBubble(ctx, sx, sy, label, text, alpha, quality, showTail = true) {
  ctx.save()
  ctx.font = `italic 17px ${FONT.body}`
  const lines = wrap(ctx, text, BUBBLE_W - 24)
  const textW = Math.max(...lines.map((l) => ctx.measureText(l).width))
  ctx.font = `13px ${FONT.heading}`
  const labelW = label ? ctx.measureText(label).width : 0
  const w = Math.min(BUBBLE_W, Math.max(textW, labelW) + 24)
  const h = (label ? 22 : 6) + lines.length * 20 + 10

  // above the speaker if there is room, otherwise below
  let x = sx - w / 2
  let y = sy - 20 - h
  let below = false
  if (y < MARGIN) {
    y = sy + 18
    below = true
  }
  x = Math.max(MARGIN, Math.min(VIEW_W - w - MARGIN, x))
  y = Math.max(MARGIN, Math.min(VIEW_H - h - MARGIN, y))
  // stay out of the HUD
  for (const r of KEEP_CLEAR) {
    if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) {
      if (sx > r.x + r.w - 40) x = Math.max(x, r.x + r.w + 4)
      else {
        y = r.y + r.h + 4
        below = sy < y
      }
    }
  }

  const ink = palette.get('ink')
  ctx.globalAlpha = alpha
  // shadow, body and border
  ctx.fillStyle = withAlpha('#000000', 0.35)
  roundRect(ctx, x + 3, y + 3, w, h, 6)
  ctx.fill()
  ctx.fillStyle = palette.get('parchment')
  roundRect(ctx, x, y, w, h, 6)
  ctx.fill()
  // the tail, pointing at the speaker
  if (showTail) {
    const tx = Math.max(x + 12, Math.min(x + w - 12, sx))
    ctx.beginPath()
    if (below) {
      ctx.moveTo(tx - 7, y)
      ctx.lineTo(tx + 7, y)
      ctx.lineTo(Math.max(x + 4, Math.min(x + w - 4, sx)), Math.min(y - 2, sy + 8))
    } else {
      ctx.moveTo(tx - 7, y + h)
      ctx.lineTo(tx + 7, y + h)
      ctx.lineTo(Math.max(x + 4, Math.min(x + w - 4, sx)), Math.max(y + h + 2, sy - 10))
    }
    ctx.closePath()
    ctx.fill()
  }
  ctx.strokeStyle = withAlpha(ink, 0.55)
  ctx.lineWidth = 1
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 6)
  ctx.stroke()

  let ty = y + 8
  if (label) {
    ctx.fillStyle = withAlpha(ink, 0.65)
    ctx.font = `13px ${FONT.heading}`
    ctx.fillText(label, x + 12, ty + 11)
    ty += 22
  }
  ctx.fillStyle = withAlpha(ink, 0.55 + 0.45 * quality)
  ctx.font = `italic 17px ${FONT.body}`
  lines.forEach((l, k) => ctx.fillText(l, x + 12, ty + 12 + k * 20))
  ctx.restore()
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
