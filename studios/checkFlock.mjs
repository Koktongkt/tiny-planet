import console from 'node:console'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
import {makeFlock} from '../src/meadow/cloudFlock.js'
import {R} from '../src/world.js'
import {addBlockers,insideBlocker} from '../src/world/blockers.js'
import {inField,COUNTRYSIDE,DESTINATION_BLOCKERS,MILL_YARD_BLOCKERS,MILL,MILL_R,RIDGE_TREE} from '../src/world/meadowLayout.js'
addBlockers('review',[...COUNTRYSIDE,...DESTINATION_BLOCKERS,...MILL_YARD_BLOCKERS,{n:MILL,r:MILL_R/R}])
const flock=Array.from({length:4},()=>({n:new Vector3(),f:new Vector3()}))
const tick=makeFlock(flock),actions=new Set()
let closest=100
for(const [hour,rain,cloud] of [[7],[9],[12],[15,true],[16,false,true],[18],[22],[6.2],[10],[23]]){
  for(let i=0;i<2400;i++){
    tick(.05,hour,rain,cloud)
    for(const s of flock){
      actions.add(s.action)
      assert.ok(inField(s.n)&&Math.abs(s.f.dot(s.n))<.0001)
      assert.equal(insideBlocker(s.n,{who:'pet',grow:.179}),null)
      for(const o of flock)if(o!==s)closest=Math.min(closest,s.n.distanceTo(o.n)*R)
    }
  }
  console.log(hour,flock.map(s=>s.action+' '+(s.n.distanceTo(RIDGE_TREE.n)*R).toFixed(1)))
}
console.log(closest,[...actions])
assert.ok(closest>=.389)
for(const action of ['rest','sleep','rise','stretch','greet','eat','bleat','hop','walk','trot','shake','look'])assert.ok(actions.has(action),action)
