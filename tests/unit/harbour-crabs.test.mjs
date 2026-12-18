import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {crabWindow,rockCrabs} from '../../src/world/tideCrabs.js'
import {granite} from '../../src/world/harbourGranite.js'
import {R,SEA_W} from '../../src/world.js'
import {skerries} from '../../src/world/harbourPlan.js'
test('low tide crabs • dry daylight windows on the lighthouse rocks',()=>{
 const crabs=rockCrabs(granite())
 for(const t of [0,Math.PI])assert.equal(crabWindow(78,t,0,0,0),0)
 for(const [rain,night] of [[1,0],[0,1],[1,1]])assert.equal(crabWindow(78,Math.PI/2,rain,night,0),0)
 const seen=new Set()
 for(let i=0;i<1730;i++){
   crabs.step(i/10,Math.PI/2,0,0)
   crabs.root.children.forEach((m,j)=>{
     if(!m.visible)return
     seen.add(j)
     assert.ok(m.position.length()>R+SEA_W-.05)
     assert.ok(m.position.clone().normalize().distanceTo(skerries[j?0:2].n)*R<.13)
   })
 }
 assert.equal(seen.size,2)
})
