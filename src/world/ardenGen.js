// The road from Coventry to Fillongley, summer 1348.
//
// Adapted from the Unfriþ country generator. Arden is wood pasture with small hedged
// fields, winding earth tracks between hamlets, a river crossed by timber bridges and fords,
// sheep in the fields and carts on the road. The ride starts at Bishop's Bar on the east
// edge (Coventry) and ends at Alice's brother's farm at Fillongley in the west.
//
// Place names: Keresley and Corley lie between Coventry and Fillongley (Reasoned). Their
// positions on this map are procedural, not surveyed.

import { createRandom } from '../core/random.js'
import { createTilemap } from './tilemap.js'
import { findPath } from './pathfinding.js'
import { T, isRoadish } from './tiles.js'

const W = 180
const H = 110

export function generateValidArden(seed) {
  for (let k = 0; k < 30; k++) {
    const level = generateArden((seed + k * 7907) >>> 0)
    if (level.valid) return level
  }
  return generateArden(seed)
}

export function generateArden(seed) {
  const rng = createRandom(seed)
  const map = createTilemap(W, H)
  const { get, set } = map
  const inside = (x, y) => x >= 3 && y >= 3 && x < W - 3 && y < H - 3

  // ---------- Ground, with a wooded border ----------
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.min(x, y, W - 1 - x, H - 1 - y)
      set(x, y, d < 3 ? T.TREE : d < 5 ? T.FOREST : T.FIELD)
    }
  }

  // ---------- Wood pasture from smooth noise (Arden is well wooded) ----------
  const n1 = valueNoise(rng, W, H, 12)
  const n2 = valueNoise(rng, W, H, 5)
  for (let y = 5; y < H - 5; y++)
    for (let x = 5; x < W - 5; x++)
      if (n1(x, y) * 0.75 + n2(x, y) * 0.35 > 0.64) set(x, y, T.FOREST)

  // ---------- The river, running north to south ----------
  const ph1 = rng.next() * 6.28
  const ph2 = rng.next() * 6.28
  const riverX = (y) =>
    Math.round(88 + 9 * Math.sin(y * 0.06 + ph1) + 4 * Math.sin(y * 0.17 + ph2))
  for (let y = 3; y < H - 3; y++) {
    const rx = riverX(y)
    for (let x = rx - 1; x <= rx + 1; x++) set(x, y, T.WATER)
  }

  // ---------- Hedges: Arden's small, irregular fields ----------
  for (let h = 0; h < 70; h++) {
    let x = rng.int(8, W - 9)
    let y = rng.int(8, H - 9)
    const horizontal = rng.chance(0.5)
    const len = rng.int(8, 22)
    let gapIn = rng.int(5, 10)
    for (let k = 0; k < len; k++) {
      if (get(x, y) !== T.FIELD) break
      if (gapIn-- <= 0) {
        gapIn = rng.int(6, 11)
        k++
        horizontal ? (x += 2) : (y += 2) // a field gate
        continue
      }
      set(x, y, T.HEDGE)
      horizontal ? x++ : y++
    }
  }

  // ---------- Tracks between hamlets ----------
  const start = { x: W - 4, y: rng.int(30, 80) } // Bishop's Bar, Coventry
  const farmY = rng.int(25, 85)
  const roadEnd = { x: 22, y: farmY } // the lane to Fillongley
  const nodes = [start]
  for (let gy = 0; gy < 3; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      let x = 34 + gx * 38 + rng.int(-6, 6)
      const y = 20 + gy * 35 + rng.int(-6, 6)
      if (Math.abs(x - riverX(y)) < 6) x += 9
      nodes.push({ x, y })
    }
  }
  nodes.push(roadEnd)
  const START = 0
  const END = nodes.length - 1

  // minimum spanning tree (Prim) plus a few extra tracks
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const edges = []
  const inTree = new Set([START])
  while (inTree.size < nodes.length) {
    let best = null
    for (const a of inTree) {
      for (let b = 0; b < nodes.length; b++) {
        if (inTree.has(b)) continue
        const d = dist(nodes[a], nodes[b])
        if (!best || d < best.d) best = { a, b, d }
      }
    }
    edges.push([best.a, best.b])
    inTree.add(best.b)
  }
  for (let k = 0; k < 4; k++) {
    const a = rng.int(1, nodes.length - 2)
    const options = nodes
      .map((n, i) => ({ i, d: dist(nodes[a], n) }))
      .filter(
        (o) =>
          o.i !== a &&
          o.i !== START &&
          !edges.some(
            ([p, q]) => (p === a && q === o.i) || (p === o.i && q === a),
          ),
      )
      .sort((p, q) => p.d - q.d)
    if (options[0] && options[0].d < 55) edges.push([a, options[0].i])
  }

  const degree = nodes.map(
    (_, i) => edges.filter(([a, b]) => a === i || b === i).length,
  )
  const bridges = []

  // tracks are two tiles wide: narrower than Unfriþ's roads
  for (const [a, b] of edges) {
    const p = nodes[a]
    const q = nodes[b]
    const len = dist(p, q)
    const off = (rng.next() - 0.5) * 0.6 * len
    const cx = (p.x + q.x) / 2 + (-(q.y - p.y) / len) * off
    const cy = (p.y + q.y) / 2 + ((q.x - p.x) / len) * off
    let crossed = false
    const steps = Math.ceil(len * 2.5)
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const x = Math.round(
        (1 - t) * (1 - t) * p.x + 2 * (1 - t) * t * cx + t * t * q.x,
      )
      const y = Math.round(
        (1 - t) * (1 - t) * p.y + 2 * (1 - t) * t * cy + t * t * q.y,
      )
      for (let oy = 0; oy <= 1; oy++) {
        for (let ox = 0; ox <= 1; ox++) {
          const tx = x + ox
          const ty = y + oy
          if (!inside(tx, ty) && !(tx >= W - 5 && tx < W)) continue
          const t0 = get(tx, ty)
          if (t0 === T.WATER || t0 === T.BRIDGE) {
            set(tx, ty, T.BRIDGE)
            if (!crossed) {
              crossed = true
              bridges.push({ tx: x, ty: y, edge: [a, b] })
            }
          } else {
            set(tx, ty, T.TRACK)
          }
        }
      }
    }
  }

  // the lane up to the farm
  for (let x = 16; x <= roadEnd.x; x++)
    for (let y = farmY; y <= farmY + 1; y++) set(x, y, T.TRACK)

  // the bar across the road just outside Coventry (open in summer 1348)
  const bar = { tx: W - 8, ty: start.y }
  for (let y = start.y - 1; y <= start.y + 2; y++)
    if (isRoadish(get(bar.tx, y))) set(bar.tx, y, T.BAR)

  // ---------- Buildings ----------
  const buildings = []
  const windows = []
  const clearAround = (x0, y0, w, h, r) => {
    for (let y = y0 - r; y < y0 + h + r; y++) {
      for (let x = x0 - r; x < x0 + w + r; x++) {
        const t = get(x, y)
        if (inside(x, y) && (t === T.FOREST || t === T.TREE || t === T.HEDGE))
          set(x, y, T.FIELD)
      }
    }
  }
  const building = (x0, y0, w, h, kind) => {
    clearAround(x0, y0, w, h, 2)
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) set(x, y, T.BUILDING)
    buildings.push({ x: x0, y: y0, w, h, kind })
  }
  const areaClear = (x0, y0, w, h) => {
    for (let y = y0 - 1; y < y0 + h + 1; y++)
      for (let x = x0 - 1; x < x0 + w + 1; x++)
        if (
          !inside(x, y) ||
          [T.TRACK, T.BRIDGE, T.WATER, T.BUILDING, T.BAR].includes(get(x, y))
        )
          return false
    return true
  }

  // John's farm at Fillongley: the house, a barn, a lit window
  const farm = { x: 9, y: farmY - 2, w: 7, h: 6 }
  building(farm.x, farm.y, farm.w, farm.h, 'farm')
  building(9, farmY + 6, 5, 4, 'barn')
  const exitX = farm.x + farm.w - 1
  for (let y = farmY; y <= farmY + 1; y++) set(exitX, y, T.EXIT)
  windows.push({ tx: farm.x + 3, ty: farm.y + farm.h - 1, strong: true })

  // hamlets: a few cottages around the busiest junctions; the church at Corley
  const hamletNodes = nodes
    .map((n, i) => ({ i, n }))
    .filter(({ i }) => i !== START && i !== END)
    .sort((a, b) => degree[b.i] - degree[a.i] || b.n.x - a.n.x)
    .slice(0, 3)
    .sort((a, b) => b.n.x - a.n.x) // east to west: nearest Coventry first
  const names = ['Keresley', 'Corley', 'Corley Moor']
  const hamlets = []
  hamletNodes.forEach(({ n }, k) => {
    const name = names[k]
    const spots = rng.shuffle([
      [-7, -6],
      [3, -6],
      [-7, 3],
      [3, 3],
      [-12, -1],
      [8, -1],
    ])
    let placed = 0
    for (const [ox, oy] of spots) {
      if (placed >= 3) break
      const church = name === 'Corley' && placed === 0
      const w = church ? 6 : 4
      const h = church ? 4 : 3
      const x0 = n.x + ox
      const y0 = n.y + oy
      if (!areaClear(x0, y0, w, h)) continue
      building(x0, y0, w, h, church ? 'church' : 'cottage')
      if (!church) windows.push({ tx: x0 + 1, ty: y0 + h - 1 })
      placed++
    }
    hamlets.push({ name, tx: n.x, ty: n.y })
  })

  // ---------- Trees in the wood pasture (after tracks and buildings) ----------
  for (let y = 5; y < H - 5; y++) {
    for (let x = 5; x < W - 5; x++) {
      if (get(x, y) !== T.FOREST) continue
      const nearTrack = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([ox, oy]) => isRoadish(get(x + ox, y + oy)))
      if (!nearTrack && rng.chance(0.16)) set(x, y, T.TREE)
    }
  }
  // single oaks standing in hedgerows
  for (let k = 0; k < 4000; k++) {
    const x = rng.int(6, W - 7)
    const y = rng.int(6, H - 7)
    if (get(x, y) === T.HEDGE && rng.chance(0.08)) set(x, y, T.TREE)
  }

  // ---------- Fords: ordinary crossings away from the bridges ----------
  const fords = []
  const fordRows = []
  for (let y = 10; y < H - 10; y++)
    if (!bridges.some((b) => Math.abs(b.ty - y) < 12)) fordRows.push(y)
  rng.shuffle(fordRows)
  for (const y of fordRows) {
    if (fords.length >= 2) break
    if (fords.some((f) => Math.abs(f.ty - y) < 20)) continue
    const rx = riverX(y)
    fords.push({ tx: rx, ty: y })
    for (let yy = y - 1; yy <= y + 1; yy++) {
      for (let x = rx - 1; x <= rx + 1; x++) set(x, yy, T.FORD)
      for (let x = rx - 4; x <= rx + 4; x++)
        if (get(x, yy) === T.TREE || get(x, yy) === T.HEDGE) set(x, yy, T.FOREST)
    }
  }

  // ---------- Sheep in the open fields ----------
  const sheep = []
  for (let k = 0; k < 6000 && sheep.length < 40; k++) {
    const x = rng.int(8, W - 9)
    const y = rng.int(8, H - 9)
    if (get(x, y) !== T.FIELD) continue
    if (Math.hypot(x - start.x, y - start.y) < 12) continue
    // flocks: place 3–6 together
    const flock = rng.int(3, 6)
    for (let f = 0; f < flock; f++) {
      const sx = x + rng.int(-2, 2)
      const sy = y + rng.int(-2, 2)
      if (get(sx, sy) === T.FIELD) sheep.push({ tx: sx, ty: sy })
    }
  }

  // ---------- Carts on the long stretches of track ----------
  const carts = []
  const pairs = []
  for (let a = 0; a < nodes.length; a++)
    for (let b = a + 1; b < nodes.length; b++)
      pairs.push({ a, b, d: dist(nodes[a], nodes[b]) })
  pairs.sort((p, q) => q.d - p.d)
  for (const { a, b } of pairs) {
    if (carts.length >= 2) break
    const route = roadPath(map, nodes[a], nodes[b])
    if (!route || route.length < 60) continue
    if (carts.some((c) => c.route[0] === route[0])) continue
    carts.push({ route })
  }

  // ---------- Lights ----------
  const lights = windows.map((w) => ({
    tx: w.tx,
    ty: w.ty,
    radius: w.strong ? 120 : 60,
    strength: w.strong ? 0.85 : 0.5,
  }))

  const startTile = { tx: W - 5, ty: start.y }
  const level = {
    seed,
    map,
    start: startTile,
    exit: { tx: exitX, ty: farmY, h: 2 },
    farm,
    bar,
    buildings,
    windows,
    hamlets,
    bridges,
    fords,
    sheep,
    carts,
    lights,
    valid: true,
  }

  // ---------- Validate: the farm door can be reached from the start ----------
  map.speedAt = (tx, ty) => {
    const t = get(tx, ty)
    if (t === T.FOREST) return 0.5
    if (t === T.FORD) return 0.4
    if (t === T.FIELD) return 0.75 // wet ground after the rains
    return 1
  }
  level.valid =
    carts.length > 0 &&
    hamlets.length === 3 &&
    !!findPath(map, startTile.tx, startTile.ty, exitX - 0, farmY, 60000)

  return level
}

// ---------- Helpers ----------

export function valueNoise(rng, w, h, cell) {
  const gw = Math.ceil(w / cell) + 2
  const gh = Math.ceil(h / cell) + 2
  const grid = Array.from({ length: gw * gh }, () => rng.next())
  const at = (gx, gy) => grid[gy * gw + gx]
  const smooth = (t) => t * t * (3 - 2 * t)
  return (x, y) => {
    const gx = Math.floor(x / cell)
    const gy = Math.floor(y / cell)
    const fx = smooth(x / cell - gx)
    const fy = smooth(y / cell - gy)
    const a = at(gx, gy) + (at(gx + 1, gy) - at(gx, gy)) * fx
    const b = at(gx, gy + 1) + (at(gx + 1, gy + 1) - at(gx, gy + 1)) * fx
    return a + (b - a) * fy
  }
}

function nearestRoad(map, tx, ty) {
  for (let r = 0; r < 8; r++)
    for (let oy = -r; oy <= r; oy++)
      for (let ox = -r; ox <= r; ox++)
        if (map.get(tx + ox, ty + oy) === T.TRACK)
          return { tx: tx + ox, ty: ty + oy }
  return null
}

// Breadth-first search over track and bridge tiles only (for carts).
export function roadPath(map, a, b) {
  const isRoad = (x, y) => isRoadish(map.get(x, y))
  const s = nearestRoad(map, a.x, a.y)
  const g = nearestRoad(map, b.x, b.y)
  if (!s || !g) return null
  const w = map.w
  const prev = new Map([[s.ty * w + s.tx, -1]])
  const q = [s.ty * w + s.tx]
  const goal = g.ty * w + g.tx
  for (let qi = 0; qi < q.length; qi++) {
    const cur = q[qi]
    if (cur === goal) break
    const cx = cur % w
    const cy = (cur - cx) / w
    for (const [ox, oy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + ox
      const ny = cy + oy
      const ni = ny * w + nx
      if (!prev.has(ni) && isRoad(nx, ny)) {
        prev.set(ni, cur)
        q.push(ni)
      }
    }
  }
  if (!prev.has(goal)) return null
  const path = []
  for (let n = goal; n !== -1; n = prev.get(n))
    path.push({ tx: n % w, ty: Math.floor(n / w) })
  return path.reverse()
}
