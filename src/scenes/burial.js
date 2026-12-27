// Scene 6, part one — Lady Day, 25 March 1349. St Michael's churchyard.
//
// The passing bell has tolled since first light. Walter walks up Bayley Lane to see who it is
// for, and finds a burial in the north churchyard among the fresh graves: Nicholas le Deyster,
// who dyed woad beside Roger in Spon Street, under the gild's pall. The gild's chaplain says
// the office; the sexton waits with his spade; Roger and Geoffrey le Spicer stand with the
// brothers of the gild. Afterwards Walter can speak to them, or go home.
//
// Fact: Coventry's deeds jump from 13 in February 1349 to 55 in May; Gooder reads this as the
// pestilence arriving in March; Spon Street was the worst-hit street. The gilds buried their
// members under a gild pall and cared for their widows and children. The vill of Spon lay in
// St Michael's parish. "Requiem aeternam" and "In paradisum" belong to the burial office. Most
// people were buried in a shroud, without a coffin. Reasoned: the passing bell; burials on the
// north side; the swellings and fever as people then described them. Story: Nicholas, his
// widow, and every word spoken.

import { TILE, VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { addExposure } from '../core/state.js'
import { generateChurch, createChurchRenderer } from '../world/church.js'
import { createRain } from '../world/rain.js'
import { moveBody } from '../entities/movement.js'
import { createPerson, faceTowards, drawPerson } from '../entities/person.js'
import { createSpeech } from '../ui/speech.js'
import { drawHud, drawVignette, drawFade, drawArrival } from '../ui/hud.js'

const DATE_LINE = 'Lady Day, 1349'
const TALK_RANGE = 52

export function createBurialScene({ household, onDone }) {
  const level = generateChurch({ spring: true })
  const { map } = level
  const renderer = createChurchRenderer(level, { spring: true })
  const rain = createRain()
  const C = (n) => palette.get(n)
  const px = (t) => t * TILE + 8
  const B = level.burial
  const CHURCH = level.church
  const LANE = level.laneY
  const grave = { x: level.openGrave.tx * TILE + 16, y: level.openGrave.ty * TILE + 8 }

  // Walter comes up Bayley Lane from Little Park Street
  const walter = createPerson({ x: px(57), y: px(LANE) + 6, cloak: C('coventry-blue'), speed: 70, angle: Math.PI })
  const mk = (spot, cloak, head = 'hood', face = grave) => {
    const p = createPerson({ ...spot, cloak: C(cloak) ?? cloak, head })
    faceTowards(p, face.x, face.y)
    return p
  }
  const chaplain = mk(B.chaplain, 'coif', 'bare')
  const widow = mk(B.widow, 'cloak-grey', 'coif')
  const child = mk(B.child, 'russet', 'bare')
  const roger = mk(B.roger, 'woad')
  const geoffrey = mk(B.geoffrey, 'madder')
  const sexton = mk(B.sexton, 'cloak-brown', 'bare')
  const brothers = B.brothers.map(([x, y], k) => mk({ x, y }, ['cloak-green', 'russet', 'cloak-ochre', 'hugh-brown'][k]))
  const mourners = [chaplain, widow, child, roger, geoffrey, sexton, ...brothers]

  const speech = createSpeech({ household, listener: walter })
  const cam = { x: 0, y: 0, viewW: VIEW_W, viewH: VIEW_H }

  const W = { who: walter, label: 'Walter' }
  const R = { who: roger, label: 'Roger le Deyster' }
  const OFFICE = [
    { who: chaplain, label: 'The gild\u2019s chaplain', loud: 4, hold: 4, text: 'Requiem aeternam dona ei, Domine, et lux perpetua luceat ei.' },
    { who: chaplain, label: 'The gild\u2019s chaplain', loud: 4, hold: 4, text: 'In paradisum deducant te angeli.' },
  ]
  const groups = [
    {
      key: 'roger',
      who: roger,
      lines: [
        { ...R, text: 'Master Walter. Nicholas dyed woad beside me for nine years.' },
        { ...R, text: 'On Monday he was at the vat. By Thursday he couldn\u2019t lift his head.' },
        { ...R, key: 'swelling', text: 'It came up under his arm, a swelling like an egg. Then the fever, and then he was raving.' },
        { ...R, key: 'sponSick', text: 'There are three more sick in Spon Street. Three that I know of.' },
        { ...W, text: 'God keep you, Roger. Keep away from them if you can.' },
        { ...R, text: 'Keep away from my neighbours? How, master?' },
      ],
    },
    {
      key: 'geoffrey',
      who: geoffrey,
      lines: [
        { who: geoffrey, label: 'Geoffrey le Spicer', key: 'asLondon', text: 'It\u2019s as it was in London, Walter. Just so. One in a street, then the house next door, then the next.' },
        { who: geoffrey, label: 'Geoffrey le Spicer', text: 'I said at Christmas it had stopped at the Thames. God forgive me.' },
      ],
    },
    {
      key: 'widow',
      who: widow,
      lines: [
        { who: widow, label: 'Nicholas\u2019s widow', text: 'He made his confession, master. The chaplain came in time. God be thanked for that.' },
      ],
    },
    {
      key: 'sexton',
      who: sexton,
      lines: [
        { who: sexton, label: 'The sexton', key: 'fiveGraves', text: 'That\u2019s the fifth I\u2019ve dug since Sunday, master. I never dug so many in Lent.' },
      ],
    },
    {
      key: 'chaplain',
      who: chaplain,
      lines: [
        { who: chaplain, label: 'The gild\u2019s chaplain', text: 'The gild will see to his widow and the child, as the master promised at Martinmas.' },
        { who: chaplain, label: 'The gild\u2019s chaplain', text: 'That is what the gild is for, Master Walter. Pray it is enough.' },
      ],
    },
  ]

  let beat = 'walk' // walk → office → lowering → after
  let beatTime = 0
  let time = 0
  let fadeIn = 1.2
  let fadeOut = 0
  let bierFull = true
  const done = new Set()
  const setBeat = (b) => {
    beat = b
    beatTime = 0
  }

  const inside = (p) =>
    p.x > CHURCH.x0 * TILE && p.x < (CHURCH.x1 + 1) * TILE && p.y > CHURCH.y0 * TILE && p.y < (CHURCH.y1 + 1) * TILE
  const placeName = () =>
    inside(walter) ? 'St Michael\u2019s, in Lent' : walter.y > (LANE - 0.5) * TILE ? 'Bayley Lane' : 'St Michael\u2019s churchyard'
  const goal = () =>
    beat === 'walk'
      ? 'To the churchyard, where the bell is tolling'
      : beat === 'after'
        ? 'Speak to the mourners, or go home (east)'
        : ''

  const updateCamera = () => {
    cam.x = Math.max(0, Math.min(map.pxW - VIEW_W, walter.x - VIEW_W / 2))
    cam.y = Math.max(0, Math.min(map.pxH - VIEW_H, walter.y - VIEW_H / 2))
  }
  updateCamera()

  return {
    walter,
    update(dt) {
      time += dt
      beatTime += dt
      fadeIn = Math.max(0, fadeIn - dt)
      rain.update(dt)
      if (fadeOut > 0) {
        fadeOut += dt
        if (fadeOut > 1.2) onDone()
        return
      }

      if (beat === 'walk' || beat === 'after') {
        const axis = input.axis()
        moveBody(walter, map, axis.x, axis.y, dt)
      } else faceTowards(walter, grave.x, grave.y)

      const toGrave = Math.hypot(walter.x - grave.x, walter.y - grave.y)
      if (beat === 'walk' && (toGrave < 130 || time > 75)) {
        setBeat('office')
        speech.play(OFFICE, { onDone: () => setBeat('lowering') })
      }
      if (beat === 'lowering' && beatTime > 1.5) bierFull = false
      if (beat === 'lowering' && beatTime > 7) {
        setBeat('after')
        for (const p of mourners) faceTowards(p, grave.x, grave.y)
      }

      // after the burial: whoever Walter goes up to speaks with him
      if (beat === 'after' && !speech.busy()) {
        for (const g of groups) {
          if (done.has(g.key)) continue
          if (Math.hypot(g.who.x - walter.x, g.who.y - walter.y) > TALK_RANGE) continue
          done.add(g.key)
          faceTowards(g.who, walter.x, walter.y)
          speech.play(g.lines, { onDone: () => faceTowards(g.who, grave.x, grave.y) })
          break
        }
      }
      // home: east along Bayley Lane, towards Little Park Street
      if (beat === 'after' && walter.x > 57.5 * TILE && walter.y > (LANE - 0.5) * TILE && !speech.busy()) fadeOut = 0.001

      // close to those who sat with the dying, and to the dead under the pall
      const near = (p, r) => Math.max(0, 1 - Math.hypot(p.x - walter.x, p.y - walter.y) / r)
      addExposure(household, 'walter', dt * (0.6 * near(widow, 48) + 0.4 * near(roger, 48)))
      if (bierFull) addExposure(household, 'walter', dt * 0.3 * near(B.bier, 40))

      if (input.pressed('Space') || input.pressed('Enter')) speech.advance()
      speech.update(dt)
      updateCamera()
    },

    draw(ctx) {
      renderer.drawBase(ctx, cam)
      drawBier(ctx)
      for (const p of mourners) {
        if (p === child) {
          ctx.save()
          ctx.translate(p.x - cam.x, p.y - cam.y)
          ctx.scale(0.75, 0.75)
          drawPerson(ctx, { ...p, x: 0, y: 0 }, { x: 0, y: 0, viewW: 1e6, viewH: 1e6 })
          ctx.restore()
        } else drawPerson(ctx, p, cam)
      }
      drawPerson(ctx, walter, cam)

      // a grey, wet morning in March
      ctx.fillStyle = 'rgba(18,22,28,0.32)'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      const cx0 = CHURCH.x0 * TILE - cam.x
      const cy0 = CHURCH.y0 * TILE - cam.y
      const cw = (CHURCH.x1 - CHURCH.x0 + 1) * TILE
      const ch = (CHURCH.y1 - CHURCH.y0 + 1) * TILE
      ctx.fillStyle = 'rgba(8,8,10,0.18)'
      ctx.fillRect(cx0, cy0, cw, ch)
      drawBell(ctx)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, VIEW_W, VIEW_H)
      ctx.rect(cx0, cy0, cw, ch)
      ctx.clip('evenodd')
      rain.draw(ctx, 0.16)
      ctx.restore()
      drawVignette(ctx, 0.55)

      speech.draw(ctx, cam)
      drawHud(ctx, DATE_LINE, placeName(), goal())
      if (beat === 'lowering')
        drawCaption(ctx, 'They lower him in his shroud. The gild\u2019s pall is folded and carried back into the church.', beatTime)
      drawArrival(ctx, time, 'Lady Day', 'The bell at St Michael\u2019s is tolling.')
      drawFade(ctx, Math.max(fadeIn / 1.2, fadeOut / 1.2))
    },
  }

  // the bier under the gild's pall: black cloth, a gold cross, a border of gold
  function drawBier(ctx) {
    const x = B.bier.x - cam.x
    const y = B.bier.y - cam.y
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = withAlpha('#000000', 0.35)
    ctx.fillRect(-18, -5, 40, 16)
    ctx.fillStyle = C('timber')
    ctx.fillRect(-22, -6, 4, 14) // the bier's handles
    ctx.fillRect(18, -6, 4, 14)
    ctx.fillRect(-20, -8, 40, 16)
    if (bierFull) {
      ctx.fillStyle = '#16131a'
      ctx.fillRect(-17, -10, 34, 20)
      ctx.strokeStyle = C('weld')
      ctx.lineWidth = 1.5
      ctx.strokeRect(-15.5, -8.5, 31, 17)
      ctx.fillStyle = C('weld')
      ctx.fillRect(-9, -1.5, 18, 3)
      ctx.fillRect(-1.5, -6, 3, 12)
    }
    ctx.restore()
    // in the grave: the shroud, once he is lowered
    if (!bierFull) {
      ctx.fillStyle = '#d8d0bc'
      ctx.fillRect(grave.x - 12 - cam.x, grave.y - 3 - cam.y, 24, 6)
    }
  }

  // the passing bell: a slow pulse at the west end, until he is in the ground
  function drawBell(ctx) {
    if (beat === 'after') return
    const t = (time % 4) / 4
    const x = (CHURCH.x0 + 1) * TILE - cam.x
    const y = (CHURCH.y0 + 10) * TILE - cam.y
    ctx.strokeStyle = withAlpha(C('parchment'), 0.35 * (1 - t))
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y, 10 + t * 70, 0, Math.PI * 2)
    ctx.stroke()
  }

  function drawCaption(ctx, text, t) {
    const a = Math.min(1, t / 0.6, (7 - t) / 0.6)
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
