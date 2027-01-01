import {test} from 'node:test'
import assert from 'node:assert/strict'
import { R, ZONES, zv, around, height, pathDir, distToCurve } from '../../src/world.js'
import {MILL_HOME, cottageGrass, MILL, MILL_R, MILL_TABLE, MILL_YARD_BLOCKERS, MILL_EQUIPMENT, MILL_BENCH, MILL_BENCH_BOX, MILL_WALK, MEADOW_C, yardWear} from '../../src/world/meadowLayout.js'
import {BLOCKERS,addBlockers,depth,legBlocked,navRoute,clearPaceLine,reach} from '../../src/world/blockers.js'
import {rounds} from '../../src/npc/millFamily.js'
import {axleVolume,sailCloth} from '../../src/world/millCanvas.js'
import { materials } from '../../src/audio/objects.js'

addBlockers('mill', [{n:MILL,r:MILL_R/R}, ...MILL_YARD_BLOCKERS])
const equipment = BLOCKERS.filter(b=>MILL_EQUIPMENT.some(e=>e.n===b.n))
test('the working yard keeps the road, mill bench and original carrying line clear',()=>{
  assert.equal(equipment.length,4)
  const m=zv(ZONES.mills), tan=around(m,Math.PI/2,1)
  const n=around(m,.06,1).addScaledVector(tan,.77/R).normalize()
  assert.equal(clearPaceLine(n,tan,.6,{list:equipment}).range,.6)
  for (const b of equipment) {
    assert.ok(depth(b,MILL_BENCH.n, Math.hypot(MILL_BENCH_BOX.hw,MILL_BENCH_BOX.hd)) < 0,b.what)
    assert.ok(distToCurve(b.n,pathDir,400)*R > .3+reach(b))
    assert.ok(Math.abs(height(b.n)-.93)<.01)
  }
  assert.equal(yardWear(MEADOW_C),0)
  for (const p of MILL_WALK) assert.ok(yardWear(p)>.5)
})
for(const [i,name] of [[1,'Genji'],[2,'Suzu']])test(name+' can complete the mill rounds in all periods and rain',()=>{
  for(const [period,visits] of Object.entries(rounds)){
    let last=visits.at(-1)[i].n
    for(const row of visits) {
      const target=row[i].n
      for (const b of equipment) assert.ok(depth(b,target,.05)<0,b.what)
      for (const stop of navRoute(last,target)){
        const hit=legBlocked(last,stop,{list:equipment})
        assert.ok(!hit,period+' '+row[i].act+' '+hit?.what)
        last=stop
      }
    }
  }
})
test('each lattice strip flexes between fixed crossbars',()=>{
  const cloth=sailCloth({L:.62,W:.13,bars:11}), pos=cloth.geo.attributes.position
  const initial=pos.array.slice()
  cloth.update(.45,1)
  for(let i=0;i<pos.count;i++){
    if((i%(pos.count/4))%4<2)assert.equal(pos.getZ(i),initial[3*i+2])
    else assert.ok(pos.getZ(i)>.012 && pos.getZ(i)<.027)
  }
  cloth.geo.dispose()
})
test('the wooden axle falls silent outside the yard',()=>{
  assert.equal(axleVolume(.6),1)
  assert.equal(axleVolume(3.8),0)
  assert.ok(axleVolume(1.7)>axleVolume(3))
  const [recording,gain]=materials.mill_axle
  assert.equal(recording,'mill_axle')
  assert.ok(gain>0 && gain<.05)
})

test('every contact shadow uses a measured, finite footprint',()=>{
  for(const site of [...MILL_EQUIPMENT,MILL_TABLE]) {
    const width=site.hw ?? site.r*R, depth=site.hd ?? site.r*R
    assert.ok(width>0 && depth>0 && Number.isFinite(width+depth), site.what)
  }
})

test('the only flour rack is sheltered by the cottage and clear of the porch',()=>{
  const home=MILL_YARD_BLOCKERS.find(b=>b.what==='millCottage')
  const racks=MILL_EQUIPMENT.filter(b=>b.what==='flourRack')
  assert.equal(racks.length,1)
  const [{n,hw,hd}]=racks
  const radius=R+height(home.n)
  const x=n.dot(home.n.clone().cross(home.fwd))*radius
  const z=n.dot(home.fwd)*radius
  assert.ok(x-hw>.56 && x+hw<1.39)
  assert.ok(z-hd>-.16 && z+hd<.53)
})

test('the cottage has a narrow grass verge at the sides and rear',()=>{
  const {n,fwd}=MILL_HOME
  const right=n.clone().cross(fwd)
  const cut=(x,z)=>cottageGrass(n.clone().multiplyScalar(R+height(n)).addScaledVector(right,x).addScaledVector(fwd,z).normalize())
  assert.equal(cut(.58,0),0)
  assert.equal(cut(0,-.45),0)
  for(const h of [cut(.68,0),cut(-.68,0),cut(0,-.56)])assert.ok(h>.42 && h<1)
  assert.equal(cut(0,-.72),1)
})

test('the delivery cart parks beside the packing bench without overlapping its working edge',()=>{
  const cart=MILL_EQUIPMENT.find(b=>b.what==='grainCart')
  const offset=cart.n.dot(MILL_TABLE.n.clone().cross(MILL_TABLE.fwd))*R
  assert.ok(offset>MILL_TABLE.hw+Math.hypot(cart.hw,cart.hd) && offset<.9)
  for (const actor of rounds.day[0].slice(1)) assert.ok(actor.n.angleTo(cart.n)*R>.45)
})
