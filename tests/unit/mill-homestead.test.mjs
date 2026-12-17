import './_dom-stub.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Quaternion,Vector3} from 'three'
import {R,height} from '../../src/world.js'
import {HOMESTEAD,MILL_BENCH,MILL_WELL,MILL_YARD_BLOCKERS,KITCHEN_BED,WATERING_STOP} from '../../src/world/meadowLayout.js'
import {BLOCKERS,addBlockers,depth,legBlocked,navRoute} from '../../src/world/blockers.js'
import {takeMarketSeat,leaveMarketSeat} from '../../src/world/marketSeat.js'
import {rounds, millWalkers} from '../../src/npc/millFamily.js'
import {compose} from '../../src/props/kit.js'
import {homestead,washing} from '../../src/world/millHomestead.js'

addBlockers('mill-test',MILL_YARD_BLOCKERS)
const solid=BLOCKERS.filter(b=>HOMESTEAD.some(s=>s.n===b.n))

test('beds, laundry, firewood and tea stump keep both millers and the well clear',()=>{
  assert.equal(solid.length,HOMESTEAD.length)
  for(const b of solid){
    assert.ok(Math.abs(height(b.n)-.93)<.01,b.what)
    assert.ok(depth(b,MILL_WELL.n,.45)<0,b.what)
    for(const period of Object.values(rounds)) for(const [,a,c] of period)
      for(const stop of [a,c]) assert.ok(depth(b,stop.n,.055)<0,b.what+' '+stop.act)
  }
})
test('Suzu waters the first bed from the path with her watering can',()=>{
  const stop=rounds.day.find(row=>row[2].act==='sprinkle')[2]
  assert.equal(stop.carry,'can')
  assert.equal(stop.n,WATERING_STOP)
  assert.equal(stop.at,KITCHEN_BED.n)
  const range=stop.n.angleTo(stop.at)*(R+height(stop.n))
  assert.ok(range>.3 && range<.45)
})
test('player can enter the bench from the front and stand back up in the same spot',()=>{
  const {n,fwd}=MILL_BENCH
  const entry=n.clone().addScaledVector(fwd,.245/R).normalize()
  for(const b of BLOCKERS)assert.ok(depth(b,entry,.055)<0,b.what)
  const player={n:entry.clone(),fwd:fwd.clone(),face:fwd.clone()}
  takeMarketSeat(player,{n,fwd,bench:n})
  assert.equal(player.marketSeat.bench,n)
  assert.ok(player.n.equals(n))
  leaveMarketSeat(player)
  assert.ok(player.n.equals(entry))
})
test('the homestead and moving fabric bake into finite shared meshes',()=>{
  const frame=()=>({position:new Vector3(),quaternion:new Quaternion()})
  const props=[compose(k=>homestead(k,frame)),washing()]
  let calls=0, triangles=0
  for(const prop of props)prop.traverse(o=>{
    if(!o.isMesh)return
    calls++
    triangles+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  })
  assert.ok(calls>0 && calls<=5)
  assert.ok(triangles<23000, String(triangles))
})

test('the full watering can passes around the well on both rounds',()=>{
  const {mill}=millWalkers({n:MILL_WELL.n},MILL_BENCH.n)[1]
  for(const plan of [rounds.morning,rounds.day]){
    const from=plan.find(row=>row[2].act==='fill')[2].n
    let p=from
    for(const goal of mill.route(from,WATERING_STOP,navRoute)){
      const hit=legBlocked(p,goal,{grow:.046})
      assert.ok(!hit,hit?.what)
      p=goal
    }
    assert.ok(p.equals(WATERING_STOP))
  }
})
