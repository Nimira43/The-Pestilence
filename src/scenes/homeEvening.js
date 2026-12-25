// Scene 3, continued — Little Park Street, the evening of Martinmas 1348.
//
// Walter and Alice come home from the gild. The household is round the hearth. They talk,
// and Walter makes the first real decision: send the children to Alice's brother John at
// Fillongley now, or wait.
//
// Story: all of it. Reasoned: the road to Fillongley by Keresley (as in Scene 1).

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { generateHome, createHomeRenderer, HOUSE } from '../world/home.js'
import { createRain } from '../world/rain.js'
import { moveBody, follow, recordTrail } from '../entities/movement.js'
import { createPerson, faceTowards, drawPerson, walkToTarget } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { createChoice } from '../ui/choice.js'
import { drawHud, drawVignette, drawFade, drawCard } from '../ui/hud.js'

const DATE_LINE = 'Martinmas, 1348'

export function createHomeEveningScene({ household, onDone }) {
  const level = generateHome()
  const { map } = level
  const renderer = createHomeRenderer(level)
  const rain = createRain()
  const C = (n) => palette.get(n)
  const px = (t) => t * TILE

  // Walter and Alice come in from the street
  const walter = createPerson({ x: px(38.5), y: px(8.6), cloak: C('coventry-blue'), speed: 72, angle: Math.PI / 2 })
  const alice = createPerson({ x: px(39.5), y: px(6.2), cloak: C('alice-green'), head: 'coif', speed: 72, angle: Math.PI / 2 })
  // the household, round the hearth (tiles 34–35, 14–15)
  const sit = (tx, ty, cloak, head, faceX = 35, faceY = 15) => {
    const p = createPerson({ x: px(tx), y: px(ty), cloak: C(cloak), head })
    faceTowards(p, px(faceX), px(faceY))
    return p
  }
  const edith = sit(33.1, 15.2, 'edith-grey', 'coif')
  const joan = sit(36.9, 14.6, 'joan-blue', 'coif')
  const thomas = sit(34.4, 16.9, 'russet', 'bare')
  const margery = sit(35.4, 16.8, 'madder', 'bare')
  const hugh = sit(37.2, 16.2, 'hugh-brown', 'bare')
  const maud = sit(33.4, 13.4, 'maud-red', 'coif')
  const family = [edith, joan, thomas, margery, hugh, maud]

  const speech = createSpeech({ household, listener: walter, carry: 2 }) // round one table or hearth
  const trail = []
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  const heardLondon = household.heard.has('london')
  const E = { who: edith, label: 'Edith' }
  const A = { who: alice, label: 'Alice' }
  const W = { who: walter, label: 'Walter' }
  const TALK = [
    { ...E, text: 'Well? What did the gild say?' },
    heardLondon
      ? { ...W, text: 'It\u2019s in London. Geoffrey le Spicer saw it with his own eyes.' }
      : { ...W, text: 'They say it\u2019s in London.' },
    { who: joan, label: 'Joan', text: 'London\u2019s a long way off.' },
    { ...E, text: 'Long roads get shorter, child.' },
    { who: thomas, label: 'Thomas', text: 'Will it come here?' },
    { ...A, text: 'Send the children to John at Fillongley. Now, before Advent, while the roads can still be ridden.' },
    { ...E, text: 'Send them where you like. I\u2019ll not leave my own hearth.' },
  ]

  let phase = 'walk' // walk → talk → choice → done
  let time = 0
  let fadeIn = 1.2
  let choice = null
  let outcome = ''
  let doneTime = 0

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  function beginChoice() {
    phase = 'choice'
    choice = createChoice({
      heading: 'The hearth',
      prompt: 'The fire has burned low. Everyone is looking at Walter.',
      options: [
        { id: 'fillongley', label: 'Send the children to Fillongley now' },
        { id: 'wait', label: 'Wait. Coventry is not London' },
      ],
      onChoose: (id) => {
        household.flags.children = id === 'fillongley' ? 'fillongley' : 'home'
        outcome =
          id === 'fillongley'
            ? 'Two days later Hugh drives the cart to Fillongley with Joan, Thomas and Margery wrapped against the rain. Margery cries as far as Keresley. John takes them in, and asks no questions.\n\nThe house in Little Park Street is very quiet.'
            : 'Walter says London is a long way off, and Coventry is not London. They will watch, and pray, and see what Christmas brings.\n\nAlice says nothing, and banks the fire for the night.'
        phase = 'done'
        doneTime = 0
      },
    })
  }

  return {
    walter,
    update(dt) {
      time += dt
      fadeIn = Math.max(0, fadeIn - dt)
      rain.update(dt)

      if (phase === 'choice') return choice.update(dt)
      if (phase === 'done') {
        doneTime += dt
        if (doneTime > 0.8 && input.pressed('Enter')) onDone()
        return
      }

      if (phase === 'walk') {
        const axis = input.axis()
        moveBody(walter, map, axis.x, axis.y, dt)
        recordTrail(trail, walter)
        follow(alice, trail, 20)
      } else {
        // at the fire: Walter and Alice take their places and the talk goes on round them
        if (walkToTarget(walter, map, dt)) faceTowards(walter, level.hearth.x, level.hearth.y)
        if (walkToTarget(alice, map, dt)) faceTowards(alice, level.hearth.x, level.hearth.y)
      }

      // the talk begins when Walter comes to the hearth
      const toHearth = Math.hypot(walter.x - level.hearth.x, walter.y - level.hearth.y)
      if (phase === 'walk' && toHearth < 110) {
        phase = 'talk'
        walter.target = { x: px(36.6), y: px(15.8) }
        alice.target = { x: px(35.9), y: px(13.2) }
        speech.play(TALK, { onDone: beginChoice })
      }
      if (phase === 'talk') for (const p of family) faceTowards(p, walter.x, walter.y)

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      for (const p of family) {
        if (p === margery) {
          ctx.save()
          ctx.translate(p.x - cam.x, p.y - cam.y)
          ctx.scale(0.75, 0.75)
          drawPerson(ctx, { ...p, x: 0, y: 0 }, { x: 0, y: 0, viewW: 1e6, viewH: 1e6 })
          ctx.restore()
        } else drawPerson(ctx, p, cam)
      }
      drawPerson(ctx, alice, cam)
      drawPerson(ctx, walter, cam)

      // evening: dark outside, the house lit by the hearth alone
      const hx = HOUSE.x0 * TILE - cam.x
      const hy = HOUSE.y0 * TILE - cam.y
      const hw = (HOUSE.x1 - HOUSE.x0 + 1) * TILE
      const hh = (HOUSE.y1 - HOUSE.y0 + 1) * TILE
      ctx.fillStyle = 'rgba(8,10,14,0.55)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      ctx.fillStyle = 'rgba(6,5,4,0.15)'
      ctx.fillRect(hx, hy, hw, hh)
      renderer.drawFire(ctx, cam, time)
      const fx = level.hearth.x - cam.x
      const fy = level.hearth.y - cam.y
      const r = 260 + 12 * Math.sin(time * 7)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, r)
      glow.addColorStop(0, withAlpha(C('rushlight'), 0.42))
      glow.addColorStop(0.5, withAlpha(C('rushlight'), 0.12))
      glow.addColorStop(1, withAlpha(C('rushlight'), 0))
      ctx.fillStyle = glow
      ctx.fillRect(fx - r, fy - r, r * 2, r * 2)
      ctx.restore()

      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, VIEW_W, VIEW_H)
      ctx.rect(hx, hy, hw, hh)
      ctx.clip('evenodd')
      rain.draw(ctx, 0.22)
      ctx.restore()
      drawVignette(ctx, 0.65)

      speech.draw(ctx, cam)
      drawHud(
        ctx,
        DATE_LINE,
        'Little Park Street, evening',
        phase === 'walk' ? 'To the hearth, where the household waits' : '',
      )
      if (phase === 'choice') choice.draw(ctx)
      if (phase === 'done')
        drawCard(
          ctx,
          household.flags.children === 'fillongley' ? 'Before Advent' : 'That night',
          outcome,
          'End of the third scene \u00b7 Enter to continue',
        )
      drawFade(ctx, fadeIn)

      if (phase === 'walk' && time < 6) {
        ctx.globalAlpha = Math.min(1, (6 - time) / 1.5)
        ctx.textAlign = 'center'
        ctx.font = `italic 17px ${FONT.heading}`
        ctx.fillStyle = C('parchment')
        ctx.fillText('Walk to the hearth', VIEW_W / 2, VIEW_H - 24)
        ctx.textAlign = 'left'
        ctx.globalAlpha = 1
      }
    },
  }
}
