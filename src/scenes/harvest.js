// Scene 9, part two — St Laurence, 10 August 1349. John's farm at Fillongley: the harvest.
//
// Whoever heads the household comes up the lane into John's yard. Whoever of the family is at
// Fillongley is there, with John, his wife Isabel and their two children; anyone who died here
// lies in the churchyard across the hedge. The wheat is ripe and beginning to shed, and the
// only two reapers left want eightpence a day and their food. The king's ordinance says
// twopence, threepence after the first week, and no food. Pay them and break the law, or keep
// the law and watch the corn rot.
//
// Fact: the Ordinance of Labourers, 18 June 1349: reapers 2d a day in the first week of August,
// 3d in the second, no food; those who paid more could be fined. Knighton: that autumn no
// reaper could be had for less than 8d with his food, and many crops rotted in the fields.
// Reasoned: the ordinance cried at Coleshill market. Story: John, Isabel and every word.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { headOfHousehold, placeOf, NAMES, IS_MALE, CHILDREN } from '../core/state.js'
import { generateFillongley, createFillongleyRenderer } from '../world/fillongley.js'
import { moveBody } from '../entities/movement.js'
import { createPerson, faceTowards, drawPerson, walkToTarget } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { createChoice } from '../ui/choice.js'
import { drawHud, drawVignette, drawFade, drawArrival, drawCard } from '../ui/hud.js'

const LOOK = {
  walter: ['coventry-blue', 'hood'], alice: ['alice-green', 'coif'], joan: ['joan-blue', 'coif'],
  thomas: ['russet', 'bare'], margery: ['madder', 'bare'], edith: ['edith-grey', 'coif'],
  hugh: ['hugh-brown', 'bare'], maud: ['maud-red', 'coif'],
}
const TALK_RANGE = 54

const listNames = (ns) => (ns.length > 1 ? ns.slice(0, -1).join(', ') + ' and ' + ns[ns.length - 1] : ns[0])

export function createHarvestScene({ household, onDone }) {
  const level = generateFillongley()
  const { map } = level
  const renderer = createFillongleyRenderer(level)
  const C = (n) => palette.get(n)

  const headId = headOfHousehold(household)
  const HeadN = NAMES[headId]
  const headThere = placeOf(household, headId) === 'fillongley'
  const sister = headId === 'alice'
  const [cl, hd] = LOOK[headId]
  const start = headThere ? { x: level.john.x + 30, y: level.john.y - 10 } : level.start
  const player = createPerson({ ...start, cloak: C(cl), head: hd, speed: 72, angle: Math.PI })

  // who of the household is here, alive; and who is buried here
  const here = Object.keys(household.members).filter(
    (id) => id !== headId && household.members[id].alive && placeOf(household, id) === 'fillongley',
  )
  const buried = Object.keys(household.members).filter(
    (id) => !household.members[id].alive && household.members[id].buriedAt === 'fillongley',
  )
  const fam = here.map((id, k) => {
    const [c, h] = LOOK[id]
    const p = createPerson({ ...level.family[k % level.family.length], cloak: C(c), head: h })
    p.id = id
    p.small = id === 'margery'
    faceTowards(p, player.x, player.y)
    return p
  })
  const john = createPerson({ ...level.john, cloak: C('cloak-green'), head: 'hood' })
  const isabel = createPerson({ ...level.isabel, cloak: C('russet'), head: 'coif' })
  const cousins = level.cousins.map((s, k) => {
    const p = createPerson({ ...s, cloak: C(k ? 'cloak-ochre' : 'woad'), head: 'bare' })
    p.small = true
    return p
  })
  const reapers = level.reapers.map((s, k) => {
    const p = createPerson({ ...s, cloak: C(k ? 'cloak-brown' : 'hugh-brown'), head: 'bare', angle: 0 })
    p.sickle = true
    return p
  })
  const everyone = [john, isabel, ...cousins, ...fam, ...reapers]

  const speech = createSpeech({ household, listener: player, carry: 1.5 })
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }
  const J = { who: john, label: 'John' }
  const Me = { who: player, label: HeadN }

  // ---------- The homecoming ----------
  function reunion() {
    const lines = []
    const firstChild = fam.find((p) => CHILDREN.includes(p.id))
    if (headThere) {
      // the head has been here all along: nothing to break to them, only the wheat
      if (buried.length)
        lines.push({ ...J, text: `I cut the grass on the graves this morning. ${buried.map((id) => NAMES[id]).join(' and ')}.` })
      if (firstChild) lines.push({ who: firstChild, label: NAMES[firstChild.id], text: 'The wheat\u2019s taller than me now.' })
      lines.push({ ...J, text: `It\u2019s ripe, ${HeadN}. It\u2019s shedding already. Come and see.` })
      return lines
    }
    lines.push({ ...J, text: sister ? 'Alice. You came. God be thanked, you came.' : `${HeadN}. You came. God be thanked.` })
    if (firstChild) {
      const call = headId === 'alice' ? 'Mother!' : headId === 'walter' ? 'Father!' : `${HeadN}!`
      lines.push({ who: firstChild, label: NAMES[firstChild.id], text: call })
    }
    for (const id of buried) {
      const him = IS_MALE[id] ? 'him' : 'her'
      lines.push({ ...J, text: `We buried ${NAMES[id]} at the church, over the hedge there. I did what I could for ${him}. I\u2019m sorry.` })
    }
    if (!fam.length && !buried.length)
      lines.push({ ...J, text: 'We\u2019ve kept our gate shut since May. It\u2019s reached Corley and it\u2019s reached us. Isabel\u2019s mother, and the reeve, and half the tenants.' })
    else lines.push({ ...J, text: 'Half of Fillongley is in the churchyard. The reeve, the miller, Isabel\u2019s mother.' })
    lines.push({ ...J, text: 'And the wheat\u2019s ripe. Come and see.' })
    return lines
  }
  // who of the family is here, said plainly on arrival
  const hereLine = fam.length
    ? `Here at John\u2019s: ${listNames(fam.map((p) => NAMES[p.id]))}.`
    : 'None of the family is here.'
  const R1 = { who: reapers[0], label: 'A reaper' }
  const R2 = { who: reapers[1], label: 'Another reaper' }
  const WAGES = [
    { ...R1, text: `Eightpence a day, ${IS_MALE[headId] ? 'master' : 'mistress'}, and our food. That\u2019s what they\u2019re paying at Corley.` },
    { ...J, text: 'The crier read the king\u2019s law at Coleshill market. Twopence the first week of August, threepence after. No food.' },
    { ...R2, text: 'Then let the king come and cut it.' },
    { ...J, text: `There\u2019s nobody else, ${HeadN}. These two are all that\u2019s left between here and Corley.` },
  ]

  let beat = 'arrive' // arrive → reunion → free → wages → choice → done
  let beatTime = 0
  let time = 0
  let fadeIn = 1.2
  let choice = null
  let outcome = ''
  let caption = null
  const shownGraves = new Set()
  const setBeat = (b) => {
    beat = b
    beatTime = 0
  }

  const inYard = () => player.y < (level.yardBottom + 1) * TILE && player.x < 46 * TILE && player.x > 18 * TILE
  const goal = () =>
    ({
      arrive: 'Up the lane to John\u2019s yard',
      free: 'The reapers wait at the west gate',
    })[beat] ?? ''
  const placeName = () =>
    player.x > 46 * TILE && player.y < 30 * TILE ? 'Fillongley churchyard' : inYard() ? 'John\u2019s yard' : 'Fillongley'

  function beginChoice() {
    setBeat('choice')
    choice = createChoice({
      heading: 'St Laurence',
      prompt: `The wheat is ripe and beginning to shed. The reapers wait, and John looks at ${HeadN}, because ${HeadN} has the money.`,
      options: [
        { id: 'paid', label: 'Pay them eightpence and their food' },
        { id: 'kept', label: 'Keep the king\u2019s law: threepence, and no food' },
      ],
      onChoose: (id) => {
        household.flags.wages = id
        outcome =
          id === 'paid'
            ? `They start that afternoon. By St Bartholomew the wheat is in John\u2019s barn, and the reapers have gone on to the next farm with ${HeadN}\u2019s silver in their purses.\n\nIt is against the king\u2019s law, and everyone in Fillongley knows it. Nobody will tell the justices. Probably.`
            : `The reapers shrug and walk off down the lane towards Corley, where the pay is better. John and ${HeadN} and anyone who can hold a sickle cut what they can.\n\nBy Michaelmas the rest of the wheat lies flat and black in the field. There will be little bread at Fillongley this winter.`
        setBeat('done')
      },
    })
  }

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
      if (caption) caption.t += dt
      if (beat === 'choice') return choice.update(dt)
      if (beat === 'done') {
        if (beatTime > 0.8 && input.pressed('Enter')) onDone()
        return
      }

      if (beat === 'arrive' || beat === 'free') {
        const axis = input.axis()
        moveBody(player, map, axis.x, axis.y, dt)
      } else if (walkToTarget(player, map, dt)) faceTowards(player, beat === 'wages' ? reapers[0].x : john.x, beat === 'wages' ? reapers[0].y : john.y)

      if (beat === 'arrive' && (inYard() || headThere)) {
        setBeat('reunion')
        player.target = { x: john.x + 22, y: john.y - 6 }
        for (const p of [john, isabel, ...fam, ...cousins]) faceTowards(p, player.x, player.y)
        speech.play(reunion(), { onDone: () => setBeat('free') })
      }

      // graves at Fillongley church, for those who died here
      if (beat === 'free') {
        for (const [k, id] of buried.entries()) {
          const gr = level.graves[k]
          if (!gr || shownGraves.has(id)) continue
          if (Math.hypot(player.x - (gr.tx * TILE + 16), player.y - (gr.ty * TILE + 8)) < 30) {
            shownGraves.add(id)
            caption = { text: `${NAMES[id]} lies here. ${household.members[id].died ? 'Buried ' + household.members[id].died.replace(' 1349', '') + '.' : ''}`, t: 0 }
          }
        }
        if (Math.hypot(player.x - level.gate.x, player.y - level.gate.y) < 60) {
          setBeat('wages')
          player.target = { x: level.gate.x + 40, y: level.gate.y + 4 }
          john.target = { x: level.gate.x + 48, y: level.gate.y + 30 }
          speech.play(WAGES, { onDone: beginChoice })
        }
      }
      if (john.target) walkToTarget(john, map, dt)
      if (beat === 'wages') for (const r of reapers) faceTowards(r, player.x, player.y)

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      for (const p of everyone) {
        if (p.small) {
          ctx.save()
          ctx.translate(p.x - cam.x, p.y - cam.y)
          ctx.scale(0.75, 0.75)
          drawPerson(ctx, { ...p, x: 0, y: 0 }, { x: 0, y: 0, viewW: 1e6, viewH: 1e6 })
          ctx.restore()
        } else drawPerson(ctx, p, cam)
        if (p.sickle) {
          ctx.strokeStyle = '#b8b8b0'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(p.x - cam.x - 8, p.y - cam.y, 4, -Math.PI / 2, Math.PI / 2)
          ctx.stroke()
        }
      }
      drawPerson(ctx, player, cam)

      // a hot August afternoon
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = 'rgba(40,28,6,0.12)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      ctx.restore()
      drawVignette(ctx, 0.4)

      speech.draw(ctx, cam)
      drawHud(ctx, 'St Laurence, 1349', placeName(), goal())
      if (caption && caption.t < 6) drawCaption(ctx, caption.text, caption.t)
      drawArrival(ctx, time, 'Fillongley', hereLine)
      drawNames(ctx)
      if (beat === 'choice') choice.draw(ctx)
      if (beat === 'done') drawCard(ctx, 'Harvest', outcome, 'End of the ninth scene \u00b7 Enter to continue')
      drawFade(ctx, fadeIn)
    },
  }

  // names over the household, John's family and the reapers when you are near them
  function drawNames(ctx) {
    const tags = [
      ...fam.map((p) => [p, NAMES[p.id]]),
      [john, 'John'], [isabel, 'Isabel'],
      ...reapers.map((p) => [p, 'A reaper']),
    ]
    ctx.save()
    ctx.textAlign = 'center'
    ctx.font = `italic 13px ${FONT.heading}`
    for (const [p, name] of tags) {
      const d = Math.hypot(p.x - player.x, p.y - player.y)
      if (d > 110 || speech.busy()) continue
      ctx.globalAlpha = Math.min(1, (110 - d) / 40)
      ctx.fillStyle = withAlpha('#000000', 0.6)
      ctx.fillText(name, p.x - cam.x + 1, p.y - cam.y - 13)
      ctx.fillStyle = C('parchment')
      ctx.fillText(name, p.x - cam.x, p.y - cam.y - 14)
    }
    ctx.restore()
  }

  function drawCaption(ctx, text, t) {
    const a = Math.min(1, t / 0.6, (6 - t) / 0.6)
    if (a <= 0) return
    ctx.save()
    ctx.globalAlpha = a
    ctx.textAlign = 'center'
    ctx.font = `italic 22px ${FONT.heading}`
    ctx.fillStyle = withAlpha('#000000', 0.7)
    ctx.fillText(text, VIEW_W / 2 + 2, VIEW_H - 58)
    ctx.fillStyle = C('parchment')
    ctx.fillText(text, VIEW_W / 2, VIEW_H - 60)
    ctx.restore()
  }
}
