// A rider seen from above: horse, cloak, hood. Walter is steered by the player;
// Thomas follows his father's trail on a pony.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'

const RADIUS = 5 // collision radius in pixels

export function createRider({ x, y, cloak, horse, speed = 95, scale = 1 }) {
  return {
    x,
    y,
    angle: Math.PI, // facing west, away from Coventry
    moving: false,
    stride: 0,
    cloak,
    horse,
    speed,
    scale,
  }
}

// Move by player input, sliding along anything solid.
export function steer(rider, map, axis, dt) {
  let { x: ax, y: ay } = axis
  rider.moving = ax !== 0 || ay !== 0
  if (!rider.moving) return
  const len = Math.hypot(ax, ay)
  ax /= len
  ay /= len
  const terrain = map.speedAt(
    Math.floor(rider.x / TILE),
    Math.floor(rider.y / TILE),
  )
  const step = rider.speed * terrain * dt
  const nx = rider.x + ax * step
  if (!blocked(map, nx, rider.y)) rider.x = nx
  else if (ay === 0) slide(rider, map, 'y', nx, step)
  const ny = rider.y + ay * step
  if (!blocked(map, rider.x, ny)) rider.y = ny
  else if (ax === 0) slide(rider, map, 'x', ny, step)
  rider.angle = Math.atan2(ay, ax)
  rider.stride += step
}

// Follow a leader's trail, keeping a distance behind.
export function follow(rider, trail, gap) {
  // walk back along the trail until `gap` pixels from its newest point
  let need = gap
  for (let i = trail.length - 1; i > 0; i--) {
    const a = trail[i]
    const b = trail[i - 1]
    const d = Math.hypot(a.x - b.x, a.y - b.y)
    if (d >= need) {
      const t = need / d
      const tx = a.x + (b.x - a.x) * t
      const ty = a.y + (b.y - a.y) * t
      const moved = Math.hypot(tx - rider.x, ty - rider.y)
      rider.moving = moved > 0.05
      if (rider.moving) rider.angle = Math.atan2(ty - rider.y, tx - rider.x)
      rider.stride += moved
      rider.x = tx
      rider.y = ty
      return
    }
    need -= d
  }
  rider.moving = false
}

// Corner sliding: when a straight move is blocked, look a few pixels to either side;
// if the way is clear there, ease the rider across so bends don't snag.
function slide(rider, map, axis, target, step) {
  for (let k = 1; k <= 8; k++) {
    for (const sign of [-1, 1]) {
      const off = sign * k
      const clear =
        axis === 'y'
          ? !blocked(map, target, rider.y + off)
          : !blocked(map, rider.x + off, target)
      if (clear) {
        rider[axis] += sign * Math.min(step, k)
        return
      }
    }
  }
}

function blocked(map, x, y) {
  const x0 = Math.floor((x - RADIUS) / TILE)
  const x1 = Math.floor((x + RADIUS) / TILE)
  const y0 = Math.floor((y - RADIUS) / TILE)
  const y1 = Math.floor((y + RADIUS) / TILE)
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++) if (map.isSolid(tx, ty)) return true
  return false
}

export function drawRider(ctx, rider, cam) {
  const s = rider.scale
  ctx.save()
  ctx.translate(rider.x - cam.x, rider.y - cam.y)
  ctx.rotate(rider.angle)
  const bob = rider.moving ? Math.sin(rider.stride * 0.35) * 0.8 : 0

  // shadow
  ctx.fillStyle = withAlpha('#000000', 0.35)
  ctx.beginPath()
  ctx.ellipse(2, 3, 13 * s, 6 * s, 0, 0, Math.PI * 2)
  ctx.fill()

  // horse: body, neck and head pointing forward (+x), tail behind
  ctx.fillStyle = rider.horse
  ctx.beginPath()
  ctx.ellipse(0, 0, 11 * s, 5 * s, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse((11 + bob) * s, 0, 5 * s, 2.6 * s, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = withAlpha('#000000', 0.35)
  ctx.fillRect(-14 * s, -1 * s, 4 * s, 2 * s) // tail
  ctx.fillRect((13 + bob) * s, -2.5 * s, 2 * s, 1.5 * s) // ears
  ctx.fillRect((13 + bob) * s, 1 * s, 2 * s, 1.5 * s)

  // rider: cloak spread over the horse's back, hood on top
  ctx.fillStyle = rider.cloak
  ctx.beginPath()
  ctx.ellipse(-1 * s, 0, 5.5 * s, 6 * s, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = withAlpha('#000000', 0.25)
  ctx.beginPath()
  ctx.ellipse(-2 * s, 0, 3.5 * s, 4.5 * s, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = rider.cloak
  ctx.beginPath()
  ctx.arc(1 * s, 0, 2.8 * s, 0, Math.PI * 2) // hood
  ctx.fill()
  ctx.restore()
}

export const RIDER_COLOURS = {
  walter: () => ({
    cloak: palette.get('coventry-blue'),
    horse: palette.get('horse'),
  }),
  thomas: () => ({ cloak: palette.get('russet'), horse: palette.get('pony') }),
}
