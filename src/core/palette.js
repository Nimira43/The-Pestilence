// The colours of Arden in a wet summer, 1348. Muted, earthy, overcast.

const colours = {
  // land
  'arden-field': '#3f4a2c',
  'arden-field-2': '#47532f',
  'arden-furrow': '#2f3920',
  'arden-hedge': '#26341b',
  'arden-hedge-leaf': '#3a4f27',
  'arden-mud': '#4f3e2c',
  'arden-track': '#665140',
  'arden-rut': '#4a3a2a',
  'arden-puddle': '#56656a',
  'arden-water': '#2c4049',
  'arden-water-line': '#46606a',
  // wood pasture
  'wood-950': '#1b2614',
  'wood-800': '#2a3b1e',
  'wood-600': '#3b5127',
  'wood-moss': '#6a783a',
  // buildings
  thatch: '#8a7347',
  'thatch-dark': '#5f4d2f',
  stone: '#8b857a',
  'stone-dark': '#5c574e',
  timber: '#5a3f28',
  limewash: '#cdc3a8',
  soot: '#141210',
  // light and people
  rushlight: '#e8a845',
  parchment: '#e9dcc0',
  'parchment-dark': '#cbb994',
  ink: '#2a2018',
  'coventry-blue': '#2f4a6e',
  russet: '#7a3b2a',
  horse: '#5b3a22',
  pony: '#8a6a48',
  fleece: '#d6cdb7',
  'fleece-head': '#2a2420',
  rain: '#9aa6a8',
  // the town
  yard: '#4a3f30',
  'yard-straw': '#7a6a45',
  'roof-tile': '#7a4a34',
  wattle: '#5e4a30',
  // dyes: woad, madder, weld, and the tanners' ooze
  woad: '#2d4a78',
  madder: '#8a2e24',
  weld: '#a8902c',
  'tan-pit': '#3a2a1a',
  // people
  skin: '#c9a27e',
  coif: '#ddd3bd',
  'cloak-brown': '#5a4632',
  'cloak-green': '#3f5236',
  'cloak-grey': '#6b6660',
  'cloak-ochre': '#8a6a32',
  'maud-red': '#8a4a3a',
  // indoors
  rushes: '#6e6240',
  'rushes-light': '#8c7d52',
  plaster: '#bfb59a',
  fire: '#e0702a',
  'alice-green': '#3d5a48',
  'edith-grey': '#56524c',
  'joan-blue': '#5a6e8a',
  'hugh-brown': '#6a5030',
  // winter, and Lichfield's red sandstone
  'frost-field': '#5f6a5c',
  'frost-field-2': '#667160',
  'frost-white': '#e8eef0',
  ice: '#b9c7cc',
  heath: '#5a4c46',
  'heath-2': '#655349',
  gorse: '#3a3a26',
  'bare-branch': '#3e342a',
  sandstone: '#94503f',
  'sandstone-dark': '#5f3127',
  lead: '#6c727a',
  cob: '#4e4034',
}

export const palette = {
  get(name) {
    const c = colours[name]
    if (!c) throw new Error(`No colour called "${name}"`)
    return c
  },
}

// '#rrggbb' plus an alpha → 'rgba(...)'
export function withAlpha(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}
