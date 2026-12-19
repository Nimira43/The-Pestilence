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
}

const SOLID = new Set([T.TREE, T.WATER, T.HEDGE, T.BUILDING])
export const isSolidTile = (t) => SOLID.has(t)
export const isRoadish = (t) => t === T.TRACK || t === T.BRIDGE || t === T.BAR
