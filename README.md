# The Pestilence: A Merchant's World

## by Nick Rabone

First playable slice: Midsummer 1348. Walter de Hinckley rides out of Coventry through
Bishop's Bar with his son Thomas, across Arden to his brother-in-law's farm at Fillongley.

## Run

```
npm install
npm run dev
```

Arrow keys or WASD to ride. Add `?seed=1234` to the URL for a different map.

## Layout

- `src/core/` display sizes, seeded random, palette, keyboard input, fonts
- `src/world/` tiles, tilemap, pathfinding, the Arden generator and renderer
  (adapted from Unfriþ's `countryGen.js` and `countryRenderer.js`)
- `src/entities/` riders (Walter steered, Thomas following), sheep, carts
- `src/scenes/` title screen and the journey
- `src/ui/` parchment panels and wrapped text

Fonts (SIL Open Font License, self-hosted via @fontsource): UnifrakturMaguntia for
titles, IM Fell English for headings and place names, EB Garamond for text.

## What changed from Unfriþ's country level

- Tarmac roads became two-tile earth tracks with ruts and puddles (the 1348 rains)
- Concrete bridges became timber; two ordinary fords instead of one hidden one
- More, shorter hedges (Arden's small fields), with oaks standing in the hedgerows
- The checkpoint became Bishop's Bar, swung open; the hut became hamlets with a church
- The burnt-out van and guards are gone; carts and grazing sheep fill the land
- The hideout farm became John's farm at Fillongley
- Off-track ground is slower (wet fields, wood pasture, fords)
