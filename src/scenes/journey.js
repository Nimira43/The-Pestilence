// The first ride: Coventry to Fillongley, Midsummer 1348.
// Walter rides; Thomas follows on his pony. The sheep graze, the carts creak, it rains.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { createRandom } from '../core/random.js'
import { generateValidArden } from '../world/ardenGen.js'
import { createArdenRenderer } from '../world/ardenRenderer.js'
import { T } from '../world/tiles.js'
import {
  createRider,
  steer,
  follow,
  drawRider,
  RIDER_COLOURS,
} from '../entities/rider.js'
import { createFlock, updateFlock, drawFlock } from '../entities/sheep.js'
import { createCarts, updateCarts, drawCarts } from '../entities/cart.js'
import { drawPanel, drawParagraph } from '../ui/text.js'

const DATE_LINE = 'Midsummer, 1348'

const INTRO =
  'Walter de Hinckley rides out through Bishop\u2019s Bar with his son Thomas, ' +
  'to buy fleeces in Arden and to see Alice\u2019s brother John at Fillongley ' +
  'before the hay is in.\n\nThe rain has started again.'

const ENDING =
  'John\u2019s door is open and the hearth is lit. Thomas is soaked to the skin and grinning.\n\n' +
  'Over supper John talks of the hay, the rain and the price of wool. Nobody in Arden has heard of anything else. Not yet.'

export function createJourneyScene({ seed, onRestart, onComplete }) {
  const level = generateValidArden(seed)
  const { map } = level
  const renderer = createArdenRenderer(level)
  const rng = createRandom(seed ^ 0x5eed)

  const sx = level.start.tx * TILE + 8
  const sy = level.start.ty * TILE + 16
  const walter = createRider({ x: sx, y: sy, ...RIDER_COLOURS.walter() })
  const thomas = createRider({
    x: sx + 24,
    y: sy,
    ...RIDER_COLOURS.thomas(),
    scale: 0.82,
  })
  const trail = [
    { x: sx + 60, y: sy },
    { x: sx, y: sy },
  ]
  const flock = createFlock(level, rng)
  const carts = createCarts(level, rng)
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  let phase = 'intro' // intro → ride → arrived
  let phaseTime = 0
  let place = ''
  let placeShownAt = -10
  let time = 0

  const placeAt = (x, y) => {
    const tx = x / TILE
    const ty = y / TILE
    if (Math.hypot(tx - level.start.tx, ty - level.start.ty) < 16)
      return 'Bishop\u2019s Bar, Coventry'
    if (Math.hypot(tx - level.exit.tx, ty - level.exit.ty) < 16)
      return 'Fillongley'
    for (const h of level.hamlets)
      if (Math.hypot(tx - h.tx, ty - h.ty) < 13) return h.name
    return 'Arden'
  }

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  return {
    level,
    walter,
    update(dt) {
      time += dt
      phaseTime += dt
      renderer.updateRain(dt)
      updateFlock(flock, map, [walter, thomas], dt)
      updateCarts(carts, [walter, thomas], dt)

      if (phase === 'intro') {
        if (phaseTime > 0.6 && input.anyPressed()) {
          phase = 'ride'
          phaseTime = 0
        }
      } else if (phase === 'ride') {
        steer(walter, map, input.axis(), dt)
        const last = trail[trail.length - 1]
        if (Math.hypot(walter.x - last.x, walter.y - last.y) > 2) {
          trail.push({ x: walter.x, y: walter.y })
          if (trail.length > 200) trail.shift()
        }
        follow(thomas, trail, 26)

        const now = placeAt(walter.x, walter.y)
        if (now !== place) {
          place = now
          placeShownAt = time
        }
        const tx = Math.floor(walter.x / TILE)
        const ty = Math.floor(walter.y / TILE)
        if (
          map.get(tx, ty) === T.EXIT ||
          map.get(tx - 1, ty) === T.EXIT ||
          map.get(tx + 1, ty) === T.EXIT
        ) {
          phase = 'arrived'
          phaseTime = 0
        }
      } else if (phase === 'arrived') {
        if (phaseTime > 1 && input.pressed('Enter')) onComplete()
        else if (phaseTime > 1 && input.pressed('KeyR')) onRestart(seed + 1)
      }
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      drawFlock(ctx, flock, cam)
      drawCarts(ctx, carts, cam)
      drawRider(ctx, thomas, cam)
      drawRider(ctx, walter, cam)

      // overcast: a cool grey wash over the land
      ctx.fillStyle = 'rgba(16,20,24,0.3)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      renderer.drawLights(ctx, cam)
      renderer.drawRain(ctx, 0.3)

      // vignette
      const v = ctx.createRadialGradient(
        VIEW_W / 2,
        VIEW_H / 2,
        VIEW_H * 0.35,
        VIEW_W / 2,
        VIEW_H / 2,
        VIEW_H * 0.95,
      )
      v.addColorStop(0, 'rgba(0,0,0,0)')
      v.addColorStop(1, 'rgba(0,0,0,0.55)')
      ctx.fillStyle = v
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)

      drawHud(ctx)
      if (phase === 'intro') drawCard(ctx, 'Arden', INTRO, 'Arrow keys or WASD to ride \u00b7 any key to begin')
      if (phase === 'arrived')
        drawCard(ctx, 'Fillongley', ENDING, 'Enter to go on \u00b7 R to ride the road again')
    },
  }

  function drawHud(ctx) {
    drawPanel(ctx, 16, 16, 230, 62)
    ctx.fillStyle = palette.get('ink')
    ctx.font = `20px ${FONT.heading}`
    ctx.fillText(DATE_LINE, 30, 42)
    ctx.font = `italic 17px ${FONT.body}`
    ctx.fillText(place || 'Bishop\u2019s Bar, Coventry', 30, 64)

    // a place name drifts in, large, when you arrive somewhere new
    const age = time - placeShownAt
    if (phase === 'ride' && age < 3.5 && place !== 'Arden') {
      const a = age < 0.6 ? age / 0.6 : age > 2.6 ? (3.5 - age) / 0.9 : 1
      ctx.save()
      ctx.globalAlpha = Math.max(0, a)
      ctx.textAlign = 'center'
      ctx.font = `44px ${FONT.heading}`
      ctx.fillStyle = withAlpha('#000000', 0.6)
      ctx.fillText(place, VIEW_W / 2 + 2, 112)
      ctx.fillStyle = palette.get('parchment')
      ctx.fillText(place, VIEW_W / 2, 110)
      ctx.restore()
    }
  }

  function drawCard(ctx, heading, body, footer) {
    const w = 560
    const x = (VIEW_W - w) / 2
    ctx.font = `21px ${FONT.body}`
    const y = 150
    const h = 290
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(0, 0, VIEW_W, VIEW_H)
    drawPanel(ctx, x, y, w, h, 0.96)
    ctx.fillStyle = palette.get('ink')
    ctx.textAlign = 'center'
    ctx.font = `52px ${FONT.title}`
    ctx.fillText(heading, VIEW_W / 2, y + 66)
    ctx.textAlign = 'left'
    ctx.font = `21px ${FONT.body}`
    drawParagraph(ctx, body, x + 40, y + 110, w - 80, 27)
    ctx.textAlign = 'center'
    ctx.font = `italic 16px ${FONT.heading}`
    ctx.fillStyle = withAlpha(palette.get('ink'), 0.7)
    ctx.fillText(footer, VIEW_W / 2, y + h - 22)
    ctx.textAlign = 'left'
  }
}
