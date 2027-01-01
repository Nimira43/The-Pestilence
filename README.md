# The Pestilence: A Merchant's World

## Scenes so far

1. **The first ride** (Midsummer 1348). Walter de Hinckley rides out of Coventry through
   Bishop's Bar with his son Thomas, across Arden to his brother-in-law's farm at Fillongley.
   - *The Weeks of Rain* — an interlude: Midsummer to St Bartholomew, told by the feasts.
2. **The carrier** (St Bartholomew, late August 1348). At home in Little Park Street you meet
   the household; Maud asks to come to Spon Street to see her mother. On Spon Street, among the
   dyers and tanners, a carrier comes in on the Worcester road with news of Bristol. What Walter
   hears depends on how close he stands; how close he stands is recorded as hidden exposure.
   Then: what to tell Alice.
   - *The Turning of the Year* — an interlude: Michaelmas to Martinmas.
3. **The gild** (Martinmas, 11 November 1348). Walter and Alice at the gild of St Mary's
   Martinmas gathering in St Mary's Hall: a brother back from London, an argument about closing
   the bars, the chaplain, the master's promise to widows and children. Alice's words on the way
   out depend on what Walter told her in August. Home that evening, the household round the
   hearth, and the first real decision: send the children to Fillongley now, or wait.
   - *Advent* — an interlude: Advent Sunday to Christmas Eve (its words change with where the
     children are). On Christmas Eve the rain that began at Midsummer stops, and it freezes.
4. **Christmas** (Christmas Day 1348). Frost. The parish stands in the nave of the old St
   Michael's before Mass, and the talk is hopeful. Mass: the Gloria, the words of consecration,
   the sacring bell, the whole church kneeling. Then Christmas dinner at Little Park Street under
   holly and ivy, with empty places if the children are away, and the false hope: fetch them
   home or leave them; send them away or keep them.
   - *Candlemas* — an interlude: Twelfth Night to the Eve of Candlemas. The frost holds; Walter
     goes over his tallies; Alice asks for Fillongley again.
5. **The Lichfield road** (the Eve of Candlemas and Candlemas, 1349). A playable ride north with
   Hugh in hard frost: past John's farm at Fillongley, over the ford of the Cole at Coleshill,
   across the Tame and the heath, the day darkening as you go, until the three spires of
   Lichfield stand up out of the dusk. Next morning, Candlemas in the cathedral: up Dam Street
   over Minster Pool, through the close, into the dim nave. A clerk from Wells is telling a vicar
   what the Bishop of Bath and Wells has written (how much Walter hears depends on how close he
   stands). The candles are blessed and lit one from another, back to the door. At the west
   front Henry Bonde makes his offer: twelve marks in silver now, or twenty at Michaelmas.
   - *Lent* — an interlude: the ride home (with silver or a sealed bond), Ash Wednesday, the
     thaw, and the first deaths in Spon Street.
6. **Lady Day** (25 March 1349). The passing bell. Walter walks up Bayley Lane to St Michael's
   and finds a burial in the north churchyard among the new graves: Nicholas le Deyster, under
   the gild's pall, the gild's chaplain saying the office. Afterwards Roger, Geoffrey, the
   widow, the sexton and the chaplain will speak with him if he goes to them. That evening
   Maud's brother Robin is at the hearth: their mother is sick in Spon Street. Let Maud go home
   to her, or keep her.
   - *Eastertide* — an interlude: Maud's mother dies; a half-empty Easter; deeds at St Mary's
     Hall; St Mark's Day, before dawn, someone in the house is groaning.
7. **The sickness** (25–28 April 1349). Someone in the house falls ill. Who it is depends on
   hidden exposure and chance; whether they live is chance alone (about one in three through the
   swellings, one in four for Edith, nobody if it reaches the lungs). If it is Walter, you play
   Alice. Day 1: the chamber, the household has its say, then nurse them here with everyone
   together, or send the others to Fillongley and nurse them yourself. Day 2: water from the
   well in the yard. Day 3: the priest at the street door. The third night: the watch by the bed
   until dawn, and the answer.
   - *May* — an interlude, the height of it. From here on everyone has their own hidden odds,
     wherever they are: Fillongley is no refuge (whoever is sent there carries their risk to
     whoever is already there, and Arden has the pestilence too). The first such roll is made
     here and written into the calendar; it can take nobody, or several. Survivors are not
     taken again.
8. **The gild bargain** (St Pancras, 12 May 1349). Whoever now heads the household (Walter,
   or Alice if he is dead, or Joan or Hugh) comes to St Mary's Hall, now an office: neighbours
   wait down the hall to seal their deeds, the clerk writes, the mayor witnesses. Agnes atte
   Well keeps six feet by six for her bed; Geoffrey le Spicer leaves his shop for masses; a
   brother has news of Roger. The master puts the bargain: give the house to the gild and keep
   the family in it for life, or keep it whole for the heir. If nobody is left, the story ends
   in the gild's register.
   - *High Summer* — an interlude: the king's Ordinance of Labourers cried at the Cross (18
     June); the summer's roll (the town quieter now, Arden worse); the Prior, William Irreys,
     dies (29 July); no Lammas loaves; word from Lichfield of Henry Bonde, alive or dead, and
     what that means for the debt.
9. **Harvest** (St Laurence, 10 August 1349). Whoever heads the household rides out to
   Fillongley on the first ride's road, now high summer and half empty: ripe corn uncut, doors
   shut in Keresley and Corley, no carts, a whole flock dead in one pasture (Hugh rides along
   if he can). At John's farm: whoever of the family is there, John and Isabel, and the graves
   at Fillongley church for any who died there. The two reapers left want eightpence a day and
   their food; the king's law says twopence or threepence and no food. Pay them and break the
   law, or keep the law and let the corn rot.

## Run

```
npm install
npm run dev
```

Arrow keys or WASD to move. URL options:

- `?seed=1234` a different map
- `?scene=2` to `9` start at that scene's interlude (press a key on the title
  screen); `?scene=home`, `spon`, `gild`, `evening`, `mass`, `dinner`, `north`, `lichfield`,
  `burial`, `maud`, `sick`, `bargain`, `harvestride` or `harvest` to jump straight in
- for testing: `?dead=walter,edith` starts with those already dead (`?dead=margery@fillongley`
  buries her at Fillongley); `?atjohns=alice,edith` puts them at Fillongley; `?seed=` fixes
  the rolls
- in the sickness scene, for testing: `?sick=edith` (or any of the household) forces who falls
  ill, and `?fate=live`, `die` or `lungs` forces the outcome; otherwise it is a fresh roll every
  time
- `?children=away` start as if the children had been sent to Fillongley
- `?speed=3` run time faster (for testing)

In the browser console, `__household` shows the household's state, including the hidden
exposure figures, and `__scene` the current scene.

## Layout

- `src/core/` display sizes, seeded random, palette, keyboard input, fonts, household state
- `src/world/` tiles, tilemap, pathfinding, the Arden generator and renderer
  (adapted from Unfriþ's `countryGen.js` and `countryRenderer.js`)
- `src/world/sponGen.js`, `sponRenderer.js` Spon Street: houses, yards, dye vats, tenter frames,
  the bar at Spon End and the River Sherbourne; `rain.js` shared rain
- `src/entities/` riders, people on foot, shared movement (collision, corner sliding,
  following), sheep, carts
- `src/world/home.js` Walter's house in Little Park Street (map and drawing)
- `src/world/gildhall.js` St Mary's Hall, Bayley Lane (map and drawing)
- `src/world/church.js` St Michael's church as it stood in 1348 (map and drawing); with
  `{ spring: true }` the Lent 1349 version: a wider north churchyard with new graves, a north
  door, the Lenten veil
- `src/world/northGen.js` the Lichfield road: Fillongley, the Cole, Coleshill, the Tame, the
  heath; drawn by the Arden renderer in its winter dress (`{ winter: true }`)
- `src/world/cathedral.js` Lichfield Cathedral from above, and spires (eight lit faces, a long
  shadow)
- `src/world/lichfield.js` the market, Dam Street, Minster Pool, the close and the cathedral
  with its roof lifted off (map and drawing)
- `src/scenes/` title screen, the first ride (`journey.js`), the interlude (`interlude.js`),
  the house (`home.js`), Spon Street (`sponStreet.js`), the gild (`gild.js`), the evening
  at home (`homeEvening.js`), Christmas Mass (`christmasMass.js`), Christmas dinner
  (`christmasDinner.js`), the ride north (`northRoad.js`), Candlemas at Lichfield
  (`lichfield.js`), the burial on Lady Day (`burial.js`), Maud and Robin at the hearth
  (`maudChoice.js`), the sickness in the house (`sickness.js`), the gild bargain
  (`gildBargain.js`), the harvest ride (`harvestRide.js`) and John's farm (`harvest.js`)
- `src/world/fillongley.js` John's farm, the wheat, and Fillongley church with its graves; the
  Arden renderer also has a high-summer dress (`{ harvest: true }`)
- `src/core/state.js` also holds the odds: `rollSickness` (one of those in the house, April),
  `rollPeriod` (everyone's own chance, wherever they are, from May), `placeOf`, `carryRisk`
  (what people sent to Fillongley carry to whoever is there), `headOfHousehold`, `markDead` and
  `markRecovered`. Over many simulated households about a fifth have died by mid-May
- `src/ui/hud.js` shared date-and-place panel, vignette, fades, end cards, murmurs
- `src/ui/` parchment panels and wrapped text; `speech.js` (hearing by distance);
  `choice.js` (choice cards)

## How speech works

Conversations are queued and play one line at a time, so voices never overlap. Each line
appears in a parchment bubble beside the speaker, with their name, kept on screen and clear of
the HUD. Space or Enter moves on to the next line.

Round a table or a hearth (`carry: 2`) voices reach twice as far, so the family hears each
other in full.

Within 70 px every word is heard; from 70 to 190 px words drop out, short ones first, and become
"…"; beyond that you see only that someone is talking. A line can carry a key (such as
`bristol`); hearing it clearly adds the key to what the household knows, and later text and
choices depend on it. Shouts carry further (`loud`).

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
