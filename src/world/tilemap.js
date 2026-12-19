// A grid of tiles. Anything off the edge counts as trees.

import { TILE } from '../core/display.js'
import { T, isSolidTile } from './tiles.js'

export function createTilemap(w, h) {
  const data = new Uint8Array(w * h)
  const inBounds = (x, y) => x >= 0 && y >= 0 && x < w && y < h
  const get = (x, y) => (inBounds(x, y) ? data[y * w + x] : T.TREE)
  const set = (x, y, t) => {
    if (inBounds(x, y)) data[y * w + x] = t
  }
  const isSolid = (x, y) => isSolidTile(get(x, y))

  // nearest walkable tile, searching outward in rings
  const nearestOpen = (tx, ty) => {
    for (let r = 0; r < 30; r++) {
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue
          if (inBounds(tx + ox, ty + oy) && !isSolid(tx + ox, ty + oy))
            return { tx: tx + ox, ty: ty + oy }
        }
      }
    }
    return { tx, ty }
  }

  return {
    w,
    h,
    pxW: w * TILE,
    pxH: h * TILE,
    get,
    set,
    isSolid,
    nearestOpen,
    speedAt: () => 1,
  }
}
