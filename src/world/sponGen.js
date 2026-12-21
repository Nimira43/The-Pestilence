// Spon Street, Coventry, late August 1348.
//
// West to east: fields and the Worcester road; the River Sherbourne crossed by a bridge
// at Spon End; Spon Street Bar; then Spon Street itself, houses either side with long
// yards behind. Dyers' vats and tenter frames at the west end, by the water; tanners'
// pits on the south side. The street runs on east towards Cross Cheaping.
//
// Fact (Gooder): Spon Street was crowded with dyers, tanners, saddlers and skinners;
// Coventry had bars, not walls, where roads crossed its boundary in 1349.
// Reasoned: the Worcester road entering by Spon End; the layout of plots and yards.

import { createRandom } from '../core/random.js'
import { createTilemap } from './tilemap.js'
import { T } from './tiles.js'

const W = 120
const H = 72
const STREET_TOP = 34 // the street is rows 34–37
const STREET_BOTTOM = 37
const BAR_X = 48

export function generateSpon(seed) {
  const rng = createRandom(seed)
  const map = createTilemap(W, H)
  const { get, set } = map
  const fill = (x0, y0, w, h, t) => {
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) set(x, y, t)
  }

  // ---------- Fields outside the town, woods at the edges ----------
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = Math.min(x, y, H - 1 - y)
      set(x, y, d < 2 ? T.TREE : d < 4 ? T.FOREST : T.FIELD)
    }
  // hedges across the fields west of the river
  for (let h = 0; h < 16; h++) {
    let x = rng.int(4, 36)
    let y = rng.int(5, H - 6)
    const horizontal = rng.chance(0.5)
    const len = rng.int(6, 14)
    for (let k = 0; k < len; k++) {
      if (get(x, y) !== T.FIELD) break
      if (Math.abs(y - 35.5) < 3) break // keep the road clear
      set(x, y, T.HEDGE)
      horizontal ? x++ : y++
    }
  }

  // ---------- The River Sherbourne, north to south ----------
  const riverX = (y) => Math.round(43 + 1.6 * Math.sin(y * 0.18))
  for (let y = 0; y < H; y++) {
    const rx = riverX(y)
    for (let x = rx - 1; x <= rx + 1; x++) set(x, y, T.WATER)
  }

  // ---------- The Worcester road and the bridge at Spon End ----------
  for (let x = 0; x < BAR_X; x++)
    for (let y = 35; y <= 36; y++)
      set(x, y, get(x, y) === T.WATER ? T.BRIDGE : T.TRACK)
  // the road widens into the street just before the bar
  fill(45, STREET_TOP, 3, 4, T.TRACK)
  for (let y = STREET_TOP; y <= STREET_BOTTOM; y++)
    for (let x = 41; x <= 46; x++) if (get(x, y) === T.WATER) set(x, y, T.BRIDGE)

  // ---------- Spon Street ----------
  fill(BAR_X, STREET_TOP, W - BAR_X, 4, T.TRACK)
  for (let y = STREET_TOP; y <= STREET_BOTTOM; y++) set(BAR_X, y, T.BAR)

  // yards behind the houses, enclosed at the back by a wattle fence
  const NORTH_BACK = 16
  const SOUTH_BACK = 56
  fill(51, NORTH_BACK + 1, W - 51, STREET_TOP - NORTH_BACK - 1, T.YARD)
  fill(51, STREET_BOTTOM + 1, W - 51, SOUTH_BACK - STREET_BOTTOM - 1, T.YARD)
  fill(51, NORTH_BACK, W - 51, 1, T.FENCE)
  fill(51, SOUTH_BACK, W - 51, 1, T.FENCE)
  for (let y = NORTH_BACK; y <= SOUTH_BACK; y++) {
    if (y >= STREET_TOP && y <= STREET_BOTTOM) continue
    set(51, y, T.FENCE)
  }

  // the bar-ward's hut beside the bar
  const buildings = []
  const building = (x0, y0, w, h, kind, extra = {}) => {
    fill(x0, y0, w, h, T.BUILDING)
    const b = { x: x0, y: y0, w, h, kind, ...extra }
    buildings.push(b)
    return b
  }
  building(BAR_X + 1, STREET_TOP - 4, 2, 3, 'hut')

  // ---------- Burgage plots: a house on the street, a long yard behind ----------
  const plots = []
  const layPlots = (side) => {
    let x = 53
    let count = 0
    while (x < W - 5) {
      const w = rng.int(4, 6)
      if (x + w > W - 1) break
      const depth = rng.int(4, 5)
      const y0 = side === 'north' ? STREET_TOP - depth : STREET_BOTTOM + 1
      const roof = rng.chance(0.25) ? 'tile' : 'thatch'
      const house = building(x, y0, w, depth, 'house', { roof, side })
      // a fence down one side of the yard
      const fy0 = side === 'north' ? NORTH_BACK : y0 + depth
      const fy1 = side === 'north' ? y0 - 1 : SOUTH_BACK
      for (let y = fy0; y <= fy1; y++) set(x + w, y, T.FENCE)
      plots.push({ x, w, side, house, index: count })
      count++
      x += w + 1
      // an alley to the yards every few plots
      if (count % 3 === 0) {
        for (
          let y = side === 'north' ? NORTH_BACK + 1 : STREET_BOTTOM + 1;
          y <= (side === 'north' ? STREET_TOP - 1 : SOUTH_BACK - 1);
          y++
        )
          set(x - 1, y, T.YARD)
        x += 1
      }
    }
  }
  layPlots('north')
  layPlots('south')

  // ---------- Dyers at the west end (by the water), tanners on the south side ----------
  const vats = []
  const tenters = []
  const north = plots.filter((p) => p.side === 'north')
  const south = plots.filter((p) => p.side === 'south')
  const dyes = ['woad', 'madder', 'weld']
  // Roger le Deyster's plot is the first on the north side, nearest the bar
  const dyerPlots = north.slice(0, 3)
  dyerPlots.forEach((p, k) => {
    const yardBottom = p.house.y - 2
    // two or three vats
    for (let v = 0; v < 3; v++) {
      const vx = p.x + 1 + v * 2
      if (vx >= p.x + p.w - 0) break
      set(vx, yardBottom, T.VAT)
      vats.push({ tx: vx, ty: yardBottom, dye: dyes[(k + v) % 3] })
    }
    // a tenter frame with cloth stretched to dry (in vain, in this rain)
    const ty = NORTH_BACK + 4 + k
    for (let x = p.x + 1; x < p.x + p.w - 1; x++) set(x, ty, T.TENTER)
    tenters.push({
      x0: p.x + 1,
      x1: p.x + p.w - 2,
      ty,
      dye: dyes[k % 3],
    })
  })
  south.slice(1, 3).forEach((p) => {
    const y = p.house.y + p.house.h + 3
    for (let v = 0; v < 2; v++) {
      const vx = p.x + 1 + v * 2
      set(vx, y, T.VAT)
      vats.push({ tx: vx, ty: y, dye: 'tan-pit' })
    }
  })

  // a few fruit trees in the long yards
  for (let k = 0; k < 400; k++) {
    const x = rng.int(52, W - 2)
    const y = rng.chance(0.5) ? rng.int(18, 25) : rng.int(46, 54)
    if (get(x, y) === T.YARD && rng.chance(0.25)) set(x, y, T.TREE)
  }
  // willows along the river bank
  for (let y = 4; y < H - 4; y++) {
    if (y >= 32 && y <= 39) continue
    const rx = riverX(y)
    if (rng.chance(0.25)) set(rx + (rng.chance(0.5) ? -2 : 2), y, T.TREE)
  }

  // ---------- Places that matter in the scene ----------
  const roger = dyerPlots[0]
  const maudPlot = south[4] ?? south[south.length - 1]
  const px = (tx) => tx * 16 + 8
  const level = {
    seed,
    map,
    buildings,
    vats,
    tenters,
    plots,
    bar: { tx: BAR_X, ty: STREET_TOP, h: 4 },
    // where things happen, in pixels
    start: { x: px(W - 4), y: px(STREET_TOP + 2) - 8 },
    exitX: (W - 2) * 16,
    rogerDoor: {
      x: px(roger.x + Math.floor(roger.w / 2)),
      y: px(STREET_TOP) - 2,
    },
    maudDoor: {
      x: px(maudPlot.x + Math.floor(maudPlot.w / 2)),
      y: px(STREET_BOTTOM) + 2,
    },
    barSpot: { x: px(BAR_X) - 14, y: px(STREET_TOP + 2) - 8 }, // west side of the bar
    wardSpot: { x: px(BAR_X + 2), y: px(STREET_TOP) + 2 },
    roadStart: { x: 0, y: px(35) + 8 },
    streetY: px(STREET_TOP + 2) - 8,
    lights: [],
  }

  // hearth-light in a few windows
  for (const p of plots)
    if (rng.chance(0.4))
      level.lights.push({
        tx: p.x + 1,
        ty: p.side === 'north' ? p.house.y + p.house.h - 1 : p.house.y,
        radius: 50,
        strength: 0.45,
      })

  map.speedAt = (tx, ty) => {
    const t = get(tx, ty)
    if (t === T.FOREST) return 0.5
    if (t === T.FIELD) return 0.75
    return 1
  }
  return level
}
