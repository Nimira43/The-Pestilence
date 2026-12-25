// Scene 4 — Christmas morning, 1348. St Michael's church, Coventry.
//
// The rain that began at Midsummer has stopped; there is frost. The parish stands in the
// nave before Mass, and the talk is hopeful: no one in Coventry the worse for London. Then
// Mass: the Gloria, the words of consecration, the sacring bell, everyone kneeling. Then out
// by the south porch into Bayley Lane, and home to dinner.
//
// Fact: the 13th-century church, its south porch on Bayley Lane; people stood in the nave,
// merchants at the front; stone benches by the walls for the old; the Latin of the Mass
// (Gloria in excelsis Deo; Hoc est enim corpus meum; Ite, missa est); a bell rung at the
// elevation of the Host, when the people knelt. Reasoned: the rain of 1348 ending at
// Christmas (the chronicle's "from Midsummer to Christmas"); the quiet winter in Coventry
// (Gooder). Story: everyone's words.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { generateChurch, createChurchRenderer, CHURCH } from '../world/church.js'
import { moveBody, follow, recordTrail } from '../entities/movement.js'
import { createPerson, walkToTarget, faceTowards, drawPerson } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { drawHud, drawVignette, drawFade, drawArrival } from '../ui/hud.js'

const DATE_LINE = 'Christmas Day, 1348'
const TALK_RANGE = 52

export function createChristmasMassScene({ household, onDone }) {
  const level = generateChurch()
  const { map, spots } = level
  const renderer = createChurchRenderer(level)
  const C = (n) => palette.get(n)
  const childrenHome = household.flags.children !== 'fillongley'

  const at = (k, opts) => createPerson({ x: spots[k].x, y: spots[k].y, ...opts })
  const walter = at('walter', { cloak: C('coventry-blue'), speed: 70, angle: -Math.PI / 2 })
  const alice = at('alice', { cloak: C('alice-green'), head: 'coif', speed: 70, angle: -Math.PI / 2 })
  const priest = at('priest', { cloak: C('coif'), head: 'bare', angle: 0 }) // in white vestments, facing the altar
  const clerk = at('clerk', { cloak: '#1e1a16', head: 'bare', angle: 0 })
  const roger = at('roger', { cloak: C('woad'), head: 'bare', angle: 0 })
  const geoffrey = at('geoffrey', { cloak: C('madder'), angle: 0 })
  const barMan = at('barMan', { cloak: C('cloak-green'), angle: 0 })
  const chaplain = at('chaplain', { cloak: '#1e1a16', angle: 0 })
  const oldWoman = createPerson({ x: level.oldWoman.x, y: level.oldWoman.y, cloak: C('edith-grey'), head: 'coif', angle: Math.PI / 2 })

  // the household, near the front (Edith on the stone bench by the north wall)
  const edith = createPerson({ x: 38 * TILE, y: 9 * TILE + 8, cloak: C('edith-grey'), head: 'coif', angle: Math.PI / 2 })
  const maud = createPerson({ x: 36.4 * TILE, y: 22.6 * TILE, cloak: C('maud-red'), head: 'coif', angle: 0 })
  const hugh = createPerson({ x: 35.6 * TILE, y: 17.8 * TILE, cloak: C('hugh-brown'), head: 'bare', angle: 0 })
  const kids = childrenHome
    ? [
        createPerson({ x: 38.2 * TILE, y: 18.8 * TILE, cloak: C('joan-blue'), head: 'coif', angle: 0 }),
        createPerson({ x: 37.4 * TILE, y: 19.8 * TILE, cloak: C('russet'), head: 'bare', angle: 0 }),
        createPerson({ x: 38.6 * TILE, y: 20.4 * TILE, cloak: C('madder'), head: 'bare', angle: 0 }),
      ]
    : []
  const cloaks = ['cloak-brown', 'cloak-green', 'cloak-grey', 'cloak-ochre', 'russet', 'woad', 'madder', 'hugh-brown']
  const parish = level.congregation.map(([tx, ty, head], k) =>
    createPerson({ x: tx * TILE, y: ty * TILE, cloak: C(cloaks[k % cloaks.length]), head: head ?? 'hood', angle: 0 }),
  )
  const everyone = [...parish, roger, geoffrey, barMan, chaplain, maud, hugh, ...kids, edith, oldWoman]

  const speech = createSpeech({ household, listener: walter })
  const trail = []
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  // ---------- Before Mass: the talk is hopeful ----------
  const W = { who: walter, label: 'Walter' }
  const groups = [
    {
      key: 'roger',
      who: roger,
      lines: [
        { who: roger, label: 'Roger le Deyster', text: 'A frost at last, Master Walter! Your blue cloth will be dry by Twelfth Night.' },
        { ...W, text: 'Then it was worth the waiting.' },
      ],
    },
    {
      key: 'geoffrey',
      who: geoffrey,
      lines: [
        { who: geoffrey, label: 'Geoffrey le Spicer', text: 'Six weeks back from London, and no one in Coventry the worse for it.' },
        { who: geoffrey, label: 'Geoffrey le Spicer', text: 'Perhaps God\u2019s anger stops at the Thames.' },
      ],
    },
    {
      key: 'bars',
      who: barMan,
      lines: [
        { who: barMan, label: 'A brother of the gild', text: 'We never closed the bars, and here we all stand. I said there was no need.' },
      ],
    },
    {
      key: 'chaplain',
      who: chaplain,
      lines: [
        { who: chaplain, label: 'The gild\u2019s chaplain', text: 'You\u2019ll make your confession before Twelfth Night, Master Walter?' },
        { ...W, text: 'Before Twelfth Night, Father.' },
      ],
    },
    {
      key: 'maud',
      who: maud,
      lines: [
        { who: maud, label: 'Maud', text: 'My mother\u2019s fever went with the frost, master. Most of Spon Street\u2019s mended.' },
      ],
    },
    {
      key: 'oldWoman',
      who: oldWoman,
      lines: [
        { who: oldWoman, label: 'An old woman', text: 'Sixty Christmases I\u2019ve seen, and never one so wet before it. Pray for London, master.' },
      ],
    },
    {
      key: 'edith',
      who: edith,
      lines: [
        { who: edith, label: 'Edith', text: 'A dry Christmas at last. God has turned His face back to us.' },
      ],
    },
  ]

  const P = { who: priest, label: 'The priest', loud: 6 }
  let beat = 'gather' // gather → mass → kneel → after → leave
  let beatTime = 0
  let time = 0
  let fadeIn = 1.2
  let fadeOut = 0
  const done = new Set()
  const setBeat = (b) => {
    beat = b
    beatTime = 0
  }

  function beginMass() {
    setBeat('mass')
    walter.target = { ...spots.walterMass }
    alice.target = { ...spots.aliceMass }
    for (const p of everyone) if (p !== oldWoman && p !== edith) faceTowards(p, level.altar.x, level.altar.y)
    speech.play(
      [
        { ...P, text: 'Gloria in excelsis Deo.', hold: 3.2 },
        { ...P, text: 'Hoc est enim corpus meum.', hold: 3.2 },
      ],
      {
        onDone: () => {
          setBeat('kneel')
          for (const p of [...everyone, walter, alice]) p.kneel = true
        },
      },
    )
  }

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  const inside = () => walter.y < level.insideBottom
  const placeName = () =>
    inside() ? 'St Michael\u2019s church' : walter.y < 33 * TILE ? 'The south porch' : 'Bayley Lane'
  const goal = () =>
    beat === 'gather'
      ? 'Before Mass: among the parish, then to the front'
      : beat === 'leave'
        ? 'Home, to Christmas dinner'
        : 'Mass'

  return {
    walter,
    update(dt) {
      time += dt
      beatTime += dt
      fadeIn = Math.max(0, fadeIn - dt)
      if (fadeOut > 0) {
        fadeOut += dt
        if (fadeOut > 1.4) onDone()
        return
      }

      if (beat === 'gather' || beat === 'leave') {
        const axis = input.axis()
        moveBody(walter, map, axis.x, axis.y, dt)
        if (beat === 'gather' && walter.y > level.insideBottom - 20) walter.y = level.insideBottom - 20
        recordTrail(trail, walter)
        follow(alice, trail, 20)
      } else {
        if (walkToTarget(walter, map, dt)) faceTowards(walter, level.altar.x, level.altar.y)
        if (walkToTarget(alice, map, dt)) faceTowards(alice, level.altar.x, level.altar.y)
      }

      // ---------- Talk before Mass ----------
      if (beat === 'gather' && !speech.busy()) {
        for (const g of groups) {
          if (done.has(g.key)) continue
          if (Math.hypot(g.who.x - walter.x, g.who.y - walter.y) > TALK_RANGE) continue
          done.add(g.key)
          faceTowards(g.who, walter.x, walter.y)
          speech.play(g.lines, { onDone: () => faceTowards(g.who, level.altar.x, level.altar.y) })
          break
        }
        // Mass begins when Walter takes his place at the front, or after a while
        const atFront = walter.x > 37 * TILE && walter.y > 14 * TILE && walter.y < 23 * TILE
        if (!speech.busy() && (atFront || beatTime > 80)) beginMass()
      }

      // ---------- The elevation: everyone kneels while the bell rings ----------
      if (beat === 'kneel' && beatTime > 5) {
        for (const p of [...everyone, walter, alice]) p.kneel = false
        setBeat('after')
        speech.play([{ ...P, text: 'Ite, missa est.', hold: 3 }], {
          onDone: () => {
            setBeat('leave')
            // the parish turns for the door
            for (const p of parish) faceTowards(p, 30 * TILE, 30 * TILE)
          },
        })
      }

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)

      if (beat === 'leave' && walter.y > level.exitY) fadeOut = 0.001
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      for (const p of everyone) drawPerson(ctx, p, cam)
      drawPerson(ctx, priest, cam)
      drawPerson(ctx, clerk, cam)
      drawPerson(ctx, alice, cam)
      drawPerson(ctx, walter, cam)

      // a clear, cold winter morning: thin light through the windows, candles at the altar
      ctx.fillStyle = 'rgba(18,24,34,0.22)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      const cx0 = CHURCH.x0 * TILE - cam.x
      const cy0 = CHURCH.y0 * TILE - cam.y
      ctx.fillStyle = 'rgba(10,10,12,0.22)'
      ctx.fillRect(cx0, cy0, (CHURCH.x1 - CHURCH.x0 + 1) * TILE, (CHURCH.y1 - CHURCH.y0 + 1) * TILE)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      // light falling through the south windows
      for (const wx of [10, 15, 20, 26, 35, 40]) {
        const x = wx * TILE - cam.x
        const y = 26 * TILE - cam.y
        const grad = ctx.createRadialGradient(x, y, 0, x, y, 70)
        grad.addColorStop(0, 'rgba(200,215,235,0.16)')
        grad.addColorStop(1, 'rgba(200,215,235,0)')
        ctx.fillStyle = grad
        ctx.fillRect(x - 70, y - 70, 140, 140)
      }
      // candles at the altar
      const ax = level.altar.x - cam.x
      const ay = level.altar.y - cam.y
      const r = 120 + 6 * Math.sin(time * 7)
      const glow = ctx.createRadialGradient(ax, ay, 0, ax, ay, r)
      glow.addColorStop(0, withAlpha(C('rushlight'), 0.35))
      glow.addColorStop(1, withAlpha(C('rushlight'), 0))
      ctx.fillStyle = glow
      ctx.fillRect(ax - r, ay - r, r * 2, r * 2)
      ctx.restore()
      for (const dy of [-26, 26]) {
        ctx.fillStyle = C('rushlight')
        ctx.fillRect(ax - 2, ay + dy - 3, 3, 5)
      }
      drawVignette(ctx, 0.5)

      speech.draw(ctx, cam)
      drawHud(ctx, DATE_LINE, placeName(), goal())
      if (beat === 'kneel') drawCaption(ctx, 'The sacring bell rings. The whole church kneels.', beatTime)
      drawArrival(ctx, time, 'Christmas', 'The rain has stopped. There is frost.')
      drawFade(ctx, Math.max(fadeIn, fadeOut / 1.2))
    },
  }

  function drawCaption(ctx, text, t) {
    const a = Math.min(1, t / 0.6, (5 - t) / 0.6)
    ctx.save()
    ctx.globalAlpha = Math.max(0, a)
    ctx.textAlign = 'center'
    ctx.font = `italic 24px ${FONT.heading}`
    ctx.fillStyle = withAlpha('#000000', 0.7)
    ctx.fillText(text, VIEW_W / 2 + 2, VIEW_H - 58)
    ctx.fillStyle = C('parchment')
    ctx.fillText(text, VIEW_W / 2, VIEW_H - 60)
    ctx.restore()
  }
}
