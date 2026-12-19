// The Pestilence: A Merchant's World — entry point and game loop.

import { loadFonts } from './core/fonts.js'
import { input } from './core/input.js'
import { createTitleScene } from './scenes/title.js'
import { createJourneyScene } from './scenes/journey.js'

const canvas = document.getElementById('game')
const ctx = canvas.getContext('2d')

let scene = null

const startJourney = (seed) => {
  scene = createJourneyScene({ seed, onRestart: startJourney })
  window.__scene = scene // handy in the console
}

async function boot() {
  await loadFonts()
  const params = new URLSearchParams(location.search)
  const seed = Number(params.get('seed')) || 1348
  scene = createTitleScene({ onStart: () => startJourney(seed) })

  let last = performance.now()
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    scene.update(dt)
    scene.draw(ctx)
    input.endFrame()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

boot()
