import test from 'node:test'
import assert from 'node:assert/strict'
import {PADDIES} from '../../src/world.js'
import {farmPoint} from '../../src/world/millLayout.js'
import {farmLocal,bankLift,rimLift,BANK_PROFILE} from '../../src/world/paddyInspections.js'
import {ROWS,laneSpot,rowSpot,bundSpot,gateSpot,paddyPoint} from '../../src/world/paddyChores.js'

// Paddy-unit radius of a point in paddy k (1 = the waterline).
const radiusIn=(k,n)=>{const p=PADDIES[k],l=farmLocal(n);return Math.hypot((l.x-p.x)/p.width,(l.y-p.y)/p.depth)}

test('farmLocal inverts farmPoint',()=>{
  for(const [x,y] of [[0,0],[.3,-.5],[-.6,.4],[.9,.9]]){
    const l=farmLocal(farmPoint(x,y))
    assert.ok(Math.abs(l.x-x)<1e-9 && Math.abs(l.y-y)<1e-9,`${x},${y} -> ${l.x},${l.y}`)
  }
})

test('farmers wade on the paddy bed and stand on the bank crest',()=>{
  for(let k=0;k<PADDIES.length;k++){
    assert.equal(bankLift(paddyPoint(k,.2,.16)),0)
    for(const t of [.4,2.0,3.5]){
      const crest=bankLift(bundSpot(k,t).n)
      assert.ok(Math.abs(crest-rimLift(k,1.052,t))<.004,`paddy ${k} at ${t}: ${crest}`)
      assert.ok(crest>.05 && crest<.12)
    }
  }
  assert.equal(BANK_PROFILE.find(([r])=>r===1.052)[1],.087)
})

test('paddy chores stand in the lanes between rows, entered from the bank at the lane end',()=>{
  for(let k=0;k<PADDIES.length;k++) for(const lane of [-.48,-.16,.16,.48]) for(const x of [-.4,.35]){
    for(const spot of [laneSpot(k,lane,x),rowSpot(k,lane,x,ROWS[3])]){
      assert.ok(radiusIn(k,spot.n)<.8,'inside the planted field')
      assert.equal(bankLift(spot.n),0)
      const r=radiusIn(k,spot.entry)
      assert.ok(r>1.0 && r<1.12,`entry on the bank (r ${r})`)
      // Halfway in, the walk is still in the lane, not on a planted row.
      const mid=farmLocal(spot.entry.clone().lerp(spot.n,.5).normalize()), rowY=(mid.y-PADDIES[k].y)/PADDIES[k].depth
      assert.ok(Math.min(...ROWS.map(y=>Math.abs(y-rowY)))>.12)
    }
  }
})

test('the spill-gap checks stand on the bank beside the gap, above the water',()=>{
  for(const k of [1,2,3]) for(const side of [-1,1]){
    const {n,at}=gateSpot(k,side)
    assert.ok(bankLift(n)>.04)
    assert.ok(radiusIn(k,at)<1.0)
  }
})
