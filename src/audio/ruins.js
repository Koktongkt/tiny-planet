// One mono bank. Seconds from the decoded start, with 100 ms of silence between responses.
export const seals = {
  wind_compass: [.1, 3], keeper_resonance: [3.2, 3], planting_stones: [6.3, 2.6],
  rain_basin: [9, 2.6], wave_seal: [11.7, 3], pillar_reply: [14.8, 2.1],
}
const districts = new Set(['meadow', 'peak', 'forest', 'lake'])

export function ruinBank(ctx, load = async signal => {
  const res = await fetch(new URL('./ruins.mp3', import.meta.url), { signal })
  if (!res.ok) throw Error('Stone sounds unavailable')
  return ctx.decodeAudioData(await res.arrayBuffer())
}) {
  let request, buffer, disposed = false, retry = 0
  function release() {
    request?.abort()
    request = buffer = null
  }
  function tick(region, active) {
    if (!active || !districts.has(region)) return release()
    if (disposed || buffer || request || ctx.currentTime < retry) return
    const r = request = new AbortController()
    return load(r.signal).then(b => {
      if (request === r) buffer = b
    }).catch(() => {
      if (!r.signal.aborted) retry = ctx.currentTime + 10
    }).finally(() => { if (request === r) request = null })
  }
  // The caller uses a quiet stone impact on a cold cache. Never replay a missed touch.
  function take(name) {
    if (!buffer || !Object.hasOwn(seals, name)) return
    const [offset, duration] = seals[name]
    return {buffer, offset, duration}
  }
  return {tick, take, release, dispose() { disposed = true; release() }}
}
