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

// Who falls ill, and whether they live (Story Bible, design decision 2: played straight).
// Hidden exposure makes someone likelier to fall ill, never certain. Recovery is chance alone:
// untreated, bubonic plague kills 30–60% of those who catch it (WHO), so about one in three
// survives here (one in four for Edith, at 63); if it reaches the lungs, no one survives. Nothing
// the player does at the sickbed changes these odds, as nothing did in 1349.
export function rollSickness(household, rng, candidates) {
  const weights = candidates.map((id) => 0.6 + household.members[id].exposure)
  let r = rng.next() * weights.reduce((a, b) => a + b, 0)
  let id = candidates[candidates.length - 1]
  for (let k = 0; k < candidates.length; k++) {
    r -= weights[k]
    if (r <= 0) {
      id = candidates[k]
      break
    }
  }
  const lungs = rng.next() < 0.15
  const lives = !lungs && rng.next() < (id === 'edith' ? 0.25 : 0.35)
  return { id, lives, lungs }
}

export function markRecovered(household, id) {
  const m = household.members[id]
  if (m) m.recovered = true
}

export function markDead(household, id, when) {
  const m = household.members[id]
  if (!m) return
  m.alive = false
  m.died = when
  household.flags.dead = [...(household.flags.dead ?? []), id]
  if (id === 'walter') household.flags.head = 'alice' // control passes to Alice
}

export const NAMES = {
  walter: 'Walter', alice: 'Alice', joan: 'Joan', thomas: 'Thomas',
  margery: 'Margery', edith: 'Edith', hugh: 'Hugh', maud: 'Maud',
}
export const IS_MALE = { walter: true, thomas: true, hugh: true }
export const CHILDREN = ['joan', 'thomas', 'margery']

// ---------- Where everyone is, and the odds from here on (from May 1349) ----------
// Fillongley is no refuge, only a different chance: Arden had the pestilence too (most of the
// Prior's tenant households in Exhall, Keresley, Willenhall and Coundon died, Gooder). Whoever
// is sent there carries their own risk with them, and a share of it reaches whoever is already
// there. Each period, everyone alive has their own hidden chance of falling sick, from where
// they are and what they have been near: it can be nobody, or several. Reasoned: survivors are
// not taken again in the same outbreak.

export function placeOf(household, id) {
  const f = household.flags
  if ((f.fillongley ?? []).includes(id)) return 'fillongley'
  if (CHILDREN.includes(id) && f.children === 'fillongley') return 'fillongley'
  return 'coventry'
}

// people arriving at Fillongley bring what they carry to whoever is already there
export function carryRisk(household, arriving) {
  const carried = arriving.reduce((sum, id) => sum + household.members[id].exposure, 0)
  for (const [id, m] of Object.entries(household.members)) {
    if (!m.alive || arriving.includes(id) || placeOf(household, id) !== 'fillongley') continue
    m.exposure += Math.min(3, 0.25 * carried)
  }
}

export function headOfHousehold(household) {
  return ['walter', 'alice', 'joan', 'hugh', 'edith', 'thomas', 'maud', 'margery'].find(
    (id) => household.members[id].alive,
  )
}

export function heirOf(household) {
  return ['thomas', 'joan', 'margery'].find((id) => household.members[id].alive)
}

// one period's roll for everyone: base is the chance in the air at each place this period
export function rollPeriod(household, rng, base) {
  const events = []
  for (const [id, m] of Object.entries(household.members)) {
    if (!m.alive || m.recovered) continue
    const where = placeOf(household, id)
    const p = 1 - Math.exp(-((base[where] ?? 0) + 0.03 * m.exposure))
    if (rng.next() >= p) continue
    const lungs = rng.next() < 0.15
    const lives = !lungs && rng.next() < (id === 'edith' ? 0.25 : 0.35)
    events.push({ id, where, lives, lungs })
  }
  return events
}
