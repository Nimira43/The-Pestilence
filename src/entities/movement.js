// Movement shared by riders and people on foot: collision against solid tiles,
// corner sliding, and following a leader's trail.

import { TILE } from '../core/display.js'

// Move a body by a direction (ax, ay), sliding along anything solid.
// The body needs x, y, speed, radius; angle, moving and stride are updated.
export function moveBody(body, map, ax, ay, dt) {
  body.moving = ax !== 0 || ay !== 0
  if (!body.moving) return
  const len = Math.hypot(ax, ay)
  ax /= len
  ay /= len
  const terrain = map.speedAt(
    Math.floor(body.x / TILE),
    Math.floor(body.y / TILE),
  )
  const step = body.speed * terrain * dt
  const r = body.radius
  const nx = body.x + ax * step
  if (!blocked(map, nx, body.y, r)) body.x = nx
  else if (ay === 0) slide(body, map, 'y', nx, step)
  const ny = body.y + ay * step
  if (!blocked(map, body.x, ny, r)) body.y = ny
  else if (ax === 0) slide(body, map, 'x', ny, step)
  body.angle = Math.atan2(ay, ax)
  body.stride += step
}

// Follow a leader's trail, keeping `gap` pixels behind its newest point.
export function follow(body, trail, gap) {
  let need = gap
  for (let i = trail.length - 1; i > 0; i--) {
    const a = trail[i]
    const b = trail[i - 1]
    const d = Math.hypot(a.x - b.x, a.y - b.y)
    if (d >= need) {
      const t = need / d
      const tx = a.x + (b.x - a.x) * t
      const ty = a.y + (b.y - a.y) * t
      const moved = Math.hypot(tx - body.x, ty - body.y)
      body.moving = moved > 0.05
      if (body.moving) body.angle = Math.atan2(ty - body.y, tx - body.x)
      body.stride += moved
      body.x = tx
      body.y = ty
      return
    }
    need -= d
  }
  body.moving = false
}

// Record the leader's path for followers.
export function recordTrail(trail, body, max = 200) {
  const last = trail[trail.length - 1]
  if (!last || Math.hypot(body.x - last.x, body.y - last.y) > 2) {
    trail.push({ x: body.x, y: body.y })
    if (trail.length > max) trail.shift()
  }
}

// When a straight move is blocked, look a few pixels to either side;
// if the way is clear there, ease the body across so corners don't snag.
function slide(body, map, axis, target, step) {
  for (let k = 1; k <= 8; k++) {
    for (const sign of [-1, 1]) {
      const off = sign * k
      const clear =
        axis === 'y'
          ? !blocked(map, target, body.y + off, body.radius)
          : !blocked(map, body.x + off, target, body.radius)
      if (clear) {
        body[axis] += sign * Math.min(step, k)
        return
      }
    }
  }
}

export function blocked(map, x, y, r) {
  const x0 = Math.floor((x - r) / TILE)
  const x1 = Math.floor((x + r) / TILE)
  const y0 = Math.floor((y - r) / TILE)
  const y1 = Math.floor((y + r) / TILE)
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++) if (map.isSolid(tx, ty)) return true
  return false
}
