// Walter's house in Little Park Street, seen from above with the roof lifted off.
//
// A merchant's town house of the 1340s (Reasoned): a shop on the street front, a hall open
// to the roof with a hearth in the middle of the floor, a chamber beside it, and a long yard
// behind with a detached kitchen and a well. Neighbours' roofs on either side.
// Fact (Gooder): Little Park Street held some of Coventry's best houses.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { createRandom } from '../core/random.js'
import { createTilemap } from './tilemap.js'
import { T } from './tiles.js'

const W = 60
const H = 38
// the house walls, in tiles
export const HOUSE = { x0: 12, y0: 7, x1: 47, y1: 24 }

export function generateHome() {
  const map = createTilemap(W, H)
  const { set } = map
  const fill = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t)
  }
  const objects = [] // furniture and fittings, for drawing

  // street, neighbours, yard
  fill(0, 0, W - 1, 6, T.TRACK)
  fill(0, 7, 10, H - 1, T.BUILDING)
  fill(49, 7, W - 1, H - 1, T.BUILDING)
  fill(11, 25, 48, H - 1, T.YARD)
  fill(11, 25, 11, H - 1, T.FENCE)
  fill(48, 25, 48, H - 1, T.FENCE)
  fill(11, H - 1, 48, H - 1, T.FENCE)
  fill(11, 7, 11, 24, T.YARD) // a narrow passage either side of the house
  fill(48, 7, 48, 24, T.YARD)

  // the house: floor, outer walls, partitions
  const { x0, y0, x1, y1 } = HOUSE
  fill(x0, y0, x1, y1, T.FLOOR)
  fill(x0, y0, x1, y0, T.WALL)
  fill(x0, y1, x1, y1, T.WALL)
  fill(x0, y0, x0, y1, T.WALL)
  fill(x1, y0, x1, y1, T.WALL)
  fill(23, y0, 23, y1, T.WALL) // shop and chamber | hall
  fill(x0, 14, 23, 14, T.WALL) // shop | chamber

  // doorways
  const doors = [
    { tx: 18, ty: y0, name: 'shop street door' },
    { tx: 38, ty: y0, name: 'hall street door' },
    { tx: 23, ty: 10, name: 'shop to hall' },
    { tx: 23, ty: 19, name: 'chamber to hall' },
    { tx: 42, ty: y1, name: 'back door' },
  ]
  for (const d of doors) set(d.tx, d.ty, T.DOOR)
  // the street doors are two tiles wide
  set(19, y0, T.DOOR)
  set(39, y0, T.DOOR)

  const furn = (kind, tx0, ty0, tx1, ty1, extra = {}) => {
    fill(tx0, ty0, tx1, ty1, T.FURN)
    objects.push({ kind, x0: tx0, y0: ty0, x1: tx1, y1: ty1, ...extra })
  }
  // the shop: a counter board, bales of wool and bolts of cloth
  furn('counter', 14, 11, 21, 11)
  furn('bales', 14, 8, 16, 9)
  furn('bolts', 20, 8, 22, 8)
  // the hall
  fill(34, 14, 35, 15, T.HEARTH)
  objects.push({ kind: 'hearth', x0: 34, y0: 14, x1: 35, y1: 15 })
  furn('table', 27, 19, 32, 19)
  furn('bench', 27, 18, 32, 18)
  furn('bench', 27, 20, 32, 20)
  furn('desk', 40, 20, 42, 20) // Alice's counting board
  furn('chest', 45, 9, 45, 10)
  furn('cupboard', 24, 8, 26, 8)
  // the chamber
  furn('bed', 14, 16, 16, 18)
  furn('chest', 21, 22, 22, 22)
  // the yard: kitchen, well, woodpile
  fill(29, 29, 36, 33, T.BUILDING)
  objects.push({ kind: 'kitchen', x0: 29, y0: 29, x1: 36, y1: 33 })
  furn('well', 19, 30, 19, 30)
  furn('woodpile', 42, 30, 45, 30)

  map.speedAt = () => 1

  const px = (t) => t * TILE + 8
  return {
    seed: 1349,
    map,
    objects,
    doors,
    // where people stand (pixels)
    spots: {
      walter: { x: px(26), y: px(11) },
      alice: { x: px(41), y: px(21) + 4 },
      joan: { x: px(43) + 6, y: px(21) + 4 },
      edith: { x: px(33) - 4, y: px(16) + 4 },
      margery: { x: px(37), y: px(17) },
      thomas: { x: px(24), y: px(29) },
      hugh: { x: px(18), y: px(12) + 4 },
      maud: { x: px(36), y: px(13) - 2 },
    },
    streetY: 6 * TILE, // walking out above this line leaves the house
    hearth: { x: 35 * TILE, y: 15 * TILE },
  }
}

export function createHomeRenderer(level) {
  const { map } = level
  const layer = document.createElement('canvas')
  layer.width = map.pxW
  layer.height = map.pxH
  const g = layer.getContext('2d')
  const rng = createRandom(0x1a3e)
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
        if (rng.chance(0.06)) {
          g.fillStyle = withAlpha(C('arden-puddle'), 0.8)
          g.beginPath()
          g.ellipse(x + 8, y + 8, rng.int(3, 7), rng.int(2, 4), 0, 0, Math.PI * 2)
          g.fill()
        }
      } else if (t === T.YARD || t === T.FENCE) {
        g.fillStyle = C('yard')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha(C('yard-straw'), 0.35)
        for (let k = 0; k < 3; k++) g.fillRect(x + rng.int(0, 13), y + rng.int(0, 14), 3, 1)
      } else if (t === T.FLOOR || t === T.FURN || t === T.HEARTH || t === T.DOOR) {
        // rushes strewn on a beaten-earth floor
        g.fillStyle = C('rushes')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha(C('rushes-light'), 0.5)
        for (let k = 0; k < 5; k++) {
          const rx = x + rng.int(0, 13)
          const ry = y + rng.int(0, 15)
          g.fillRect(rx, ry, rng.int(2, 5), 1)
        }
      }
    }
  }

  // walls: limewashed plaster between dark timbers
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
          g.fillRect(x + 6, y, 4, TILE) // studs
        }
      } else if (t === T.DOOR) {
        g.fillStyle = withAlpha(C('timber'), 0.9)
        g.fillRect(x + 1, y + 1, TILE - 2, TILE - 2)
        g.fillStyle = withAlpha('#000000', 0.3)
        g.fillRect(x + 1, y + 7, TILE - 2, 1)
      } else if (t === T.FENCE) {
        const horiz = map.get(tx - 1, ty) === T.FENCE || map.get(tx + 1, ty) === T.FENCE
        g.fillStyle = C('wattle')
        if (horiz) g.fillRect(x, y + 6, TILE, 4)
        else g.fillRect(x + 6, y, 4, TILE)
      }
    }
  }

  // neighbours' roofs on either side: thatch, ridge running back from the street
  const roof = (x0, x1) => {
    const x = x0 * TILE
    const w = (x1 - x0 + 1) * TILE
    const y = 7 * TILE
    const h = (map.h - 7) * TILE
    g.fillStyle = C('thatch')
    g.fillRect(x, y, w, h)
    g.fillStyle = withAlpha('#000000', 0.25)
    g.fillRect(x + w / 2, y, w / 2, h)
    g.fillStyle = withAlpha('#000000', 0.13)
    for (let yy = y + 2; yy < y + h; yy += 3) g.fillRect(x, yy, w, 1)
  }
  roof(0, 10)
  roof(49, map.w - 1)

  // furniture and fittings
  for (const o of level.objects) {
    const x = o.x0 * TILE
    const y = o.y0 * TILE
    const w = (o.x1 - o.x0 + 1) * TILE
    const h = (o.y1 - o.y0 + 1) * TILE
    g.fillStyle = withAlpha('#000000', 0.35)
    if (o.kind !== 'hearth') g.fillRect(x + 3, y + 3, w, h)
    switch (o.kind) {
      case 'table':
      case 'counter':
      case 'desk':
        g.fillStyle = C('timber')
        g.fillRect(x, y + 2, w, h - 4)
        g.fillStyle = withAlpha('#ffffff', 0.08)
        g.fillRect(x, y + 3, w, 2)
        if (o.kind === 'desk') {
          // a counting cloth, tally sticks and a purse
          g.fillStyle = C('cloak-green')
          g.fillRect(x + 6, y + 4, 18, 8)
          g.fillStyle = C('parchment-dark')
          g.fillRect(x + 30, y + 5, 10, 1)
          g.fillRect(x + 30, y + 8, 12, 1)
        }
        break
      case 'bench':
        g.fillStyle = C('thatch-dark')
        g.fillRect(x, y + 5, w, 6)
        break
      case 'bed':
        g.fillStyle = C('timber')
        g.fillRect(x, y, w, h)
        g.fillStyle = C('russet')
        g.fillRect(x + 3, y + 10, w - 6, h - 13) // coverlet
        g.fillStyle = C('coif')
        g.fillRect(x + 5, y + 3, w - 10, 6) // bolster
        break
      case 'chest':
        g.fillStyle = C('timber')
        g.fillRect(x + 1, y + 1, w - 2, h - 2)
        g.fillStyle = C('stone-dark')
        g.fillRect(x + 1, y + 4, w - 2, 2) // iron bands
        g.fillRect(x + 1, y + h - 6, w - 2, 2)
        break
      case 'cupboard':
        g.fillStyle = C('timber')
        g.fillRect(x, y + 1, w, h - 2)
        g.fillStyle = C('stone')
        for (let k = 0; k < 4; k++) {
          g.beginPath()
          g.arc(x + 8 + k * 11, y + 8, 3, 0, Math.PI * 2) // pewter on the board
          g.fill()
        }
        break
      case 'bales':
        for (let k = 0; k < 4; k++) {
          g.fillStyle = C('fleece')
          g.fillRect(x + (k % 2) * 24 + 2, y + Math.floor(k / 2) * 15 + 2, 21, 12)
          g.fillStyle = withAlpha('#000000', 0.2)
          g.fillRect(x + (k % 2) * 24 + 2, y + Math.floor(k / 2) * 15 + 7, 21, 1)
        }
        break
      case 'bolts':
        ;['woad', 'madder', 'russet'].forEach((c, k) => {
          g.fillStyle = C(c)
          g.fillRect(x + k * 16 + 1, y + 2, 14, 12)
        })
        break
      case 'hearth':
        g.fillStyle = C('stone-dark')
        g.fillRect(x - 3, y - 3, w + 6, h + 6)
        g.fillStyle = C('stone')
        g.fillRect(x, y, w, h)
        g.fillStyle = C('soot')
        g.fillRect(x + 4, y + 4, w - 8, h - 8)
        break
      case 'kitchen': {
        g.fillStyle = C('thatch')
        g.fillRect(x, y, w, h)
        g.fillStyle = withAlpha('#000000', 0.25)
        g.fillRect(x, y + h / 2, w, h / 2)
        g.fillStyle = withAlpha('#000000', 0.13)
        for (let xx = x + 2; xx < x + w; xx += 3) g.fillRect(xx, y + 2, 1, h - 4)
        g.fillStyle = C('soot')
        g.fillRect(x + w / 2 - 4, y + h / 2 - 4, 8, 8)
        break
      }
      case 'well':
        g.fillStyle = C('stone')
        g.beginPath()
        g.arc(x + 8, y + 8, 9, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = C('arden-water')
        g.beginPath()
        g.arc(x + 8, y + 8, 5, 0, Math.PI * 2)
        g.fill()
        break
      case 'woodpile':
        g.fillStyle = C('timber')
        g.fillRect(x, y + 2, w, h - 4)
        g.fillStyle = withAlpha('#000000', 0.3)
        for (let xx = x + 3; xx < x + w; xx += 5) g.fillRect(xx, y + 3, 1, h - 6)
        break
      default:
        break
    }
  }

  return {
    drawBase(ctx, cam) {
      ctx.drawImage(layer, cam.x, cam.y, cam.viewW, cam.viewH, 0, 0, cam.viewW, cam.viewH)
    },
    // the fire in the hearth: flickering embers, drawn each frame
    drawFire(ctx, cam, time) {
      const x = 34 * TILE - cam.x
      const y = 14 * TILE - cam.y
      for (let k = 0; k < 6; k++) {
        const f = 0.5 + 0.5 * Math.sin(time * (5 + k) + k * 1.7)
        ctx.fillStyle = withAlpha(k % 2 ? C('fire') : C('rushlight'), 0.55 + 0.4 * f)
        ctx.beginPath()
        ctx.arc(x + 9 + (k % 3) * 7, y + 10 + Math.floor(k / 3) * 10, 2.5 + 2 * f, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}
