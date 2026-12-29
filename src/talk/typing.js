// How fast a line types itself out: quick, with a breath at commas and full stops, and never long enough to wait for.
const LETTER = 1 / 58, LONGEST = 2.4 // seconds
const BREATH = { ',': .09, ';': .09, '.': .17, '!': .15, '?': .15, '…': .22 }

/** when each letter shows, in seconds from the start of the line */
export function schedule(text) {
  const times = new Float32Array(text.length)
  let t = 0
  for (let i = 0; i < text.length; i++) { times[i] = t; t += LETTER + (i < text.length - 1 && BREATH[text[i]] || 0) }
  const squeeze = Math.min(1, LONGEST / t)
  if (squeeze < 1) for (let i = 0; i < times.length; i++) times[i] *= squeeze
  return times
}
/** how many letters show after `seconds`, counting on from `from` */
export function shown(times, seconds, from = 0) { let n = from; while (n < times.length && times[n] <= seconds) n++; return n }
