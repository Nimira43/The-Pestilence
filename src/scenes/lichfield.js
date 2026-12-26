// Scene 5, part two — Candlemas, 2 February 1349. Lichfield.
//
// From the inn by the market, up Dam Street over Minster Pool, through the close gate and in at
// the west door. In the dim nave the town waits with unlit candles; Henry Bonde is near the
// front; by the north aisle a clerk come up from Wells is telling a vicar of the cathedral what
// the Bishop of Bath and Wells has written. Then the candles are blessed and lit, one from
// another, from the screen back to the door. After Mass, at the west front, Henry makes his
// offer.
//
// Fact: Candlemas (the Purification, 2 February), when candles were blessed, lit and carried,
// and the choir sang "Lumen ad revelationem gentium"; in January 1349 Ralph of Shrewsbury,
// Bishop of Bath and Wells, wrote that priests could not be had for love or money and that the
// dying, lacking a priest, might confess to a layman, or even to a woman. A mark is 13s 4d, so
// twelve marks is 160 shillings. Reasoned: such news reaching Lichfield by Candlemas, through
// the chapter; a Lichfield wool-buyer selling on through Boston to Flanders. Story: Henry Bonde,
// the clerk, the vicar, the pilgrim, and every word spoken.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { addExposure } from '../core/state.js'
import { generateLichfield, createLichfieldRenderer, NAVE } from '../world/lichfield.js'
import { moveBody, follow, recordTrail } from '../entities/movement.js'
import { createPerson, walkToTarget, faceTowards, drawPerson } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { createChoice } from '../ui/choice.js'
import { drawHud, drawVignette, drawFade, drawArrival, drawCard, drawMurmur } from '../ui/hud.js'

const DATE_LINE = 'Candlemas, 1349'
const TALK_RANGE = 52
const NEWS_RANGE = 180 // the clerk's talk starts when Walter is this near: how much he hears is up to him
const LIGHT_SPEED = 70 // pixels a second: how fast the flame passes from candle to candle

export function createLichfieldScene({ household, onDone }) {
  const level = generateLichfield()
  const { map, spots } = level
  const renderer = createLichfieldRenderer(level)
  const C = (n) => palette.get(n)
  const px = (t) => t * TILE + 8

  const walter = createPerson({ ...spots.walter, cloak: C('coventry-blue'), speed: 70, angle: -Math.PI / 2 })
  const hugh = createPerson({ ...spots.hugh, cloak: C('hugh-brown'), head: 'bare', speed: 70, angle: -Math.PI / 2 })
  const henry = createPerson({ ...spots.henry, cloak: C('madder'), speed: 55, angle: 0 })
  const pilgrim = createPerson({ ...spots.pilgrim, cloak: C('cloak-grey'), head: 'coif', angle: -Math.PI / 2 })
  const vicar = createPerson({ ...spots.vicar, cloak: '#1e1a16', head: 'bare', angle: 0 })
  const clerk = createPerson({ ...spots.clerk, cloak: C('cloak-ochre'), angle: Math.PI })
  const priest = createPerson({ ...spots.priest, cloak: C('coif'), head: 'bare', angle: Math.PI })
  const choir = spots.choir.map(([tx, ty]) =>
    createPerson({ x: tx * TILE, y: ty * TILE, cloak: C('coif'), head: 'bare', angle: ty < 12 ? Math.PI / 2 : -Math.PI / 2 }),
  )
  const cloaks = ['cloak-brown', 'cloak-green', 'cloak-grey', 'cloak-ochre', 'russet', 'woad', 'madder', 'hugh-brown']
  const town = level.congregation.map(([tx, ty, head], k) =>
    createPerson({ x: tx * TILE, y: ty * TILE, cloak: C(cloaks[k % cloaks.length]), head: head ?? 'hood', angle: 0 }),
  )
  // townsfolk still walking up from the market
  const walkers = level.walkers.map((route, k) => {
    const p = createPerson({
      x: px(route[0][0]), y: px(route[0][1]), cloak: C(cloaks[(k * 3 + 1) % cloaks.length]),
      head: k % 2 ? 'coif' : 'hood', speed: 34 + k * 4,
    })
    p.route = route.slice(1)
    return p
  })
  const nave = [...town, henry, pilgrim, vicar, clerk, ...walkers]
  const holders = [...nave, walter, hugh] // everyone who will carry a candle
  for (const p of holders) p.lightAt = Infinity

  const speech = createSpeech({ household, listener: walter })
  const trail = []
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  const W = { who: walter, label: 'Walter' }
  const Hn = { who: henry, label: 'Henry Bonde' }
  const Hh = { who: hugh, label: 'Hugh' }
  const groups = [
    {
      key: 'henry',
      who: henry,
      lines: [
        { ...Hn, text: 'Master Walter! In Lichfield at Candlemas? You\u2019ve ridden far in the frost.' },
        { ...W, text: 'To see you, Henry.' },
        { ...Hn, text: 'After Mass, then. Not in God\u2019s house.' },
      ],
    },
    {
      key: 'pilgrim',
      who: pilgrim,
      lines: [
        {
          who: pilgrim,
          label: 'A woman from Stafford',
          text: 'I\u2019ve walked from Stafford to St Chad, for my boy. He\u2019s no worse, God be thanked.',
        },
      ],
    },
  ]
  const V = { who: vicar, label: 'A vicar of the cathedral' }
  const K = { who: clerk, label: 'A clerk from Wells' }
  const NEWS = [
    { ...V, text: 'Is it true, what they read out in the chapter?' },
    { ...K, key: 'wellsLetter', text: 'Every word. I brought my master\u2019s letters north myself.' },
    { ...K, key: 'priestsDead', text: 'In Somerset the parishes are burying their priests. They can\u2019t be had for love or money.' },
    {
      ...K,
      key: 'bathWells',
      text: 'So the bishop has written: the dying may confess to any layman. Or, if no man is there, even to a woman.',
    },
    { ...V, text: 'God keep it in the south.' },
  ]

  let beat = 'town' // town → gather → candles → after → leave → debt → choice → done
  let beatTime = 0
  let time = 0
  let fadeIn = 1.2
  let choice = null
  let outcome = ''
  let newsPlayed = false
  let doneTime = 0
  const done = new Set()
  const setBeat = (b) => {
    beat = b
    beatTime = 0
  }

  const inNave = (p) => p.x > NAVE.x0 * TILE && p.x < 38 * TILE && p.y > 3 * TILE && p.y < 21 * TILE
  const inClose = (p) => p.y < 24 * TILE
  const placeName = () =>
    inNave(walter)
      ? 'Lichfield Cathedral'
      : inClose(walter)
        ? 'The close'
        : walter.y < 32 * TILE
          ? 'Dam Street, by Minster Pool'
          : 'The market place'
  const goal = () =>
    ({
      town: 'Up to the cathedral, for Candlemas',
      gather: 'Before Mass: find Henry Bonde, then to the front',
      leave: 'Out by the west door',
    })[beat] ?? (beat === 'candles' || beat === 'after' ? 'Candlemas' : '')

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  function beginCandles() {
    setBeat('candles')
    for (const p of [...town, henry, pilgrim, walter, hugh]) faceTowards(p, level.altar.x, level.altar.y)
    // the flame passes back from the screen, candle to candle, to the door
    const src = { x: px(38), y: px(12) }
    for (const p of holders) p.lightAt = 2.5 + Math.hypot(p.x - src.x, p.y - src.y) / LIGHT_SPEED
    speech.play([
      { who: priest, label: 'The vicars sing', loud: 6, hold: 4.5, text: 'Lumen ad revelationem gentium, et gloriam plebis tuae Israel.' },
    ])
  }

  function beginDebt() {
    setBeat('debt')
    walter.target = { ...spots.walterDebt }
    hugh.target = { x: spots.walterDebt.x + 6, y: spots.walterDebt.y + 18 }
    henry.target = { ...spots.henryOut }
    const heardNews = household.heard.has('bathWells') || household.heard.has('priestsDead')
    speech.play(
      [
        { ...Hn, text: 'Twenty marks for the Whitsun fleeces, at Michaelmas, as we wrote. I\u2019ve not forgotten it.' },
        { ...W, text: 'I\u2019ve come to ask for some of it now, Henry.' },
        { ...Hn, text: 'Now? Coin\u2019s as scarce as summer. The Flemings haven\u2019t paid me for what went to Boston.' },
        { ...Hn, text: 'I can find twelve marks in silver by tonight. Take that, and we\u2019ll call the debt settled. Or wait for the twenty at Michaelmas, as written.' },
        heardNews
          ? { ...Hh, text: 'Michaelmas is a long way off, master.' }
          : { ...Hh, text: 'Twenty\u2019s a deal more than twelve, master.' },
      ],
      { onDone: beginChoice },
    )
  }

  function beginChoice() {
    setBeat('choice')
    choice = createChoice({
      heading: 'Candlemas',
      prompt: 'Twelve marks in silver now, or twenty at Michaelmas. Henry waits, blowing on his hands.',
      options: [
        { id: 'taken', label: 'Take the twelve marks now' },
        { id: 'waited', label: 'Wait for the twenty at Michaelmas' },
      ],
      onChoose: (id) => {
        household.flags.debt = id
        outcome =
          id === 'taken'
            ? 'Henry counts out twelve marks in his hall by the market, a hundred and sixty shillings in silver, and Hugh sews them into his jerkin for the ride home.\n\nEight marks given up, for the sake of holding the rest. Whether that was wise, the spring will say.'
            : 'Walter shakes Henry\u2019s hand on the old bargain: twenty marks at Michaelmas, written and sealed. Henry stands them both a cup of wine at the inn, and they drink to a good shearing.\n\nMichaelmas is eight months away.'
        if (household.heard.has('bathWells'))
          outcome += '\n\nAll the way home, Walter turns the clerk\u2019s words over: even to a woman.'
        else if (household.heard.has('priestsDead') || household.heard.has('wellsLetter'))
          outcome += '\n\nAll the way home, Walter wonders what else the clerk from Wells had to tell.'
        setBeat('done')
        doneTime = 0
      },
    })
  }

  return {
    walter,
    update(dt) {
      time += dt
      beatTime += dt
      fadeIn = Math.max(0, fadeIn - dt)
      if (beat === 'choice') return choice.update(dt)
      if (beat === 'done') {
        doneTime += dt
        if (doneTime > 0.8 && input.pressed('Enter')) onDone()
        return
      }

      // townsfolk walk up to the cathedral and take their places at the back
      for (const p of walkers) {
        if (!p.target && p.route.length) {
          const [tx, ty] = p.route.shift()
          p.target = { x: px(tx), y: px(ty) }
        }
        if (p.target || p.moving) walkToTarget(p, map, dt)
        if (!p.target && !p.route.length) faceTowards(p, level.altar.x, level.altar.y)
      }

      if (beat === 'town' || beat === 'gather' || beat === 'leave') {
        const axis = input.axis()
        moveBody(walter, map, axis.x, axis.y, dt)
        recordTrail(trail, walter)
        follow(hugh, trail, 22)
      } else {
        if (walkToTarget(walter, map, dt)) faceTowards(walter, henry.x, henry.y)
        if (walkToTarget(hugh, map, dt)) faceTowards(hugh, henry.x, henry.y)
      }
      // Henry makes his way out to the west front after Mass, and waits for Walter there
      if (henry.target) walkToTarget(henry, map, dt)
      else if (beat === 'debt') faceTowards(henry, walter.x, walter.y)

      if (beat === 'town' && inNave(walter)) setBeat('gather')

      // ---------- Before Mass ----------
      if (beat === 'gather') {
        if (!speech.busy()) {
          for (const g of groups) {
            if (done.has(g.key)) continue
            if (Math.hypot(g.who.x - walter.x, g.who.y - walter.y) > TALK_RANGE) continue
            done.add(g.key)
            faceTowards(g.who, walter.x, walter.y)
            speech.play(g.lines, { onDone: () => faceTowards(g.who, level.altar.x, level.altar.y) })
            break
          }
        }
        // the clerk from Wells: what Walter hears depends on how close he stands
        const dClerk = Math.hypot(clerk.x - walter.x, clerk.y - walter.y)
        if (!newsPlayed && !speech.busy() && dClerk < NEWS_RANGE) {
          newsPlayed = true
          speech.play(NEWS)
        }
        if (dClerk < 48) addExposure(household, 'walter', dt * 0.5 * (1 - dClerk / 48))
        const atFront = walter.x > 29 * TILE
        if (!speech.busy() && ((atFront && done.has('henry')) || beatTime > 90)) beginCandles()
      }

      // ---------- The candles are lit; then the end of Mass ----------
      if (beat === 'candles' && beatTime > 12 && !speech.busy()) {
        setBeat('after')
        speech.play([{ who: priest, label: 'The priest', loud: 6, hold: 3, text: 'Ite, missa est.' }], {
          onDone: () => {
            setBeat('leave')
            henry.target = { ...spots.henryOut }
            for (const p of town) faceTowards(p, level.westDoor.x, level.westDoor.y)
          },
        })
      }
      if (beat === 'leave' && walter.x < 13.4 * TILE && !speech.busy()) beginDebt()

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      for (const p of choir) drawPerson(ctx, p, cam)
      drawPerson(ctx, priest, cam)
      for (const p of nave) drawPerson(ctx, p, cam)
      drawPerson(ctx, hugh, cam)
      drawPerson(ctx, walter, cam)

      // a frosty dawn: blue cold outside, dimmer still under the cathedral vault
      const lit = beat === 'candles' ? beatTime : beat === 'town' || beat === 'gather' ? -1 : 99
      ctx.fillStyle = 'rgba(16,22,34,0.3)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      const dim = Math.max(0.12, 0.34 - Math.max(0, lit) * 0.02)
      ctx.fillStyle = `rgba(8,8,12,${dim})`
      ctx.fillRect(15 * TILE - cam.x, 4 * TILE - cam.y, 41 * TILE, 17 * TILE)

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      // the choir's candles on the altar
      const ax = level.altar.x - cam.x
      const ay = level.altar.y - cam.y
      const r0 = 110 + 5 * Math.sin(time * 7)
      const glow = ctx.createRadialGradient(ax, ay, 0, ax, ay, r0)
      glow.addColorStop(0, withAlpha(C('rushlight'), 0.32))
      glow.addColorStop(1, withAlpha(C('rushlight'), 0))
      ctx.fillStyle = glow
      ctx.fillRect(ax - r0, ay - r0, r0 * 2, r0 * 2)
      // every candle in the church
      for (const p of holders) {
        if (lit < p.lightAt || p.hidden) continue
        const age = lit - p.lightAt
        const r = Math.min(34, 8 + age * 30) + 2 * Math.sin(time * 9 + p.x)
        const x = p.x + Math.cos(p.angle) * 6 - cam.x
        const y = p.y + Math.sin(p.angle) * 6 - cam.y
        const cg = ctx.createRadialGradient(x, y, 0, x, y, r)
        cg.addColorStop(0, withAlpha(C('rushlight'), 0.3))
        cg.addColorStop(1, withAlpha(C('rushlight'), 0))
        ctx.fillStyle = cg
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
      ctx.restore()
      for (const p of holders) {
        if (lit < p.lightAt || p.hidden) continue
        ctx.fillStyle = '#ffd890'
        ctx.fillRect(p.x + Math.cos(p.angle) * 6 - cam.x - 1, p.y + Math.sin(p.angle) * 6 - cam.y - 1, 2, 3)
      }
      drawVignette(ctx, 0.5)

      // the clerk and the vicar talking low, before Walter is near enough to hear
      if (beat === 'gather' && !newsPlayed)
        drawMurmur(ctx, clerk.x - cam.x + 6, clerk.y - cam.y - 16, 0.6 + 0.3 * Math.sin(time * 3))

      speech.draw(ctx, cam)
      drawHud(ctx, DATE_LINE, placeName(), goal())
      if (beat === 'candles' && beatTime > 4)
        drawCaption(ctx, 'The candles are blessed, and lit one from another, back to the door.', beatTime - 4)
      drawArrival(ctx, time, 'Lichfield', 'Candlemas. Frost on the three spires.')
      if (beat === 'choice') choice.draw(ctx)
      if (beat === 'done') drawCard(ctx, 'The Road Home', outcome, 'End of the fifth scene \u00b7 Enter to continue')
      drawFade(ctx, fadeIn)
    },
  }

  function drawCaption(ctx, text, t) {
    const a = Math.min(1, t / 0.6, (8 - t) / 0.6)
    if (a <= 0) return
    ctx.save()
    ctx.globalAlpha = a
    ctx.textAlign = 'center'
    ctx.font = `italic 24px ${FONT.heading}`
    ctx.fillStyle = withAlpha('#000000', 0.7)
    ctx.fillText(text, VIEW_W / 2 + 2, VIEW_H - 58)
    ctx.fillStyle = C('parchment')
    ctx.fillText(text, VIEW_W / 2, VIEW_H - 60)
    ctx.restore()
  }
}
