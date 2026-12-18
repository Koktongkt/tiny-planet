import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {breezeAt,advanceBreeze,coastalWind} from '../../src/world/wind.js'
import {harbourCloth} from '../../src/world/harbourCloth.js'
import {makeProp} from '../../src/props/kit.js'
import '../../src/props/items/market.js'

test('gusts react gradually to changing weather',()=>{
 for(let t=0;t<60;t+=.1){
   const a=breezeAt(t,'clear'),b=breezeAt(t,'breezy'),c=breezeAt(t,'storm')
   assert.ok(0<a&&a<b&&b<c&&c<=1)
 }
 const before=coastalWind.value
 advanceBreeze(.016,'storm',1)
 assert.ok(coastalWind.value>before&&coastalWind.value-before<.03)
 coastalWind.value=before
})
test('only the loose edges of harbour cloth move',()=>{
 for(const [id,type] of [['market-day-catch','fish'],['market-harbour-supplies','gear'],['harbour-drying-rack','net']]){
   const group=makeProp(id,{quayside:true})
   harbourCloth(group,type,[{inverse:new Matrix4(),fwd:new Vector3(0,0,1)}])
   const {position,coastalFlex}=group.children.find(mesh=>mesh.material.isMeshToonMaterial).geometry.attributes
   assert.ok(coastalFlex,id)
   let moves=0
   for(let i=0;i<position.count;i++){
     if(!coastalFlex.getZ(i))continue
     assert.ok(position.getY(i)>(type==='net'?.1:.7))
     if(type==='net'){
       const x=position.getX(i)
       assert.ok(Math.abs(x)<.45)
       assert.ok(position.getY(i)<.506-.075*Math.cos(Math.PI*x/.903)-.033)
     }
     moves++
   }
   assert.ok(moves>0&&moves<position.count,id)
 }
})
