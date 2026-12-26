// Tile types for the Arden overworld.

export const T = {
  FIELD: 0, // pasture and small fields
  FOREST: 1, // wood pasture: walkable, slow
  TREE: 2, // a trunk: solid
  TRACK: 3, // earth road
  BRIDGE: 4,
  WATER: 5,
  FORD: 6,
  HEDGE: 7,
  BUILDING: 8,
  EXIT: 9, // the farm door at Fillongley
  BAR: 10, // a town bar across the road (open)
  YARD: 11, // packed earth behind the houses
  VAT: 12, // a dye vat or tanning pit: solid
  TENTER: 13, // a tenter frame with cloth stretched to dry: solid
  FENCE: 14, // wattle fence between plots: solid
  FLOOR: 15, // indoors: a floor strewn with rushes
  WALL: 16, // timber and plaster: solid
  DOOR: 17, // a doorway
  HEARTH: 18, // the open hearth in the middle of the hall: solid
  FURN: 19, // furniture: table, bench, bed, chest, counter: solid
  HEATH: 20, // open heath and common: walkable
}

const SOLID = new Set([
  T.TREE,
  T.WATER,
  T.HEDGE,
  T.BUILDING,
  T.VAT,
  T.TENTER,
  T.FENCE,
  T.WALL,
  T.HEARTH,
  T.FURN,
])
export const isSolidTile = (t) => SOLID.has(t)
export const isRoadish = (t) => t === T.TRACK || t === T.BRIDGE || t === T.BAR
