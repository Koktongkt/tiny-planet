import test from 'node:test'
import assert from 'node:assert/strict'
import {dir,R,ZONES,zv} from '../../src/world.js'
import {landing,forward,pierLevel,overSea} from '../../src/world/walkDeck.js'
import {entersWater} from '../../src/world/playerWater.js'
import {east,west,deckLevel} from '../../src/world/harbourPlan.js'
import {depth} from '../../src/world/blockers.js'
import {shelter} from '../../src/world/wildlifeWeather.js'
import {meadowPlant} from '../../src/world/meadowPlants.js'

test('both walk lanes reach the angler without hitting the lake blocker',()=>{
  const side=landing.clone().cross(forward)
  const lake={n:zv(ZONES.lake),r:ZONES.lake.r*.98,what:'lake'}
  const at=(x,z)=>landing.clone().multiplyScalar(R).addScaledVector(forward,z).addScaledVector(side,x).normalize()
  for(const x of [-.25,0,.25]){
    assert.equal(entersWater(at(x,0),at(x,1.12)),false)
    assert.ok(depth(lake,at(x,1.12))<0)
    assert.ok(pierLevel(at(x,1.12))!==null)
  }
  assert.equal(pierLevel(at(.41,1)),null)
  assert.ok(entersWater(at(0,1),at(.6,1)))
})
test('coast is closed around the planet and both harbour decks stay dry',()=>{
  for(let i=0;i<36;i++){
    const lon=i*Math.PI/18
    assert.ok(overSea(dir(-1.08,lon)))
    assert.ok(entersWater(dir(-.67,lon),dir(-1.08,lon)),String(lon))
  }
  for(const d of [west,east]){
    assert.equal(overSea(d.n),false)
    assert.equal(deckLevel(d.n),d.level)
  }
})
test('wildlife shelters during precipitation and returns on clear days',()=>{
  for(const kind of ['drizzle','rain','storm'])assert.ok(shelter({kind,rain:0}))
  assert.ok(shelter({kind:'clear',rain:.2}))
  assert.equal(shelter({kind:'cloudy',rain:0}),false)
})
test('all blooms and grass have real depth and finite colours',()=>{
  for(let f=-1;f<6;f++){
    const g=meadowPlant(f)
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert.ok(max.z-min.z>.1 && max.x-min.x>.1 && max.y>.6)
    assert.ok(g.attributes.color.array.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
  }
})
