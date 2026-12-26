// Scene 5, part one — the eve of Candlemas, 1349. The Lichfield road.
//
// Walter rides north with Hugh to see Henry Bonde, the Lichfield wool-buyer who owes him for
// last Whitsun's fleeces. Hard frost, a clear sky, a short day. Past John's farm at Fillongley
// (no stopping), over the ford of the Cole at Coleshill, across the Tame and the heath, until
// the three spires of Lichfield stand up out of the dusk.
//
// Fact: the road by Fillongley and Coleshill (the Gough Map road); the cathedral's three
// spires. Reasoned: frost through January (the rain ended at Christmas); the ride as one long
// day; sharing a bed at an inn. Story: everyone's words, Henry Bonde and the debt.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { palette } from '../core/palette.js'
import { input } from '../core/input.js'
import { createRandom } from '../core/random.js'
import { addExposure } from '../core/state.js'
import { generateNorthRoad } from '../world/northGen.js'
import { createArdenRenderer } from '../world/ardenRenderer.js'
import { createRider, steer, follow, drawRider, RIDER_COLOURS } from '../entities/rider.js'
import { recordTrail } from '../entities/movement.js'
import { createFlock, updateFlock, drawFlock } from '../entities/sheep.js'
import { createCarts, updateCarts, drawCarts } from '../entities/cart.js'
import { createSpeech } from '../ui/speech.js'
import { drawHud, drawVignette, drawFade, drawCard } from '../ui/hud.js'
import { FONT } from '../core/fonts.js'
import { withAlpha } from '../core/palette.js'

const DATE_LINE = 'The Eve of Candlemas, 1349'

const INTRO =
  'Walter rides north with Hugh to see Henry Bonde of Lichfield, who owes him twenty marks ' +
  'for last Whitsun\u2019s fleeces. The money is not due until Michaelmas. But a merchant ' +
  'with London in his ears would rather have coin in his chest.\n\n' +
  'The ground is iron-hard and the sky is clear. Twenty-six miles, by Fillongley and Coleshill: a long day.'

const ENDING =
  'They come in by the town\u2019s end as the light goes, under the three red spires. Hugh has ' +
  'never seen a church so tall, and says so twice.\n\n' +
  'They take a bed at an inn by the market, three to a bed with a glover from Stafford. ' +
  'Tomorrow is Candlemas.'

export function createNorthRoadScene({ household, onDone }) {
  let level = generateNorthRoad(1349)
  for (let k = 1; !level.valid && k < 20; k++) level = generateNorthRoad(1349 + k * 977)
  const { map } = level
  const renderer = createArdenRenderer(level, { winter: true })
  const rng = createRandom(0x1349)
  const C = (n) => palette.get(n)
  const childrenAway = household.flags.children === 'fillongley'

  const sx = level.start.tx * TILE + 8
  const sy = level.start.ty * TILE + 16
  const walter = createRider({ x: sx, y: sy, ...RIDER_COLOURS.walter() })
  const hugh = createRider({ x: sx + 26, y: sy, cloak: C('hugh-brown'), horse: C('cob'), scale: 0.9 })
  const trail = [{ x: sx + 60, y: sy }, { x: sx, y: sy }]
  const flock = createFlock(level, rng)
  const carts = createCarts(level, rng)
  const speech = createSpeech({ household, listener: walter })
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  const W = { who: walter, label: 'Walter' }
  const Hh = { who: hugh, label: 'Hugh' }
  // what Hugh says along the way, by place
  const remarks = {
    start: [
      { ...Hh, text: 'Cold enough to freeze the words in your mouth, master.' },
      { ...W, text: 'Then save them for Lichfield.' },
    ],
    Fillongley: childrenAway
      ? [
          { ...Hh, text: 'There\u2019s smoke from John\u2019s roof, master. The children\u2019ll be at the fire.' },
          { ...W, text: 'Not today. If I stop, I\u2019ll not leave. We must be over the Tame by dark.' },
        ]
      : [
          { ...Hh, text: 'There\u2019s John\u2019s place. Shall we water the horses?' },
          { ...W, text: 'At Coleshill. We must be over the Tame by dark.' },
        ],
    'The ford of the Cole': [
      { ...Hh, text: 'Ice at the edges. She doesn\u2019t like it, master.' },
      { ...W, text: 'Slowly, then. Let her find her feet.' },
    ],
    spires: [
      { ...Hh, text: 'Three steeples! Is that Lichfield, master?' },
      { ...W, text: 'St Chad\u2019s church. The bishop\u2019s seat. You\u2019ll see it close tomorrow.' },
    ],
  }
  const said = new Set()

  let phase = 'intro' // intro → ride → arrived
  let phaseTime = 0
  let time = 0
  let place = ''
  let placeShownAt = -10
  let fadeOut = 0

  const startX = sx
  const endX = level.exitX * TILE
  const progress = () => Math.max(0, Math.min(1, (startX - walter.x) / (startX - endX)))

  const placeAt = (x, y) => {
    const tx = x / TILE
    const ty = y / TILE
    if (tx > level.start.tx - 14) return 'Bishop\u2019s Bar, Coventry'
    for (const p of level.places) if (Math.hypot(tx - p.tx, ty - p.ty) < p.r) return p.name
    return tx < 76 ? 'The heath' : 'The Lichfield road'
  }

  // near Lichfield the view lifts to take in the cathedral above the road
  const updateCamera = () => {
    const look = Math.max(0, Math.min(170, (48 * TILE - walter.x) * 0.4))
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - look - VIEW_H / 2))
  }
  updateCamera()

  const say = (key) => {
    if (said.has(key) || !remarks[key]) return
    said.add(key)
    speech.play(remarks[key])
  }

  return {
    level,
    walter,
    update(dt) {
      time += dt
      phaseTime += dt
      updateFlock(flock, map, [walter, hugh], dt)
      updateCarts(carts, [walter, hugh], dt)
      if (fadeOut > 0) {
        fadeOut += dt
        if (fadeOut > 1.2) onDone()
        return
      }

      if (phase === 'intro') {
        if (phaseTime > 0.6 && input.anyPressed()) {
          phase = 'ride'
          phaseTime = 0
        }
      } else if (phase === 'ride') {
        steer(walter, map, input.axis(), dt)
        recordTrail(trail, walter)
        follow(hugh, trail, 28)
        const now = placeAt(walter.x, walter.y)
        if (now !== place) {
          place = now
          placeShownAt = time
          say(now)
        }
        if (phaseTime > 1.5) say('start')
        if (walter.x < 62 * TILE) say('spires')
        if (walter.x < endX) {
          phase = 'arrived'
          phaseTime = 0
          // an inn at Candlemas: strangers from every road, three to a bed
          addExposure(household, 'walter', 0.3)
          addExposure(household, 'hugh', 0.3)
        }
      } else if (phase === 'arrived') {
        if (phaseTime > 1 && input.pressed('Enter')) fadeOut = 0.001
      }

      if (input.pressed('Space')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      drawFlock(ctx, flock, cam)
      drawCarts(ctx, carts, cam)
      drawRider(ctx, hugh, cam)
      drawRider(ctx, walter, cam)

      // a clear frosty day that shortens as they ride: blue cold, then dusk
      const p = progress()
      ctx.fillStyle = `rgba(16,22,34,${0.12 + 0.42 * p})`
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      // the low sun ahead, in the west
      const sun = ctx.createLinearGradient(0, 0, VIEW_W * 0.6, 0)
      sun.addColorStop(0, `rgba(220,140,80,${0.05 + 0.16 * p})`)
      sun.addColorStop(1, 'rgba(220,140,80,0)')
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = sun
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      ctx.restore()
      ctx.save()
      ctx.globalAlpha = 0.25 + 0.75 * p // windows show more as the light goes
      renderer.drawLights(ctx, cam)
      ctx.restore()
      drawVignette(ctx, 0.5)

      speech.draw(ctx, cam)
      drawHud(ctx, DATE_LINE, place || 'Bishop\u2019s Bar, Coventry', phase === 'ride' ? 'North to Lichfield' : '')
      drawPlaceName(ctx)
      if (phase === 'intro')
        drawCard(ctx, 'The Lichfield Road', INTRO, 'Arrow keys or WASD to ride \u00b7 any key to begin')
      if (phase === 'arrived') drawCard(ctx, 'Lichfield', ENDING, 'Enter to go on')
      drawFade(ctx, fadeOut / 1.2)
    },
  }

  // a place name drifts in, large, when you arrive somewhere new
  function drawPlaceName(ctx) {
    const age = time - placeShownAt
    if (phase !== 'ride' || age > 3.5) return
    if (place === 'The Lichfield road' || place === 'The heath') return
    const a = age < 0.6 ? age / 0.6 : age > 2.6 ? (3.5 - age) / 0.9 : 1
    ctx.save()
    ctx.globalAlpha = Math.max(0, a)
    ctx.textAlign = 'center'
    ctx.font = `44px ${FONT.heading}`
    ctx.fillStyle = withAlpha('#000000', 0.6)
    ctx.fillText(place, VIEW_W / 2 + 2, 152)
    ctx.fillStyle = C('parchment')
    ctx.fillText(place, VIEW_W / 2, 150)
    ctx.restore()
  }
}
