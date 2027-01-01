// John's farm at Fillongley, August 1349: the yard, the house and the barn; the wheat standing
// ripe behind the hedges; the lane; Fillongley church to the east with its new graves.
//
// Fact: Fillongley had its church (St Mary and All Saints). Reasoned: an Arden farm of this
// kind, with a hedged field or two of wheat beside the house. Story: the layout.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { createRandom } from '../core/random.js'
import { createTilemap } from './tilemap.js'
import { T } from './tiles.js'

const W = 60
const H = 38

export function generateFillongley() {
  const map = createTilemap(W, H)
  const fill = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) map.set(x, y, t)
  }
  // standing wheat to the north and west; grass (the churchyard, the verges) elsewhere
  fill(0, 0, W - 1, H - 1, T.FLOOR) // grass: drawn as verge and churchyard
  fill(0, 0, W - 1, 12, T.FIELD)
  fill(0, 13, 16, 29, T.FIELD)
  // hedges round the wheat, with gates
  fill(17, 13, 45, 13, T.HEDGE)
  fill(17, 13, 17, 29, T.HEDGE)
  fill(26, 13, 27, 13, T.YARD) // the north gate into the wheat
  fill(17, 20, 17, 21, T.YARD) // the west gate, where the reapers wait
  // the yard, the house and the barn
  fill(18, 14, 45, 28, T.YARD)
  fill(20, 15, 29, 19, T.BUILDING)
  fill(34, 15, 43, 19, T.BUILDING)
  // the lane, and the track up into the yard
  fill(0, 30, W - 1, 31, T.TRACK)
  fill(30, 28, 31, 29, T.TRACK)
  // Fillongley church and its churchyard
  fill(46, 13, 46, 29, T.HEDGE)
  fill(49, 17, 56, 21, T.BUILDING)
  fill(0, H - 2, W - 1, H - 1, T.TREE)
  map.speedAt = () => 1

  const px = (t) => t * TILE + 8
  return {
    map,
    house: { x0: 20, y0: 15, x1: 29, y1: 19 },
    barn: { x0: 34, y0: 15, x1: 43, y1: 19 },
    church: { x0: 49, y0: 17, x1: 56, y1: 21 },
    yardTop: 14,
    yardBottom: 28,
    start: { x: px(58), y: px(30) + 8 },
    gate: { x: px(17), y: px(20) + 8 },
    reapers: [
      { x: px(18) + 6, y: px(20) },
      { x: px(19) + 4, y: px(21) + 6 },
    ],
    john: { x: px(31), y: px(26) },
    isabel: { x: px(28), y: px(21) + 4 },
    cousins: [
      { x: px(26) + 6, y: px(22) + 4 },
      { x: px(33), y: px(22) },
    ],
    family: [
      [35, 23], [37, 24.5], [33.5, 25], [39, 22.5], [36, 21.2], [40.5, 25],
    ].map(([tx, ty]) => ({ x: px(tx), y: px(ty) })),
    graves: [
      [48, 24], [51, 24], [54, 24], [48, 26.5], [51, 26.5], [54, 26.5], [50, 14.5], [53, 14.5],
    ].map(([tx, ty]) => ({ tx, ty })),
  }
}

export function createFillongleyRenderer(level) {
  const { map } = level
  const layer = document.createElement('canvas')
  layer.width = map.pxW
  layer.height = map.pxH
  const g = layer.getContext('2d')
  const rng = createRandom(0xf111)
  const C = (n) => palette.get(n)

  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.get(tx, ty)
      const x = tx * TILE
      const y = ty * TILE
      if (t === T.FIELD) {
        // ripe wheat, uncut
        g.fillStyle = (tx * 7 + ty * 3) % 5 ? '#a08a3e' : '#ad9748'
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#d8bd62', 0.75)
        for (let k = 0; k < 10; k++) g.fillRect(x + rng.int(0, 15), y + rng.int(0, 13), 1, 3)
        g.fillStyle = withAlpha('#5a4a20', 0.35)
        for (let k = 0; k < 3; k++) g.fillRect(x + rng.int(0, 15), y + rng.int(0, 14), 1, 2)
      } else if (t === T.HEDGE) {
        g.fillStyle = C('arden-hedge')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = C('arden-hedge-leaf')
        for (let k = 0; k < 5; k++) g.fillRect(x + rng.int(0, 12), y + rng.int(0, 12), 4, 4)
      } else if (t === T.YARD || t === T.TRACK) {
        g.fillStyle = t === T.YARD ? '#7a6448' : '#8a7452'
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#000000', 0.15)
        for (let k = 0; k < 4; k++) g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 2, 1)
        if (t === T.YARD && rng.chance(0.05)) {
          g.fillStyle = withAlpha('#c8b070', 0.5) // scattered straw
          g.fillRect(x + rng.int(0, 10), y + rng.int(0, 12), 6, 1)
        }
      } else if (t === T.TREE) {
        g.fillStyle = C('wood-950')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = C('wood-600')
        g.beginPath()
        g.arc(x + 8, y + 6, 9, 0, Math.PI * 2)
        g.fill()
      } else {
        // summer grass: the verges and the churchyard
        g.fillStyle = (tx + ty) % 4 ? '#58723e' : '#5e7843'
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#2e3e20', 0.35)
        for (let k = 0; k < 5; k++) g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 1, 2)
      }
    }
  }

  const roof = (r, colour, ridgeShade = 0.25) => {
    const x = r.x0 * TILE
    const y = r.y0 * TILE
    const w = (r.x1 - r.x0 + 1) * TILE
    const h = (r.y1 - r.y0 + 1) * TILE
    g.fillStyle = withAlpha('#000000', 0.4)
    g.fillRect(x + 5, y + 5, w, h)
    g.fillStyle = colour
    g.fillRect(x, y, w, h)
    g.fillStyle = withAlpha('#000000', ridgeShade)
    g.fillRect(x, y + h / 2, w, h / 2)
    g.fillStyle = withAlpha('#000000', 0.35)
    g.fillRect(x, y + h / 2 - 1, w, 2)
    return { x, y, w, h }
  }
  roof(level.house, C('thatch'))
  const b = roof(level.barn, '#7c6a4a')
  g.fillStyle = '#2a2018'
  g.fillRect(b.x + b.w / 2 - 10, b.y + b.h - 4, 20, 4) // the barn's great doors, empty
  // the church: grey stone, a low west tower
  const c = roof(level.church, C('stone'), 0.22)
  g.fillStyle = C('stone-dark')
  g.fillRect(c.x - TILE * 2, c.y + 14, TILE * 2 + 4, c.h - 28)
  g.fillStyle = C('limewash')
  g.fillRect(c.x + c.w - 8, c.y + c.h / 2 - 6, 2, 12)
  g.fillRect(c.x + c.w - 11, c.y + c.h / 2 - 2, 8, 2)
  // the churchyard's graves: this summer's are the fresh ones
  for (const gr of level.graves) {
    const x = gr.tx * TILE
    const y = gr.ty * TILE
    g.fillStyle = withAlpha('#000000', 0.25)
    g.beginPath()
    g.ellipse(x + 18, y + 10, 15, 6, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#5a4632'
    g.beginPath()
    g.ellipse(x + 16, y + 8, 14, 5.5, 0, 0, Math.PI * 2)
    g.fill()
  }

  return {
    drawBase(ctx, cam) {
      ctx.drawImage(layer, cam.x, cam.y, cam.viewW, cam.viewH, 0, 0, cam.viewW, cam.viewH)
    },
  }
}
