// Walter's house in Little Park Street, St Bartholomew's day 1348.
//
// The household, met in play for the first time. Walk up to anyone to hear them.
// Maud asks to come to Spon Street to see her mother; then Walter and Maud go out.
//
// Fact: the great famine of 1315–17 followed years of heavy rain (Edith remembers it).
// Story: everyone and everything they say.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { generateHome, createHomeRenderer, HOUSE } from '../world/home.js'
import { createRain } from '../world/rain.js'
import { moveBody } from '../entities/movement.js'
import {
  createPerson,
  walkToTarget,
  faceTowards,
  drawPerson,
} from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { drawPanel } from '../ui/text.js'

const DATE_LINE = 'St Bartholomew, 1348'
const TALK_RANGE = 40

export function createHomeScene({ household, onDone }) {
  const level = generateHome()
  const { map, spots } = level
  const renderer = createHomeRenderer(level)
  const rain = createRain()
  const C = (n) => palette.get(n)

  const person = (key, opts) =>
    createPerson({ x: spots[key].x, y: spots[key].y, ...opts })
  const walter = person('walter', { cloak: C('coventry-blue'), speed: 72, angle: 0 })
  const alice = person('alice', { cloak: C('alice-green'), head: 'coif', angle: -Math.PI / 2 })
  const joan = person('joan', { cloak: C('joan-blue'), head: 'coif', angle: -Math.PI / 2 })
  const edith = person('edith', { cloak: C('edith-grey'), head: 'coif', angle: 0 })
  const margery = person('margery', { cloak: C('madder'), head: 'bare', speed: 40 })
  const thomas = person('thomas', { cloak: C('russet'), head: 'bare', angle: Math.PI })
  const hugh = person('hugh', { cloak: C('hugh-brown'), head: 'bare', angle: -Math.PI / 2 })
  const maud = person('maud', { cloak: C('maud-red'), head: 'coif', speed: 62, angle: Math.PI / 2 })
  margery.scale = 0.7
  const household_ = [alice, joan, edith, margery, thomas, hugh, maud]

  const W = { who: walter, label: 'Walter' }
  const lines = {
    alice: [
      { who: alice, label: 'Alice', text: 'You\u2019re never going out in this?' },
      { ...W, text: 'Roger le Deyster has sent word about the blue cloth.' },
      { who: alice, label: 'Alice', text: 'If this rain holds there\u2019ll be no hay in Arden, and dear bread by Martinmas.' },
    ],
    joan: [
      { who: joan, label: 'Joan', text: 'I\u2019ve gone over the tallies for the Fillongley fleeces, Father. They come out right.' },
      { ...W, text: 'Your mother\u2019s daughter.' },
    ],
    edith: [
      { who: edith, label: 'Edith', text: 'Rain like this, when I was a young wife. Then the famine came, and we ate the seed corn.' },
      { who: edith, label: 'Edith', text: 'God has sent worse than wet hay, Walter. I\u2019ve seen it.' },
    ],
    margery: [{ who: margery, label: 'Margery', text: 'Is it still raining?' }],
    thomas: [
      { who: thomas, label: 'Thomas', text: 'When can I ride to Fillongley again?' },
      { ...W, text: 'When the roads dry.' },
      { who: thomas, label: 'Thomas', text: 'They\u2019ll never dry.' },
    ],
    hugh: [
      { who: hugh, label: 'Hugh', text: 'I\u2019ll mind the shop, master. Nobody\u2019s buying in this weather.' },
    ],
    maud: [
      { who: maud, label: 'Maud', text: 'Master, if you\u2019re going to Spon Street, may I come? My mother\u2019s not seen me since Lammas.' },
      { ...W, text: 'Come on, then. Fetch your cloak.' },
    ],
  }
  const people = { alice, joan, edith, margery, thomas, hugh, maud }
  const spoken = new Set()
  let maudComing = false

  const speech = createSpeech({ household, listener: walter })
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  let time = 0
  let leaving = 0 // fade-out timer once they step into the street
  let fadeIn = 1

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  const placeName = () => {
    const ty = walter.y / TILE
    const tx = walter.x / TILE
    if (ty < HOUSE.y0) return 'Little Park Street'
    if (ty > HOUSE.y1) return 'The yard'
    if (tx < 23) return ty < 14 ? 'The shop' : 'The chamber'
    return 'The hall'
  }

  function maudAsks() {
    spoken.add('maud')
    faceTowards(maud, walter.x, walter.y)
    speech.play(lines.maud, {
      onDone: () => {
        maudComing = true
      },
    })
  }

  return {
    walter,
    update(dt) {
      time += dt
      fadeIn = Math.max(0, fadeIn - dt)
      rain.update(dt)

      if (leaving > 0) {
        leaving += dt
        if (leaving > 1.4) onDone()
        return
      }

      const axis = input.axis()
      moveBody(walter, map, axis.x, axis.y, dt)

      // walk up to someone to hear them (one conversation at a time)
      if (!speech.busy()) {
        for (const [key, p] of Object.entries(people)) {
          if (spoken.has(key)) continue
          if (Math.hypot(p.x - walter.x, p.y - walter.y) > TALK_RANGE) continue
          if (key === 'maud') {
            maudAsks()
            break
          }
          spoken.add(key)
          faceTowards(p, walter.x, walter.y)
          speech.play(lines[key])
          break
        }
      }

      // Margery potters about near the hearth
      if (!margery.target && Math.random() < dt * 0.4) {
        margery.target = {
          x: spots.margery.x + (Math.random() - 0.5) * 50,
          y: spots.margery.y + (Math.random() - 0.3) * 30,
        }
      }
      walkToTarget(margery, map, dt)

      // Maud: if Walter reaches the street door without her, she hurries after him
      const atDoor = walter.y < (HOUSE.y0 + 1) * TILE
      if (atDoor && !spoken.has('maud') && !speech.busy()) {
        maud.target = { x: walter.x + 14, y: walter.y + 20 }
        maudAsks()
      }
      if (maud.target && !maudComing) walkToTarget(maud, map, dt)
      // once she's coming, she walks with him
      if (maudComing) {
        const d = Math.hypot(maud.x - walter.x, maud.y - walter.y)
        if (d > 22) {
          maud.target = { x: walter.x, y: walter.y + 14 }
          walkToTarget(maud, map, dt)
        } else maud.moving = false
      }

      // everyone glances at Walter as he passes close
      for (const p of household_) {
        if (p === maud && maudComing) continue
        if (p.target) continue
        if (Math.hypot(p.x - walter.x, p.y - walter.y) < 30) faceTowards(p, walter.x, walter.y)
      }

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)

      // out into Little Park Street, with Maud: on to Spon Street
      if (walter.y < level.streetY && maudComing && !speech.busy()) leaving = 0.001

      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      for (const p of household_) {
        if (p === margery) drawSmall(ctx, p)
        else drawPerson(ctx, p, cam)
      }
      drawPerson(ctx, walter, cam)

      // light: grey daylight outside; indoors darker, lit by the fire
      const hx = HOUSE.x0 * TILE - cam.x
      const hy = HOUSE.y0 * TILE - cam.y
      const hw = (HOUSE.x1 - HOUSE.x0 + 1) * TILE
      const hh = (HOUSE.y1 - HOUSE.y0 + 1) * TILE
      ctx.fillStyle = 'rgba(16,20,24,0.3)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      ctx.fillStyle = 'rgba(10,8,6,0.25)'
      ctx.fillRect(hx, hy, hw, hh)
      renderer.drawFire(ctx, cam, time)
      const fx = level.hearth.x - cam.x
      const fy = level.hearth.y - cam.y
      const r = 230 + 10 * Math.sin(time * 7)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, r)
      glow.addColorStop(0, withAlpha(C('rushlight'), 0.28))
      glow.addColorStop(1, withAlpha(C('rushlight'), 0))
      ctx.fillStyle = glow
      ctx.fillRect(fx - r, fy - r, r * 2, r * 2)
      ctx.restore()

      // rain falls outside only, not in the house
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, VIEW_W, VIEW_H)
      ctx.rect(hx, hy, hw, hh)
      ctx.clip('evenodd')
      rain.draw(ctx, 0.3)
      ctx.restore()

      speech.draw(ctx, cam)
      drawHud(ctx)

      // a hint for the first few seconds
      if (time < 7) {
        ctx.globalAlpha = Math.min(1, (7 - time) / 1.5)
        ctx.textAlign = 'center'
        ctx.font = `italic 17px ${FONT.heading}`
        ctx.fillStyle = C('parchment')
        ctx.fillText(
          'Arrow keys or WASD to walk \u00b7 walk up to someone to hear them \u00b7 Space to move on',
          VIEW_W / 2,
          VIEW_H - 24,
        )
        ctx.textAlign = 'left'
        ctx.globalAlpha = 1
      }

      // fade in from the interlude, fade out into the street
      const dark = Math.max(fadeIn, Math.min(1, leaving / 1.2))
      if (dark > 0) {
        ctx.fillStyle = `rgba(14,12,10,${dark})`
        ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      }
    },
  }

  function drawSmall(ctx, p) {
    ctx.save()
    ctx.translate(p.x - cam.x, p.y - cam.y)
    ctx.scale(0.75, 0.75)
    drawPerson(ctx, { ...p, x: 0, y: 0 }, { x: 0, y: 0, viewW: 1e6, viewH: 1e6 })
    ctx.restore()
  }

  function drawHud(ctx) {
    const goal = maudComing
      ? 'Out to Little Park Street, and on to Spon Street'
      : 'To Roger le Deyster\u2019s, on Spon Street'
    drawPanel(ctx, 16, 16, 290, 84)
    ctx.fillStyle = C('ink')
    ctx.font = `20px ${FONT.heading}`
    ctx.fillText(DATE_LINE, 30, 42)
    ctx.font = `italic 17px ${FONT.body}`
    ctx.fillText(placeName(), 30, 64)
    ctx.fillStyle = withAlpha(C('ink'), 0.65)
    ctx.font = `italic 15px ${FONT.body}`
    ctx.fillText(goal, 30, 86)
  }
}
