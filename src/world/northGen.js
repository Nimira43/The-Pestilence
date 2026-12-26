// The Lichfield road, the eve of Candlemas 1349: Coventry to Lichfield in hard frost.
//
// Fact: the Gough Map road ran Coventry–Coleshill–Lichfield; in this period it reached
// Coleshill by way of Fillongley; Coleshill and Fillongley had their churches; the Cole runs
// by Coleshill and the Tame lies between Coleshill and Lichfield; Lichfield's cathedral with
// its three spires; Minster Pool below the close. Reasoned: a ford at the Cole (the stone
// bridge there is 16th-century) and a timber bridge on the Tame; open heath and common north
// of the Tame, towards Sutton Chase; about 26 miles, a long winter day. The map squeezes the
// day's ride into one valley-to-valley stretch: positions are drawn, not surveyed.

import { createRandom } from '../core/random.js'
import { createTilemap } from './tilemap.js'
import { findPath } from './pathfinding.js'
import { T, isRoadish } from './tiles.js'
import { valueNoise, roadPath } from './ardenGen.js'

const W = 230
const H = 100

// the road, east (Coventry) to west (Lichfield)
const ROAD = [
  [229, 62], [212, 60], [190, 52], [168, 47], [146, 44], [128, 41], [108, 46],
  [90, 50], [70, 47], [52, 42], [36, 37], [20, 35], [6, 35],
]

export function generateNorthRoad(seed = 1349) {
  const rng = createRandom(seed)
  const map = createTilemap(W, H)
  const { get, set } = map
  const inside = (x, y) => x >= 3 && y >= 3 && x < W - 3 && y < H - 3

  // ---------- Ground: Arden fields in the east, heath north of the Tame ----------
  const n1 = valueNoise(rng, W, H, 12)
  const n2 = valueNoise(rng, W, H, 5)
  const n3 = valueNoise(rng, W, H, 9)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.min(x, y, W - 1 - x, H - 1 - y)
      if (d < 3) set(x, y, T.TREE)
      else if (d < 5) set(x, y, T.FOREST)
      else if (x > 36 && x < 72 && n3(x, y) > 0.38) set(x, y, T.HEATH)
      else if (x > 84 && n1(x, y) * 0.75 + n2(x, y) * 0.35 > 0.66) set(x, y, T.FOREST)
      else set(x, y, T.FIELD)
    }
  }

  // ---------- Rivers: the Cole by Coleshill, the Tame beyond ----------
  const ph = [rng.next() * 6.28, rng.next() * 6.28, rng.next() * 6.28]
  const coleX = (y) => Math.round(140 + 3 * Math.sin(y * 0.07 + ph[0]))
  const tameX = (y) => Math.round(80 + 5 * Math.sin(y * 0.05 + ph[1]) + 2 * Math.sin(y * 0.19 + ph[2]))
  for (let y = 3; y < H - 3; y++) {
    for (let x = coleX(y) - 1; x <= coleX(y) + 1; x++) set(x, y, T.WATER)
    for (let x = tameX(y) - 2; x <= tameX(y) + 1; x++) set(x, y, T.WATER)
  }

  // ---------- Hedges in the enclosed country east of the Tame ----------
  for (let h = 0; h < 80; h++) {
    let x = rng.int(90, W - 9)
    let y = rng.int(8, H - 9)
    const horizontal = rng.chance(0.5)
    const len = rng.int(8, 22)
    let gapIn = rng.int(5, 10)
    for (let k = 0; k < len; k++) {
      if (get(x, y) !== T.FIELD) break
      if (gapIn-- <= 0) {
        gapIn = rng.int(6, 11)
        k++
        horizontal ? (x += 2) : (y += 2)
        continue
      }
      set(x, y, T.HEDGE)
      horizontal ? x++ : y++
    }
  }

  // ---------- The road: a smooth curve through the waypoints, two tiles wide ----------
  const roadTiles = []
  const crossings = []
  const lay = (x, y) => {
    for (let oy = 0; oy <= 1; oy++) {
      for (let ox = 0; ox <= 1; ox++) {
        const tx = x + ox
        const ty = y + oy
        if (tx < 0 || tx >= W) continue
        const t0 = get(tx, ty)
        if (t0 === T.WATER || t0 === T.FORD || t0 === T.BRIDGE) {
          const atCole = tx > 110
          set(tx, ty, atCole ? T.FORD : T.BRIDGE)
          if (!crossings.some((c) => c.atCole === atCole)) crossings.push({ atCole, tx, ty })
        } else set(tx, ty, T.TRACK)
      }
    }
    roadTiles.push({ tx: x, ty: y })
  }
  for (let i = 0; i < ROAD.length - 1; i++) {
    const p0 = ROAD[Math.max(0, i - 1)]
    const p1 = ROAD[i]
    const p2 = ROAD[i + 1]
    const p3 = ROAD[Math.min(ROAD.length - 1, i + 2)]
    const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 3)
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const cr = (a, b, c, d) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
      lay(Math.round(cr(p0[0], p1[0], p2[0], p3[0])), Math.round(cr(p0[1], p1[1], p2[1], p3[1])))
    }
  }
  const roadYAt = (x) => {
    const r = roadTiles.find((p) => p.tx === x)
    return r ? r.ty : 40
  }
  // widen the ford at the Cole: shallow water either side of the road
  const cole = crossings.find((c) => c.atCole)
  if (cole) {
    for (let y = cole.ty - 2; y <= cole.ty + 3; y++)
      for (let x = coleX(y) - 1; x <= coleX(y) + 1; x++)
        if (get(x, y) === T.WATER) set(x, y, T.FORD)
  }

  // Bishop's Bar, open, just outside Coventry
  const startY = roadYAt(W - 4)
  const bar = { tx: W - 9, ty: roadYAt(W - 9) }
  for (let y = bar.ty - 1; y <= bar.ty + 2; y++) if (isRoadish(get(bar.tx, y))) set(bar.tx, y, T.BAR)

  // ---------- Buildings ----------
  const buildings = []
  const windows = []
  const clearAround = (x0, y0, w, h, r) => {
    for (let y = y0 - r; y < y0 + h + r; y++)
      for (let x = x0 - r; x < x0 + w + r; x++) {
        const t = get(x, y)
        if (inside(x, y) && [T.FOREST, T.TREE, T.HEDGE, T.HEATH].includes(t)) set(x, y, T.FIELD)
      }
  }
  const free = (x0, y0, w, h) => {
    for (let y = y0 - 1; y < y0 + h + 1; y++)
      for (let x = x0 - 1; x < x0 + w + 1; x++)
        if (!inside(x, y) || [T.TRACK, T.BRIDGE, T.WATER, T.FORD, T.BUILDING, T.BAR].includes(get(x, y)))
          return false
    return true
  }
  const building = (x0, y0, w, h, kind, lit = 0) => {
    if (kind !== 'cathedral' && !free(x0, y0, w, h)) return false
    clearAround(x0, y0, w, h, 2)
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, T.BUILDING)
    buildings.push({ x: x0, y: y0, w, h, kind })
    if (lit) windows.push({ tx: x0 + 1, ty: y0 + h - 1, strong: lit > 1 })
    return true
  }
  const lane = (x, y0, y1) => {
    const [a, b] = y0 < y1 ? [y0, y1] : [y1, y0]
    for (let y = a; y <= b; y++) if (!isRoadish(get(x, y)) && get(x, y) !== T.BUILDING) set(x, y, T.TRACK)
  }
  // cottages along the road near a place, on whichever side has room
  const cottagesNear = (cx, n, spread) => {
    let placed = 0
    for (let k = 0; k < 40 && placed < n; k++) {
      const x = cx + rng.int(-spread, spread)
      const ry = roadYAt(x)
      const north = rng.chance(0.5)
      const y = north ? ry - 5 - rng.int(0, 2) : ry + 3 + rng.int(0, 2)
      if (building(x, y, 4, 3, 'cottage', 1)) placed++
    }
  }

  // Fillongley: John's farm north of the road, the church to the south
  const fy = roadYAt(188)
  const farm = { x: 184, y: fy - 9, w: 7, h: 5 }
  building(farm.x, farm.y, farm.w, farm.h, 'farm', 2)
  building(farm.x + 8, farm.y + 1, 5, 4, 'barn')
  lane(187, farm.y + farm.h, fy)
  building(196, roadYAt(198) + 5, 6, 4, 'church')
  lane(199, roadYAt(199) + 2, roadYAt(198) + 5)
  cottagesNear(192, 3, 10)

  // Coleshill, on its rise west of the Cole: the church above the road, houses along it
  const cy = roadYAt(126)
  building(122, cy - 10, 7, 4, 'church')
  lane(125, cy - 6, cy)
  cottagesNear(122, 6, 12)

  // lone cottages along the way
  for (const x of [214, 170, 156, 100, 92, 60]) cottagesNear(x, 1, 3)

  // Lichfield at the road's end: the cathedral, Minster Pool below it, the town's first houses
  const cathedral = { x: 8, y: 17, w: 22, h: 10 }
  building(cathedral.x, cathedral.y, cathedral.w, cathedral.h, 'cathedral')
  for (let y = 29; y <= 31; y++)
    for (let x = 7 + (y === 29 ? 2 : 0); x <= 28 - (y === 31 ? 3 : 0); x++) if (get(x, y) === T.FIELD) set(x, y, T.WATER)
  for (let x = 8; x <= 30; x += 5) {
    building(x, roadYAt(x) + 3, 4, 3, 'cottage', 2)
    if (x < 26) building(x + 1, roadYAt(x) + 8, 3, 3, 'cottage', 1)
  }

  // ---------- Trees: winter woods and the odd birch on the heath ----------
  for (let y = 5; y < H - 5; y++) {
    for (let x = 5; x < W - 5; x++) {
      const t = get(x, y)
      const nearRoad = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => isRoadish(get(x + ox, y + oy)))
      if (nearRoad) continue
      if (t === T.FOREST && rng.chance(0.16)) set(x, y, T.TREE)
      else if (t === T.HEATH && rng.chance(0.012)) set(x, y, T.TREE)
    }
  }
  for (let k = 0; k < 4000; k++) {
    const x = rng.int(6, W - 7)
    const y = rng.int(6, H - 7)
    if (get(x, y) === T.HEDGE && rng.chance(0.08)) set(x, y, T.TREE)
  }

  // ---------- A few sheep left out on the frozen pasture ----------
  const sheep = []
  for (let k = 0; k < 6000 && sheep.length < 18; k++) {
    const x = rng.int(90, W - 12)
    const y = rng.int(8, H - 9)
    if (get(x, y) !== T.FIELD) continue
    for (let f = 0; f < rng.int(3, 5); f++) {
      const sx = x + rng.int(-2, 2)
      const sy = y + rng.int(-2, 2)
      if (get(sx, sy) === T.FIELD) sheep.push({ tx: sx, ty: sy })
    }
  }

  // ---------- One cart on the road: firewood, coming the other way ----------
  const carts = []
  const route = roadPath(map, { x: 26, y: roadYAt(26) }, { x: 108, y: roadYAt(108) })
  if (route) carts.push({ route: route.reverse() })

  const lights = windows.map((w) => ({
    tx: w.tx,
    ty: w.ty,
    radius: w.strong ? 110 : 60,
    strength: w.strong ? 0.85 : 0.5,
  }))

  map.speedAt = (tx, ty) => {
    const t = get(tx, ty)
    if (t === T.FOREST) return 0.5
    if (t === T.FORD) return 0.45
    if (t === T.HEATH) return 0.8
    if (t === T.FIELD) return 0.85 // frozen hard
    return 1
  }

  const start = { tx: W - 5, ty: startY }
  const level = {
    seed,
    map,
    start,
    exitX: 30, // the town's end: arrive here
    exitDoor: false,
    bar,
    farm,
    cathedral,
    buildings,
    windows,
    sheep,
    carts,
    lights,
    crossings,
    places: [
      { name: 'Fillongley', tx: 190, ty: fy, r: 16 },
      { name: 'The ford of the Cole', tx: cole ? cole.tx : 140, ty: cole ? cole.ty : cy, r: 6 },
      { name: 'Coleshill', tx: 124, ty: cy, r: 15 },
      { name: 'The Tame', tx: tameX(roadYAt(80)), ty: roadYAt(80), r: 7 },
      { name: 'Lichfield', tx: 16, ty: 30, r: 24 },
    ],
    roadYAt,
    valid: true,
  }
  level.valid = !!findPath(map, start.tx, start.ty, 32, roadYAt(32), 80000)
  return level
}
