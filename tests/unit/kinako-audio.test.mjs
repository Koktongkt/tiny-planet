import test from 'node:test'
import assert from 'node:assert/strict'
import { createCatVoices, MOCHI_SPRITE, mochiNear } from '../../src/audio/mochi.js'
import { marketCat } from '../../src/audio/kinako.js'

const listener = { n: { x:0, y:1, z:0 }, right:[1,0,0], loc:'outdoor' }
const leaning = { ready:true, n:{x:.025,y:1,z:0}, mode:'nap', petTime:1.8, purr:1 }
function setup(t) {
  const sources = [], pans = [], clips = []
  const indoor = {}, market = {}
  const node = { connect(out){this.out=out}, disconnect(){this.out=null} }
  let signal, enabled = true, decodes = 0
  const fetch = t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, MOCHI_SPRITE.url)
    signal = opts.signal
    return { ok:true, arrayBuffer:async () => new ArrayBuffer(1) }
  })
  const ctx = {
    currentTime:0,
    async decodeAudioData() {
      decodes++
      const samples = new Float32Array(10000)
      for (const s of [MOCHI_SPRITE.meow, MOCHI_SPRITE.mew])
        for (let i=0; i<s.n; i++) samples[Math.round((s.at+s.slot*i+.05)*1000)] = .5
      return { sampleRate:1000, getChannelData:()=>samples }
    },
    createBuffer(_, n, sr) {
      const samples = new Float32Array(n)
      const clip = { duration:n/sr, getChannelData:()=>samples }
      clips.push(clip)
      return clip
    },
    createGain() {
      return { ...node, gain:{ setValueAtTime(){}, linearRampToValueAtTime(){}, setTargetAtTime(v){this.value=v} } }
    },
    createBufferSource() {
      const s = { ...node, playbackRate:{setTargetAtTime(){}}, start(){}, stop(){this.stopped=true} }
      sources.push(s)
      return s
    },
  }
  const cats = createCatVoices(ctx, indoor, market)
  const audio = marketCat(cats.kinako, {move:p=>pans.push(p)}, 10.4, ()=>enabled)
  return { ctx, cats, audio, sources, pans, clips, indoor, market, fetch,
    get signal(){return signal}, get decodes(){return decodes}, mute(){enabled=false} }
}

test('one sprite, independent mouths and purrs on separate outputs', async t => {
  const h = setup(t), { ctx, cats, audio, sources } = h
  await cats.load
  assert.equal(h.fetch.mock.callCount(), 1)
  assert.equal(h.decodes, 1)
  assert.equal(h.clips.length, 3+6+1)
  assert.equal(mochiNear({inside:false}, {}), 0)
  cats.mochi.play('mew')
  audio.say('mew', listener, leaning)
  audio.say('mew', listener, leaning)
  assert.equal(sources.length, 2)
  assert.equal(sources[0].out.out, h.indoor)
  assert.equal(sources[1].out.out, h.market)
  assert.ok(h.clips.slice(3,9).includes(sources[1].buffer))
  cats.mochi.purring(1, 1)
  audio.tick(listener, leaning, 0)
  assert.equal(sources.length, 4)
  assert.equal(sources[2].buffer, sources[3].buffer)
  assert.ok(sources[3].loop)
  audio.silence()
  assert.deepEqual(sources.map(s=>!!s.stopped), [false,true,false,true])
  ctx.currentTime = 2
  audio.say('mew', listener, leaning)
  assert.notEqual(sources[4].buffer, sources[1].buffer)
  cats.dispose()
  assert.ok(sources.every(s=>s.stopped))
  assert.equal(cats.kinako.ready, false)
})

test('a close purr follows camera and distance, then releases when the pose ends', async t => {
  const { cats, audio, sources, pans } = setup(t)
  await cats.load
  const nap = { ...leaning, purr:0, petTime:0 }
  audio.tick(listener, nap, 0)
  audio.tick(listener, { ...nap, petTime:-.015, purr:1 }, .01)
  assert.equal(audio.say('mew', listener, nap), false)
  assert.equal(audio.say('meow', listener, nap), false)
  assert.equal(sources.length, 0)
  audio.tick(listener, leaning, 1)
  const level = sources[0].out.gain.value
  assert.ok(level>0 && pans.at(-1)>0)
  audio.tick({...listener,right:[-1,0,0]}, {...leaning,n:{x:.14,y:1,z:0}}, 1.1)
  assert.ok(pans.at(-1)<0 && sources[0].out.gain.value<level)
  audio.tick(listener, nap, 2)
  assert.equal(sources[0].out.gain.value, 0)
  audio.tick(listener, nap, 5.1)
  assert.equal(sources[0].stopped, true)
  assert.equal(sources.length, 1)
  cats.dispose()
})

test('the post-chase meow and pet sounds stop on departure or mute', async t => {
  const h = setup(t), {cats, audio, sources} = h
  await cats.load
  const safe = { ...leaning, mode:'perch', petTime:0, purr:0 }
  assert.ok(audio.say('meow', listener, safe))
  assert.ok(h.clips.slice(0,3).includes(sources[0].buffer))
  for (const change of [{inside:true},{mode:'orbit'},{loc:'train'},{n:{x:1,y:0,z:0}}]) {
    const away = {...listener,...change}
    audio.tick(away, safe, 0)
    assert.equal(audio.say('meow', away, safe), false)
  }
  assert.ok(sources[0].stopped)
  assert.equal(audio.say('mew', listener, {...leaning,ready:false}), false)
  audio.tick(listener, leaning, 1)
  h.mute()
  audio.tick(listener, leaning, 1.1)
  assert.equal(audio.say('mew', listener, leaning), false)
  assert.equal(sources.length, 2)
  assert.ok(sources[1].stopped)
  cats.dispose()
})

test('a stale decode cannot resurrect the cat voices or replay a missed contact', async t => {
  const h = setup(t)
  assert.equal(h.audio.say('mew', listener, leaning), false)
  h.cats.dispose()
  await h.cats.load
  assert.ok(h.signal.aborted)
  assert.equal(h.clips.length, 0)
  assert.equal(h.sources.length, 0)
})

test('the harbour cat borrows one meow or purr without starting either pet voice', async t => {
  const {cats, clips, sources} = setup(t)
  assert.equal(cats.sample('meow'), undefined)
  await cats.load
  const one = cats.sample('meow'), two = cats.sample('meow')
  assert.ok(clips.slice(0,3).includes(one.buffer))
  assert.notEqual(one.buffer, two.buffer)
  assert.equal(cats.sample('purr').buffer, clips.at(-1))
  assert.equal(cats.sample('gull'), undefined)
  assert.equal(sources.length, 0)
  cats.dispose()
  assert.equal(cats.sample('purr'), undefined)
  assert.equal(cats.sample('meow'), undefined)
})
