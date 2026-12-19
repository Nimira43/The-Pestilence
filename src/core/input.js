// Keyboard state: which keys are held, and which were pressed this frame.

const held = new Set()
let pressed = new Set()

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key))
    e.preventDefault()
  if (!held.has(e.code)) pressed.add(e.code)
  held.add(e.code)
})
window.addEventListener('keyup', (e) => held.delete(e.code))
window.addEventListener('blur', () => held.clear())

export const input = {
  down: (code) => held.has(code),
  pressed: (code) => pressed.has(code),
  anyPressed: () => pressed.size > 0,
  // call once at the end of every frame
  endFrame() {
    pressed = new Set()
  },
  axis() {
    const x =
      (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) -
      (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0)
    const y =
      (held.has('ArrowDown') || held.has('KeyS') ? 1 : 0) -
      (held.has('ArrowUp') || held.has('KeyW') ? 1 : 0)
    return { x, y }
  },
}
