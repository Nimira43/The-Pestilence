// Scene 2 — The carrier. Spon Street, Coventry, late August 1348.
//
// Walter walks down Spon Street with Maud to see Roger le Deyster about cloth left for
// dyeing. A carrier comes in on the Worcester road with news of Bristol. How much Walter
// hears depends on how close he stands; how close he stands is recorded, unseen.
//
// Fact: the pestilence reached Bristol around the Assumption (15 August 1348); Gloucester
// refused entry to people from Bristol; victims had swellings in the armpit and groin, and
// Knighton wrote that few kept their beds more than two or three days. It had rained since
// Midsummer. Reasoned: a carrier bringing this to Coventry in late August (about four days
// from Bristol), and entering by Spon End. Story: everyone named here.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { createRandom } from '../core/random.js'
import { addExposure } from '../core/state.js'
import { generateSpon } from '../world/sponGen.js'
import { createSponRenderer } from '../world/sponRenderer.js'
import { createRain } from '../world/rain.js'
import { moveBody, follow, recordTrail } from '../entities/movement.js'
import {
  createPerson,
  walkToTarget,
  faceTowards,
  drawPerson,
} from '../entities/person.js'
import { drawCarts } from '../entities/cart.js'
import { createSpeech } from '../ui/speech.js'
import { createChoice } from '../ui/choice.js'
import { drawPanel, drawParagraph, wrap } from '../ui/text.js'

const DATE_LINE = 'After St Bartholomew, 1348'


// the carrier's news (see the header for what is Fact)
const CARRIER_NEWS = [
  { text: 'I\u2019m out of Worcester, and Bristol before that.', key: 'from-bristol' },
  { text: 'It came to Bristol at the Assumption. A sickness, off the ships.', key: 'bristol' },
  { text: 'Swellings in the armpit and the groin. Few keep their beds above two or three days.', key: 'swift' },
  { text: 'They bury them faster than the priests can say the words.', key: 'many' },
  { text: 'Gloucester has shut its gates to any man out of Bristol.', key: 'gloucester' },
  { text: 'I\u2019ve not set foot in Bristol since Lammas, I swear it. I\u2019m sound.', key: 'sound' },
]
const NEWS_KEYS = ['bristol', 'swift', 'many', 'gloucester']

// the whole exchange at the bar, one voice at a time
function carrierConversation({ carrier, woman, dyer, asker, ward }) {
  const c = (n) => ({ who: carrier, label: 'The carrier', ...CARRIER_NEWS[n] })
  return [
    c(0),
    c(1),
    c(2),
    { who: woman, label: 'A woman', text: 'God\u2019s judgement on the ports, and their sins.' },
    c(3),
    c(4),
    { who: dyer, label: 'A dyer', text: 'It\u2019s the air off the sea. It\u2019ll never come this far inland.' },
    { who: asker, label: 'A man at the back', text: 'Say it again, carrier. What of Bristol?' },
    c(1),
    c(2),
    c(4),
    c(5),
    { who: ward, label: 'The bar-ward', text: 'Go on through, then, and God keep you.', loud: 2 },
  ]
}

export function createSponScene({ seed, household, onDone }) {
  const level = generateSpon(seed)
  const { map } = level
  const renderer = createSponRenderer(level)
  const rain = createRain()
  const rng = createRandom(seed ^ 0xca77)
  const C = (n) => palette.get(n)

  // ---------- People ----------
  const walter = createPerson({
    name: 'Walter',
    x: level.start.x,
    y: level.start.y,
    cloak: C('coventry-blue'),
    speed: 72,
    angle: Math.PI,
  })
  const maud = createPerson({
    name: 'Maud',
    x: level.start.x + 18,
    y: level.start.y + 10,
    cloak: C('maud-red'),
    head: 'coif',
    speed: 58,
    angle: Math.PI,
  })
  const roger = createPerson({
    name: 'Roger',
    x: level.rogerDoor.x,
    y: level.rogerDoor.y + 6,
    cloak: C('woad'),
    head: 'bare',
    angle: Math.PI / 2,
  })
  const ward = createPerson({
    name: 'the bar-ward',
    x: level.wardSpot.x,
    y: level.wardSpot.y,
    cloak: C('cloak-grey'),
    angle: Math.PI,
  })
  const carrier = createPerson({
    name: 'the carrier',
    x: level.bar.tx * TILE - 386,
    y: level.streetY - 16,
    cloak: C('cloak-ochre'),
    speed: 30,
    angle: 0,
  })
  carrier.hidden = true

  // townsfolk standing at their doors; they gather when the carrier comes
  const cloaks = ['cloak-brown', 'cloak-green', 'cloak-grey', 'madder', 'cloak-brown', 'weld']
  const crowd = []
  const housesNear = level.plots.filter((p) => p.x < 90)
  rng.shuffle(housesNear)
  for (let k = 0; k < 6 && k < housesNear.length; k++) {
    const p = housesNear[k]
    const x = (p.x + p.w / 2) * TILE
    const y = p.side === 'north' ? level.streetY - 22 : level.streetY + 26
    const person = createPerson({
      x,
      y,
      cloak: C(cloaks[k]),
      head: k % 2 ? 'coif' : 'hood',
      speed: 40 + rng.int(0, 15),
      angle: p.side === 'north' ? Math.PI / 2 : -Math.PI / 2,
    })
    person.home = { x, y }
    crowd.push(person)
  }
  const woman = crowd[1]
  const dyerMan = crowd[0]

  // the cart starts out on the Worcester road, a short way beyond the river
  const cart = { x: level.bar.tx * TILE - 400, y: level.streetY, angle: 0, placed: true }
  const trail = []

  const speech = createSpeech({ household, listener: walter })
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  // ---------- The scene's beats ----------
  let phase = 'walk' // walk → choice → done
  let fadeIn = 1.2
  let started = false
  let time = 0
  let beat = 'start'
  let beatTime = 0
  let choice = null
  let outcome = null
  const setBeat = (b) => {
    beat = b
    beatTime = 0
  }


  function startCarrier() {
    setBeat('shout')
    speech.play([
      { who: ward, label: 'The bar-ward', text: 'A carrier on the Worcester road!', hold: 2.6, loud: 4 },
    ])
    carrier.hidden = false
    // the crowd gathers on the town side of the bar
    const ring = [
      [36, -26],
      [50, 2],
      [40, 30],
      [66, -18],
      [72, 18],
      [26, 40],
    ]
    crowd.forEach((p, k) => {
      const [ox, oy] = ring[k % ring.length]
      p.target = {
        x: level.bar.tx * TILE + ox,
        y: level.streetY + oy,
      }
    })
  }

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  const placeName = () => {
    const tx = walter.x / TILE
    if (tx < 41) return 'The Worcester road'
    if (tx < level.bar.tx + 3) return 'Spon End'
    return 'Spon Street'
  }

  const aim = () => {
    if (beat === 'start' || beat === 'roger') return 'To Roger le Deyster\u2019s, at the west end'
    if (beat === 'home') return 'Home, to Alice'
    return ''
  }

  return {
    level,
    walter,
    update(dt) {
      time += dt
      beatTime += dt
      rain.update(dt)

      fadeIn = Math.max(0, fadeIn - dt)
      if (!started) {
        started = true
        speech.play(
          [
            {
              who: maud,
              label: 'Maud',
              text: 'I\u2019ll go and sit with my mother, master. I\u2019ll not be long.',
            },
          ],
          {
            onDone: () => {
              maud.target = { ...level.maudDoor }
              maud.goingIn = true
            },
          },
        )
      }

      if (phase === 'choice') {
        choice.update(dt)
        return
      }
      if (phase === 'done') {
        if (beatTime > 0.8 && input.pressed('Enter')) onDone()
        return
      }

      // ---------- Walter ----------
      const axis = input.axis()
      moveBody(walter, map, axis.x, axis.y, dt)
      // the town lies east: he does not go home before the carrier's business is done
      const homeOpen = beat === 'home'
      if (walter.x > level.exitX - (homeOpen ? 0 : 10))
        walter.x = level.exitX - (homeOpen ? 0 : 10)
      recordTrail(trail, walter)

      // ---------- Maud ----------
      if (maud.target && walkToTarget(maud, map, dt) && maud.goingIn) {
        maud.hidden = true // indoors with her mother
        maud.goingIn = false
      }
      if (beat === 'home' && !maud.target && !maud.hidden) follow(maud, trail, 22)

      // ---------- Roger, the dyer ----------
      if (beat === 'start') {
        const d = Math.hypot(walter.x - roger.x, walter.y - roger.y)
        if (d < 80) {
          setBeat('roger')
          faceTowards(roger, walter.x, walter.y)
          const R = { who: roger, label: 'Roger le Deyster' }
          speech.play(
            [
              { ...R, text: 'Master Walter. Your cloth is in the woad, but I can\u2019t dry it.' },
              { ...R, text: 'Nothing dries on the tenters. It\u2019s rained since Midsummer.' },
              { who: walter, label: 'Walter', text: 'Then it waits. Better wet than spoiled.' },
              { ...R, text: 'Come back after Michaelmas, and pray for a dry wind.' },
            ],
            { onDone: () => startCarrier() },
          )
        } else if (beatTime > 70) startCarrier() // the carrier comes whether or not
      }

      // ---------- The carrier arrives ----------
      if (beat === 'shout' || beat === 'arriving') {
        if (beat === 'shout' && beatTime > 0.5) setBeat('arriving')
        const stopX = level.bar.tx * TILE - 58
        if (cart.x < stopX) {
          cart.x = Math.min(stopX, cart.x + 34 * dt)
          carrier.x = cart.x + 14
          carrier.y = cart.y - 16
          carrier.moving = true
          carrier.stride += 34 * dt
          carrier.angle = 0
        } else if (beat === 'arriving') {
          carrier.target = { ...level.barSpot }
          if (walkToTarget(carrier, map, dt)) {
            faceTowards(carrier, level.bar.tx * TILE + 40, level.streetY)
            setBeat('news')
            speech.play(
              carrierConversation({
                carrier,
                woman,
                dyer: dyerMan,
                asker: crowd[3] ?? dyerMan,
                ward,
              }),
              { onDone: () => setBeat('through') },
            )
          }
        }
      }

      // the carrier goes on into the town; the crowd goes back indoors
      if (beat === 'through' && beatTime > 0.5) {
        setBeat('leaving')
        crowd.forEach((p) => (p.target = { ...p.home }))
      }
      if (beat === 'leaving') {
        cart.x += 34 * dt
        carrier.x = cart.x + 14
        carrier.y = cart.y - 16
        carrier.moving = true
        carrier.stride += 34 * dt
        carrier.angle = 0
        // Maud comes out as he passes her mother's door
        if (maud.hidden && !maud.goingIn && cart.x > level.maudDoor.x - 40) {
          maud.hidden = false
          maud.target = { x: walter.x, y: walter.y + 8 }
        }
        if (cart.x > map.pxW + 60) {
          carrier.hidden = true
          setBeat('home')
        }
      }
      if (beat === 'home' && maud.hidden && !maud.goingIn) {
        maud.hidden = false
        maud.target = { x: walter.x, y: walter.y + 8 }
      }
      if (beat === 'home' && maud.target) {
        maud.target = { x: walter.x, y: walter.y + 8 }
        if (Math.hypot(maud.x - walter.x, maud.y - walter.y) < 24) maud.target = null
      }

      // ---------- Crowd ----------
      for (const p of crowd) {
        walkToTarget(p, map, dt)
        if (!p.target && (beat === 'news' || beat === 'through'))
          faceTowards(p, carrier.x, carrier.y)
      }

      // ---------- Hidden exposure: standing close to the man from Bristol ----------
      if (!carrier.hidden) {
        const d = Math.hypot(walter.x - carrier.x, walter.y - carrier.y)
        if (d < 48) addExposure(household, 'walter', dt * (1 - d / 48))
      }
      // and to the press of the crowd
      const pressed = crowd.filter(
        (p) => Math.hypot(walter.x - p.x, walter.y - p.y) < 22,
      ).length
      if (pressed) addExposure(household, 'walter', dt * 0.05 * pressed)

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)

      // ---------- Going home ----------
      if (beat === 'home' && walter.x >= level.exitX - 2) beginChoice()

      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      drawCarts(ctx, [cart], cam)
      for (const p of crowd) drawPerson(ctx, p, cam)
      drawPerson(ctx, roger, cam)
      drawPerson(ctx, ward, cam)
      drawPerson(ctx, carrier, cam)
      drawPerson(ctx, maud, cam)
      drawPerson(ctx, walter, cam)

      ctx.fillStyle = 'rgba(16,20,24,0.3)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      renderer.drawLights(ctx, cam)
      rain.draw(ctx, 0.3)
      vignette(ctx)

      if (phase === 'walk') speech.draw(ctx, cam)
      drawHud(ctx)
      if (phase === 'walk') drawArrival(ctx)
      if (phase === 'choice') choice.draw(ctx)
      if (phase === 'done')
        drawCard(ctx, 'That night', outcome, 'End of the second scene \u00b7 Enter to continue')
    },
  }

  // ---------- The choice: what to tell Alice ----------
  function beginChoice() {
    const heardCount = NEWS_KEYS.filter((k) => household.heard.has(k)).length
    const knew = heardCount >= 2
    household.flags.heardCarrier = heardCount
    const options = knew
      ? [
          { id: 'all', label: 'Tell Alice everything' },
          { id: 'nothing', label: 'Say nothing yet' },
        ]
      : [
          { id: 'little', label: 'Tell Alice what little you heard' },
          { id: 'nothing', label: 'Say nothing' },
        ]
    const prompt = knew
      ? 'Alice is at her accounts when Walter comes in, wet through. She asks what the crowd at Spon End was about.'
      : 'Alice is at her accounts when Walter comes in, wet through. She asks what the crowd at Spon End was about. Walter caught only scraps of it.'
    choice = createChoice({
      heading: 'Home',
      prompt,
      options,
      onChoose: (id) => {
        household.flags.toldAlice = id
        outcome =
          id === 'all'
            ? 'Walter tells her all of it: Bristol, the swellings, the gates of Gloucester. Alice asks how far it is from Bristol to Coventry. Four days for a carrier, he says.\n\nShe asks nothing more that night, but she does not sleep.'
            : id === 'little'
              ? littleOutcome()
              : knew
                ? 'Walter says the carrier brought nothing but rain and rumour. Over supper Alice watches him, and knows he is keeping something back.'
                : 'Walter says nothing. There was a carrier, and a crowd, and rain. Nothing to trouble a household with.'
        phase = 'done'
        beatTime = 0
      },
    })
    phase = 'choice'
  }

  // only the words Walter actually caught from the carrier
  function littleOutcome() {
    const caught = speech.log
      .filter((l) => l.label === 'The carrier')
      .map((l) => l.text)
      .join(' ')
    const scraps = [
      ['Bristol', 'Bristol'],
      ['sickness', 'a sickness'],
      ['Swellings', 'swellings'],
      ['bury', 'burying'],
      ['Gloucester', 'something about Gloucester'],
    ]
      .filter(([word]) => caught.includes(word))
      .map(([, said]) => said)
    const what = scraps.length
      ? `Walter tells her what he caught: ${scraps.join(', ')}.`
      : 'Walter tells her a carrier came in from the west with some tale from the south.'
    return `${what} Alice says the south is always full of sickness, and goes back to her accounts.`
  }

  // ---------- Drawing helpers ----------
  function vignette(ctx) {
    const v = ctx.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95,
    )
    v.addColorStop(0, 'rgba(0,0,0,0)')
    v.addColorStop(1, 'rgba(0,0,0,0.55)')
    ctx.fillStyle = v
    ctx.fillRect(0, 0, VIEW_W, VIEW_H)
  }

  function drawHud(ctx) {
    const goal = aim()
    drawPanel(ctx, 16, 16, 290, goal ? 84 : 62)
    ctx.fillStyle = C('ink')
    ctx.font = `20px ${FONT.heading}`
    ctx.fillText(DATE_LINE, 30, 42)
    ctx.font = `italic 17px ${FONT.body}`
    ctx.fillText(placeName(), 30, 64)
    if (goal) {
      ctx.fillStyle = withAlpha(C('ink'), 0.65)
      ctx.font = `italic 15px ${FONT.body}`
      ctx.fillText(goal, 30, 86)
    }
  }

  // arriving: fade in from Little Park Street, the street's name drifting in
  function drawArrival(ctx) {
    if (fadeIn > 0) {
      ctx.fillStyle = `rgba(14,12,10,${Math.min(1, fadeIn)})`
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
    }
    if (time < 4.5) {
      const a = time < 1 ? time : time > 3.5 ? 4.5 - time : 1
      ctx.save()
      ctx.globalAlpha = Math.max(0, a)
      ctx.textAlign = 'center'
      ctx.font = `44px ${FONT.heading}`
      ctx.fillStyle = withAlpha('#000000', 0.6)
      ctx.fillText('Spon Street', VIEW_W / 2 + 2, 152)
      ctx.fillStyle = C('parchment')
      ctx.fillText('Spon Street', VIEW_W / 2, 150)
      ctx.font = `italic 18px ${FONT.body}`
      ctx.fillText('Among the dyers and the tanners, by Spon End', VIEW_W / 2, 180)
      ctx.restore()
    }
  }

  function drawCard(ctx, heading, body, footer) {
    const w = 580
    const x = (VIEW_W - w) / 2
    const y = 140
    ctx.font = `21px ${FONT.body}`
    const lines = wrap(ctx, body, w - 80).length
    const h = 160 + lines * 27
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(0, 0, VIEW_W, VIEW_H)
    drawPanel(ctx, x, y, w, h, 0.96)
    ctx.fillStyle = C('ink')
    ctx.textAlign = 'center'
    ctx.font = `52px ${FONT.title}`
    ctx.fillText(heading, VIEW_W / 2, y + 66)
    ctx.textAlign = 'left'
    ctx.font = `21px ${FONT.body}`
    drawParagraph(ctx, body, x + 40, y + 110, w - 80, 27)
    ctx.textAlign = 'center'
    ctx.font = `italic 16px ${FONT.heading}`
    ctx.fillStyle = withAlpha(C('ink'), 0.7)
    ctx.fillText(footer, VIEW_W / 2, y + h - 22)
    ctx.textAlign = 'left'
  }
}
