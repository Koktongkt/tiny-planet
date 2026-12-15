// The world owns surface selection. A short rise snaps to the next step,
// a higher surface only catches her on the way down.
export function settleHeight(state, floor, dt) {
  state.vy -= 7 * dt
  state.h += state.vy * dt
  if (state.h < floor && (floor - state.h < .12 || state.vy < 0)) {
    state.h = floor
    state.vy = 0
  }
}
