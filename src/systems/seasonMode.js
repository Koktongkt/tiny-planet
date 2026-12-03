// Seasons are paused for now: the world stays in summer (every season code path, table and shader stays in place).
// Flip SUMMER_ONLY to false to bring spring -> summer -> autumn -> winter (7 days each) back; nothing else to change.
// Tiny and dependency-free on purpose: the audio, weather and art layers all read it.
export const SUMMER_ONLY = true
export const DEFAULT_SEASON = SUMMER_ONLY ? 'summer' : 'spring'
