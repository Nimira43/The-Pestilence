// St Michael's church, Coventry, as it stood in 1348: the 13th-century parish church of the
// Earl's half, long before the great rebuilding that made the spire and the church whose
// ruins stand today.
//
// Fact: a mid-13th-century Early English church; its south porch (c. 1300) faces Bayley Lane,
// across from St Mary's Hall. Naves had no seating: people stood, knelt or sat on the floor,
// with stone benches along the walls for the frail. Merchants stood near the front by the rood
// screen; lesser folk behind. Reasoned: the plan (nave and aisles, rood screen, chancel), the
// font by the door, wall paintings.
//
// generateChurch({ spring: true }) gives the Lent 1349 version: a north door, the north
// churchyard with fresh graves and one open, and the Lenten veil hung before the altar.
// Fact: the vill of Spon lay in St Michael's parish; graves ran east and west; most were
// unmarked; in Lent a veil hid the altar from the people. Reasoned: the north door; burials
// on the north side as the churchyard filled.

import { TILE } from '../core/display.js'
import { palette, withAlpha } from '../core/palette.js'
import { createRandom } from '../core/random.js'
import { createTilemap } from './tilemap.js'
import { T } from './tiles.js'

const W = 60
const H = 40
const NORTH = 18 // extra churchyard rows to the north, in the Lent version
export const CHURCH = { x0: 6, y0: 8, x1: 53, y1: 28 }

export function generateChurch({ spring = false } = {}) {
  const map = createTilemap(W, H)
  const { set } = map
  const fill = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t)
  }
  const objects = []

  fill(0, 0, W - 1, H - 1, T.FIELD) // the churchyard, white with frost
  fill(0, 33, W - 1, H - 1, T.TRACK) // Bayley Lane
  fill(36, 35, W - 1, H - 1, T.BUILDING) // St Mary's Hall, across the lane
  objects.push({ kind: 'hallroof', x0: 36, y0: 35, x1: W - 1, y1: H - 1 })

  // nave, aisles and west end
  const { x0, y0, x1, y1 } = CHURCH
  fill(x0, y0, 42, y1, T.FLOOR)
  fill(x0, y0, 42, y0, T.WALL)
  fill(x0, y1, 42, y1, T.WALL)
  fill(x0, y0, x0, y1, T.WALL)
  // the chancel, narrower, to the east
  fill(42, 12, x1, 24, T.FLOOR)
  fill(42, 12, x1, 12, T.WALL)
  fill(42, 24, x1, 24, T.WALL)
  fill(x1, 12, x1, 24, T.WALL)
  fill(42, y0, 42, 12, T.WALL)
  fill(42, 24, 42, y1, T.WALL)

  // arcade piers between nave and aisles
  const piers = []
  for (let x = 12; x <= 38; x += 5) {
    for (const y of [12, 24]) {
      set(x, y, T.FURN)
      piers.push({ tx: x, ty: y })
    }
  }
  // the rood screen across the chancel arch, with a doorway in the middle
  fill(42, 13, 42, 23, T.FURN)
  fill(42, 17, 42, 19, T.FLOOR)
  objects.push({ kind: 'screen', x0: 42, y0: 13, x1: 42, y1: 23 })
  // the high altar at the east end
  fill(51, 16, 51, 20, T.FURN)
  objects.push({ kind: 'altar', x0: 51, y0: 16, x1: 51, y1: 20 })
  // the font by the south door
  set(24, 25, T.FURN)
  objects.push({ kind: 'font', x0: 24, y0: 25, x1: 24, y1: 25 })
  // stone benches along the aisle walls, for the old and the frail
  objects.push({ kind: 'bench', x0: 8, y0: 9, x1: 40, y1: 9 })
  objects.push({ kind: 'bench', x0: 8, y0: 27, x1: 27, y1: 27 })
  objects.push({ kind: 'bench', x0: 34, y0: 27, x1: 40, y1: 27 })

  // the south door and porch onto Bayley Lane
  fill(30, y1, 31, y1, T.DOOR)
  fill(29, y1 + 1, 29, y1 + 3, T.WALL)
  fill(32, y1 + 1, 32, y1 + 3, T.WALL)
  fill(30, y1 + 1, 31, y1 + 3, T.FLOOR)
  objects.push({ kind: 'porch', x0: 29, y0: y1 + 1, x1: 32, y1: y1 + 3 })

  // a few gravestones? Not yet: most graves were unmarked. Yews in the churchyard instead.
  for (const [tx, ty] of [[3, 4], [56, 4], [3, 30], [47, 30]]) set(tx, ty, T.TREE)

  // Lent 1349: a north door, new graves on the north side, one open; the Lenten veil
  const graves = []
  let openGrave = null
  if (spring) {
    fill(30, y0, 31, y0, T.DOOR)
    objects.push({ kind: 'veil', x0: 49, y0: 13, x1: 49, y1: 23 })
  }

  // In Lent the churchyard to the north is where the story is: the map grows northwards by
  // NORTH rows, and everything above is shifted down to make room.
  const oy = spring ? NORTH : 0
  let out = map
  if (oy) {
    out = createTilemap(W, H + oy)
    for (let y = 0; y < H + oy; y++)
      for (let x = 0; x < W; x++) out.set(x, y, y < oy ? T.FIELD : map.get(x, y - oy))
    for (const o of objects) {
      o.y0 += oy
      o.y1 += oy
    }
    for (const p of piers) p.ty += oy
    // yews in the wider churchyard, the new graves, and the open one
    for (const [tx, ty] of [[8, 4], [50, 5], [40, 19], [4, 12]]) out.set(tx, ty, T.TREE)
    for (const [tx, ty] of [[12, 15], [15, 18], [9, 19], [33, 13], [36, 16], [40, 12], [44, 18], [17, 13], [30, 19], [12, 11]])
      graves.push({ tx, ty }) // fresh mounds, two tiles long, east to west
    openGrave = { tx: 24, ty: 16 }
    out.set(24, 16, T.FURN)
    out.set(25, 16, T.FURN)
  }
  out.speedAt = () => 1
  const px = (t) => t * TILE + 8
  const py = (t) => (t + oy) * TILE + 8

  return {
    map: out,
    church: { x0, y0: y0 + oy, x1, y1: y1 + oy },
    laneY: 33 + oy,
    objects,
    piers,
    // the parish standing in the nave: [tx, ty, head]
    congregation: [
      // merchants and their wives at the front, by the screen
      [39.2, 14.6], [39.5, 16.2, 'coif'], [38.6, 20.6], [39.4, 22.0, 'coif'], [37.2, 15.4],
      [37.0, 21.6, 'coif'],
      // citizens in the middle of the nave
      [34.0, 14.2], [33.6, 16.0, 'coif'], [34.2, 20.4], [33.4, 22.4], [31.0, 15.0, 'coif'],
      [30.6, 21.2], [28.8, 17.0], [28.4, 19.8, 'coif'],
      // lesser folk at the back
      [24.0, 14.6], [23.4, 17.6, 'coif'], [22.8, 20.6], [20.2, 15.6], [19.6, 21.4, 'coif'],
      [16.8, 18.2], [14.4, 16.0], [14.0, 20.2, 'coif'],
    ],
    // on the stone bench: the old woman
    oldWoman: { x: px(16), y: px(9) + 8 },
    spots: {
      walter: { x: px(30) + 8, y: px(26) + 4 },
      alice: { x: px(31) + 8, y: px(27) },
      walterMass: { x: px(40), y: px(18) - 4 },
      aliceMass: { x: px(40), y: px(19) + 2 },
      priest: { x: px(50), y: px(18) },
      clerk: { x: px(48), y: px(16) },
      roger: { x: px(27), y: px(14) },
      geoffrey: { x: px(36), y: px(18) },
      barMan: { x: px(21), y: px(23) },
      chaplain: { x: px(40), y: px(23) },
      maudsMother: { x: px(18), y: px(13) },
    },
    graves,
    openGrave,
    burial: spring
      ? {
          bier: { x: px(24) + 8, y: px(14) + 2 },
          chaplain: { x: px(22) + 2, y: px(16) },
          widow: { x: px(23), y: px(18) - 2 },
          child: { x: px(24) + 4, y: px(18) + 4 },
          roger: { x: px(27) + 4, y: px(17) + 6 },
          geoffrey: { x: px(28) + 6, y: px(15) + 2 },
          sexton: { x: px(27) + 2, y: px(14) + 2 },
          brothers: [[px(20) + 6, px(15)], [px(20), px(17) + 6], [px(29), px(18)], [px(21) + 8, px(18) + 4]],
        }
      : null,
    exitY: (y1 + oy + 3) * TILE + 8,
    insideBottom: (y1 + oy + 1) * TILE,
    altar: { x: px(51), y: py(18) },
  }
}

export function createChurchRenderer(level, { spring = false } = {}) {
  const { map } = level
  const layer = document.createElement('canvas')
  layer.width = map.pxW
  layer.height = map.pxH
  const g = layer.getContext('2d')
  const rng = createRandom(0xc4e1)
  const C = (n) => palette.get(n)

  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.get(tx, ty)
      const x = tx * TILE
      const y = ty * TILE
      if ((t === T.FIELD || t === T.TREE) && spring) {
        // wet March grass, trodden to mud where people walk
        g.fillStyle = (tx * 3 + ty * 7) % 5 ? '#4f6a3e' : '#557243'
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#2c3a22', 0.4)
        for (let k = 0; k < 5; k++) g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 1, 2)
      } else if (t === T.FIELD || t === T.TREE) {
        // frosted grass
        g.fillStyle = '#5d6a5a'
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#e8eef0', 0.45)
        for (let k = 0; k < 7; k++) g.fillRect(x + rng.int(0, 15), y + rng.int(0, 15), 1, 1)
      } else if (t === T.TRACK && spring) {
        g.fillStyle = C('arden-mud')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = C('arden-rut')
        for (let k = 0; k < 4; k++) g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 2, 1)
        if (rng.chance(0.08)) {
          g.fillStyle = withAlpha(C('arden-puddle'), 0.7)
          g.beginPath()
          g.ellipse(x + 8, y + 8, rng.int(3, 7), rng.int(2, 4), 0, 0, Math.PI * 2)
          g.fill()
        }
      } else if (t === T.TRACK) {
        // frozen ruts, ice in the puddles
        g.fillStyle = C('arden-track')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = C('arden-rut')
        for (let k = 0; k < 4; k++) g.fillRect(x + rng.int(0, 14), y + rng.int(0, 14), 2, 1)
        g.fillStyle = withAlpha('#e8eef0', 0.25)
        for (let k = 0; k < 4; k++) g.fillRect(x + rng.int(0, 15), y + rng.int(0, 15), 1, 1)
        if (rng.chance(0.07)) {
          g.fillStyle = withAlpha('#c8d6dc', 0.85)
          g.beginPath()
          g.ellipse(x + 8, y + 8, rng.int(3, 7), rng.int(2, 4), 0, 0, Math.PI * 2)
          g.fill()
        }
      } else if (t === T.FLOOR || t === T.FURN || t === T.DOOR) {
        // stone flags
        g.fillStyle = tx > 42 ? '#8e887c' : C('stone')
        g.fillRect(x, y, TILE, TILE)
        g.fillStyle = withAlpha('#000000', 0.18)
        g.fillRect(x, y + TILE - 1, TILE, 1)
        g.fillRect(x + ((ty % 2) * 8), y, 1, TILE)
        if (rng.chance(0.2)) {
          g.fillStyle = withAlpha('#000000', 0.08)
          g.fillRect(x + rng.int(0, 10), y + rng.int(0, 10), 6, 5)
        }
      }
    }
  }

  // stone walls, with wall paintings in red and ochre here and there
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      if (map.get(tx, ty) !== T.WALL) continue
      const x = tx * TILE
      const y = ty * TILE
      g.fillStyle = C('stone-dark')
      g.fillRect(x, y, TILE, TILE)
      g.fillStyle = withAlpha('#000000', 0.2)
      g.fillRect(x, y + 7, TILE, 1)
      g.fillRect(x + (ty % 2 ? 4 : 11), y, 1, TILE)
      const inner =
        map.get(tx, ty + 1) === T.FLOOR || map.get(tx, ty - 1) === T.FLOOR ||
        map.get(tx + 1, ty) === T.FLOOR || map.get(tx - 1, ty) === T.FLOOR
      if (inner && (tx * 7 + ty * 3) % 11 < 3) {
        g.fillStyle = withAlpha(rng.chance(0.5) ? C('madder') : C('weld'), 0.55)
        g.fillRect(x + 2, y + 2, TILE - 4, TILE - 4)
      }
    }
  }

  // arcade piers
  for (const p of level.piers) {
    const cx = p.tx * TILE + 8
    const cy = p.ty * TILE + 8
    g.fillStyle = withAlpha('#000000', 0.35)
    g.beginPath()
    g.arc(cx + 2, cy + 2, 8, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = C('stone-dark')
    g.beginPath()
    g.arc(cx, cy, 8, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = withAlpha('#ffffff', 0.1)
    g.beginPath()
    g.arc(cx - 2, cy - 2, 4, 0, Math.PI * 2)
    g.fill()
  }

  for (const o of level.objects) {
    const x = o.x0 * TILE
    const y = o.y0 * TILE
    const w = (o.x1 - o.x0 + 1) * TILE
    const h = (o.y1 - o.y0 + 1) * TILE
    switch (o.kind) {
      case 'screen': {
        // a painted timber screen, the rood above the doorway
        g.fillStyle = C('timber')
        g.fillRect(x + 3, y, 10, h)
        g.fillStyle = withAlpha(C('madder'), 0.6)
        for (let yy = y + 4; yy < y + h; yy += 8) g.fillRect(x + 5, yy, 6, 4)
        g.fillStyle = C('rushes')
        g.fillRect(x + 3, (o.y0 + 4) * TILE, 10, 3 * TILE) // the doorway left clear
        const cy = (o.y0 + 5) * TILE + 8
        g.fillStyle = C('timber')
        g.fillRect(x + 1, cy - 14, 14, 4) // the rood: a cross raised over the doorway
        g.fillRect(x + 6, cy - 22, 4, 20)
        g.fillStyle = C('weld')
        g.fillRect(x + 7, cy - 18, 2, 10)
        break
      }
      case 'altar':
        g.fillStyle = withAlpha('#000000', 0.35)
        g.fillRect(x + 3, y + 3, w, h)
        g.fillStyle = C('stone')
        g.fillRect(x, y, w, h)
        g.fillStyle = C('coif')
        g.fillRect(x + 2, y + 2, w - 4, h - 4) // linen
        g.fillStyle = C('weld')
        g.fillRect(x + 6, y + h / 2 - 4, 4, 8) // a gilt cross
        g.fillRect(x + 4, y + h / 2 - 1, 8, 2)
        break
      case 'font':
        g.fillStyle = withAlpha('#000000', 0.35)
        g.beginPath()
        g.arc(x + 10, y + 10, 8, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = C('stone-dark')
        g.beginPath()
        g.arc(x + 8, y + 8, 8, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = C('stone')
        g.beginPath()
        g.arc(x + 8, y + 8, 5, 0, Math.PI * 2)
        g.fill()
        break
      case 'bench':
        g.fillStyle = withAlpha('#000000', 0.2)
        g.fillRect(x, y + 10, w, 5)
        g.fillStyle = '#9a9488'
        g.fillRect(x, y + 8, w, 5)
        break
      case 'porch':
        g.fillStyle = C('stone-dark')
        g.fillRect(x, y, w, h)
        g.fillStyle = C('stone')
        g.fillRect(x + TILE, y, w - 2 * TILE, h)
        break
      case 'hallroof':
        g.fillStyle = C('roof-tile')
        g.fillRect(x, y, w, h)
        g.fillStyle = withAlpha(spring ? '#000000' : '#e8eef0', spring ? 0.15 : 0.35) // frost, or wet
        for (let yy = y + 3; yy < y + h; yy += 4) g.fillRect(x, yy, w, 1)
        break
      case 'veil':
        // the Lenten veil: a plain cloth hung across the chancel, hiding the altar
        g.fillStyle = withAlpha('#000000', 0.3)
        g.fillRect(x + 6, y + 2, 6, h)
        g.fillStyle = '#d8d0bc'
        g.fillRect(x + 4, y, 6, h)
        g.fillStyle = withAlpha('#7a2020', 0.7)
        g.fillRect(x + 4, y + h / 2 - 8, 6, 16) // a red cross sewn on it
        break
      default:
        break
    }
  }

  // the new graves, mounded, and the open one with its spoil heap
  for (const gr of level.graves ?? []) {
    const x = gr.tx * TILE
    const y = gr.ty * TILE
    g.fillStyle = withAlpha('#000000', 0.3)
    g.beginPath()
    g.ellipse(x + 18, y + 10, 16, 7, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#4a3a2a'
    g.beginPath()
    g.ellipse(x + 16, y + 8, 15, 6, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = withAlpha('#ffffff', 0.08)
    g.beginPath()
    g.ellipse(x + 13, y + 6, 9, 3, 0, 0, Math.PI * 2)
    g.fill()
  }
  if (level.openGrave) {
    const x = level.openGrave.tx * TILE
    const y = level.openGrave.ty * TILE
    g.fillStyle = '#4a3a2a' // the spoil heap on the east side
    g.beginPath()
    g.ellipse(x + 42, y + 8, 9, 8, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#5a4632'
    g.fillRect(x, y, 32, 16)
    g.fillStyle = '#1a140e'
    g.fillRect(x + 3, y + 3, 26, 10)
  }

  // yews in the churchyard
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      if (map.get(tx, ty) !== T.TREE) continue
      const cx = tx * TILE + 8
      const cy = ty * TILE + 8
      g.fillStyle = withAlpha('#000000', 0.35)
      g.beginPath()
      g.arc(cx + 3, cy + 3, 15, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#1f2e1c'
      g.beginPath()
      g.arc(cx, cy, 15, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = withAlpha(spring ? '#5a7a4a' : '#e8eef0', 0.25)
      g.beginPath()
      g.arc(cx - 5, cy - 5, 6, 0, Math.PI * 2)
      g.fill()
    }
  }

  return {
    drawBase(ctx, cam) {
      ctx.drawImage(layer, cam.x, cam.y, cam.viewW, cam.viewH, 0, 0, cam.viewW, cam.viewH)
    },
  }
}
