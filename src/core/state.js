// The household's state, carried from scene to scene.
//
// Exposure is hidden from the player and never shown on screen. It records contact:
// time spent close to travellers, the sick, crowds. Later scenes turn it into odds,
// and chance decides (Story Bible, design decision 2).

export function createHousehold() {
  return {
    members: {
      walter: { alive: true, exposure: 0 },
      alice: { alive: true, exposure: 0 },
      joan: { alive: true, exposure: 0 },
      thomas: { alive: true, exposure: 0 },
      margery: { alive: true, exposure: 0 },
      edith: { alive: true, exposure: 0 },
      hugh: { alive: true, exposure: 0 },
      maud: { alive: true, exposure: 0 },
    },
    // what the household knows and has decided
    heard: new Set(), // keys of news heard clearly
    flags: {},
  }
}

export function addExposure(household, who, amount) {
  const m = household.members[who]
  if (m && m.alive) m.exposure += amount
}
