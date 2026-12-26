// Lichfield at Candlemas, 1349: the market by the inn, Dam Street over Minster Pool, the walled
// close, and the cathedral, drawn with its roof lifted off so you can walk in it.
//
// Fact: the cathedral of St Mary and St Chad, finished in the 1330s, with two west spires and
// a third over the crossing; the shrine of St Chad; Bishop Langton's wall round the close
// (licensed 1299); Minster Pool below it; St Mary's church in the market place; the vicars
// choral who sang the services. Reasoned: Dam Street as the causeway between pool and town
// to the close's south gate; the shrine behind the high altar; the plan and proportions,
// which are drawn, not surveyed.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { createRandom } from '../core/random.js'
import { createTilemap } from './tilemap.js'
import { T } from './tiles.js'
import { drawSpire } from './cathedral.js'

const W = 60
const H = 46
export const NAVE = { x0: 15, x1: 33, y0: 8, y1: 16 } // the nave's floor, in tiles

export function generateLichfield() {
  const map = createTilemap(W, H)
  const { set, get } = map
  const fill = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t)
  }
  const objects = []
  const piers = []

  // ---------- The close: frosted grass inside the wall ----------
  fill(0, 0, W - 1, 24, T.FIELD)
  fill(2, 2, W - 3, 2, T.WALL)
  fill(2, 2, 2, 24, T.WALL)
  fill(W - 3, 2, W - 3, 24, T.WALL)
  fill(2, 24, W - 3, 24, T.WALL)
  fill(8, 24, 9, 24, T.TRACK) // the south gate
  objects.push({ kind: 'gate', x0: 7, y0: 24, x1: 10, y1: 24 })
  fill(8, 12, 9, 23, T.TRACK) // the path to the west front
  fill(8, 11, 13, 13, T.TRACK)
  // a few clergy houses in the close
  for (const [x0, y0] of [[4, 4], [4, 17], [42, 21], [50, 20]]) {
    fill(x0, y0, x0 + 3, y0 + 2, T.BUILDING)
    objects.push({ kind: 'house', x0, y0, x1: x0 + 3, y1: y0 + 2, roof: 'roof-tile' })
  }

  // ---------- The cathedral ----------
  const wallBox = (x0, y0, x1, y1) => {
    fill(x0, y0, x1, y0, T.WALL)
    fill(x0, y1, x1, y1, T.WALL)
    fill(x0, y0, x0, y1, T.WALL)
    fill(x1, y0, x1, y1, T.WALL)
  }
  // nave and aisles
  fill(14, 7, 33, 17, T.FLOOR)
  fill(14, 7, 33, 7, T.WALL)
  fill(14, 17, 33, 17, T.WALL)
  fill(14, 7, 14, 17, T.WALL)
  fill(14, 11, 14, 13, T.DOOR) // the west door
  // west towers, solid, with their spires
  fill(11, 5, 14, 8, T.WALL)
  fill(11, 16, 14, 19, T.WALL)
  objects.push({ kind: 'tower', x0: 11, y0: 5, x1: 14, y1: 8 })
  objects.push({ kind: 'tower', x0: 11, y0: 16, x1: 14, y1: 19 })
  // crossing and transepts
  fill(34, 4, 37, 20, T.FLOOR)
  wallBox(33, 3, 38, 21)
  fill(33, 8, 33, 16, T.FLOOR) // open to the nave
  // choir, behind the stone screen (the pulpitum)
  fill(38, 9, 48, 15, T.FLOOR)
  fill(38, 8, 49, 8, T.WALL)
  fill(38, 16, 49, 16, T.WALL)
  fill(38, 9, 38, 15, T.FURN)
  fill(38, 11, 38, 13, T.FLOOR) // the doorway through the screen
  objects.push({ kind: 'pulpitum', x0: 38, y0: 9, x1: 38, y1: 15 })
  fill(40, 9, 45, 9, T.FURN)
  fill(40, 15, 45, 15, T.FURN)
  objects.push({ kind: 'stalls', x0: 40, y0: 9, x1: 45, y1: 9 })
  objects.push({ kind: 'stalls', x0: 40, y0: 15, x1: 45, y1: 15 })
  fill(47, 11, 47, 13, T.FURN)
  objects.push({ kind: 'altar', x0: 47, y0: 11, x1: 47, y1: 13 })
  // the Lady Chapel, and St Chad's shrine
  fill(49, 10, 54, 14, T.FLOOR)
  fill(49, 9, 55, 9, T.WALL)
  fill(49, 15, 55, 15, T.WALL)
  fill(55, 9, 55, 15, T.WALL)
  fill(51, 12, 52, 12, T.FURN)
  objects.push({ kind: 'shrine', x0: 51, y0: 12, x1: 52, y1: 12 })
  // the nave arcade
  for (let x = 17; x <= 32; x += 3)
    for (const y of [10, 14]) {
      set(x, y, T.FURN)
      piers.push({ tx: x, ty: y })
    }
  for (const [x, y] of [[34, 8], [37, 8], [34, 16], [37, 16]]) {
    set(x, y, T.FURN)
    piers.push({ tx: x, ty: y, big: true }) // the great piers under the central spire
  }

  // ---------- Minster Pool, and Dam Street across it ----------
  fill(0, 25, W - 1, 26, T.FIELD)
  fill(0, 27, W - 1, 31, T.WATER)
  fill(7, 25, 10, 36, T.TRACK)

  // ---------- The town: the market place, St Mary's, the inn ----------
  fill(0, 32, W - 1, H - 1, T.FIELD)
  fill(0, 36, W - 1, 41, T.TRACK)
  fill(7, 32, 10, 36, T.TRACK)
  const houses = [
    [2, 32, 5, 35], [12, 32, 16, 35], [18, 32, 22, 35], [24, 32, 29, 35], [31, 32, 35, 35],
    [37, 32, 42, 35], [44, 32, 48, 35], [50, 32, 55, 35],
    [12, 42, 16, 45], [18, 42, 23, 45], [40, 42, 45, 45], [47, 42, 51, 45], [53, 42, 57, 45],
  ]
  houses.forEach(([x0, y0, x1, y1], k) => {
    fill(x0, y0, x1, y1, T.BUILDING)
    objects.push({ kind: 'house', x0, y0, x1, y1, roof: k % 3 === 1 ? 'roof-tile' : 'thatch' })
  })
  fill(3, 42, 10, 45, T.BUILDING)
  objects.push({ kind: 'house', x0: 3, y0: 42, x1: 10, y1: 45, roof: 'roof-tile', inn: true })
  fill(26, 37, 36, 40, T.BUILDING)
  objects.push({ kind: 'church', x0: 26, y0: 37, x1: 36, y1: 40 })
  fill(0, 0, 0, H - 1, T.TREE)
  fill(W - 1, 0, W - 1, H - 1, T.TREE)

  map.speedAt = () => 1
  const px = (t) => t * TILE + 8

  // the congregation in the nave: [tx, ty, head]; the better sort to the front
  const congregation = [
    [31.2, 9.0], [31.0, 11.6, 'coif'], [30.6, 12.8], [31.4, 15.4, 'coif'], [29.6, 11.0],
    [28.4, 9.2, 'coif'], [28.0, 12.2], [27.6, 15.6], [26.8, 11.2, 'coif'], [25.2, 12.8],
    [24.4, 9.6], [24.6, 15.2, 'coif'], [22.0, 11.4], [21.4, 12.8, 'coif'], [21.6, 15.8],
    [19.2, 9.4, 'coif'], [18.6, 11.8], [19.0, 15.2], [16.6, 12.6, 'coif'], [16.4, 9.2],
    [35.2, 18.8], [36.4, 19.4, 'coif'], [35.6, 6.0],
  ]

  return {
    map,
    objects,
    piers,
    congregation,
    spots: {
      walter: { x: px(9) + 2, y: px(41) + 2 },
      hugh: { x: px(10) + 6, y: px(41) + 2 },
      henry: { x: px(30), y: px(13) + 4 },
      henryOut: { x: px(10) + 4, y: px(12) },
      walterDebt: { x: px(11) + 8, y: px(12) + 2 },
      pilgrim: { x: px(20) + 4, y: px(16) },
      vicar: { x: px(24) + 4, y: px(8) + 4 },
      clerk: { x: px(25) + 10, y: px(8) + 6 },
      priest: { x: px(39) + 4, y: px(12) },
      choir: [[41, 10.4], [43, 10.4], [45, 10.4], [41, 13.6], [43, 13.6], [45, 13.6]],
    },
    gate: { x: px(8) + 8, y: px(24) },
    westDoor: { x: px(14), y: px(12) },
    altar: { x: px(47), y: px(12) },
    // townsfolk walking up to the cathedral: waypoints in tiles
    walkers: [
      [[20, 38.4], [9, 38], [8.6, 26], [8.6, 14], [12, 12], [16, 12.4]],
      [[40, 39], [9.4, 39], [9.4, 26], [9.4, 14], [12.5, 12.4], [16, 11.6]],
      [[3, 39.2], [8.2, 37.5], [8.2, 25], [8.2, 13], [13, 12], [16.5, 13]],
      [[52, 38], [10, 37.8], [9, 26], [9, 13.4], [13, 13], [16, 13.2]],
    ],
  }
}

export function createLichfieldRenderer(level) {
  const { map } = level
  const layer = document.createElement('canvas')
  layer.width = map.pxW
  layer.height = map.pxH
  const g = layer.getContext('2d')
  const rng = createRandom(0x11c4)
  const C = (n) => palette.get(n)
  const frost = (x, y, n, a) => {
    g.fillStyle = withAlpha('#e8eef0', a)
    for (let k = 0; k < n; k++) g.fillRect(x + rng.int(0, 15), y + rng.int(0, 15), 1, 1)
  }

  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.get(tx, ty)
      const x = tx * TILE
      const y = ty * TILE
      if (t === T.FIELD || t === T.TREE || t === T.BUILDING) {
        g.fillStyle = (tx + ty) % 5 ? '#5d6a5a' : '#64705e'
        g.fillRect(x, y, TILE, TILE)
        frost(x, y, 7, 0.45)
      } else if (t === T.TRACK) {
        g.fillStyle = C('arden-track')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = C('arden-rut')
        for (let k = 0; k < 4; k++) g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 2, 1)
        frost(x, y, 4, 0.25)
        if (rng.chance(0.06)) {
          g.fillStyle = withAlpha('#c8d6dc', 0.85)
          g.beginPath()
          g.ellipse(x + 8, y + 8, rng.int(3, 6), rng.int(2, 3), 0, 0, Math.PI * 2)
          g.fill()
        }
      } else if (t === T.WATER) {
        g.fillStyle = '#25384a'
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#8fa6b0', 0.4)
        g.fillRect(x + rng.int(0, 8), y + rng.int(2, 13), 6, 1)
        // ice along the edges of the pool
        g.fillStyle = withAlpha('#c8d6dc', 0.7)
        if (map.get(tx, ty - 1) !== T.WATER) g.fillRect(x, y, TILE, 5)
        if (map.get(tx, ty + 1) !== T.WATER) g.fillRect(x, y + TILE - 5, TILE, 5)
      } else if (t === T.FLOOR || t === T.FURN || t === T.DOOR) {
        // the cathedral floor: pale stone, darker in the choir
        g.fillStyle = tx >= 38 ? '#8a8376' : '#958e80'
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#000000', 0.16)
        g.fillRect(x, y + TILE - 1, TILE, 1)
        g.fillRect(x + (ty % 2) * 8, y, 1, TILE)
      }
    }
  }

  // red sandstone walls: the close wall and the cathedral
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      if (map.get(tx, ty) !== T.WALL) continue
      const x = tx * TILE
      const y = ty * TILE
      g.fillStyle = C('sandstone-dark')
      g.fillRect(x, y, TILE, TILE)
      g.fillStyle = C('sandstone')
      g.fillRect(x + 1, y + 1, TILE - 2, TILE - 2)
      g.fillStyle = withAlpha('#000000', 0.18)
      g.fillRect(x, y + 7, TILE, 1)
      g.fillRect(x + (ty % 2 ? 4 : 11), y, 1, TILE)
      if (ty <= 2 || ty === 24 || tx === 2 || tx === map.w - 3) {
        // the close wall's frosted coping
        g.fillStyle = withAlpha('#e8eef0', 0.25)
        g.fillRect(x, y, TILE, 3)
      }
    }
  }
  // tall windows: glass in the nave and choir walls, catching the cold light
  for (let x = 16; x <= 32; x += 3) {
    for (const y of [7, 17]) {
      g.fillStyle = '#3c4c6a'
      g.fillRect(x * TILE + 4, y * TILE + 5, 8, 6)
      g.fillStyle = withAlpha('#a8282a', 0.6)
      g.fillRect(x * TILE + 6, y * TILE + 6, 4, 2)
    }
  }
  for (let x = 40; x <= 48; x += 2) {
    for (const y of [8, 16]) {
      g.fillStyle = '#3c4c6a'
      g.fillRect(x * TILE + 4, y * TILE + 5, 8, 6)
      g.fillStyle = withAlpha(C('weld'), 0.6)
      g.fillRect(x * TILE + 6, y * TILE + 7, 4, 2)
    }
  }

  // nave piers and the four great piers of the crossing
  for (const p of level.piers) {
    const cx = p.tx * TILE + 8
    const cy = p.ty * TILE + 8
    const r = p.big ? 10 : 7
    g.fillStyle = withAlpha('#000000', 0.35)
    g.beginPath()
    g.arc(cx + 2, cy + 2, r, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#6e665a'
    g.beginPath()
    g.arc(cx, cy, r, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = withAlpha('#ffffff', 0.12)
    g.beginPath()
    g.arc(cx - 2, cy - 2, r * 0.5, 0, Math.PI * 2)
    g.fill()
  }
  // where the central spire stands overhead: its outline on the crossing floor
  g.strokeStyle = withAlpha('#000000', 0.15)
  g.lineWidth = 2
  g.strokeRect(34 * TILE + 8, 8 * TILE + 8, 3 * TILE, 8 * TILE)

  for (const o of level.objects) {
    const x = o.x0 * TILE
    const y = o.y0 * TILE
    const w = (o.x1 - o.x0 + 1) * TILE
    const h = (o.y1 - o.y0 + 1) * TILE
    switch (o.kind) {
      case 'tower':
        drawSpire(g, x + w / 2, y + h / 2, w, 1.4)
        break
      case 'pulpitum':
        g.fillStyle = C('stone-dark')
        g.fillRect(x + 2, y, 12, h)
        g.fillStyle = C('stone')
        g.fillRect(x + 4, y + 2, 8, h - 4)
        g.fillStyle = '#8a8376'
        g.fillRect(x + 2, 11 * TILE, 12, 3 * TILE) // the doorway
        g.fillStyle = C('weld')
        g.fillRect(x + 6, 10 * TILE + 2, 4, 8) // the rood above
        break
      case 'stalls':
        g.fillStyle = withAlpha('#000000', 0.3)
        g.fillRect(x + 2, y + 2, w, h)
        g.fillStyle = C('timber')
        g.fillRect(x, y, w, h)
        g.fillStyle = withAlpha('#000000', 0.25)
        for (let xx = x + 6; xx < x + w; xx += 8) g.fillRect(xx, y, 1, h)
        break
      case 'altar':
        g.fillStyle = withAlpha('#000000', 0.35)
        g.fillRect(x + 3, y + 3, w, h)
        g.fillStyle = C('stone')
        g.fillRect(x, y, w, h)
        g.fillStyle = C('coif')
        g.fillRect(x + 2, y + 2, w - 4, h - 4)
        g.fillStyle = C('weld')
        g.fillRect(x + 6, y + h / 2 - 5, 4, 10)
        g.fillRect(x + 3, y + h / 2 - 1, 10, 2)
        break
      case 'shrine':
        // St Chad's shrine: a gilded chest on a stone base
        g.fillStyle = withAlpha('#000000', 0.35)
        g.fillRect(x + 3, y + 3, w, h)
        g.fillStyle = C('stone-dark')
        g.fillRect(x - 2, y - 2, w + 4, h + 4)
        g.fillStyle = C('weld')
        g.fillRect(x + 2, y + 2, w - 4, h - 4)
        g.fillStyle = withAlpha('#ffffff', 0.25)
        g.fillRect(x + 4, y + 4, w - 8, 2)
        break
      case 'gate':
        g.fillStyle = C('sandstone-dark')
        g.fillRect(x, y - 4, TILE, TILE + 8)
        g.fillRect(x + w - TILE, y - 4, TILE, TILE + 8)
        break
      case 'house': {
        g.fillStyle = withAlpha('#000000', 0.4)
        g.fillRect(x + 4, y + 4, w, h)
        g.fillStyle = C(o.roof)
        g.fillRect(x, y, w, h)
        g.fillStyle = withAlpha('#000000', 0.25)
        g.fillRect(x, y + h / 2, w, h / 2)
        g.fillStyle = withAlpha('#000000', 0.35)
        g.fillRect(x, y + h / 2 - 1, w, 2)
        g.fillStyle = withAlpha('#e8eef0', 0.3)
        g.fillRect(x, y, w, h / 2) // frost on the roof
        if (o.inn) {
          // the inn's bush on a pole: the old sign of a house selling ale and wine
          g.fillStyle = C('timber')
          g.fillRect(x + w - 30, y - 6, 2, 10)
          g.fillStyle = '#2f4a2a'
          g.beginPath()
          g.arc(x + w - 29, y - 8, 5, 0, Math.PI * 2)
          g.fill()
        }
        break
      }
      case 'church':
        // St Mary's in the market place: grey stone, a small west tower
        g.fillStyle = withAlpha('#000000', 0.4)
        g.fillRect(x + 5, y + 5, w, h)
        g.fillStyle = C('stone')
        g.fillRect(x + TILE * 2, y, w - TILE * 2, h)
        g.fillStyle = withAlpha('#000000', 0.22)
        g.fillRect(x + TILE * 2, y + h / 2, w - TILE * 2, h / 2)
        g.fillStyle = C('stone-dark')
        g.fillRect(x, y + 10, TILE * 2 + 4, h - 20)
        g.fillStyle = withAlpha('#e8eef0', 0.25)
        g.fillRect(x + TILE * 2, y, w - TILE * 2, h / 2)
        g.fillStyle = C('limewash')
        g.fillRect(x + w - 6, y + h / 2 - 5, 2, 10)
        g.fillRect(x + w - 9, y + h / 2 - 2, 8, 2)
        break
      default:
        break
    }
  }

  return {
    drawBase(ctx, cam) {
      ctx.drawImage(layer, cam.x, cam.y, cam.viewW, cam.viewH, 0, 0, cam.viewW, cam.viewH)
    },
  }
}
