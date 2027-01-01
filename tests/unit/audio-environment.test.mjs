import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'

// Read just the pure function. The browser adapter also imports Vite assets.
const src = readFileSync(new URL('../../src/audio/ambient.js', import.meta.url), 'utf8')
const start = src.indexOf('export function mixFor')
const mixFor = new Function(src.slice(start+7,src.indexOf('\n}\n',start)+2)+'; return mixFor')()
const dry = {night:0, forest:0, meadow:0, village:0, lake:0, river:0, hill:0, breeze:.3}
const mix = (zone, listener={}, attention=1) => mixFor(listener,{...dry,...zone},attention)

test('woodland gusts follow the moving canopy and grass responds to wind', () => {
  const trees = mix({forest:1,gust:.8,gustPan:-.5})
  assert.ok(trees.leaves > mix({forest:1}).leaves)
  assert.equal(trees.leavesPan,-.4)
  assert.equal(trees.grass,0)
  assert.ok(mix({meadow:1,breeze:.9}).grass > mix({meadow:1}).grass)
  assert.equal(mix({gust:1}).leaves,0)
})
test('waterfall, lake and sheltered harbour reduce competing river noise', () => {
  for (const key of ['falls','lake','harbour']) {
    const z = mix({river:1,[key]:1})
    assert.ok(z.river < .25 && z.bubbles < .25)
  }
  const shore = mix({surf:1,sea:1}), dock = mix({harbour:1,surf:1})
  assert.ok(shore.surf > dock.surf && dock.dock > 0)
  assert.equal(shore.lake + shore.dock + dock.lake,0)
  assert.equal(mix({sea:1,surf:0}).surf,0)
})
test('indoors and in orbit, local detail recedes and roof noise stays distinct', () => {
  const z = {forest:1,river:1,rain:1,falls:.5,harbour:1,surf:1}
  const house = mix(z,{inside:true,loc:'house'}), museum = mix(z,{inside:true,loc:'museum'})
  assert.ok(house.muffle < museum.muffle && museum.muffle < 1)
  assert.ok(house.roof < museum.roof && house.rain === 0)
  for (const key of ['leaves','river','falls','surf','dock']) {
    assert.ok(house[key] < museum[key] && museum[key] < mix(z,{},.55)[key])
    assert.equal(mix(z,{mode:'orbit'})[key],0)
    assert.ok(mix(z,{},.55)[key] < mix(z)[key])
  }
})

test('rain fades under the eaves without changing the indoor or orbit mix',()=>{
  const weather={rain:1, surfPan:-.4, dockPan:.5, lakePan:-.2}
  const open=mix(weather), edge=mix({...weather,cover:.5}), roof=mix({...weather,cover:1})
  for(const k of ['rain','wind','muffle']) assert.ok(open[k]>edge[k] && edge[k]>roof[k])
  assert.ok(open.roof<edge.roof && edge.roof<roof.roof)
  // A regional leaf bed alone does not mean the player is under a crown.
  assert.equal(mix({...weather,forest:1}).rain,open.rain)
  assert.ok(mix({...weather,forest:1,canopy:.7}).rain<open.rain)
  assert.equal(roof.surfPan,-.4)
  assert.equal(roof.dockPan,.5)
  assert.equal(roof.lakePan,-.2)
  assert.ok(mix({...weather,riding:true}).roof>0)
  assert.ok(mix({...weather,court:1}).wind<open.wind)
  for(const l of [{mode:'orbit'},{inside:true,loc:'house'},{inside:true,loc:'museum'}])
    assert.deepEqual(mix({...weather,cover:1},l),mix(weather,l))
})
