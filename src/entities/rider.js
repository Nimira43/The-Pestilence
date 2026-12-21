// A rider seen from above: horse, cloak, hood. Walter is steered by the player;
// Thomas follows his father's trail on a pony.

import { palette, withAlpha } from '../core/palette.js'

import { moveBody, follow as followTrail } from './movement.js'

export function createRider({ x, y, cloak, horse, speed = 95, scale = 1 }) {
  return {
    x,
    y,
    angle: Math.PI, // facing west, away from Coventry
    moving: false,
    stride: 0,
    radius: 5,
    cloak,
    horse,
    speed,
    scale,
  }
}

// Move by player input, sliding along anything solid.
export function steer(rider, map, axis, dt) {
  moveBody(rider, map, axis.x, axis.y, dt)
}

export const follow = followTrail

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
