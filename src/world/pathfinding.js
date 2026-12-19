// Breadth-first search over walkable tiles. Returns the path, or null.

export function findPath(map, sx, sy, gx, gy, limit = 40000) {
  const w = map.w
  const start = sy * w + sx
  const goal = gy * w + gx
  const prev = new Map([[start, -1]])
  const q = [start]
  for (let qi = 0; qi < q.length && qi < limit; qi++) {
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
      if (nx < 0 || ny < 0 || nx >= w || ny >= map.h) continue
      if (!prev.has(ni) && !map.isSolid(nx, ny)) {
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
