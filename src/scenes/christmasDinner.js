// Scene 4, continued — Christmas dinner at Little Park Street, 1348. The false hope.
//
// The hall is hung with holly and ivy; the table laid. If the children are at Fillongley,
// their places are laid anyway, and empty. The talk turns to whether the worst has passed
// Coventry by, and Walter decides: fetch the children home, or leave them; send them away,
// or keep them.
//
// Reasoned: greenery at Christmas; the quiet winter in Coventry (Gooder). Story: the rest.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { generateHome, createHomeRenderer, HOUSE } from '../world/home.js'
import { moveBody, follow, recordTrail } from '../entities/movement.js'
import { createPerson, walkToTarget, faceTowards, drawPerson } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { createChoice } from '../ui/choice.js'
import { drawHud, drawVignette, drawFade, drawCard } from '../ui/hud.js'

const DATE_LINE = 'Christmas Day, 1348'

export function createChristmasDinnerScene({ household, onDone }) {
  const level = generateHome()
  const { map } = level
  const renderer = createHomeRenderer(level)
  const C = (n) => palette.get(n)
  const px = (t) => t * TILE
  const childrenHome = household.flags.children !== 'fillongley'

  const walter = createPerson({ x: px(38.5), y: px(8.6), cloak: C('coventry-blue'), speed: 72, angle: Math.PI / 2 })
  const alice = createPerson({ x: px(39.5), y: px(6.4), cloak: C('alice-green'), head: 'coif', speed: 72, angle: Math.PI / 2 })

  // places at table (table: tiles 27–32 on row 19; benches on rows 18 and 20)
  const north = Math.PI / 2
  const south = -Math.PI / 2
  const seat = (tx, ty, cloak, head, angle) =>
    createPerson({ x: px(tx), y: px(ty), cloak: C(cloak), head, angle })
  const places = [
    { who: 'edith', p: seat(28, 18.5, 'edith-grey', 'coif', north) },
    { who: 'joan', p: seat(30, 18.5, 'joan-blue', 'coif', north), child: true },
    { who: 'hugh', p: seat(32, 18.5, 'hugh-brown', 'bare', north) },
    { who: 'thomas', p: seat(28, 20.5, 'russet', 'bare', south), child: true },
    { who: 'margery', p: seat(30, 20.5, 'madder', 'bare', south), child: true },
    { who: 'maud', p: seat(32, 20.5, 'maud-red', 'coif', south) },
  ]
  const atTable = places.filter((s) => childrenHome || !s.child)
  const by = Object.fromEntries(atTable.map((s) => [s.who, s.p]))

  const speech = createSpeech({ household, listener: walter, carry: 2 }) // round one table or hearth
  const trail = []
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  const E = { who: by.edith, label: 'Edith' }
  const A = { who: alice, label: 'Alice' }
  const TALK = childrenHome
    ? [
        { ...E, text: 'A dry Christmas at last. God has turned His face back to us.' },
        { who: by.thomas, label: 'Thomas', text: 'Can we go sliding on the ice at the Swanswell?' },
        { who: by.joan, label: 'Joan', text: 'Not in your best hose, you can\u2019t.' },
        { ...A, text: 'After Twelfth Night, send them to John. Just till Easter, Walter. Just in case.' },
        { ...E, text: 'In case of what? It\u2019s passed us by.' },
      ]
    : [
        { ...E, text: 'A dry Christmas at last. God has turned His face back to us.' },
        { who: by.maud, label: 'Maud', text: 'The children would have loved this frost, mistress.' },
        { ...A, text: 'I miss them, Walter. Six weeks, and nothing has come. Perhaps it\u2019s passed us by.' },
        { ...E, text: 'Fetch them home for Twelfth Night. A family should keep Christmas together.' },
      ]

  let phase = 'walk' // walk → talk → choice → done
  let time = 0
  let fadeIn = 1.2
  let choice = null
  let outcome = ''
  let heading = 'Twelfth Night'
  let doneTime = 0
  const table = { x: px(30), y: px(19.5) }

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  function beginChoice() {
    phase = 'choice'
    const options = childrenHome
      ? [
          { id: 'send', label: 'Send them to Fillongley after Twelfth Night' },
          { id: 'keep', label: 'Keep them home. It has passed us by' },
        ]
      : [
          { id: 'fetch', label: 'Fetch them home for Twelfth Night' },
          { id: 'leave', label: 'Leave them at Fillongley till spring' },
        ]
    choice = createChoice({
      heading: 'Christmas',
      prompt: 'The goose is eaten and the fire is high. Everyone is looking at Walter.',
      options,
      onChoose: (id) => {
        const outcomes = {
          send: [
            'fillongley',
            'After Twelfth Night Hugh drives the children out to Fillongley over the frozen ruts. Thomas rides the pony beside the cart the whole way, proud as a lord.\n\nEdith says it is a waste of good hay.',
          ],
          keep: [
            'home',
            'Walter says the worst has passed them by. Thomas and Margery go sliding on the ice at the Swanswell, and come home red-cheeked and shouting.\n\nJanuary passes quietly.',
          ],
          fetch: [
            'home',
            'Walter rides to Fillongley on St Stephen\u2019s day and brings them home over the frost. Margery runs the length of the hall, and Edith weeps, and says it is the smoke.\n\nThe house is loud again.',
          ],
          leave: [
            'fillongley',
            'Walter sends John a side of brawn and a letter, and the children stay at Fillongley.\n\nAlice keeps their places laid at table until Twelfth Night.',
          ],
        }
        const [where, text] = outcomes[id]
        household.flags.children = where
        household.flags.christmasChoice = id
        outcome = text
        heading = id === 'fetch' ? 'St Stephen' : 'Twelfth Night'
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
      if (phase === 'choice') return choice.update(dt)
      if (phase === 'done') {
        doneTime += dt
        if (doneTime > 0.8 && input.pressed('Enter')) onDone()
        return
      }

      if (phase === 'walk') {
        const axis = input.axis()
        moveBody(walter, map, axis.x, axis.y, dt)
        recordTrail(trail, walter)
        follow(alice, trail, 20)
        if (Math.hypot(walter.x - table.x, walter.y - table.y) < 120) {
          phase = 'talk'
          walter.target = { x: px(26.3), y: px(19.5) } // the head of the table
          alice.target = { x: px(33.7), y: px(19.5) }
          speech.play(TALK, { onDone: beginChoice })
        }
      } else {
        if (walkToTarget(walter, map, dt)) faceTowards(walter, table.x + 40, table.y)
        if (walkToTarget(alice, map, dt)) faceTowards(alice, table.x - 40, table.y)
      }

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      drawFeast(ctx)
      drawGreenery(ctx)
      for (const s of atTable) {
        if (s.who === 'margery') {
          ctx.save()
          ctx.translate(s.p.x - cam.x, s.p.y - cam.y)
          ctx.scale(0.75, 0.75)
          drawPerson(ctx, { ...s.p, x: 0, y: 0 }, { x: 0, y: 0, viewW: 1e6, viewH: 1e6 })
          ctx.restore()
        } else drawPerson(ctx, s.p, cam)
      }
      drawPerson(ctx, alice, cam)
      drawPerson(ctx, walter, cam)

      // winter afternoon: cold light outside, the hall warm with the fire
      const hx = HOUSE.x0 * TILE - cam.x
      const hy = HOUSE.y0 * TILE - cam.y
      const hw = (HOUSE.x1 - HOUSE.x0 + 1) * TILE
      const hh = (HOUSE.y1 - HOUSE.y0 + 1) * TILE
      ctx.fillStyle = 'rgba(18,24,34,0.3)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      ctx.fillStyle = 'rgba(10,8,6,0.18)'
      ctx.fillRect(hx, hy, hw, hh)
      renderer.drawFire(ctx, cam, time)
      const fx = level.hearth.x - cam.x
      const fy = level.hearth.y - cam.y
      const r = 260 + 10 * Math.sin(time * 7)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, r)
      glow.addColorStop(0, withAlpha(C('rushlight'), 0.34))
      glow.addColorStop(1, withAlpha(C('rushlight'), 0))
      ctx.fillStyle = glow
      ctx.fillRect(fx - r, fy - r, r * 2, r * 2)
      ctx.restore()
      drawVignette(ctx, 0.55)

      speech.draw(ctx, cam)
      drawHud(ctx, DATE_LINE, 'Little Park Street', phase === 'walk' ? 'To the table' : '')
      if (phase === 'choice') choice.draw(ctx)
      if (phase === 'done') drawCard(ctx, heading, outcome, 'End of the fourth scene \u00b7 Enter to continue')
      drawFade(ctx, fadeIn)

      if (phase === 'walk' && time < 6) {
        ctx.globalAlpha = Math.min(1, (6 - time) / 1.5)
        ctx.textAlign = 'center'
        ctx.font = `italic 17px ${FONT.heading}`
        ctx.fillStyle = C('parchment')
        ctx.fillText('Walk to the table', VIEW_W / 2, VIEW_H - 24)
        ctx.textAlign = 'left'
        ctx.globalAlpha = 1
      }
    },
  }

  // a linen cloth, a goose, loaves, a jug; a bread trencher at every place, filled or not
  function drawFeast(ctx) {
    const x = px(27) - cam.x
    const y = px(19) - cam.y
    const w = 6 * TILE
    ctx.fillStyle = C('coif')
    ctx.fillRect(x - 2, y + 1, w + 4, TILE - 2)
    ctx.fillStyle = withAlpha('#000000', 0.12)
    ctx.fillRect(x - 2, y + TILE - 4, w + 4, 2)
    // the goose
    ctx.fillStyle = '#8a5a2e'
    ctx.beginPath()
    ctx.ellipse(x + w / 2, y + 8, 12, 5, 0, 0, Math.PI * 2)
    ctx.fill()
    // loaves and a jug
    ctx.fillStyle = '#b08850'
    for (const dx of [10, 82]) {
      ctx.beginPath()
      ctx.arc(x + dx, y + 8, 4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = C('stone-dark')
    ctx.beginPath()
    ctx.arc(x + 70, y + 8, 3.5, 0, Math.PI * 2)
    ctx.fill()
    // trenchers at the six places
    ctx.fillStyle = '#a07c48'
    for (const tx of [28, 30, 32]) {
      ctx.fillRect(px(tx) - cam.x - 5, y + 2, 10, 4)
      ctx.fillRect(px(tx) - cam.x - 5, y + TILE - 6, 10, 4)
    }
  }

  // holly and ivy hung along the walls of the hall
  function drawGreenery(ctx) {
    const sprig = (sx, sy) => {
      ctx.fillStyle = '#2f4a2a'
      ctx.beginPath()
      ctx.ellipse(sx, sy, 5, 2.6, 0.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(sx + 4, sy + 2, 4, 2.2, -0.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#a8282a'
      ctx.beginPath()
      ctx.arc(sx + 2, sy + 1, 1.4, 0, Math.PI * 2)
      ctx.fill()
    }
    for (let tx = 25; tx <= 46; tx += 3) sprig(px(tx) - cam.x + 4, px(HOUSE.y0) - cam.y + 13)
    for (let ty = 9; ty <= 22; ty += 3) sprig(px(HOUSE.x1) - cam.x - 2, px(ty) - cam.y + 6)
    sprig(px(23) - cam.x + 12, px(12) - cam.y)
    sprig(px(23) - cam.x + 12, px(16) - cam.y)
  }
}
