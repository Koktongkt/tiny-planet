import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeActorSpace,bodyRadius} from '../../src/physics/actorSpace.js'
const R=10.4
const at=(x,z=0)=>new Vector3(x,R,z).normalize()
const distance=(a,b)=>a.distanceTo(b)*R
test('every pair of ground actors stops at contact even if a step crosses the entire other body',()=>{
  for(const a of Object.values(bodyRadius))for(const b of Object.values(bodyRadius)){
    const world=makeActorSpace(R,true), p=at(-.6),q=at(0)
    world.place(1,p,a);world.place(2,q,b)
    p.copy(at(.6))
    assert.equal(world.place(1,p,a,null,false),true)
    assert.ok(p.x<0&&distance(p,q)>=a+b-1e-7)
    assert.ok(Math.abs(p.length()-1)<1e-12)
  }
})
test('two walkers route past one another without swapping through or moving a third actor',()=>{
  const world=makeActorSpace(R,true)
  const p=at(-.62),q=at(.62),rest=at(0,.4)
  world.place(1,p,.113);world.place(2,q,.113);world.place(3,rest,.168)
  for(let i=0;i<180;i++){
    for(const [id,n,goal] of [[1,p,at(.62)],[2,q,at(-.62)]]){
      n.lerp(goal,Math.min(1,.018/Math.max(1e-6,distance(n,goal)))).normalize()
      world.place(id,n,.113)
      assert.ok(distance(p,q)>.22599)
      assert.ok(distance(n,rest)>.28099)
    }
  }
  assert.ok(p.x>0&&q.x<0)
  assert.deepEqual(rest,at(0,.4))
})
test('arrival on an occupied mark finds a clear side and despawning frees it',()=>{
  const w=makeActorSpace(R,true),a=at(0),b=at(0)
  w.place(1,a,.11); w.place(2,b,.11,p=>p.z>0)
  assert.ok(b.z>0&&distance(a,b)>.22)
  assert.equal(w.available(a,.1,2),false)
  w.remove(1);assert.ok(w.available(a,.1,2))
})
test('a blocked sidestep cannot push through nearby scenery',()=>{
  const w=makeActorSpace(R,true),a=at(-.24),b=at(0)
  w.place(1,a,.1);w.place(2,b,.125)
  for(let i=0;i<15;i++){
    a.copy(at(-.16));w.place(1,a,.1,p=>Math.abs(p.z)<1e-8)
    assert.ok(distance(a,b)>.22499&&Math.abs(a.z)<1e-8)
  }
})
test('home actors occupy their own floor space and allow a clear exit',()=>{
  const room=makeActorSpace(),player={x:-.45,z:0},cat={x:0,z:0}
  room.floor(player,.102);room.floor(cat,.085)
  player.x=.31;room.floor(player,.102,null,false)
  assert.ok(player.x<=-.18699)
  player.x=-.6;room.floor(player,.102)
  assert.equal(player.x,-.6)
})
test('a crowded spawn leaves resting animals in place and clears the group',()=>{
  const w=makeActorSpace(R,true),actors=[]
  for(let i=0;i<10;i++){
    const p=at(0)
    w.place(i,p,.11)
    for(const other of actors)assert.ok(distance(p,other)>=.21999)
    actors.push(p)
  }
})
test('opposing crowds on a bend never overlap a dog resting next to a sheep',()=>{
  const w=makeActorSpace(R,true),flock=[{n:at(0),r:.168},{n:at(.37),r:.142}]
  for(let i=0;i<16;i++){
    const sign=i%2?1:-1
    flock.push({n:at(sign*(1+.3*Math.floor(i/2)),.2*Math.sin(i)),goal:at(-sign*4,.2*Math.cos(i)),r:.113})
  }
  for(const o of flock)w.place(o,o.n,o.r)
  for(let j=0;j<360;j++){
    for(const o of flock){
      if(!o.goal)continue
      o.n.lerp(o.goal,Math.min(1,.023/Math.max(.0001,distance(o.n,o.goal)))).normalize()
      w.place(o,o.n,o.r)
      for(const b of flock)if(o!==b)assert.ok(distance(o.n,b.n)>=o.r+b.r-.00001)
    }
  }
  assert.deepEqual(flock[0].n,at(0))
  assert.deepEqual(flock[1].n,at(.37))
})

test('an occupied seat cannot be taken and the occupant can still leave',async()=>{
  const {actors}=await import('../../src/world/blockers.js')
  const {takeMarketSeat,leaveMarketSeat}=await import('../../src/world/marketSeat.js')
  const player={n:at(-.29),face:new Vector3(),fwd:new Vector3(1,0,0)}
  const seat={n:at(0),bench:at(0),fwd:new Vector3(1,0,0)}
  const dog={}
  try{
    actors.place(player,player.n,bodyRadius.player)
    actors.place(dog,seat.n.clone(),bodyRadius.dog)
    takeMarketSeat(player,seat)
    assert.ok(!player.marketSeat)
    actors.remove(dog)
    takeMarketSeat(player,seat)
    assert.ok(player.marketSeat)
    leaveMarketSeat(player)
    assert.deepEqual(player.n,at(-.29))
  }finally{actors.clear()}
})
