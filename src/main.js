// The Pestilence: A Merchant's World — entry point, scene order and game loop.
//
// Scene 1  The first ride        Midsummer 1348
//          The Weeks of Rain     interlude, Midsummer to St Bartholomew
// Scene 2  The carrier           St Bartholomew 1348: at home in Little Park Street,
//                                then Spon Street
//          The Turning of the Year  interlude, Michaelmas to Martinmas
// Scene 3  The gild              Martinmas 1348: St Mary's Hall, then home that evening
//
// URL options: ?seed=1234 for a different map; ?scene=2 or ?scene=3 to start at that scene's
// interlude; ?scene=home, spon, gild or evening to jump straight in; ?speed=4 to run time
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
} from './scenes/interlude.js'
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
  if (n === '2') toWeeksOfRain()
  else if (n === 'home') toHome()
  else if (n === 'spon') toSpon()
  else if (n === '3') toTurningOfYear()
  else if (n === 'gild') toGild()
  else if (n === 'evening') toEvening()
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
  set(createHomeEveningScene({ household, onDone: toTitle }))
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
