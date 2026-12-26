// Lichfield Cathedral from above: red sandstone, lead roofs, and three spires: two at the
// west front and the tallest over the crossing ("the Ladies of the Vale").
//
// Fact: the Gothic church begun c. 1195 was finished when the Lady Chapel, with its
// many-sided east end, was completed in the 1330s, so by 1349 the building and its three
// spires stood much as they do now. Reasoned: lead roofs; the proportions here are drawn,
// not surveyed.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'

const C = (n) => palette.get(n)

// The whole church, seen from above. b is in tiles: { x, y, w, h }, west end at x.
export function drawCathedral(g, b, { frost = false } = {}) {
  const x0 = b.x * TILE
  const y0 = b.y * TILE
  const W = b.w * TILE
  const H = b.h * TILE
  const midY = y0 + H / 2
  const at = (f) => x0 + W * f

  const roofBand = (xa, xb, half, colour) => {
    g.fillStyle = withAlpha('#000000', 0.4)
    g.fillRect(xa + 5, midY - half + 5, xb - xa, half * 2)
    g.fillStyle = C('sandstone-dark')
    g.fillRect(xa, midY - half, xb - xa, half * 2)
    g.fillStyle = colour
    g.fillRect(xa + 2, midY - half + 2, xb - xa - 4, half * 2 - 4)
    g.fillStyle = withAlpha('#000000', 0.22) // the shaded southern slope
    g.fillRect(xa + 2, midY, xb - xa - 4, half - 2)
    g.fillStyle = withAlpha('#000000', 0.3) // ridge
    g.fillRect(xa + 2, midY - 1, xb - xa - 4, 2)
  }

  // aisles, then nave and choir over them
  roofBand(at(0.08), at(0.52), H * 0.3, C('sandstone'))
  roofBand(at(0.08), at(0.52), H * 0.2, C('lead'))
  roofBand(at(0.6), at(0.84), H * 0.27, C('sandstone'))
  roofBand(at(0.6), at(0.84), H * 0.19, C('lead'))
  // the Lady Chapel, its east end many-sided
  {
    const xa = at(0.84)
    const xb = at(1) - 6
    const half = H * 0.17
    g.fillStyle = withAlpha('#000000', 0.4)
    g.fillRect(xa + 5, midY - half + 5, xb - xa, half * 2)
    g.fillStyle = C('sandstone-dark')
    g.beginPath()
    g.moveTo(xa, midY - half)
    g.lineTo(xb - half * 0.6, midY - half)
    g.lineTo(xb, midY - half * 0.4)
    g.lineTo(xb, midY + half * 0.4)
    g.lineTo(xb - half * 0.6, midY + half)
    g.lineTo(xa, midY + half)
    g.closePath()
    g.fill()
    g.fillStyle = C('lead')
    g.fillRect(xa + 2, midY - half + 3, xb - xa - half * 0.6 - 2, half * 2 - 6)
    g.fillStyle = withAlpha('#000000', 0.22)
    g.fillRect(xa + 2, midY, xb - xa - half * 0.6 - 2, half - 3)
  }
  // transepts, north and south
  {
    const xa = at(0.52)
    const xb = at(0.6)
    g.fillStyle = withAlpha('#000000', 0.4)
    g.fillRect(xa + 5, y0 + 5, xb - xa, H)
    g.fillStyle = C('sandstone-dark')
    g.fillRect(xa, y0, xb - xa, H)
    g.fillStyle = C('lead')
    g.fillRect(xa + 2, y0 + 2, xb - xa - 4, H - 4)
    g.fillStyle = withAlpha('#000000', 0.22)
    g.fillRect(xa + (xb - xa) / 2, y0 + 2, (xb - xa) / 2 - 2, H - 4)
  }
  if (frost) {
    g.fillStyle = withAlpha('#e8eef0', 0.18)
    g.fillRect(at(0.08), midY - H * 0.3, at(0.84) - at(0.08), H * 0.3)
  }
  // the west towers and the crossing tower, each with its spire
  const t = Math.max(TILE * 1.6, H * 0.2)
  drawSpire(g, x0 + t / 2 + 2, midY - H * 0.3 + t / 2 - 2, t, 2.4)
  drawSpire(g, x0 + t / 2 + 2, midY + H * 0.3 - t / 2 + 2, t, 2.4)
  drawSpire(g, at(0.56), midY, t * 1.25, 3.4)
}

// A spire seen from straight above: an octagon of eight faces meeting at the point, lit from
// the north-west, with its long shadow thrown to the south-east. size is the tower's width;
// reach is how far the shadow runs, in tower-widths.
export function drawSpire(g, cx, cy, size, reach = 2.5) {
  const r = size / 2
  // the long shadow
  g.fillStyle = withAlpha('#000000', 0.2)
  g.beginPath()
  g.moveTo(cx - r * 0.7, cy + r * 0.7)
  g.lineTo(cx + r * 0.7, cy - r * 0.7)
  g.lineTo(cx + size * reach, cy + size * reach)
  g.closePath()
  g.fill()
  // the tower below, square
  g.fillStyle = C('sandstone-dark')
  g.fillRect(cx - r, cy - r, size, size)
  g.fillStyle = withAlpha('#000000', 0.25)
  g.fillRect(cx - r, cy + r - 3, size, 3)
  // the eight faces of the spire
  const pts = []
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8
    pts.push([cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95])
  }
  for (let k = 0; k < 8; k++) {
    const [ax, ay] = pts[k]
    const [bx, by] = pts[(k + 1) % 8]
    const mid = Math.atan2((ay + by) / 2 - cy, (ax + bx) / 2 - cx)
    // light from the north-west: faces turned that way are brighter
    const lit = Math.cos(mid - (-3 * Math.PI) / 4)
    g.fillStyle = lit > 0.3 ? '#b06a54' : lit > -0.3 ? C('sandstone') : C('sandstone-dark')
    g.beginPath()
    g.moveTo(cx, cy)
    g.lineTo(ax, ay)
    g.lineTo(bx, by)
    g.closePath()
    g.fill()
  }
  // the ribs and the cross at the very top
  g.strokeStyle = withAlpha('#000000', 0.25)
  g.lineWidth = 1
  for (const [px, py] of pts) {
    g.beginPath()
    g.moveTo(cx, cy)
    g.lineTo(px, py)
    g.stroke()
  }
  g.fillStyle = C('weld')
  g.fillRect(cx - 1, cy - 1, 2, 2)
}
