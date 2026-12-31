// Scene 7 — St Mark's Day to St Vitalis, 25–28 April 1349. The sickness in the house.
//
// Before dawn someone in the house falls ill. Who it is depends on hidden exposure and chance;
// whether they live is chance alone (state.js). If it is Walter, you play Alice.
//
//   Day 1  To the chamber. The sick one in the great bed; the household has its say.
//          Nurse them here with everyone together, or send the others to Fillongley.
//   Day 2  Water from the well in the yard, for the fever.
//   Day 3  The priest at the street door: confession, anointing, the Host.
//   Night  The watch by the bed until dawn. Then the answer.
//
// Fact: the swellings, fever, and (in some) coughing blood; untreated, about one in three
// lived through the swellings and nobody through the lungs (WHO's modern figures); priests
// heard confession, anointed and gave the viaticum to the dying; burial under the gild pall.
// Reasoned: a swelling that broke was taken as a sign of recovery; nursing in the household,
// and sending the healthy away, as people with somewhere to go did. Story: every word.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { createRandom } from '../core/random.js'
import { addExposure, rollSickness, markDead, markRecovered, carryRisk, placeOf, NAMES, IS_MALE, CHILDREN } from '../core/state.js'
import { generateHome, createHomeRenderer, HOUSE } from '../world/home.js'
import { moveBody } from '../entities/movement.js'
import { createPerson, walkToTarget, faceTowards, drawPerson } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { createChoice } from '../ui/choice.js'
import { drawHud, drawVignette, drawFade, drawCard } from '../ui/hud.js'

const P = (t) => t * TILE
const BEDSIDE = { x: P(18) + 2, y: P(17) + 8 }
const PILLOW = { x: P(15) + 8, y: P(16) + 11 } // the bolster is at the head of the bed, to the north
const WELL = { x: P(19) + 8, y: P(30) + 8 }
const STREET_DOOR = { x: P(39), y: P(8) + 4 }
const DAYS = {
  1: { title: 'St Mark\u2019s Day', date: 'St Mark\u2019s Day, 1349' },
  2: { title: 'The second day', date: '26 April 1349' },
  3: { title: 'The third day', date: '27 April 1349' },
  4: { title: 'The third night', date: 'The night before St Vitalis, 1349' },
}
// where each of the household waits in the hall
const HALL = {
  walter: [30, 12], alice: [41, 21.3], joan: [43.4, 21.3], edith: [32.7, 16.2],
  margery: [37, 17], thomas: [30, 22.2], hugh: [26, 12.6], maud: [36, 12.8],
}
const LOOK = {
  walter: ['coventry-blue', 'hood'], alice: ['alice-green', 'coif'], joan: ['joan-blue', 'coif'],
  thomas: ['russet', 'bare'], margery: ['madder', 'bare'], edith: ['edith-grey', 'coif'],
  hugh: ['hugh-brown', 'bare'], maud: ['maud-red', 'coif'],
}

export function createSicknessScene({ household, onDone, force = {} }) {
  const level = generateHome()
  const { map } = level
  const renderer = createHomeRenderer(level)
  const C = (n) => palette.get(n)
  const rng = createRandom(force.seed ?? (Date.now() >>> 0))

  // ---------- Who is in the house, and who falls ill ----------
  const away = household.flags.children === 'fillongley'
  const present = Object.keys(household.members).filter(
    (id) => household.members[id].alive && placeOf(household, id) === 'coventry',
  )
  const roll = rollSickness(household, rng, present)
  if (force.sick && present.includes(force.sick)) roll.id = force.sick
  if (force.fate === 'live') Object.assign(roll, { lives: true, lungs: false })
  if (force.fate === 'die') roll.lives = false
  if (force.fate === 'lungs') Object.assign(roll, { lives: false, lungs: true })
  const sickId = roll.id
  household.flags.sick = sickId
  const playerId = sickId === 'walter' ? 'alice' : 'walter'
  const Name = NAMES[sickId]
  const PlayerName = NAMES[playerId]
  const he = IS_MALE[sickId] ? 'he' : 'she'
  const him = IS_MALE[sickId] ? 'him' : 'her'
  const his = IS_MALE[sickId] ? 'his' : 'her'
  const He = he[0].toUpperCase() + he.slice(1)

  const people = {}
  for (const id of present) {
    if (id === sickId) continue
    const [tx, ty] = HALL[id]
    const [cloak, head] = LOOK[id]
    const p = createPerson({ x: P(tx), y: P(ty), cloak: C(cloak), head, speed: id === playerId ? 72 : 50 })
    p.small = id === 'margery'
    faceTowards(p, P(23), P(19))
    people[id] = p
  }
  const player = people[playerId]
  if (playerId === 'walter') Object.assign(player, { x: P(29), y: P(11) })
  const others = Object.keys(people).filter((id) => id !== playerId)
  const helperId = ['edith', 'maud', 'joan', 'alice', 'hugh'].find((id) => others.includes(id))
  const priest = createPerson({ x: P(38.5), y: P(3), cloak: '#1e1a16', head: 'bare', speed: 46 })
  priest.hidden = true
  const sickLook = LOOK[sickId]
  const sickBody = { id: sickId, who: { x: PILLOW.x, y: PILLOW.y } } // speech anchors on the pillow

  const speech = createSpeech({ household, listener: player, carry: 2 })
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  // ---------- What is said ----------
  const S = (text) => ({ who: sickBody.who, label: Name, text })
  const SAY = {
    walter: ['Alice. The cloth for Roger. Has it come back from the fuller?', 'Keep the children out. Don\u2019t let them in here.'],
    alice: [
      away ? 'Walter? Send to John. Tell him to keep them there.' : 'Walter? Is Margery fed? Somebody must feed Margery.',
      'It\u2019s so hot. Open the shutter.',
    ],
    joan: ['I can do the accounts tomorrow, Father. I can.', 'It hurts, under my arm. Don\u2019t tell Mother.'],
    thomas: ['Can I ride the grey to Fillongley again?', 'I\u2019m cold. Why is it so cold?'],
    margery: ['Where\u2019s Maud? I want Maud.', 'Is it morning? It\u2019s dark.'],
    edith: ['I saw the famine, Walter. I buried your father\u2019s brothers. This is worse.', 'Let me die in my own bed. Promise me that.'],
    hugh: ['I\u2019ll be up tomorrow, master. I will.', 'Tell Cecily in Spon Street\u2026 tell her\u2026'],
    maud: ['Mam? Mam, is that you?', 'I washed her, master. I washed her myself.'],
  }[sickId]
  const pain = roll.lungs
    ? 'I can\u2019t get my breath.'
    : CHILDREN.includes(sickId) && sickId !== 'joan'
      ? 'It hurts here.'
      : 'It came up in the night. Here, under my arm.'
  const voice = (id) => ({ who: people[id], label: NAMES[id] })
  const advisorA = ['alice', 'edith', 'hugh', 'joan'].find((id) => others.includes(id))
  const advisorB = ['edith', 'maud', 'hugh'].find((id) => others.includes(id) && id !== advisorA)
  const DAY1 = [
    S(SAY[0]),
    S(pain),
    ...(advisorA
      ? [
          playerId === 'alice'
            ? { ...voice(advisorA), text: 'Send the others out to John\u2019s, Alice. If they stay in this house, they\u2019ll take it too.' }
            : { ...voice(advisorA), text: 'If the rest of us stay in this house, we\u2019ll take it too. Fillongley, Walter. Today.' },
        ]
      : []),
    ...(advisorB ? [{ ...voice(advisorB), text: 'I\u2019ll not leave a sick soul to die alone. Not in this house.' }] : []),
  ]

  // ---------- State ----------
  let day = 1
  let phase = 'go' // go → talk → choice → decided | go → (task) → … → watch → dawn → done
  let phaseTime = 0
  let time = 0
  let fade = 1.2 // fading in
  let fadeTo = null // a function to run once faded out
  let fadeOut = 0
  let carrying = false
  let choice = null
  let card = null // { heading, text, footer, then }
  let caption = null // { text, t }
  let mode = null // 'nurse' | 'move'
  let candle = 1 // the night candle, burning down
  const setPhase = (p) => {
    phase = p
    phaseTime = 0
  }
  const show = (text) => {
    caption = { text, t: 0 }
  }
  // things to happen after a pause, in game time (so ?speed and the pause both hold)
  const timers = []
  const later = (sec, fn) => timers.push({ at: time + sec, fn })
  const goTo = (fn) => {
    fadeOut = 0.001
    fadeTo = fn
  }

  const goal = () => {
    if (phase !== 'go' && phase !== 'task') return ''
    if (day === 1) return `To the chamber, where ${Name} lies`
    if (day === 2) return carrying ? `Back to ${Name} with the water` : 'Water from the well in the yard, for the fever'
    if (day === 3) return phase === 'go' ? 'The priest is at the street door' : `Sit with ${Name} through the night`
    if (day === 4) return 'Sit by the bed'
    return ''
  }
  const place = () => {
    if (player.y > P(HOUSE.y1 + 1)) return 'The yard'
    if (player.x < P(23) && player.y > P(14)) return 'The chamber'
    if (player.x < P(23)) return 'The shop'
    return 'The hall'
  }

  const atBed = () => Math.hypot(player.x - BEDSIDE.x, player.y - BEDSIDE.y) < 30

  function nextDay() {
    day++
    phaseTime = 0
    // each day under one roof with the sick brings the others nearer to it
    if (mode === 'nurse') {
      for (const id of others) addExposure(household, id, id === helperId ? 2 : 0.8)
      if (helperId && people[helperId]) Object.assign(people[helperId], { x: P(19.5), y: P(21) })
    }
    addExposure(household, playerId, 1)
    carrying = false
    card = { heading: DAYS[day].title, text: '', footer: '', banner: true, t: 0 }
    if (day === 2) {
      Object.assign(player, { x: P(19), y: P(19) })
      setPhase('task')
    } else if (day === 3) {
      Object.assign(player, { x: P(20), y: P(20) })
      priest.hidden = false
      Object.assign(priest, { x: P(38.5), y: P(4) })
      priest.route = []
      setPhase('go')
    } else if (day === 4) {
      Object.assign(player, { x: P(24.5), y: P(19) })
      setPhase('task')
    }
  }

  function beginChoice() {
    setPhase('choice')
    const leaving = others.map((id) => NAMES[id])
    const list =
      leaving.length > 1 ? leaving.slice(0, -1).join(', ') + ' and ' + leaving[leaving.length - 1] : leaving[0] ?? 'Nobody'
    choice = createChoice({
      heading: DAYS[1].title,
      prompt: `${Name} is burning with fever in the great bed. The household waits in the hall to be told.`,
      options: [
        { id: 'nurse', label: `Keep the household together, and nurse ${him} here` },
        { id: 'move', label: `Send the others to Fillongley. Stay and nurse ${him} yourself` },
      ],
      onChoose: (id) => {
        mode = id
        household.flags.sickbed = id
        let text
        if (id === 'nurse') {
          text = `Nobody leaves. ${helperId ? NAMES[helperId] + ' sits' : PlayerName + ' sits'} with ${Name} by day, and ${PlayerName} by night. The others keep to the hall, and pray, and listen.`
        } else {
          text = `By noon the cart is loaded. ${list} go out by Bishop\u2019s Bar on the Fillongley road, and ${PlayerName} stands in the street until they are out of sight.\n\nThe house is very quiet.`
          // they carry what they have been near to whoever is already at John's
          household.flags.fillongley = [...(household.flags.fillongley ?? []), ...others]
          carryRisk(household, others)
          if (others.some((o) => CHILDREN.includes(o))) household.flags.children = 'fillongley'
          for (const o of others) people[o].hidden = true
        }
        setPhase('decided')
        card = { heading: DAYS[1].title, text, footer: 'Enter to go on', then: () => goTo(nextDay) }
      },
    })
  }

  function outcome() {
    const sexton = `They bury ${him} the next morning in the north churchyard of St Michael\u2019s, under the gild\u2019s pall. The sexton had a grave ready. He has learnt to keep one ready.`
    if (roll.lives) {
      household.flags.recovered = sickId
      markRecovered(household, sickId)
      return {
        heading: 'Dawn',
        text: `Towards dawn the swelling breaks, and the fever goes with it. ${Name} asks for water, drinks it, and sleeps until noon.\n\n${He} will live. Nobody in the house can say why, and nobody tries.`,
      }
    }
    markDead(household, sickId, '28 April 1349')
    let text = `${Name} dies a little before dawn, with ${PlayerName} holding ${his} hand.\n\n${sexton}`
    if (sickId === 'walter')
      text = `Walter dies a little before dawn, with Alice holding his hand.\n\n${sexton}\n\nAlice comes home to a house that is hers to keep now, and a family to keep in it.`
    if (sickId === 'edith') text += '\n\nShe died in her own bed, in Coventry, as she wanted.'
    return { heading: 'St Vitalis', text }
  }

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, player.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, player.y - VIEW_H / 2))
  }
  updateCamera()

  return {
    walter: player,
    roll,
    update(dt) {
      time += dt
      phaseTime += dt
      for (let k = timers.length - 1; k >= 0; k--)
        if (time >= timers[k].at) timers.splice(k, 1)[0].fn()
      fade = Math.max(0, fade - dt)
      if (caption) caption.t += dt
      if (fadeOut > 0) {
        fadeOut += dt
        if (fadeOut > 1) {
          fadeOut = 0
          fade = 1
          const fn = fadeTo
          fadeTo = null
          fn?.()
        }
        return
      }
      if (phase === 'choice') return choice.update(dt)
      if (card && !card.banner) {
        if (phaseTime > 0.6 && input.pressed('Enter')) {
          const then = card.then
          card = null
          then?.()
        }
        return
      }
      if (card?.banner) {
        card.t += dt
        if (card.t > 2.6) card = null
      }

      const free = phase === 'go' || phase === 'task'
      if (free) {
        const axis = input.axis()
        moveBody(player, map, axis.x, axis.y, dt)
      } else if (walkToTarget(player, map, dt)) faceTowards(player, PILLOW.x, PILLOW.y)

      // ---------- Day 1: to the bedside ----------
      if (day === 1 && phase === 'go' && atBed()) {
        setPhase('talk')
        player.target = { ...BEDSIDE }
        speech.play(DAY1, { onDone: beginChoice })
      }
      if (day === 1 && phase === 'talk') for (const id of others) faceTowards(people[id], player.x, player.y)

      // ---------- Day 2: water from the well ----------
      if (day === 2 && phase === 'task') {
        if (!carrying && Math.hypot(player.x - WELL.x, player.y - WELL.y) < 30) {
          carrying = true
          show('You draw a bucket of cold water from the well.')
        }
        if (carrying && atBed()) {
          setPhase('talk')
          player.target = { ...BEDSIDE }
          if (roll.lungs) show(`${Name} coughs, and there is blood on the cloth.`)
          else show(`You bathe ${his} face and wrists. The swelling is the size of an egg.`)
          speech.play([S(SAY[1])], { onDone: () => later(1.8, () => goTo(nextDay)) })
        }
      }

      // ---------- Day 3: the priest ----------
      if (day === 3) {
        if (phase === 'go' && Math.hypot(player.x - STREET_DOOR.x, player.y - STREET_DOOR.y) < 44) {
          setPhase('priest')
          priest.route = [[38.5, 10], [30, 15], [25, 19], [21.5, 19], [18.6, 18.6]]
          player.target = { x: P(26), y: P(18) }
          speech.play([
            {
              who: priest,
              label: 'The priest',
              text: `${playerId === 'alice' ? 'Mistress' : 'Master Walter'}. I came as soon as I could. I have been to eleven houses since Matins.`,
            },
          ])
        }
        if (phase === 'priest') {
          if (!priest.target && priest.route.length) {
            const [tx, ty] = priest.route.shift()
            priest.target = { x: P(tx), y: P(ty) }
          }
          walkToTarget(priest, map, dt)
          if (!priest.target && !priest.route.length && !priest.done) {
            priest.done = true
            faceTowards(priest, PILLOW.x, PILLOW.y)
            show(`The priest hears ${Name}\u2019s confession, anoints ${him}, and gives ${him} the Host.`)
            later(7, () => {
              speech.play(
                [
                  { who: priest, label: 'The priest', loud: 2, text: 'Keep a candle lit tonight. God keep this house.' },
                ],
                {
                  onDone: () => {
                    priest.route = [[25, 19], [30, 15], [38.5, 10], [38.5, 3]]
                    priest.leaving = true
                    setPhase('task')
                  },
                },
              )
            })
          }
        }
        if (phase === 'task') {
          if (priest.leaving) {
            if (!priest.target && priest.route.length) {
              const [tx, ty] = priest.route.shift()
              priest.target = { x: P(tx), y: P(ty) }
            }
            walkToTarget(priest, map, dt)
            if (!priest.target && !priest.route.length) priest.hidden = true
          }
          if (atBed()) {
            setPhase('wait')
            goTo(nextDay)
          }
        }
      }

      // ---------- The night watch ----------
      if (day === 4) {
        if (phase === 'task' && atBed()) {
          setPhase('watch')
          player.target = { ...BEDSIDE }
        }
        if (phase === 'watch') {
          candle = Math.max(0.25, 1 - phaseTime / 22)
          const beats = [
            [1, 'Compline. The bell at St Michael\u2019s, and then no more bells.'],
            [6, roll.lungs ? 'The breathing is wet and quick.' : `${Name} talks in ${his} sleep, to people who are not there.`],
            [11, 'Midnight. The candle is half gone.'],
            [16, 'The small hours. The street is silent.'],
            [21, roll.lives ? 'Towards dawn, the fever breaks into sweat.' : 'A little before dawn, the breathing stops.'],
          ]
          for (const [t, text] of beats) if (phaseTime >= t && phaseTime - dt < t) show(text)
          if (phaseTime > 26) {
            setPhase('dawn')
            const o = outcome()
            card = { heading: o.heading, text: o.text, footer: 'End of the seventh scene \u00b7 Enter to continue', then: onDone }
          }
        }
      }

      // close to the sickbed: the nurse is nearest of all
      const d = Math.hypot(player.x - BEDSIDE.x, player.y - BEDSIDE.y)
      if (d < 60) addExposure(household, playerId, dt * 0.08 * (1 - d / 60))

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      drawSickBed(ctx)
      for (const id of Object.keys(people)) {
        const p = people[id]
        if (p === player) continue
        drawScaled(ctx, p)
      }
      drawPerson(ctx, priest, cam)
      drawPerson(ctx, player, cam)
      if (carrying) {
        ctx.fillStyle = C('timber')
        ctx.fillRect(player.x - cam.x + 5, player.y - cam.y + 3, 5, 5) // the bucket
        ctx.fillStyle = '#6a8aa0'
        ctx.fillRect(player.x - cam.x + 6, player.y - cam.y + 4, 3, 3)
      }

      // light: daylight through the shutters, or one candle at night
      const night = day === 4
      const hx = HOUSE.x0 * TILE - cam.x
      const hy = HOUSE.y0 * TILE - cam.y
      const hw = (HOUSE.x1 - HOUSE.x0 + 1) * TILE
      const hh = (HOUSE.y1 - HOUSE.y0 + 1) * TILE
      ctx.fillStyle = night ? 'rgba(6,8,12,0.72)' : 'rgba(14,16,20,0.22)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      if (!night) {
        ctx.fillStyle = 'rgba(6,5,4,0.12)'
        ctx.fillRect(hx, hy, hw, hh)
      }
      renderer.drawFire(ctx, cam, time)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      if (night) {
        // the candle on the chest by the bed
        const cx = P(17) + 10 - cam.x
        const cy = P(19) + 4 - cam.y
        const r = (60 + 50 * candle) + 4 * Math.sin(time * 9)
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        g.addColorStop(0, withAlpha(C('rushlight'), 0.5 * candle + 0.15))
        g.addColorStop(1, withAlpha(C('rushlight'), 0))
        ctx.fillStyle = g
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
      } else {
        const fx = level.hearth.x - cam.x
        const fy = level.hearth.y - cam.y
        const r = 200
        const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, r)
        g.addColorStop(0, withAlpha(C('rushlight'), 0.22))
        g.addColorStop(1, withAlpha(C('rushlight'), 0))
        ctx.fillStyle = g
        ctx.fillRect(fx - r, fy - r, r * 2, r * 2)
      }
      ctx.restore()
      if (night) {
        ctx.fillStyle = '#ffd890'
        ctx.fillRect(P(17) + 9 - cam.x, P(19) + 1 - cam.y, 2, 4)
      }
      drawVignette(ctx, night ? 0.75 : 0.55)

      speech.draw(ctx, cam)
      drawHud(ctx, DAYS[day].date, `Little Park Street \u00b7 ${place()}`, goal())
      if (caption && caption.t < 6.5) drawCaption(ctx, caption.text, caption.t)
      if (phase === 'choice') choice.draw(ctx)
      if (card?.banner) drawBanner(ctx, card.heading, card.t)
      else if (card) drawCard(ctx, card.heading, card.text, card.footer)
      if (day === 1 && phase === 'go' && time < 7) drawHint(ctx, `${playerId === 'alice' ? 'You are Alice. ' : ''}Someone is ill in the chamber`, time)
      drawFade(ctx, Math.max(fade, fadeOut))
    },
  }

  function drawScaled(ctx, p) {
    if (!p.small) return drawPerson(ctx, p, cam)
    if (p.hidden) return
    ctx.save()
    ctx.translate(p.x - cam.x, p.y - cam.y)
    ctx.scale(0.75, 0.75)
    drawPerson(ctx, { ...p, x: 0, y: 0 }, { x: 0, y: 0, viewW: 1e6, viewH: 1e6 })
    ctx.restore()
  }

  // the sick one in the great bed: head on the bolster, the coverlet drawn up
  function drawSickBed(ctx) {
    const x = PILLOW.x - cam.x
    const y = PILLOW.y - cam.y
    const small = CHILDREN.includes(sickId) && sickId !== 'joan'
    const len = small ? 20 : 29
    const dead = phase === 'dawn' && !roll.lives
    ctx.fillStyle = withAlpha('#000000', 0.25)
    ctx.fillRect(x - 7, y + 4, 16, len)
    ctx.fillStyle = C(sickLook[0])
    ctx.fillRect(x - 8, y + 3, 16, len) // the coverlet drawn up over them
    ctx.fillStyle = withAlpha('#000000', 0.2)
    ctx.fillRect(x, y + 3, 8, len)
    ctx.fillStyle = withAlpha('#ffffff', 0.18)
    ctx.fillRect(x - 8, y + 3, 16, 3) // the turned-down sheet
    const breathe = dead ? 0 : Math.sin(time * (roll.lungs ? 5 : 2.4))
    ctx.fillStyle = sickLook[1] === 'coif' ? C('coif') : C('skin')
    ctx.beginPath()
    ctx.arc(x, y, 3.8 + breathe * 0.25, 0, Math.PI * 2)
    ctx.fill()
    if (dead) {
      ctx.fillStyle = '#d8d0bc' // the sheet drawn over the face
      ctx.fillRect(x - 9, y - 5, 18, len + 8)
    }
  }

  function drawCaption(ctx, text, t) {
    const a = Math.min(1, t / 0.6, (6.5 - t) / 0.6)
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

  function drawBanner(ctx, heading, t) {
    const a = Math.min(1, t / 0.5, (2.6 - t) / 0.5)
    if (a <= 0) return
    ctx.save()
    ctx.globalAlpha = a
    ctx.textAlign = 'center'
    ctx.font = `54px ${FONT.title}`
    ctx.fillStyle = withAlpha('#000000', 0.6)
    ctx.fillText(heading, VIEW_W / 2 + 3, VIEW_H / 2 - 37)
    ctx.fillStyle = C('parchment')
    ctx.fillText(heading, VIEW_W / 2, VIEW_H / 2 - 40)
    ctx.restore()
  }

  function drawHint(ctx, text, t) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, (7 - t) / 1.5)
    ctx.textAlign = 'center'
    ctx.font = `italic 17px ${FONT.heading}`
    ctx.fillStyle = C('parchment')
    ctx.fillText(text, VIEW_W / 2, VIEW_H - 24)
    ctx.restore()
  }
}
