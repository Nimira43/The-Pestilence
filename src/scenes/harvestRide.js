// Scene 9, part one — St Laurence, 10 August 1349. The road to Fillongley, half empty.
//
// The same road Walter and Thomas rode at Midsummer 1348, a year and more ago, now ridden by
// whoever heads the household. High summer, dry and hot. The corn stands ripe and uncut in
// the strips; doors are shut in Keresley and Corley; no carts on the road; a whole flock lies
// dead in one pasture. Hugh rides along if he is alive and in Coventry.
//
// Fact: most of the Prior's village tenants around Coventry had died (Gooder); crops rotted in
// the fields for want of men to gather them, and there was a great murrain of sheep, over 5,000
// dead in one pasture (Knighton). Reasoned: a hot, dry August (we decided the 1349 harvest was
// lost to empty fields, not rain). Story: everything said.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { createRandom } from '../core/random.js'
import { headOfHousehold, placeOf, NAMES, addExposure } from '../core/state.js'
import { generateValidArden } from '../world/ardenGen.js'
import { createArdenRenderer } from '../world/ardenRenderer.js'
import { T } from '../world/tiles.js'
import { createRider, steer, follow, drawRider, RIDER_COLOURS } from '../entities/rider.js'
import { recordTrail } from '../entities/movement.js'
import { createFlock, updateFlock, drawFlock } from '../entities/sheep.js'
import { createSpeech } from '../ui/speech.js'
import { drawHud, drawVignette, drawFade, drawCard } from '../ui/hud.js'

const LOOK = {
  walter: 'coventry-blue', alice: 'alice-green', joan: 'joan-blue', thomas: 'russet',
  margery: 'madder', edith: 'edith-grey', hugh: 'hugh-brown', maud: 'maud-red',
}

export function createHarvestRideScene({ household, onDone, seed = 1348 }) {
  const level = generateValidArden(seed) // the same Arden as the first ride
  level.carts = [] // nobody on the road
  // most of the sheep are gone: a few left alive, and one flock lying dead
  const rng = createRandom(seed ^ 0x1349)
  const alive = level.sheep.filter((_, k) => k % 4 === 0)
  const deadFlock = level.sheep.filter((_, k) => k % 4 === 1).slice(0, 9)
  level.sheep = alive
  const { map } = level
  const renderer = createArdenRenderer(level, { harvest: true })
  const C = (n) => palette.get(n)

  const headId = headOfHousehold(household)
  const HeadN = NAMES[headId]
  const hughRides = headId !== 'hugh' && household.members.hugh.alive && placeOf(household, 'hugh') === 'coventry'

  const sx = level.start.tx * TILE + 8
  const sy = level.start.ty * TILE + 16
  const rider = createRider({ x: sx, y: sy, cloak: C(LOOK[headId]), horse: C('horse') })
  const hugh = hughRides ? createRider({ x: sx + 26, y: sy, cloak: C('hugh-brown'), horse: C('cob'), scale: 0.9 }) : null
  const trail = [{ x: sx + 60, y: sy }, { x: sx, y: sy }]
  const flock = createFlock(level, rng)
  const speech = createSpeech({ household, listener: rider })
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  const Hh = hugh ? { who: hugh, label: 'Hugh' } : null
  const Me = { who: rider, label: HeadN }
  const said = new Set()
  let caption = null
  const show = (text) => (caption = { text, t: 0 })

  let phase = 'intro'
  let phaseTime = 0
  let time = 0
  let place = ''
  let placeShownAt = -10
  let fadeOut = 0

  const INTRO =
    `${HeadN} rides out by Bishop\u2019s Bar on the Fillongley road, ` +
    (hugh ? 'with Hugh behind on the cob. ' : 'alone. ') +
    'It is the road Walter and Thomas took at Midsummer last year, in the rain.\n\n' +
    'This August is hot and dry, and the road is very quiet.'
  const ENDING =
    `John is at his gate before ${HeadN} can get down from the saddle. He has grown thin, and he holds on for a long time without saying anything.`

  const placeAt = (x, y) => {
    const tx = x / TILE
    const ty = y / TILE
    if (Math.hypot(tx - level.start.tx, ty - level.start.ty) < 16) return 'Bishop\u2019s Bar, Coventry'
    if (Math.hypot(tx - level.exit.tx, ty - level.exit.ty) < 16) return 'Fillongley'
    for (const h of level.hamlets) if (Math.hypot(tx - h.tx, ty - h.ty) < 13) return h.name
    return 'Arden'
  }
  const hamletWords = [
    'Three doors in four are shut. Nobody comes out to see who is passing.',
    'The strips are heavy with ripe corn, and there is nobody in them.',
    'A dog barks at an open door. Nobody calls it in.',
  ]

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, rider.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, rider.y - VIEW_H / 2))
  }
  updateCamera()

  return {
    level,
    walter: rider,
    update(dt) {
      time += dt
      phaseTime += dt
      if (caption) caption.t += dt
      updateFlock(flock, map, [rider, ...(hugh ? [hugh] : [])], dt)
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
        steer(rider, map, input.axis(), dt)
        if (hugh) {
          recordTrail(trail, rider)
          follow(hugh, trail, 28)
        }
        const now = placeAt(rider.x, rider.y)
        if (now !== place) {
          place = now
          placeShownAt = time
          const k = level.hamlets.findIndex((h) => h.name === now)
          if (k >= 0 && !said.has(now)) {
            said.add(now)
            show(hamletWords[k % hamletWords.length])
          }
        }
        if (phaseTime > 2 && Hh && !said.has('start')) {
          said.add('start')
          speech.play([
            { ...Hh, text: 'No carts. Not one, all the way from the bar.' },
            { ...Me, text: 'Who would there be to drive them, Hugh?' },
          ])
        }
        // the dead flock
        const d0 = deadFlock[0]
        if (d0 && !said.has('flock') && Math.hypot(rider.x - (d0.tx * TILE + 8), rider.y - (d0.ty * TILE + 8)) < 110) {
          said.add('flock')
          show('A whole flock lies dead in one pasture, and the crows are at it.')
        }
        const tx = Math.floor(rider.x / TILE)
        const ty = Math.floor(rider.y / TILE)
        if ([tx - 1, tx, tx + 1].some((x) => map.get(x, ty) === T.EXIT)) {
          phase = 'arrived'
          phaseTime = 0
          addExposure(household, headId, 0.3) // Arden has it too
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
      drawDeadFlock(ctx)
      drawFlock(ctx, flock, cam)
      if (hugh) drawRider(ctx, hugh, cam)
      drawRider(ctx, rider, cam)

      // a hot, bright August afternoon: warm light, no rain
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = 'rgba(40,28,6,0.12)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      ctx.restore()
      drawVignette(ctx, 0.4)

      speech.draw(ctx, cam)
      drawHud(ctx, 'St Laurence, 1349', place || 'Bishop\u2019s Bar, Coventry', phase === 'ride' ? 'To John\u2019s farm at Fillongley' : '')
      drawPlaceName(ctx)
      if (caption && caption.t < 6) drawCaption(ctx, caption.text, caption.t)
      if (phase === 'intro') drawCard(ctx, 'The Fillongley Road', INTRO, 'Arrow keys or WASD to ride \u00b7 any key to begin')
      if (phase === 'arrived') drawCard(ctx, 'Fillongley', ENDING, 'Enter to go on')
      drawFade(ctx, fadeOut / 1.2)
    },
  }

  // sheep lying where they died, and crows
  function drawDeadFlock(ctx) {
    for (const [k, s] of deadFlock.entries()) {
      const x = s.tx * TILE + 8 - cam.x
      const y = s.ty * TILE + 8 - cam.y
      if (x < -20 || y < -20 || x > VIEW_W + 20 || y > VIEW_H + 20) continue
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(k * 1.3)
      ctx.fillStyle = withAlpha('#000000', 0.2)
      ctx.beginPath()
      ctx.ellipse(1, 2, 7, 4.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#a49c88'
      ctx.beginPath()
      ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#3a3430'
      ctx.fillRect(6, -1.5, 3, 3)
      ctx.restore()
      if (k % 3 === 0) {
        const hop = Math.abs(Math.sin(time * 3 + k)) * 2
        ctx.fillStyle = '#141414'
        ctx.fillRect(x + 8, y - 6 - hop, 4, 3)
        ctx.fillRect(x + 11, y - 7 - hop, 2, 2)
      }
    }
  }

  function drawPlaceName(ctx) {
    const age = time - placeShownAt
    if (phase !== 'ride' || age > 3.5 || place === 'Arden') return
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
