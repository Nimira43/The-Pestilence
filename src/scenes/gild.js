// Scene 3 — The gild. St Mary's Hall, Coventry, Martinmas (11 November) 1348.
//
// The merchant gild of St Mary gathers in its hall. Walter comes with Alice, a sister of the
// gild. A brother back from London says the pestilence is there; two brothers argue about
// closing the bars; the gild's chaplain speaks of prayers; the master tells the gild what it
// will do if the pestilence comes. Alice's words as they leave depend on what Walter told her
// after the carrier.
//
// Fact: St Mary's Hall built 1340–42 for the gild; the 1340 licence allowed a gild "with a
// fraternity of brothers and sisters"; the pestilence in London around All Saints, many dying
// daily; new burial grounds outside London's walls; Edward III's daughter Joan died of it in
// Gascony, on her way to be married (September 1348); Gloucester shut out Bristol people;
// Coventry had bars, not walls; bishops ordered prayers and processions; the gilds gave their
// dead masses and the gild pall, and provided for members' widows and children (Gooder).
// Story: every named person and their words.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { addExposure } from '../core/state.js'
import { generateGildhall, createGildhallRenderer, HALL } from '../world/gildhall.js'
import { createRain } from '../world/rain.js'
import { moveBody, follow, recordTrail } from '../entities/movement.js'
import { createPerson, walkToTarget, faceTowards, drawPerson } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import {
  drawHud,
  drawVignette,
  drawFade,
  drawArrival,
  drawMurmur,
} from '../ui/hud.js'

const DATE_LINE = 'Martinmas, 1348'
const TALK_RANGE = 56

export function createGildScene({ household, onDone }) {
  const level = generateGildhall()
  const { map, spots } = level
  const renderer = createGildhallRenderer(level)
  const rain = createRain()
  const C = (n) => palette.get(n)

  const at = (k, opts) => createPerson({ x: spots[k].x, y: spots[k].y, ...opts })
  const walter = at('walter', { cloak: C('coventry-blue'), speed: 72, angle: -Math.PI / 2 })
  const alice = at('alice', {
    cloak: C('alice-green'),
    head: 'coif',
    speed: 72,
    angle: -Math.PI / 2,
  })
  const geoffrey = at('geoffrey', { cloak: C('madder'), angle: 0 })
  const listener = at('geoffreyListener', { cloak: C('cloak-grey'), angle: Math.PI })
  const barA = at('barA', { cloak: C('cloak-brown'), angle: Math.PI / 2 })
  const barB = at('barB', { cloak: C('cloak-green'), angle: -Math.PI / 2 })
  const chaplain = at('chaplain', { cloak: '#1e1a16', angle: Math.PI / 2 })
  const master = at('master', { cloak: C('woad'), angle: Math.PI / 2 })

  // the gild at table
  const cloaks = ['cloak-brown', 'cloak-green', 'cloak-grey', 'cloak-ochre', 'russet', 'woad', 'madder', 'hugh-brown']
  const facing = { e: 0, w: Math.PI, s: Math.PI / 2 }
  const seated = level.seats.map(([tx, ty, f, head], k) =>
    createPerson({
      x: tx * TILE,
      y: ty * TILE,
      cloak: C(cloaks[k % cloaks.length]),
      head: head ?? 'hood',
      angle: facing[f],
    }),
  )
  // servants carrying dishes from the kitchen
  const route = [
    spots.kitchenDoor,
    { x: 30 * TILE, y: 20 * TILE },
    { x: 30 * TILE, y: 12 * TILE + 4 },
    { x: 30 * TILE, y: 20 * TILE },
  ]
  const servants = [0, 2].map((start) => {
    const p = createPerson({
      x: route[start].x,
      y: route[start].y,
      cloak: C('cloak-grey'),
      head: 'bare',
      speed: 45,
    })
    p.leg = start
    return p
  })

  const speech = createSpeech({ household, listener: walter })
  const trail = []
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  // ---------- Conversations ----------
  const heardBristol = household.heard.has('bristol')
  const G = { who: geoffrey, label: 'Geoffrey le Spicer' }
  const groups = [
    {
      key: 'geoffrey',
      who: geoffrey,
      lines: [
        { ...G, text: 'I left London at All Saints. It\u2019s there, brothers. In the city itself.', key: 'london' },
        { who: listener, label: 'A brother', text: 'How many?' },
        { ...G, text: 'Many, every day. They\u2019re digging new burial grounds outside the walls.', key: 'burials' },
        { ...G, text: 'And they say the king\u2019s own daughter died of it in Gascony, on her way to be married.', key: 'princess' },
        ...(heardBristol
          ? [
              { who: walter, label: 'Walter', text: 'It was in Bristol at the Assumption. A carrier told it at Spon End.' },
              { ...G, text: 'Then it\u2019s coming up both roads at once.' },
            ]
          : []),
      ],
    },
    {
      key: 'bars',
      who: barA,
      lines: [
        { who: barA, label: 'A brother', text: 'Gloucester shut its gates against Bristol. We should close the bars to London men.', key: 'bars' },
        { who: barB, label: 'Another', text: 'And starve? Half our cloth goes down the London road.' },
        { who: barA, label: 'A brother', text: 'Better poor than dead.' },
        { who: barB, label: 'Another', text: 'We have bars, not walls. A man can walk round a bar through the fields.' },
      ],
    },
    {
      key: 'chaplain',
      who: chaplain,
      lines: [
        { who: chaplain, label: 'The gild\u2019s chaplain', text: 'The bishops are ordering prayers and processions against it, Master Walter.' },
        { who: chaplain, label: 'The gild\u2019s chaplain', text: 'Make your confession at Christmas. Don\u2019t leave it for Easter.' },
      ],
    },
  ]
  const MASTER = [
    { who: master, label: 'The master of the gild', loud: 5, text: 'Brothers and sisters. You have heard what is said of London.' },
    { who: master, label: 'The master of the gild', loud: 5, text: 'If the pestilence comes, this gild will do as it always has: a mass for every brother and sister, and our pall on every bier.' },
    { who: master, label: 'The master of the gild', loud: 5, text: 'No widow or child of this fraternity will be put out of doors. That is what we are for.', key: 'gild-promise' },
    { who: master, label: 'The master of the gild', loud: 5, text: 'God keep this town.' },
  ]

  // Alice, on the way out: what she says depends on what Walter told her in August
  function aliceLines() {
    const A = { who: alice, label: 'Alice' }
    const W = { who: walter, label: 'Walter' }
    const told = household.flags.toldAlice
    const knew = (household.flags.heardCarrier ?? 0) >= 2
    if (told === 'all')
      return [
        { ...A, text: 'Bristol at the Assumption. London by All Saints.' },
        { ...W, text: 'Coventry is not London.' },
        { ...A, text: 'Nor was London, once.' },
      ]
    if (told === 'little')
      return [
        { ...A, text: 'Your carrier\u2019s tale, at Bartholomew-tide. It wasn\u2019t only a tale, was it?' },
        { ...W, text: 'No.' },
      ]
    if (told === 'nothing' && knew)
      return [
        { ...A, text: 'You knew. At Bartholomew-tide you knew, and you said nothing.' },
        { ...W, text: 'I didn\u2019t want to frighten you.' },
        { ...A, text: 'I\u2019m frightened now, Walter.' },
      ]
    return [{ ...A, text: 'London. God help them.' }]
  }

  const done = new Set()
  let beat = 'mingle' // mingle → master → leave → fading
  let beatTime = 0
  let time = 0
  let fadeIn = 1.2
  let fadeOut = 0
  const setBeat = (b) => {
    beat = b
    beatTime = 0
  }

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  const inside = () => walter.y < (HALL.y1 + 1) * TILE
  const goal = () =>
    beat === 'mingle'
      ? 'Among the brothers and sisters of the gild'
      : beat === 'master'
        ? 'The master is speaking'
        : 'Home, to Little Park Street'

  // murmuring at the tables: a few people at a time, never near the one speaking
  const murmurs = seated.map(() => ({ t: Math.random() * 8 }))

  return {
    walter,
    update(dt) {
      time += dt
      beatTime += dt
      fadeIn = Math.max(0, fadeIn - dt)
      rain.update(dt)
      if (fadeOut > 0) {
        fadeOut += dt
        if (fadeOut > 1.4) onDone()
        return
      }

      // ---------- Walter, with Alice at his side ----------
      const axis = input.axis()
      moveBody(walter, map, axis.x, axis.y, dt)
      // he doesn't leave before the master has spoken
      if (beat !== 'leave' && walter.y > (HALL.y1 - 1) * TILE + 8)
        walter.y = (HALL.y1 - 1) * TILE + 8
      recordTrail(trail, walter)
      follow(alice, trail, 20)

      // ---------- Conversations, one at a time ----------
      if (beat === 'mingle' && !speech.busy()) {
        for (const g of groups) {
          if (done.has(g.key)) continue
          if (Math.hypot(g.who.x - walter.x, g.who.y - walter.y) > TALK_RANGE) continue
          done.add(g.key)
          for (const l of g.lines) if (l.who !== walter) faceTowards(l.who, walter.x, walter.y)
          speech.play(g.lines)
          break
        }
        // the master rises once Walter has heard London's news, or after a while
        if (!speech.busy() && (done.has('geoffrey') || beatTime > 75)) {
          setBeat('master')
          speech.play(MASTER, { onDone: () => setBeat('leave') })
        }
      }

      // ---------- Servants ----------
      for (const s of servants) {
        if (!s.target) {
          s.leg = (s.leg + 1) % route.length
          s.target = { ...route[s.leg] }
        }
        walkToTarget(s, map, dt)
      }

      // ---------- Hidden exposure: close to the man back from London ----------
      for (const [who, p] of [['walter', walter], ['alice', alice]]) {
        const d = Math.hypot(p.x - geoffrey.x, p.y - geoffrey.y)
        if (d < 48) addExposure(household, who, dt * (1 - d / 48))
      }

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)

      // ---------- Leaving ----------
      if (beat === 'leave' && !inside() && !speech.busy() && !done.has('alice')) {
        done.add('alice')
        faceTowards(alice, walter.x, walter.y)
        speech.play(aliceLines(), { onDone: () => (fadeOut = 0.001) })
      }

      for (const m of murmurs) m.t -= dt
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      for (const p of seated) drawPerson(ctx, p, cam)
      for (const p of [geoffrey, listener, barA, barB, chaplain, master, ...servants])
        drawPerson(ctx, p, cam)
      drawPerson(ctx, alice, cam)
      drawPerson(ctx, walter, cam)

      // dim November light; the hall lit by braziers and candles
      ctx.fillStyle = 'rgba(14,16,20,0.42)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      renderer.drawFires(ctx, cam, time)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (const l of level.lights) {
        const x = l.x - cam.x
        const y = l.y - cam.y
        const r = l.r + 6 * Math.sin(time * 6 + l.x)
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r)
        glow.addColorStop(0, withAlpha(C('rushlight'), 0.3 * l.s))
        glow.addColorStop(1, withAlpha(C('rushlight'), 0))
        ctx.fillStyle = glow
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
      ctx.restore()

      // rain outside the hall only
      const hx = HALL.x0 * TILE - cam.x
      const hy = HALL.y0 * TILE - cam.y
      const hw = (HALL.x1 - HALL.x0 + 1) * TILE
      const hh = (HALL.y1 - HALL.y0 + 1) * TILE
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, VIEW_W, VIEW_H)
      ctx.rect(hx, hy, hw, hh)
      ctx.clip('evenodd')
      rain.draw(ctx, 0.28)
      ctx.restore()
      drawVignette(ctx)

      // murmurs at the tables, away from whoever is speaking
      const speaking = speech.current()?.who
      seated.forEach((p, k) => {
        const m = murmurs[k]
        if (m.t < -2.2) m.t = 3 + Math.random() * 9
        if (m.t > 0 || m.t < -2.2) return
        if (speaking && Math.hypot(p.x - speaking.x, p.y - speaking.y) < 140) return
        const a = Math.min(1, (-m.t) / 0.3, (2.2 + m.t) / 0.3) * 0.55
        drawMurmur(ctx, p.x - cam.x, p.y - cam.y - 14, a)
      })

      speech.draw(ctx, cam)
      drawHud(ctx, DATE_LINE, inside() ? 'St Mary\u2019s Hall' : 'Bayley Lane', goal())
      drawArrival(ctx, time, 'St Mary\u2019s Hall', 'The gild of St Mary keeps Martinmas')
      drawFade(ctx, Math.max(fadeIn, fadeOut / 1.2))
    },
  }
}
