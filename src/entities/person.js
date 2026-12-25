// People on foot, seen from above: shoulders in a cloak, a head in a hood or coif.

import { palette, withAlpha } from '../core/palette.js'
import { moveBody } from './movement.js'

export function createPerson({
  name = '',
  x,
  y,
  cloak,
  head = 'hood', // 'hood' | 'coif' | 'bare'
  speed = 60,
  angle = Math.PI / 2,
}) {
  return {
    name,
    x,
    y,
    angle,
    moving: false,
    stride: 0,
    radius: 4,
    speed,
    cloak,
    head,
    hidden: false, // indoors
    target: null, // {x, y} to walk to
  }
}

// Walk the person towards their target in a straight line (town streets are open).
// Returns true once arrived.
export function walkToTarget(p, map, dt) {
  if (!p.target) {
    p.moving = false
    return true
  }
  const dx = p.target.x - p.x
  const dy = p.target.y - p.y
  const d = Math.hypot(dx, dy)
  if (d < 2) {
    p.moving = false
    p.target = null
    return true
  }
  const before = { x: p.x, y: p.y }
  moveBody(p, map, dx, dy, dt)
  // stuck against something: step straight there (NPCs only, short distances)
  if (Math.hypot(p.x - before.x, p.y - before.y) < 0.01) {
    const s = Math.min(d, p.speed * dt)
    p.x += (dx / d) * s
    p.y += (dy / d) * s
  }
  return false
}

export function faceTowards(p, x, y) {
  p.angle = Math.atan2(y - p.y, x - p.x)
}

export function drawPerson(ctx, p, cam) {
  if (p.hidden) return
  const x = p.x - cam.x
  const y = p.y - cam.y
  if (x < -20 || y < -20 || x > cam.viewW + 20 || y > cam.viewH + 20) return
  const sway = p.moving ? Math.sin(p.stride * 0.5) * 0.9 : 0
  ctx.save()
  ctx.translate(x, y)
  if (p.kneel) ctx.scale(0.8, 0.8) // kneeling: lower, smaller from above
  ctx.rotate(p.angle)
  // shadow
  ctx.fillStyle = withAlpha('#000000', 0.35)
  ctx.beginPath()
  ctx.ellipse(1.5, 2, 6, 4.5, 0, 0, Math.PI * 2)
  ctx.fill()
  // shoulders and cloak, wider across than front to back
  ctx.fillStyle = p.cloak
  ctx.beginPath()
  ctx.ellipse(-0.5 + sway * 0.3, 0, 4, 6.2, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = withAlpha('#000000', 0.22)
  ctx.beginPath()
  ctx.ellipse(-1.5, 0, 2.5, 5, 0, 0, Math.PI * 2)
  ctx.fill()
  // head
  ctx.fillStyle =
    p.head === 'coif'
      ? palette.get('coif')
      : p.head === 'bare'
        ? palette.get('skin')
        : p.cloak
  ctx.beginPath()
  ctx.arc(1, 0, 2.9, 0, Math.PI * 2)
  ctx.fill()
  if (p.head === 'hood') {
    ctx.fillStyle = withAlpha('#000000', 0.2)
    ctx.beginPath()
    ctx.arc(0.3, 0, 2.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
