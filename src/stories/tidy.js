// How far she is in each story, read from a save. On its own because the save loads at startup and the rules (rules.js) don't.
/** a save from anywhere: whole numbers, lists and choices only */
export function tidy(stories) {
  const out = {}, whole = (x, low) => Number.isInteger(x) && x >= low ? x : low
  for (const [id, e] of Object.entries(stories && typeof stories === 'object' && !Array.isArray(stories) ? stories : {})) {
    if (!e || typeof e !== 'object') continue
    out[id] = { ch: whole(e.ch, 0), step: whole(e.step, 0), got: Array.isArray(e.got) ? e.got.filter(Number.isInteger) : [], day: whole(e.day, -1), asked: whole(e.asked, -1),
      set: e.set && typeof e.set === 'object' && !Array.isArray(e.set) ? e.set : {}, ...(Number.isInteger(e.done) && { done: e.done }) }
  }
  return out
}
