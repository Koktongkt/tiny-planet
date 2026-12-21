import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {hullSpray,wavePeriod,waveAxis} from '../../src/world/harbourSwell.js'
import {field,track,surface} from '../../src/world/waterTrail.js'

const north=new Vector3(0,1,0),east=new Vector3(1,0,0)
test('a turn preserves the previous crest, followed by natural expiry',()=>{
  const w=field(10),a=track(.17,.4,2,.4),mesh=surface(w,512)
  w.trails.add(a)
  const n=north.clone(),f=east.clone()
  for(let i=0;i<=10;i++){
    n.set(.005*i,1,0).normalize()
    w.move(a,n,f,i*.1)
  }
  const previous=a.history[a.head],at=previous.n.clone(),side=previous.side.clone()
  f.set(0,0,1)
  n.z+=.004
  w.move(a,n.normalize(),f,1.1)
  assert.ok(at.equals(previous.n)&&side.equals(previous.side))
  assert.ok(mesh.draw(1.4)>0)
  assert.equal(mesh.draw(3.2),0)
  mesh.geo.dispose()
})
test('a relocation cannot draw a trail through land',()=>{
  const w=field(10),a=track(.1,.1,1,.1)
  w.move(a,north,east,0)
  w.move(a,east,north,.1)
  assert.equal(a.tip.power,0)
  assert.equal(a.history.filter(p=>Number.isFinite(p.t)).length,1)
})
test('bounded ripples follow the local tide, with valid live triangle indices',()=>{
  const w=field(10,()=>.1),batch=surface(w,3800)
  const contact=north.clone()
  for(let i=0;i<90;i++)w.impact(contact,0,.22)
  contact.copy(east)
  assert.equal(w.rings.length,24)
  assert.ok(w.rings.every(r=>r.n.equals(north)))
  const triangles=batch.draw(.5),{index,attributes,drawRange}=batch.geo
  assert.equal(drawRange.count,3*triangles)
  assert.equal(triangles,24*2*24*2)
  const point=new Vector3()
  for(let i=0;i<drawRange.count;i+=3){
    const [a,b,c]=index.array.subarray(i,i+3)
    assert.ok(a!==b&&b!==c&&a!==c)
    point.fromBufferAttribute(attributes.position,a)
    assert.ok(Math.abs(point.length()-10.105)<.00001)
  }
  assert.equal(batch.draw(1.1),0)
  batch.geo.dispose()
})
test('a buoy responds after the wake travels to it and a ship ignores its own trail',()=>{
  const w=field(10),a=track(.18,.4,3,.7)
  w.trails.add(a)
  w.move(a,north,east,0)
  const n=new Vector3(.008,1,0).normalize()
  w.move(a,n,east,.1)
  const buoy=n.clone().add(new Vector3(0,0,.053)).normalize()
  assert.equal(w.lift(buoy,.1),0)
  assert.ok(w.lift(buoy,1.6)>0)
  assert.equal(w.lift(buoy,1.6,a),0)
  assert.equal(w.lift(buoy,3.2),0)
})

test('the initial empty batch survives horizon culling until a contact arrives',()=>{
  const w=field(10),batch=surface(w,512)
  assert.equal(batch.draw(0),0)
  assert.ok(batch.geo.boundingSphere.containsPoint(new Vector3(0,10.05,0)))
  w.impact(north,1,.12)
  assert.ok(batch.draw(1.1)>0)
  assert.ok(batch.geo.attributes.position.array.every(Number.isFinite))
  batch.geo.dispose()
})

test('paddle marks are open, tapered, mirrored and independent of later turns',()=>{
  const w=field(10),batch=surface(w,512)
  const f=east.clone()
  w.sweep(north,f,1,1,.16,.82,1,.04)
  w.sweep(north,f,-1,1,.16,.82,1,.04)
  f.negate()
  assert.equal(batch.draw(1.4),112)
  const {position,color}=batch.geo.attributes
  for(let i=0;i<60;i++){
    assert.ok(Math.abs(position.getZ(i)+position.getZ(i+60))<1e-6)
    assert.equal(position.getX(i),position.getX(i+60))
  }
  assert.ok(color.getW(0)<1e-5&&color.getW(28)<1e-5&&color.getW(14)>.1)
  assert.ok(Math.abs(position.getZ(0)-position.getZ(28))>.02)
  assert.equal(batch.draw(2),0)
  batch.geo.dispose()
})
test('a frog can displace water and throw droplets in the same contact slot',()=>{
  const w=field(10),batch=surface(w,512)
  w.sweep(north,east,1,0,.216,.85,1,.045,.049)
  batch.draw(.16)
  const pos=batch.geo.attributes.position
  assert.ok(pos.getY(61)>10.02)
  for(let i=0;i<24;i++)w.impact(north,1,.1)
  assert.ok(w.rings.every(r=>!r.spin&&!r.splash))
  batch.geo.dispose()
})

test('blade droplets clear the lake and fall back before the curl fades',()=>{
  const w=field(10),batch=surface(w,512)
  w.sweep(north,east,-1,0,.112,.82,.72,.058,.044,4)
  batch.draw(.1)
  const pos=batch.geo.attributes.position
  assert.ok(pos.getY(60)>10.036&&pos.getY(60)<10.055)
  assert.equal(batch.draw(.3),56)
  assert.equal(batch.draw(.73),0)
  for(let i=0;i<24;i++)w.impact(north,1,.1)
  assert.ok(w.rings.every(r=>!r.drops))
  batch.geo.dispose()
})

test('only rising waves throw hull spray, with weather-dependent gaps and stable timing',()=>{
  const side=north.clone().cross(east)
  function run(amplitude,hz,cabin=false){
    const emit=hullSpray(cabin),w=field(10),events=[]
    const sea={x:0,y:amplitude}
    for(let i=0;i<40*wavePeriod*hz;i++){
      sea.x=i/hz
      emit(w,north,east,side,sea,sea.x)
      const event=w.rings.find(r=>r.t===sea.x)
      if(event){
        assert.ok(event.fan&&event.drops<=7&&event.splash<=.13)
        assert.ok(event.spin*side.dot(waveAxis)<0)
        events.push(event.splash)
      }
    }
    return events
  }
  assert.equal(run(.013,30).length,0)
  const breeze=run(.019,30),storm=run(.026,30)
  assert.ok(breeze.length>0&&storm.length>breeze.length&&storm.length<40)
  assert.ok(Math.max(...storm)>Math.max(...breeze))
  assert.deepEqual(run(.026,120),storm)
  assert.notDeepEqual(run(.026,30,true),storm)
})

test('hull spray falls before its foam fades and releases the shared slot',()=>{
  const w=field(10,()=>0),batch=surface(w,3800)
  const r=w.sweep(north,east,1,0,.17,.6,.65,.04,.13,7)
  r.fan=true
  assert.ok(batch.draw(.15)>56)
  assert.equal(batch.draw(.48),56)
  assert.equal(batch.draw(.66),0)
  for(let i=0;i<24;i++)w.impact(north,1,.1)
  assert.ok(w.rings.every(r=>!r.fan))
  batch.geo.dispose()
})
