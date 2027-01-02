// Vite emits separate URLs. Importing this catalogue fetches no audio bytes.
const urls = import.meta.glob('./volume-*/*.mp3', { eager: true, query: '?url', import: 'default' })
// Seconds below -35 dB RMS at the tail of each master (100 ms windows).
const tails = [2.3, 1.9, 1.3, 2, 1.8, 1.9, .8, .8, 1.7, .7, 3.3, 1.2, 1.1, 1.4, 1.3, 4.5, .8, 2.7, 2.1, 1.6]
export const recordings = Object.fromEntries(Object.entries(urls).map(([path, url]) => {
  const id = path.split('/').pop().slice(0, 2)
  const track = { url, gainDb: -2.8, tail: tails[Number(id) - 1] }
  if (id === '16') track.startAt = 1.5 // first attack at 1.6 s after near-silence
  if (id === '13') {
    track.gainDb -= 1.5
    track.eq = { frequency: 2250, Q: 1.15, gainDb: -4 }
  }
  return [id, track]
}))
