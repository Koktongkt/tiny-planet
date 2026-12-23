import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Group,MeshBasicMaterial,Object3D,InstancedMesh,PlaneGeometry} from 'three'
import {service} from '../../src/world/railMotion.js'
import {steam,effectCapacity,vapourMaterial} from '../../src/art/train/vapour.js'
import {drive} from '../../src/art/train/runningGear.js'
import {dressHeritage} from '../../src/art/train/heritage.js'

test('variable service brakes, holds and crosses the longitude seam without reversing',()=>{
  const stops=[57,9,21,31,48],length=60
  const r=service(stops,length,s=>s%length>15 && s%length<18?.72:1.17)
  for(const [i,leg] of r.legs.entries()){
    for(const delta of [0,1,2.44]){
      assert.ok(Math.abs(r.position(leg.start+delta)-stops[i])<1e-8)
    }
    const speed=t=>(r.travel(t+.01)-r.travel(t-.01))/.02
    const start=leg.start+r.dwell,next=start+leg.run
    assert.ok(speed(start)<.001 && speed(next)<.001)
    assert.ok(speed(start+1)<speed(start+2))
    assert.ok(speed(next-1)<speed(next-2))
  }
  for(let t=-.1;t<r.period;t+=.01){
    const dx=r.travel(t+.01)-r.travel(t)
    assert.ok(dx>=-1e-9 && dx<=.011701)
  }
  assert.ok(Math.abs(r.travel(r.period)-length)<1e-8)
})

for(const touch of [true,false])test('quarter turn, coupling joints, lamps and stationary steam, touch='+touch,()=>{
  const cars=Array.from({length:5},(_,i)=>{
    const c=new Group()
    c.scale.set(1.3,1.6,1.92)
    c.position.z=-i*.44*1.92
    c.rotation.y=i*.033
    return c
  })
  const body=new MeshBasicMaterial()
  const skin=dressHeritage(cars,{body},{touch,upperScale:1.2,wheelAspect:1.6/1.92})
  const engine=cars[0].children[0],lamp=cars[0].children[1],geo=engine.geometry
  const rod=geo.userData.parts.find(p=>p.kind==='rod' && p.s===1)
  const pos=geo.attributes.position
  drive(cars,0,0,0,0)
  const pane=cars[1].children[0].geometry.attributes.color
  const dark=pane.array.slice()
  const y=pos.getY(rod.first),z=pos.getZ(rod.first),dayLamp=lamp.material.color.r
  const q=.043*1.6*Math.PI/2
  drive(cars,q,0,0,1)
  assert.ok(Math.abs(pos.getY(rod.first)-y-.012)<1e-6)
  assert.ok(Math.abs(pos.getZ(rod.first)-z+.01)<1e-6)
  assert.ok(lamp.material.color.r>dayLamp)
  assert.ok(pane.array.some((v,i)=>v>dark[i]+2))
  const points=pos.array.slice()
  drive(cars,q,0,0,1)
  assert.deepEqual(pos.array,points)
  const tip=(car,s)=>{
    const g=car.children[0].geometry,attr=g.attributes.position
    const {first,end}=g.userData.parts.find(p=>p.kind==='link' && p.s===s)
    let z=-Infinity
    for(let j=first;j<end;j++)z=Math.max(z,s*attr.getZ(j))
    const box=new Vector3()
    let count=0
    for(let j=first;j<end;j++)if(Math.abs(s*attr.getZ(j)-z)<1e-5){
      box.x+=attr.getX(j);box.y+=attr.getY(j);box.z+=attr.getZ(j);count++
    }
    return car.localToWorld(box.divideScalar(count))
  }
  for(let j=1;j<5;j++)assert.ok(tip(cars[j-1],-1).distanceTo(tip(cars[j],1))<1e-5)
  const mesh=new InstancedMesh(new PlaneGeometry(),vapourMaterial(),effectCapacity),o=new Object3D()
  steam(mesh,o,cars,1,0,0,0)
  const before=mesh.instanceMatrix.array.slice()
  steam(mesh,o,cars,1.5,0,0,0)
  assert.notDeepEqual(mesh.instanceMatrix.array,before)
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  const idle=mesh.count
  const day=mesh.instanceMatrix.array.slice(0,idle*16)
  steam(mesh,o,cars,1.5,0,0,.325)
  const dusk=mesh.instanceMatrix.array.slice(0,idle*16)
  steam(mesh,o,cars,1.5,0,0,1)
  const night=mesh.instanceMatrix.array
  for(let i=0;i<idle*16;i+=16){
    assert.ok(day[i]>dusk[i] && dusk[i]>night[i])
    assert.ok(day[i+3]>=dusk[i+3] && dusk[i+3]>=night[i+3])
    assert.ok(day[i+3]<1)
    assert.equal(night[i+15],1)
    assert.deepEqual(day.slice(i+12,i+15),night.slice(i+12,i+15))
  }
  assert.ok(mesh.count>idle && mesh.count<=effectCapacity)
  assert.ok(mesh.instanceMatrix.array[idle*16+3]<0)
  steam(mesh,o,cars,1.5,0,1,1)
  assert.ok(mesh.count<=effectCapacity)
  const jets=mesh.instanceMatrix.array.slice(idle*16,mesh.count*16)
  steam(mesh,o,cars,1.5,0,1,0)
  const drains=mesh.instanceMatrix.array.slice(idle*16,mesh.count*16)
  assert.ok(drains.length>0)
  assert.deepEqual(drains,jets.slice(0,drains.length))
  const history={tour:{travel:t=>t},pose(t,p,q){p.set(0,0,t);q.identity()}}
  steam(mesh,o,cars,2.01,1,0,0,history)
  const plume=mesh.instanceMatrix.array.slice(0,idle*16)
  steam(mesh,o,cars,2.02,1,0,0,history)
  assert.ok(Math.abs(mesh.instanceMatrix.array[14]-plume[14])<.005)
  steam(mesh,o,cars,9,1,0,0,history)
  steam(mesh,o,cars,2.01,1,0,0,history)
  assert.deepEqual(mesh.instanceMatrix.array.slice(0,idle*16),plume)
  mesh.material.dispose();mesh.geometry.dispose();mesh.dispose();skin.restore();body.dispose()
})
