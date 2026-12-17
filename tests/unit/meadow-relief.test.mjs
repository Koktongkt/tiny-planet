import {test} from 'node:test'
import assert from 'node:assert/strict'
import {R,height,dir} from '../../src/world.js'
import {OPEN_PLOTS} from '../../src/world/regions.js'
import {railOff} from '../../src/world/railway.js'
import {inField,inTreeClear,meadowAt,MILL,MILL_WELL,MILL_HOME} from '../../src/world/meadowLayout.js'

test('meadow keeps the expanded centre open and protects the railway and reserved plots',()=>{
  for(const b of [-Math.PI/2,Math.PI/2]){
    assert.ok(inTreeClear(meadowAt(.689,b)))
    assert.ok(inField(meadowAt(.818,b)))
  }
  for(const {lat,lon,r} of OPEN_PLOTS)assert.ok(!inField(dir(lat,lon)))
  for(let i=0;i<120;i++)for(let j=65;j<=82;j++){
    const n=meadowAt(j/100,i*Math.PI/60)
    if(!inField(n))continue
    assert.ok(Math.abs(railOff(n))*R>.60)
    for(const {lat,lon,r} of OPEN_PLOTS)assert.ok(n.angleTo(dir(lat,lon))>=r+.024)
  }
})
test('mill, cottage and well share the crest',()=>{
  for(const n of [MILL,MILL_HOME.n,MILL_WELL.n])assert.ok(Math.abs(height(n)-.93)<.005)
})

import { lookoutGrassScale, MEADOW_C } from '../../src/world/meadowLayout.js'
import { lookoutSeatN } from '../../src/world/peakLayout.js'
test('lookout trim follows the view to the mill and leaves the central field alone', () => {
  const mid = lookoutSeatN.clone().lerp(MILL, .5).normalize()
  assert.equal(lookoutGrassScale(mid), .84)
  assert.equal(lookoutGrassScale(MEADOW_C), 1)
  assert.equal(lookoutGrassScale(MILL), 1)
})
