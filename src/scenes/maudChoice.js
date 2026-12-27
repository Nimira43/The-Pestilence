// Scene 6, part two — Little Park Street, the evening of Lady Day 1349.
//
// Walter comes home from the burial. Maud's young brother Robin is at the hearth: their mother
// in Spon Street has been sick since last night and is asking for Maud. The household has its
// say, and Walter decides: let Maud go home to her mother, or keep her here.
//
// The Story Bible's Act 3 choice: kindness to her, against bringing it back to the house.
// Story: all of it. Exposure: everyone near Robin, who comes from a sick house; Maud, if she
// goes, much more (hidden, as always).

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { addExposure } from '../core/state.js'
import { generateHome, createHomeRenderer, HOUSE } from '../world/home.js'
import { createRain } from '../world/rain.js'
import { moveBody } from '../entities/movement.js'
import { createPerson, faceTowards, drawPerson, walkToTarget } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { createChoice } from '../ui/choice.js'
import { drawHud, drawVignette, drawFade, drawCard } from '../ui/hud.js'

const DATE_LINE = 'Lady Day, 1349'

export function createMaudChoiceScene({ household, onDone }) {
  const level = generateHome()
  const { map } = level
  const renderer = createHomeRenderer(level)
  const rain = createRain()
  const C = (n) => palette.get(n)
  const px = (t) => t * TILE
  const childrenHome = household.flags.children !== 'fillongley'

  const walter = createPerson({ x: px(38.5), y: px(8.6), cloak: C('coventry-blue'), speed: 72, angle: Math.PI / 2 })
  const sit = (tx, ty, cloak, head, small = false) => {
    const p = createPerson({ x: px(tx), y: px(ty), cloak: C(cloak) ?? cloak, head })
    p.small = small
    faceTowards(p, level.hearth.x, level.hearth.y)
    return p
  }
  // the household at the hearth (tiles 34–35, 14–15); Maud and Robin standing by it
  const edith = sit(33.1, 15.2, 'edith-grey', 'coif')
  const alice = sit(35.9, 13.2, 'alice-green', 'coif')
  const hugh = sit(37.2, 16.2, 'hugh-brown', 'bare')
  const maud = sit(32.4, 13.2, 'maud-red', 'coif')
  const robin = sit(31.6, 14.4, 'cloak-brown', 'bare', true)
  const kids = childrenHome
    ? { joan: sit(36.9, 14.6, 'joan-blue', 'coif'), thomas: sit(34.4, 16.9, 'russet', 'bare'), margery: sit(35.4, 16.8, 'madder', 'bare', true) }
    : {}
  const everyone = { edith, alice, hugh, maud, ...kids }
  const family = [...Object.values(everyone), robin]

  const speech = createSpeech({ household, listener: walter, carry: 2 }) // round one hearth
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  const M = { who: maud, label: 'Maud' }
  const Rb = { who: robin, label: 'Robin' }
  const A = { who: alice, label: 'Alice' }
  const E = { who: edith, label: 'Edith' }
  const W = { who: walter, label: 'Walter' }
  const heardSpon = household.heard.has('sponSick')
  const TALK = [
    { ...M, text: 'Master. This is Robin, my brother. He came running from Spon Street.' },
    { ...Rb, text: 'It\u2019s Mam, master. She\u2019s took bad since last night. She\u2019s hot all over, and she keeps asking for Maud.' },
    heardSpon
      ? { ...W, text: 'Roger says there are three sick in Spon Street. Now four.' }
      : { ...W, text: 'They buried Nicholas le Deyster this morning. From Spon Street.' },
    { ...A, text: 'If she goes into Spon Street now, Walter, she\u2019ll bring it back into this house.' },
    { ...E, text: 'A girl should be with her mother when she\u2019s sick. I\u2019d have walked through fire for mine.' },
    ...(childrenHome ? [{ who: kids.margery, label: 'Margery', text: 'Don\u2019t go, Maud.' }] : []),
    { ...M, text: 'Only till she\u2019s mended, master. Then I\u2019ll come straight back. I swear it.' },
  ]

  let phase = 'walk' // walk → talk → choice → done
  let time = 0
  let fadeIn = 1.2
  let choice = null
  let outcome = ''
  let heading = ''
  let doneTime = 0

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  function beginChoice() {
    phase = 'choice'
    choice = createChoice({
      heading: 'Lady Day',
      prompt: 'Maud stands by the door with her shawl already round her. Robin is holding her hand.',
      options: [
        { id: 'spon', label: 'Let Maud go home to her mother' },
        { id: 'home', label: 'Keep her here. Send Robin home with bread and a candle' },
      ],
      onChoose: (id) => {
        household.flags.maud = id
        if (id === 'spon') {
          addExposure(household, 'maud', 3) // a sick house in the worst street in the town
          heading = 'Spon End'
          outcome =
            'Maud goes with Robin into the rain, down towards Spon End. Alice watches from the door until she cannot see them.\n\n' +
            'There is no one now to fetch the water, and nobody says so.'
        } else {
          heading = 'That night'
          outcome =
            'Robin goes home alone, with a loaf, a candle and a penny for the priest. Maud does her work all evening without a word.\n\n' +
            'In the night Alice hears her crying. She will not ask again.'
        }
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
      } else if (walkToTarget(walter, map, dt)) faceTowards(walter, robin.x, robin.y)

      const toHearth = Math.hypot(walter.x - level.hearth.x, walter.y - level.hearth.y)
      if (phase === 'walk' && toHearth < 110) {
        phase = 'talk'
        walter.target = { x: px(36.6), y: px(15.8) }
        speech.play(TALK, { onDone: beginChoice })
      }
      if (phase === 'talk') for (const p of family) faceTowards(p, walter.x, walter.y)

      // Robin has come from a sick house: everyone near him, while they talk, is a little
      // nearer to it. Maud, holding his hand, most of all.
      if (phase === 'talk') {
        for (const [id, p] of Object.entries({ ...everyone, walter })) {
          const d = Math.hypot(p.x - robin.x, p.y - robin.y)
          if (d < 80) addExposure(household, id, dt * 0.15 * (1 - d / 80))
        }
      }

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      for (const p of family) {
        if (p.small) {
          ctx.save()
          ctx.translate(p.x - cam.x, p.y - cam.y)
          ctx.scale(0.75, 0.75)
          drawPerson(ctx, { ...p, x: 0, y: 0 }, { x: 0, y: 0, viewW: 1e6, viewH: 1e6 })
          ctx.restore()
        } else drawPerson(ctx, p, cam)
      }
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
      const r = 250 + 12 * Math.sin(time * 7)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, r)
      glow.addColorStop(0, withAlpha(C('rushlight'), 0.4))
      glow.addColorStop(0.5, withAlpha(C('rushlight'), 0.1))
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
      drawHud(ctx, DATE_LINE, 'Little Park Street, evening', phase === 'walk' ? 'To the hearth' : '')
      if (phase === 'choice') choice.draw(ctx)
      if (phase === 'done') drawCard(ctx, heading, outcome, 'End of the sixth scene \u00b7 Enter to continue')
      drawFade(ctx, fadeIn)

      if (phase === 'walk' && time < 6) {
        ctx.globalAlpha = Math.min(1, (6 - time) / 1.5)
        ctx.textAlign = 'center'
        ctx.font = `italic 17px ${FONT.heading}`
        ctx.fillStyle = C('parchment')
        ctx.fillText('Someone is waiting at the hearth', VIEW_W / 2, VIEW_H - 24)
        ctx.textAlign = 'left'
        ctx.globalAlpha = 1
      }
    },
  }
}
