// Scene 8 — St Pancras, 12 May 1349. St Mary's Hall: the gild bargain.
//
// At the height of it, St Mary's Hall is not a feast hall but an office. Neighbours wait down
// the middle of the hall to seal their deeds; at the high table the gild's clerk writes and the
// mayor witnesses. Whoever now heads Walter's household (Walter, or Alice if he is dead, or
// whoever is left) comes in from Bayley Lane. Agnes atte Well is sealing hers; Geoffrey le
// Spicer is waiting with his; a brother has news of Roger. The master of the gild puts the
// bargain: give the house to the gild, and the gild keeps the family in it for life; or keep
// the house whole for the heir.
//
// Fact: about 64 transfers to the gilds in Coventry in 1349, typically a dying member giving
// his freehold to his gild and the gild letting his widow and children go on living there;
// Agnes Bower kept only a space six feet by six for her bed (her choice inspires Agnes atte
// Well); Nicholas Michel, mayor in 1349, witnessed 135 deeds that year (shown, never given
// words); gilds kept priests to sing masses for dead members. Reasoned: a token rent, such as
// a rose at Midsummer. Story: everyone else, and every word.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { addExposure, headOfHousehold, placeOf, NAMES, IS_MALE, CHILDREN } from '../core/state.js'
import { generateGildhall, createGildhallRenderer, HALL } from '../world/gildhall.js'
import { moveBody } from '../entities/movement.js'
import { createPerson, faceTowards, drawPerson, walkToTarget } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { createChoice } from '../ui/choice.js'
import { drawHud, drawVignette, drawFade, drawArrival, drawCard } from '../ui/hud.js'

const DATE_LINE = 'St Pancras, 1349'
const TALK_RANGE = 54
const LOOK = {
  walter: ['coventry-blue', 'hood'], alice: ['alice-green', 'coif'], joan: ['joan-blue', 'coif'],
  thomas: ['russet', 'bare'], margery: ['madder', 'bare'], edith: ['edith-grey', 'coif'],
  hugh: ['hugh-brown', 'bare'], maud: ['maud-red', 'coif'],
}
const AGE = { thomas: 'ten', joan: 'fourteen', margery: 'five' }

export function createGildBargainScene({ household, onDone }) {
  const level = generateGildhall()
  const { map } = level
  const renderer = createGildhallRenderer(level)
  const C = (n) => palette.get(n)
  const px = (t) => t * TILE + 8

  // ---------- Who comes, and who would inherit ----------
  const headId = headOfHousehold(household)
  const HeadN = NAMES[headId]
  const his = IS_MALE[headId] ? 'his' : 'her'
  const heirId = ['thomas', 'joan', 'margery'].find((id) => id !== headId && household.members[id].alive)
  const heirN = heirId ? NAMES[heirId] : null
  const heHeir = heirId && IS_MALE[heirId] ? 'He' : 'She'
  const himHeir = heirId && IS_MALE[heirId] ? 'him' : 'her'
  const aliceAlive = household.members.alice.alive && headId !== 'alice'
  const walterDead = !household.members.walter.alive
  const fromFillongley = placeOf(household, headId) === 'fillongley'
  if (fromFillongley) addExposure(household, headId, 0.5) // the ride back into the town

  const [cloak, head] = LOOK[headId]
  const player = createPerson({ x: px(29) + 8, y: px(36), cloak: C(cloak), head, speed: 72, angle: -Math.PI / 2 })

  const P = (tx, ty, cl, hd = 'hood', angle = -Math.PI / 2) =>
    createPerson({ x: px(tx), y: px(ty), cloak: cl.startsWith('#') ? cl : C(cl), head: hd, angle })
  const mayor = P(29.5, 8.4, 'madder', 'bare', Math.PI / 2)
  const clerk = P(26.2, 8.4, '#1e1a16', 'bare', Math.PI / 2)
  const master = P(33.6, 10.7, 'woad', 'hood', Math.PI / 2)
  const agnes = P(29.5, 12.6, 'cloak-grey', 'coif')
  const geoffrey = P(29.6, 17.4, 'madder')
  const brother = P(42.2, 18.6, 'cloak-green', 'hood', Math.PI)
  const queue = [
    P(29.4, 14.2, 'cloak-brown'), P(29.6, 15.8, 'russet', 'coif'), P(29.4, 19.0, 'cloak-ochre'),
    P(29.6, 20.6, 'hugh-brown', 'coif'), P(29.5, 22.2, 'cloak-green'),
  ]
  const waiting = [
    P(15.6, 15, 'cloak-grey', 'hood', Math.PI), P(15.6, 19.5, 'woad', 'coif', Math.PI),
    P(44.4, 21, 'russet', 'hood', 0), P(13.4, 18, 'cloak-ochre', 'hood', 0),
  ]
  const everyone = [mayor, clerk, master, agnes, geoffrey, brother, ...queue, ...waiting]

  const speech = createSpeech({ household, listener: player })
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }
  const Me = { who: player, label: HeadN }
  const M = { who: master, label: 'The master of the gild' }

  const groups = [
    {
      key: 'agnes',
      who: agnes,
      lines: [
        { who: agnes, label: 'Agnes atte Well', text: 'Six feet by six, for my bed. That\u2019s all I asked them to leave me.' },
        { who: agnes, label: 'Agnes atte Well', text: 'There\u2019s nobody left to leave the rest to. The gild of St John can have it, and welcome.' },
      ],
    },
    {
      key: 'geoffrey',
      who: geoffrey,
      lines: [
        { who: geoffrey, label: 'Geoffrey le Spicer', text: `I\u2019ve no son, ${HeadN}. The gild shall have the shop, and keep a priest to sing for me twenty years.` },
        { who: geoffrey, label: 'Geoffrey le Spicer', text: 'Twenty years. As if there will be anyone left to listen.' },
      ],
    },
    {
      key: 'roger',
      who: brother,
      lines: [
        { who: brother, label: 'A brother', key: 'rogerDead', text: 'You\u2019ve heard about Roger le Deyster? Buried on Tuesday. His wife on Thursday.' },
        { who: brother, label: 'A brother', text: 'Spon Street\u2019s half shut up. You can walk the length of it and not see a soul.' },
      ],
    },
  ]

  function bargainLines() {
    const heirLine = heirId
      ? `If you die this summer, the house goes to ${heirN}, and ${heirN} is ${AGE[heirId]}. Who will hold it for ${himHeir}?${aliceAlive ? ' Who will keep Alice in it?' : ''}`
      : 'If you die this summer, who is to have the house? There\u2019s no one left to hold it.'
    const roof = heirId
      ? `${heirN} will have a roof. ${heHeir} won\u2019t have a house to sell.`
      : 'Then the gild will pray for you all, for as long as there is a gild.'
    if (headId === 'walter')
      return [
        { ...M, text: 'Walter. Come aside. I\u2019ll say it plainly. There\u2019s no time to say it any other way.' },
        { ...M, text: heirLine },
        { ...M, text: 'Give the house to the gild. We let it back to you and yours for life, for a rose at Midsummer. Nobody can ever put them out of it.' },
        { ...Me, text: heirId ? `And ${heirN}\u2019s inheritance?` : 'And when we\u2019re all gone?' },
        { ...M, text: roof },
      ]
    const opening =
      headId === 'alice'
        ? `Mistress Alice. Walter was a brother of this gild${walterDead ? ', and we buried him as one' : ''}.`
        : `${HeadN}. You\u2019re all that\u2019s left to speak for Walter\u2019s house.`
    return [
      { ...M, text: opening },
      {
        ...M,
        text: `Give the house to the gild, and the gild will keep you${heirId ? ' and the children' : ''} in it for life. No kinsman can ever turn you out.`,
      },
      { ...Me, text: heirId ? `It was to be ${heirN}\u2019s.` : 'There\u2019s no one left to leave it to.' },
      { ...M, text: roof },
    ]
  }

  let beat = 'come' // come → hall → bargain → choice → done
  let beatTime = 0
  let time = 0
  let fadeIn = 1.2
  let choice = null
  let outcome = ''
  const done = new Set()
  const setBeat = (b) => {
    beat = b
    beatTime = 0
  }

  function beginChoice() {
    setBeat('choice')
    choice = createChoice({
      heading: 'St Pancras',
      prompt: 'The clerk has the deed ready. The mayor is waiting to witness it.',
      options: [
        { id: 'given', label: 'Give the house to the gild, and keep the family in it' },
        { id: 'kept', label: heirId ? `Keep the house whole, for ${heirN}` : 'Keep the house, and leave it as you will' },
      ],
      onChoose: (id) => {
        household.flags.gild = id
        outcome =
          id === 'given'
            ? `${HeadN} sets ${his} seal to the deed, and the mayor witnesses it, as he has witnessed a hundred others this spring. The house in Little Park Street belongs to the gild of St Mary now.\n\n` +
              (heirId
                ? `It will never be ${heirN}\u2019s to sell. It will always be somewhere for them to sleep.`
                : 'It will always be somewhere to sleep, for whoever is left.')
            : `${HeadN} thanks the master and goes home. The house is still whole` +
              (heirId
                ? `, and will be ${heirN}\u2019s.\n\nIf ${HeadN} dies this summer, there will be nobody to stand between ${heirN} and anyone who wants it.`
                : `.\n\nWhat becomes of it now is between ${HeadN} and God.`)
        setBeat('done')
      },
    })
  }

  const inside = () => player.y < (HALL.y1 + 1) * TILE
  const goal = () =>
    beat === 'come'
      ? 'Into St Mary\u2019s Hall'
      : beat === 'hall'
        ? 'The master of the gild is waiting on the dais'
        : ''

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, player.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, player.y - VIEW_H / 2))
  }
  updateCamera()

  return {
    walter: player,
    update(dt) {
      time += dt
      beatTime += dt
      fadeIn = Math.max(0, fadeIn - dt)
      if (beat === 'choice') return choice.update(dt)
      if (beat === 'done') {
        if (beatTime > 0.8 && input.pressed('Enter')) onDone()
        return
      }

      if (beat === 'come' || beat === 'hall') {
        const axis = input.axis()
        moveBody(player, map, axis.x, axis.y, dt)
      } else if (walkToTarget(player, map, dt)) faceTowards(player, master.x, master.y)

      if (beat === 'come' && inside()) setBeat('hall')

      if (beat === 'hall' && !speech.busy()) {
        for (const g of groups) {
          if (done.has(g.key)) continue
          if (Math.hypot(g.who.x - player.x, g.who.y - player.y) > TALK_RANGE) continue
          done.add(g.key)
          faceTowards(g.who, player.x, player.y)
          speech.play(g.lines, { onDone: () => faceTowards(g.who, mayor.x, mayor.y) })
          break
        }
        if (Math.hypot(master.x - player.x, master.y - player.y) < TALK_RANGE + 6) {
          setBeat('bargain')
          player.target = { x: master.x - 4, y: master.y + 22 }
          faceTowards(master, player.x, player.y)
          speech.play(bargainLines(), { onDone: beginChoice })
        }
      }

      // the people waiting to seal their deeds are the dying, and those who nursed them
      for (const p of [agnes, geoffrey, ...queue]) {
        const d = Math.hypot(p.x - player.x, p.y - player.y)
        if (d < 40) addExposure(household, headId, dt * 0.3 * (1 - d / 40))
      }

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      for (const p of everyone) drawPerson(ctx, p, cam)
      drawPerson(ctx, player, cam)
      // the clerk's deed on the high table
      ctx.fillStyle = '#e4dcc6'
      ctx.fillRect(px(26) - 4 - cam.x, px(9) - 6 - cam.y, 10, 7)
      ctx.fillStyle = '#7a2020'
      ctx.fillRect(px(26) + 3 - cam.x, px(9) - 2 - cam.y, 3, 3) // the seal's wax

      // May daylight through the hall windows; no fires lit
      ctx.fillStyle = 'rgba(20,18,14,0.2)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      drawVignette(ctx, 0.5)

      // the mayor is shown, never given words: just who he is, when you are near
      const dm = Math.hypot(mayor.x - player.x, mayor.y - player.y)
      if (inside() && dm < 150) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, (150 - dm) / 50)
        ctx.textAlign = 'center'
        ctx.font = `italic 14px ${FONT.heading}`
        ctx.fillStyle = withAlpha('#000000', 0.6)
        ctx.fillText('Nicholas Michel, mayor', mayor.x - cam.x + 1, mayor.y - cam.y - 15)
        ctx.fillStyle = C('parchment')
        ctx.fillText('Nicholas Michel, mayor', mayor.x - cam.x, mayor.y - cam.y - 16)
        ctx.restore()
      }

      speech.draw(ctx, cam)
      drawHud(ctx, DATE_LINE, inside() ? 'St Mary\u2019s Hall' : 'Bayley Lane', goal())
      drawArrival(
        ctx,
        time,
        'St Mary\u2019s Hall',
        fromFillongley ? `${HeadN} has ridden in from Fillongley.` : 'The hall is full of people sealing deeds.',
      )
      if (beat === 'choice') choice.draw(ctx)
      if (beat === 'done') drawCard(ctx, 'St Pancras', outcome, 'End of the eighth scene \u00b7 Enter to continue')
      drawFade(ctx, fadeIn)
    },
  }
}
