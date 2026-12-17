import { forestLandmarks } from '../../src/world/forestLandmarks.js'
import { forestWood, forestLitter, groundPaint } from '../../src/world/forestFloor.js'
import { Vector3 } from 'three'
import { PLAYER_RADIUS } from '../../src/home/fence.js'
import { forestRuins, settlementStones } from '../../src/world/forestRuins.js'
import test from 'node:test'
import { ACTIVE_DIG_SITES, OPEN_PLOTS, REGIONS, TRAIN_LAT } from '../../src/world/regions.js'
import assert from 'node:assert/strict'
import { clearPaceLine } from '../../src/world/blockers.js'
import { R, height, place, dir, pathDir, DIG_SITE_POS, zv, ZONES, around } from '../../src/world.js'
import { HOUSES } from '../../src/world/village.js'
import { forestRelief, forestPoint } from '../../src/world/forestGround.js'
import { basin, planting, landmarkAxis, timber, logBlocks, settlementBlocks, fragments, walks, turns, nearWalk, groveTrees, foundationBlocks, rootBlocks } from '../../src/world/forestLayout.js'

test('lower walk meets both road junctions and climbs to the rear of the camphor', () => {
  const [loop, spur] = walks
  for (const i of [0,1]) assert.ok(loop.getPoint(i).distanceTo(pathDir(turns[i])) < 1e-6)
  assert.ok(nearWalk(spur.getPoint(0),.1))
  assert.ok(loop.getPoints(220).some(n=>n.distanceTo(spur.getPoint(0))*R<.02))
  assert.ok(spur.getPoint(1).angleTo(DIG_SITE_POS(1))*R<.3)
  for (const curve of walks) {
    const samples = curve.getPoints(240).map(p=>p.normalize())
    for (const [i,n] of samples.entries()) {
      if (i) assert.ok(Math.abs(height(n)-height(samples[i-1])) < .04)
      for (const h of HOUSES) assert.ok(n.angleTo(h)*R > .6)
    }
  }
  for (const n of [...HOUSES,zv(ZONES.giant),DIG_SITE_POS(1)]) assert.equal(forestRelief(n,R),0)
})

test('camphor clusters respect paths, cottages, picking positions and neighbouring trunks', () => {
  const seed = groveTrees([],HOUSES)
  const spots = [{n:seed[0].n,stand:seed[1].n}]
  const trees = groveTrees(spots,HOUSES)
  assert.deepEqual(trees, groveTrees(spots,HOUSES))
  assert.ok(trees.length >= 24)
  for (const [i,{n}] of trees.entries()) {
    assert.ok(!nearWalk(n,.5))
    assert.ok(HOUSES.every(h=>h.angleTo(n)*R>=1))
    assert.ok(trees.slice(0,i).every(t=>t.n.angleTo(n)*R>=.78))
    assert.ok(n.angleTo(spots[0].n)*R>.4 && n.angleTo(spots[0].stand)*R>.37)
    assert.ok(n.angleTo(DIG_SITE_POS(1))*R>.55)
  }
})

test('the full shared pace beside the shrine stays open', () => {
  const giant = zv(ZONES.giant)
  const centre = around(giant,1.6/R,.5)
  const tangent = around(giant,.1,2).projectOnPlane(giant).normalize()
  const list = groveTrees([],HOUSES).map(t=>({n:t.n,r:.16*t.s/R}))
  assert.equal(clearPaceLine(centre,tangent,.7,{list}).range,.7)
})

test('the enlarged woodland leaves the development plots, railway and other regions clear',()=>{
  const areas=[...OPEN_PLOTS,...REGIONS.filter(g=>!['forest','giant'].includes(g.id))]
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180
    const n=forestPoint(-.5+5.2*Math.cos(a),4.2*Math.sin(a),R)
    assert.ok((Math.asin(n.y)-TRAIN_LAT)*R>4)
    for(const z of areas) assert.ok((n.angleTo(dir(z.lat,z.lon))-z.r)*R>4)
  }
})

test('the footings stand level and leave the old gate line and rear clearing accessible',()=>{
  const g=zv(ZONES.giant)
  const centre=place(g).pos
  for (const n of [...foundationBlocks.map(p=>p.n),DIG_SITE_POS(1),...Array.from({length:36},(_,i)=>around(g,1.42/R,i*Math.PI/18))]) {
    assert.ok(Math.abs(place(n).pos.sub(centre).dot(g))<.001)
  }
  const road=Array.from({length:2000},(_,i)=>pathDir(i*Math.PI/1000))
  for(const b of [...foundationBlocks,...rootBlocks]) {
    assert.ok(b.n.angleTo(DIG_SITE_POS(1))*R>b.r*R+.14)
    assert.ok(road.every(n=>n.angleTo(b.n)*R>b.r*R+.26))
  }
  for(const n of HOUSES.slice(9,11)) assert.ok(road.every(p=>p.angleTo(n)*R>.78))
  assert.ok(groveTrees([],HOUSES).every(t=>t.n.angleTo(g)*R>2.17))
})

test('front paving and both former gate posts stay walkable, with a clear rear approach to the roots',()=>{
  const g=zv(ZONES.giant), anchor=place(g)
  const clear=n=>{
    assert.ok(n.angleTo(g)*R>.62+PLAYER_RADIUS)
    for (const b of [...foundationBlocks,...rootBlocks]) assert.ok(n.angleTo(b.n)*R>b.r*R+PLAYER_RADIUS)
  }
  const local=(x,z)=>new Vector3(x,0,z).applyQuaternion(anchor.q).add(anchor.pos).normalize()
  for (let i=0;i<=40;i++){
    clear(local(-.445+.89*i/40,1.26))
    clear(local(0,.82+1.15*i/40))
    clear(walks[1].getPoint(i/40).normalize())
  }
  const end=place(walks[1].getPoint(1)).pos
  assert.ok(end.distanceTo(place(DIG_SITE_POS(1)).pos)<.30)
})

test('the camphor foundations build finite coloured geometry in two batches',()=>{
  const parts=Object.values(forestRuins())
  assert.equal(parts.length,2)
  for(const g of parts){
    assert.ok(g.attributes.position.count>0)
    for (const id of ['position','normal','color']) assert.ok(g.attributes[id].array.every(Number.isFinite))
    g.dispose()
  }
})

test('retiring the forest dig preserves the remaining save keys',()=>{
  assert.deepEqual(ACTIVE_DIG_SITES.map(s=>s.i),[0,2,3,4,5])
  assert.equal(REGIONS.find(r=>r.id==='giant').dig,undefined)
})

test('settlement uses the four Keeper fragments and leaves the loop and spur open',()=>{
  assert.deepEqual(new Set(fragments.map(f=>f.kind)),new Set(['court','fallen','spire','relic']))
  for (const {n,r} of settlementBlocks) {
    assert.equal(nearWalk(n,r*R+.23),false)
    assert.ok(HOUSES.every(h=>h.angleTo(n)*R>.6+r*R))
  }
  const walls=settlementStones()
  for(const v of Object.values(walls.attributes)) assert.ok(v.array.every(Number.isFinite))
  walls.dispose()
})

test('fallen logs follow their collision circles and leave both trails and the road open',()=>{
  const road=Array.from({length:2000},(_,i)=>pathDir(i*Math.PI/1000))
  for(const {n,r} of logBlocks){
    assert.ok(!nearWalk(n,r*R+.3))
    assert.ok(road.every(p=>p.angleTo(n)*R>r*R+.3))
    assert.ok([...settlementBlocks,...foundationBlocks].every(b=>b.n.angleTo(n)>r+b.r))
    assert.ok(HOUSES.every(h=>h.angleTo(n)*R>.8+r*R))
  }
  for(const {a,b} of timber)for(let i=0;i<=50;i++){
    const p=a.clone().lerp(b,i/50).normalize()
    assert.ok(logBlocks.some(block=>p.angleTo(block.n)<block.r))
  }
})

test('woodland ground batches have finite positions and independently seeded colour',()=>{
  const grove=groveTrees([],HOUSES)
  for(const bake of [forestWood,forestLitter,g=>groundPaint(g,true),g=>groundPaint(g,false)]){
    const a=bake(grove),b=bake(grove)
    assert.ok(a.attributes.position.count>0)
    for(const [name,v] of Object.entries(a.attributes)){
      assert.ok(v.array.every(Number.isFinite))
      assert.deepEqual(v.array,b.attributes[name].array)
    }
    a.dispose();b.dispose()
  }
})

test('the original rain basin and three planting tablets share the outdoor blocker map',()=>{
  const bowl=settlementBlocks.filter(b=>b.what==='rainBasin')
  const wall=settlementBlocks.filter(b=>b.what==='plantingStones')
  assert.equal(bowl.length,1)
  assert.ok(bowl[0].n.angleTo(basin.n)<1e-6)
  assert.ok(Math.abs(bowl[0].r*R-.49)<1e-6)
  for(let i=-50;i<=50;i++){
    const n=planting.n.clone().addScaledVector(landmarkAxis(planting.n),i*.01/R).normalize()
    assert.ok(wall.some(b=>b.n.angleTo(n)<b.r))
  }
  for(const g of Object.values(forestLandmarks())){
    assert.ok(g.attributes.position.count>0)
    assert.equal(g.attributes.position.count,g.attributes.color.count)
    for(const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    for(const {n} of [basin,planting]){
      const p=g.attributes.position
      assert.ok(Array.from({length:p.count},(_,i)=>i).some(i=>new Vector3().fromBufferAttribute(p,i).angleTo(n)*R<.35))
    }
    g.dispose()
  }
})

test('moss pockets leave the loop, gathering points and forest meetings open', async () => {
  const {floorPockets}=await import('../../src/world/forestPockets.js')
  const {forestRounds,umePlan,momoPlan}=await import('../../src/npc/forestDays.js')
  const stops=[forestRounds,umePlan,momoPlan].flatMap(plan=>Object.values(plan).flat())
  const grove=groveTrees([],HOUSES)
  const first=floorPockets(grove)
  assert.ok(first.length>=10)
  const spots=[{n:first[0].n,stand:first[1].n}]
  const sites=floorPockets(grove,spots)
  assert.deepEqual(sites,floorPockets([...grove],spots))
  assert.ok(sites.length>=10)
  for(const {n,size} of sites){
    assert.ok(!nearWalk(n,.53))
    assert.ok(size*.39<.065)
    for(const stop of stops)assert.ok(n.distanceTo(stop.n)*R>=.45)
    for(const p of [spots[0].n,spots[0].stand])assert.ok(n.distanceTo(p)*R>=.4)
  }
  for(const geo of [forestWood(grove,sites),groundPaint(grove,false,sites)]){
    assert.ok(geo.attributes.position.array.every(Number.isFinite))
    assert.ok(geo.attributes.color.array.every(Number.isFinite))
    geo.dispose()
  }
})
