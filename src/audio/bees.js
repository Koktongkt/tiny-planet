// The bee farm's hum: a small choir of soft wing tones, live only while she is near enough to hear it (beefarm/rhythm.js says how
// near). ambient.js calls update(level) at 10 Hz. First-party and synthesised, like the rest of the ambience.
// Each voice: [wing beat Hz, loudness, pan, swell Hz]. The last two are single bees that drift closer and away.
const VOICES = [[196, .5, -.5, .11], [207, .42, .45, .083], [220, .38, -.15, .131], [233, .3, .2, .097], [262, .2, .7, .21], [294, .15, -.7, .17]]
export const HUM_LEVEL = .085

export function beeHum(ctx, destination) {
  const out = ctx.createGain(); out.gain.value = 0; out.connect(destination)
  let nodes = null, quietSince = -1
  function start() {
    nodes = []
    const make = (n) => { nodes.push(n); return n }, gain = (v) => { const g = make(ctx.createGain()); g.gain.value = v; return g }
    const osc = (type, hz) => { const o = make(ctx.createOscillator()); o.type = type; o.frequency.value = hz; o.start(); return o }
    const soft = make(ctx.createBiquadFilter()); soft.type = 'lowpass'; soft.frequency.value = 640; soft.Q.value = .4; soft.connect(out)
    for (const [hz, loud, pan, swell] of VOICES) {
      const wing = osc('sawtooth', hz), voice = gain(loud * .62)
      const breath = osc('sine', swell), depth = gain(loud * .38); breath.connect(depth); depth.connect(voice.gain) // each swells in its own time
      const drift = osc('sine', swell * 2.7), bend = gain(14); drift.connect(bend); bend.connect(wing.detune) // and wanders a few cents
      wing.connect(voice)
      if (ctx.createStereoPanner) { const p = make(ctx.createStereoPanner()); p.pan.value = pan; voice.connect(p); p.connect(soft) } else voice.connect(soft)
    }
  }
  function stop() { if (!nodes) return; for (const n of nodes) { n.stop?.(); n.disconnect() } nodes = null }
  return {
    update(level) {
      out.gain.setTargetAtTime(level * HUM_LEVEL, ctx.currentTime, .5)
      if (level > .004) { quietSince = -1; if (!nodes) start() } else if (nodes) { if (quietSince < 0) quietSince = ctx.currentTime; else if (ctx.currentTime - quietSince > 2.5) stop() }
    },
    dispose() { stop(); out.disconnect() },
  }
}
