// The Pestilence: A Merchant's World — entry point, scene order and game loop.
//
// Scene 1  The first ride        Midsummer 1348
//          The Weeks of Rain     interlude, Midsummer to St Bartholomew
// Scene 2  The carrier           St Bartholomew 1348: at home in Little Park Street,
//                                then Spon Street
//          The Turning of the Year  interlude, Michaelmas to Martinmas
// Scene 3  The gild              Martinmas 1348: St Mary's Hall, then home that evening
//          Advent                interlude, Advent Sunday to Christmas Eve
// Scene 4  Christmas             Christmas Day 1348: Mass at St Michael's, then dinner at home
//          Candlemas             interlude, Twelfth Night to the Eve of Candlemas
// Scene 5  The Lichfield road    the Eve of Candlemas 1349: the ride north, then Candlemas
//                                at Lichfield Cathedral and Henry Bonde's offer
//          Lent                  interlude, Candlemas to Lady Day: the first deaths in Spon Street
// Scene 6  Lady Day              25 March 1349: a burial at St Michael's; Maud's brother at
//                                the door
//          Eastertide            interlude, Palm Sunday to St Mark's Day
// Scene 7  The sickness          25–28 April 1349: someone in the house falls ill. Played as
//                                Alice if it is Walter. Nurse at home, or send the others away.
//
// URL options: ?seed=1234 for a different map; ?scene=2, 3, 4, 5, 6 or 7 to start at that scene's
// interlude; ?scene=home, spon, gild, evening, mass, dinner, north, lichfield, burial, maud or sick to jump
// straight in;
// ?children=away to start as if the children were sent to Fillongley; ?speed=4 to run time
// faster when testing.

import { loadFonts } from './core/fonts.js'
import { input } from './core/input.js'
import { createHousehold } from './core/state.js'
import { createTitleScene } from './scenes/title.js'
import { createJourneyScene } from './scenes/journey.js'
import { createSponScene } from './scenes/sponStreet.js'
import {
  createInterlude,
  WEEKS_OF_RAIN,
  MICHAELMAS_TO_MARTINMAS,
  adventInterlude,
  candlemasInterlude,
  lentInterlude,
  eastertideInterlude,
} from './scenes/interlude.js'
import { createSicknessScene } from './scenes/sickness.js'
import { createBurialScene } from './scenes/burial.js'
import { createMaudChoiceScene } from './scenes/maudChoice.js'
import { createNorthRoadScene } from './scenes/northRoad.js'
import { createLichfieldScene } from './scenes/lichfield.js'
import { createChristmasMassScene } from './scenes/christmasMass.js'
import { createChristmasDinnerScene } from './scenes/christmasDinner.js'
import { createGildScene } from './scenes/gild.js'
import { createHomeEveningScene } from './scenes/homeEvening.js'
import { createHomeScene } from './scenes/home.js'

const canvas = document.getElementById('game')
const ctx = canvas.getContext('2d')
const params = new URLSearchParams(location.search)
const seed = Number(params.get('seed')) || 1348
const firstScene = params.get('scene') || '1'
const speed = Number(params.get('speed')) || 1 // for testing: run time faster

let scene = null
let household = null

const set = (s) => {
  scene = s
  window.__scene = s // handy in the console
}

const toTitle = () => set(createTitleScene({ onStart: () => begin(firstScene) }))

function begin(n) {
  household = createHousehold()
  window.__household = household
  if (params.get('children') === 'away') household.flags.children = 'fillongley'
  if (n === '2') toWeeksOfRain()
  else if (n === 'home') toHome()
  else if (n === 'spon') toSpon()
  else if (n === '3') toTurningOfYear()
  else if (n === 'gild') toGild()
  else if (n === 'evening') toEvening()
  else if (n === '4') toAdvent()
  else if (n === 'mass') toMass()
  else if (n === 'dinner') toDinner()
  else if (n === '5') toCandlemas()
  else if (n === 'north') toNorth()
  else if (n === 'lichfield') toLichfield()
  else if (n === '6') toLent()
  else if (n === 'burial') toBurial()
  else if (n === 'maud') toMaud()
  else if (n === '7') toEastertide()
  else if (n === 'sick') toSickness()
  else toFirstRide(seed)
}

function toFirstRide(s) {
  set(
    createJourneyScene({
      seed: s,
      onRestart: toFirstRide,
      onComplete: toWeeksOfRain,
    }),
  )
}

function toWeeksOfRain() {
  set(createInterlude({ ...WEEKS_OF_RAIN, onDone: toHome }))
}

function toHome() {
  set(createHomeScene({ household, onDone: toSpon }))
}

function toSpon() {
  set(createSponScene({ seed, household, onDone: toTurningOfYear }))
}

function toTurningOfYear() {
  set(createInterlude({ ...MICHAELMAS_TO_MARTINMAS, onDone: toGild }))
}

function toGild() {
  set(createGildScene({ household, onDone: toEvening }))
}

function toEvening() {
  set(createHomeEveningScene({ household, onDone: toAdvent }))
}

function toAdvent() {
  set(createInterlude({ ...adventInterlude(household), onDone: toMass }))
}

function toMass() {
  set(createChristmasMassScene({ household, onDone: toDinner }))
}

function toDinner() {
  set(createChristmasDinnerScene({ household, onDone: toCandlemas }))
}

function toCandlemas() {
  set(createInterlude({ ...candlemasInterlude(household), onDone: toNorth }))
}

function toNorth() {
  set(createNorthRoadScene({ household, onDone: toLichfield }))
}

function toLichfield() {
  set(createLichfieldScene({ household, onDone: toLent }))
}

function toLent() {
  set(createInterlude({ ...lentInterlude(household), onDone: toBurial }))
}

function toBurial() {
  set(createBurialScene({ household, onDone: toMaud }))
}

function toMaud() {
  set(createMaudChoiceScene({ household, onDone: toEastertide }))
}

function toEastertide() {
  set(createInterlude({ ...eastertideInterlude(household), onDone: toSickness }))
}

// testing: ?sick=edith forces who falls ill; ?fate=live, die or lungs forces the outcome
function toSickness() {
  const force = {
    sick: params.get('sick') ?? undefined,
    fate: params.get('fate') ?? undefined,
    seed: params.get('seed') ? Number(params.get('seed')) : undefined,
  }
  set(createSicknessScene({ household, onDone: toTitle, force }))
}

async function boot() {
  await loadFonts()
  toTitle()
  let last = performance.now()
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000) * speed
    last = now
    scene.update(dt)
    scene.draw(ctx)
    input.endFrame()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

boot()
