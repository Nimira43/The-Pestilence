// St Mary's Hall, Bayley Lane, Coventry: the hall of the merchant gild of St Mary.
//
// Fact: built 1340–42 for the gild; the great hall probably timber-framed, raised over a
// stone undercroft; a stone kitchen beside it; St Michael's church across Bayley Lane.
// Reasoned: the layout for a feast (high table on a dais, long tables down each side,
// braziers on the boarded floor of an upper hall).

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { createRandom } from '../core/random.js'
import { createTilemap } from './tilemap.js'
import { T } from './tiles.js'

const W = 60
const H = 40
export const HALL = { x0: 10, y0: 6, x1: 49, y1: 26 }

export function generateGildhall() {
  const map = createTilemap(W, H)
  const { set } = map
  const fill = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t)
  }
  const objects = []

  fill(0, 0, W - 1, H - 1, T.YARD) // courtyards and lanes
  fill(0, 34, W - 1, H - 1, T.TRACK) // Bayley Lane
  fill(0, 0, 8, 26, T.BUILDING) // neighbouring buildings
  fill(0, 29, 7, 33, T.BUILDING) // the corner of St Michael's churchyard wall
  fill(51, 0, W - 1, 12, T.BUILDING)

  // the hall
  const { x0, y0, x1, y1 } = HALL
  fill(x0, y0, x1, y1, T.FLOOR)
  fill(x0, y0, x1, y0, T.WALL)
  fill(x0, y1, x1, y1, T.WALL)
  fill(x0, y0, x0, y1, T.WALL)
  fill(x1, y0, x1, y1, T.WALL)
  // the entrance from the courtyard (stairs up from the undercroft door)
  fill(29, y1, 30, y1, T.DOOR)
  // the service door to the kitchen
  set(x1, 20, T.DOOR)

  const furn = (kind, a, b, c, d, extra = {}) => {
    fill(a, b, c, d, T.FURN)
    objects.push({ kind, x0: a, y0: b, x1: c, y1: d, ...extra })
  }
  // the dais and high table at the north end
  objects.push({ kind: 'dais', x0: 11, y0: 7, x1: 48, y1: 11 })
  furn('hightable', 19, 9, 40, 9)
  // long tables down each side, benches on the inner side
  furn('table', 14, 14, 14, 23)
  furn('table', 45, 14, 45, 23)
  furn('bench', 15, 14, 15, 23)
  furn('bench', 44, 14, 44, 23)
  furn('bench', 13, 14, 13, 23)
  furn('bench', 46, 14, 46, 23)
  // braziers on the boarded floor
  fill(24, 17, 24, 17, T.HEARTH)
  fill(35, 17, 35, 17, T.HEARTH)
  objects.push({ kind: 'brazier', x0: 24, y0: 17, x1: 24, y1: 17 })
  objects.push({ kind: 'brazier', x0: 35, y0: 17, x1: 35, y1: 17 })
  // a cupboard of plate on the dais
  furn('cupboard', 44, 7, 47, 7)

  // the stone kitchen beside the hall
  fill(50, 14, 57, 26, T.BUILDING)
  objects.push({ kind: 'kitchen', x0: 50, y0: 14, x1: 57, y1: 26 })

  map.speedAt = () => 1
  const px = (t) => t * TILE + 8

  return {
    map,
    objects,
    // the gild, seated: [tx, ty, facing ('e' | 'w' | 's'), head]
    seats: [
      // west table: brothers on the inner bench (facing west), sisters among them
      [15.6, 14.5, 'w'], [15.6, 16, 'w', 'coif'], [15.6, 19.5, 'w'], [15.6, 21, 'w', 'coif'], [15.6, 22.5, 'w'],
      [13.4, 15, 'e', 'coif'], [13.4, 18, 'e'], [13.4, 21.5, 'e'],
      // east table
      [44.4, 14.5, 'e'], [44.4, 19, 'e', 'coif'], [44.4, 20.5, 'e'], [44.4, 22.5, 'e'],
      [46.6, 15, 'w'], [46.6, 18.5, 'w', 'coif'], [46.6, 21.5, 'w'],
      // high table, facing down the hall
      [22, 8.3, 's'], [26, 8.3, 's'], [33.5, 8.3, 's'], [37, 8.3, 's', 'coif'],
    ],
    spots: {
      walter: { x: px(29) + 8, y: px(24) },
      alice: { x: px(31), y: px(24) + 6 },
      // Geoffrey le Spicer, back from London, standing by the west table
      geoffrey: { x: px(17) + 4, y: px(17) + 8 },
      geoffreyListener: { x: px(18) + 6, y: px(19) },
      // two brothers arguing about the bars, by the east table
      barA: { x: px(42), y: px(16) },
      barB: { x: px(41), y: px(18) },
      // the gild's chaplain, on the dais steps
      chaplain: { x: px(17), y: px(11) + 4 },
      // the master of the gild, at the centre of the high table
      master: { x: px(30) - 8, y: px(8) - 3 },
      kitchenDoor: { x: px(48), y: px(20) },
    },
    exitY: (y1 + 1) * TILE + 4, // stepping out below this leaves the hall
    lights: [
      { x: px(24), y: px(17), r: 170, s: 0.7 },
      { x: px(35), y: px(17), r: 170, s: 0.7 },
      { x: px(24), y: px(9), r: 90, s: 0.5 }, // candles on the high table
      { x: px(35), y: px(9), r: 90, s: 0.5 },
    ],
  }
}

export function createGildhallRenderer(level) {
  const { map } = level
  const layer = document.createElement('canvas')
  layer.width = map.pxW
  layer.height = map.pxH
  const g = layer.getContext('2d')
  const rng = createRandom(0x6a1d)
  const C = (n) => palette.get(n)

  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.get(tx, ty)
      const x = tx * TILE
      const y = ty * TILE
      if (t === T.TRACK) {
        g.fillStyle = C('arden-track')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = C('arden-rut')
        for (let k = 0; k < 4; k++) g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 2, 1)
      } else if (t === T.YARD) {
        // a cobbled courtyard
        g.fillStyle = C('stone-dark')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha(C('stone'), 0.5)
        for (let k = 0; k < 4; k++) {
          g.beginPath()
          g.arc(x + 3 + (k % 2) * 8 + rng.int(0, 2), y + 4 + Math.floor(k / 2) * 8, 3, 0, Math.PI * 2)
          g.fill()
        }
      } else if (t === T.FLOOR || t === T.FURN || t === T.HEARTH || t === T.DOOR) {
        // the boarded floor of an upper hall
        g.fillStyle = C('timber')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#000000', 0.25)
        g.fillRect(x, y + (tx % 2 ? 0 : 8), TILE, 1)
        g.fillRect(x + TILE - 1, y, 1, TILE)
        g.fillStyle = withAlpha(C('rushes-light'), 0.18)
        if (rng.chance(0.4)) g.fillRect(x + rng.int(0, 10), y + rng.int(0, 14), 5, 1)
      }
    }
  }

  // the dais: a step up, boards a shade lighter
  for (const o of level.objects.filter((o) => o.kind === 'dais')) {
    const x = o.x0 * TILE
    const y = o.y0 * TILE
    g.fillStyle = withAlpha('#ffffff', 0.06)
    g.fillRect(x, y, (o.x1 - o.x0 + 1) * TILE, (o.y1 - o.y0 + 1) * TILE)
    g.fillStyle = withAlpha('#000000', 0.45)
    g.fillRect(x, (o.y1 + 1) * TILE - 2, (o.x1 - o.x0 + 1) * TILE, 3) // the step edge
  }

  // walls, timber-framed
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.get(tx, ty)
      const x = tx * TILE
      const y = ty * TILE
      if (t === T.WALL) {
        g.fillStyle = C('timber')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = C('plaster')
        g.fillRect(x + 3, y + 3, TILE - 6, TILE - 6)
        if ((tx + ty) % 3 === 0) {
          g.fillStyle = C('timber')
          g.fillRect(x + 6, y, 4, TILE)
        }
      } else if (t === T.DOOR) {
        g.fillStyle = C('stone')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#000000', 0.25)
        for (let k = 3; k < TILE; k += 4) g.fillRect(x, y + k, TILE, 1) // stair treads
      }
    }
  }

  // buildings around: tiled and stone roofs
  const roofBlock = (x0, y0, x1, y1, colour, ridgeAcross) => {
    const x = x0 * TILE
    const y = y0 * TILE
    const w = (x1 - x0 + 1) * TILE
    const h = (y1 - y0 + 1) * TILE
    g.fillStyle = colour
    g.fillRect(x, y, w, h)
    g.fillStyle = withAlpha('#000000', 0.25)
    if (ridgeAcross) g.fillRect(x, y + h / 2, w, h / 2)
    else g.fillRect(x + w / 2, y, w / 2, h)
    g.fillStyle = withAlpha('#000000', 0.15)
    for (let yy = y + 3; yy < y + h; yy += 4) g.fillRect(x, yy, w, 1)
  }
  roofBlock(0, 0, 8, 26, C('roof-tile'), false)
  roofBlock(51, 0, 59, 12, C('thatch'), true)
  roofBlock(0, 29, 7, 33, C('stone'), true)

  for (const o of level.objects) {
    const x = o.x0 * TILE
    const y = o.y0 * TILE
    const w = (o.x1 - o.x0 + 1) * TILE
    const h = (o.y1 - o.y0 + 1) * TILE
    switch (o.kind) {
      case 'hightable':
        g.fillStyle = withAlpha('#000000', 0.35)
        g.fillRect(x + 3, y + 3, w, h)
        g.fillStyle = C('coif') // a linen cloth on the high table
        g.fillRect(x, y + 1, w, h - 2)
        g.fillStyle = C('stone')
        for (let k = 0; k < w; k += 28) {
          g.beginPath()
          g.arc(x + 12 + k, y + 8, 3, 0, Math.PI * 2) // pewter and silver
          g.fill()
        }
        g.fillStyle = C('rushlight')
        g.fillRect(x + 4 * TILE + 6, y + 4, 3, 5) // candles
        g.fillRect(x + 16 * TILE + 6, y + 4, 3, 5)
        break
      case 'table':
        g.fillStyle = withAlpha('#000000', 0.35)
        g.fillRect(x + 3, y + 3, w, h)
        g.fillStyle = C('thatch-dark')
        g.fillRect(x + 1, y, w - 2, h)
        g.fillStyle = C('stone')
        for (let k = 8; k < h; k += 22) {
          g.beginPath()
          g.arc(x + 8, y + k, 2.5, 0, Math.PI * 2)
          g.fill()
        }
        break
      case 'bench':
        g.fillStyle = withAlpha('#000000', 0.3)
        g.fillRect(x + 7, y + 2, 6, h)
        g.fillStyle = C('timber')
        g.fillRect(x + 5, y, 6, h)
        g.fillStyle = withAlpha('#000000', 0.25)
        g.fillRect(x + 5, y, 1, h)
        break
      case 'brazier':
        g.fillStyle = C('soot')
        g.beginPath()
        g.arc(x + 8, y + 8, 9, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = C('stone-dark')
        g.beginPath()
        g.arc(x + 8, y + 8, 7, 0, Math.PI * 2)
        g.fill()
        break
      case 'cupboard':
        g.fillStyle = C('timber')
        g.fillRect(x, y + 1, w, h - 2)
        g.fillStyle = C('stone')
        for (let k = 0; k < 5; k++) {
          g.beginPath()
          g.arc(x + 7 + k * 12, y + 8, 3, 0, Math.PI * 2)
          g.fill()
        }
        break
      case 'kitchen':
        // a stone kitchen with a louvre in the roof for the smoke
        g.fillStyle = withAlpha('#000000', 0.4)
        g.fillRect(x + 4, y + 4, w, h)
        g.fillStyle = C('stone')
        g.fillRect(x, y, w, h)
        g.fillStyle = withAlpha('#000000', 0.22)
        g.fillRect(x + w / 2, y, w / 2, h)
        g.fillStyle = withAlpha('#000000', 0.15)
        for (let yy = y + 4; yy < y + h; yy += 5) g.fillRect(x, yy, w, 1)
        g.fillStyle = C('soot')
        g.fillRect(x + w / 2 - 10, y + h / 2 - 10, 20, 20)
        break
      default:
        break
    }
  }

  return {
    drawBase(ctx, cam) {
      ctx.drawImage(layer, cam.x, cam.y, cam.viewW, cam.viewH, 0, 0, cam.viewW, cam.viewH)
    },
    drawFires(ctx, cam, time) {
      for (const o of level.objects.filter((o) => o.kind === 'brazier')) {
        const x = o.x0 * TILE + 8 - cam.x
        const y = o.y0 * TILE + 8 - cam.y
        for (let k = 0; k < 4; k++) {
          const f = 0.5 + 0.5 * Math.sin(time * (6 + k) + k * 2.1)
          ctx.fillStyle = withAlpha(k % 2 ? C('fire') : C('rushlight'), 0.6 + 0.35 * f)
          ctx.beginPath()
          ctx.arc(x - 3 + (k % 2) * 6, y - 3 + Math.floor(k / 2) * 6, 2 + 1.5 * f, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    },
  }
}
