import './_dom-stub.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {height,R} from '../../src/world.js'
import {lookoutSeatN} from '../../src/world/peakLayout.js'
import {FIELD_R,MEADOW_C,millYard,meadowAt,MILL,MILL_YARD_BLOCKERS,MILL_BENCH,MILL_BENCH_BOX,MILL_R,COUNTRYSIDE,HOLLOWS,KITE_STAKE,WIND_COMPASS,WIND_PILLARS,DESTINATION_BLOCKERS,MEADOW_PATHS,inField,RIDGE_TREE,RIDGE_REST,KITE_MAT} from '../../src/world/meadowLayout.js'
import {addBlockers,BLOCKERS,depth} from '../../src/world/blockers.js'

const dist=(a,b)=>a.angleTo(b)*R
const centre=WIND_COMPASS.n
addBlockers('existing',[...MILL_YARD_BLOCKERS,...COUNTRYSIDE,{...MILL_BENCH,...MILL_BENCH_BOX},{n:MILL,r:MILL_R/R},{n:KITE_STAKE,r:.07/R}])
addBlockers('destinations',DESTINATION_BLOCKERS)
test('both windmill views clear the new silhouettes and terrain',()=>{
  for(const start of [lookoutSeatN,centre]){
    const sight=start.clone().cross(MILL).normalize()
    for(const b of DESTINATION_BLOCKERS){
      const reach=b.n===RIDGE_TREE.n?1:b.r*R
      assert.ok(Math.abs(b.n.dot(sight))*R>reach+.18,b.what)
    }
    const eye=start.clone().multiplyScalar(R+height(start)+(start===centre ? .38:.54))
    const window=MILL.clone().multiplyScalar(R+height(MILL)+.92)
    for(let i=1;i<100;i++){
      const point=eye.clone().lerp(window,i/100)
      const ground=height(point.clone().normalize())+R
      assert.ok(point.length()>ground+.21,'sightline at '+i)
    }
  }
})
test('no destination blocks trails, hollows, compass centre or mill yard',()=>{
  const stops=[...Object.values(MEADOW_PATHS).flat(),...HOLLOWS,KITE_STAKE,centre,RIDGE_REST,KITE_MAT.n]
  for(const b of DESTINATION_BLOCKERS){
    assert.ok(inField(b.n))
    for(const n of stops)assert.ok(dist(n,b.n)>b.r*R+.2,b.what)
    for(const old of BLOCKERS.filter(s=>s.kind==='existing'))assert.ok(depth(old,b.n,b.r*R+.2)<0)
  }
  assert.ok(dist(centre,MILL)>5)
  assert.ok(Math.min(...MEADOW_PATHS.descent.map(n=>dist(n,centre)))>1.3)
  assert.equal(WIND_PILLARS.length,2)
})
test('the former hollow now holds the compass and the ridge receives its rest prompt',()=>{
  assert.ok(dist(centre,meadowAt(.38,2.2))<.22)
  assert.ok(dist(centre,millYard(3.34,-2.37).n)<.01)
  assert.equal(HOLLOWS.length,3)
  assert.equal(HOLLOWS[1],RIDGE_REST)
  const distance=dist(RIDGE_TREE.n,RIDGE_REST)
  assert.ok(distance>1.15 && distance<1.5)
  for(const h of HOLLOWS)assert.ok(dist(centre,h)>1.1)
  for(const b of WIND_PILLARS)assert.ok(Math.abs(height(b.n)-height(centre))<.015)
})
test('meadow retains its radius and open grassland around the new footprints',()=>{
  assert.equal(FIELD_R,.82)
  let samples=0,old=0,added=0,scenery=0
  // Equal-area cells on the sphere. Filter out the railway and reserved land.
  for(let i=0;i<128;i++)for(let j=0;j<512;j++){
    const n=meadowAt(Math.acos(1-(1-Math.cos(FIELD_R))*(i+.5)/128),2*Math.PI*(j+.5)/512)
    if(!inField(n))continue
    samples++
    if(BLOCKERS.some(b=>b.kind==='existing'&&depth(b,n,.12)>0))old++
    if(DESTINATION_BLOCKERS.some(b=>dist(b.n,n)<b.r*R+.12))added++
    if(dist(n,centre)<1.22||dist(n,RIDGE_TREE.n)<1.15||dist(n,KITE_MAT.n)<.28)scenery++
  }
  console.log({samples,old,added,scenery,area:2*Math.PI*R*R*(1-Math.cos(FIELD_R))*samples/65536})
  assert.ok(added/samples<.01)
  assert.ok(scenery/samples<.06)
  assert.ok(inField(MEADOW_C))
})

test('ambient audio can sample the meadow with plain coordinates',()=>{
  for(const n of [RIDGE_REST, WIND_COMPASS.n, MILL])assert.equal(height({...n}),height(n))
})
