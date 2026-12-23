import test from 'node:test'
import assert from 'node:assert/strict'
import {registerLocal,talkActor,TALK,NPCS} from '../../src/talk/state.js'
import {PROFILES,buildLines} from '../../src/talk/profiles.js'
import {people} from '../../src/systems/journalPages.js'
import {give,meet} from '../../src/systems/friendship.js'
import {dailyWalker} from '../../src/beefarm/daily.js'

test('bee residents register and leave without changing the permanent cast',()=>{
  const count=NPCS.length
  for(const key of ['mitsuki','koharu']){
    const actor={key,ready:true}
    const release=registerLocal(actor)
    assert.equal(talkActor(key),actor)
    TALK.near=actor
    release();release()
    assert.equal(TALK.near,null)
    assert.equal(talkActor(key),undefined)
    assert.equal(actor.ready,false)
  }
  assert.equal(NPCS.length,count)
})
for(const [id,name,stage,gift] of [['mitsuki','Mitsuki','delivery','seedpack'],['koharu','Koharu','pip','acorn_cookie']]){
  test(name+' has activity dialogue, a journal entry and one gift per day',()=>{
    const friends={list:{}}
    const lines=buildLines(id,{period:'day',weather:'clear',stage})
    assert.equal(lines.name,name)
    assert.ok(PROFILES[id].lines[stage].includes(lines.pages[0]))
    assert.ok(meet(friends,id,3))
    assert.equal(give(friends,id,gift,1,3).kind,'love')
    assert.equal(give(friends,id,gift,1,3),null)
    const row=people({friends},PROFILES).rows.find(o=>o.id===id)
    assert.equal(row.metDay,3)
    assert.ok(row.giftedToday&&row.hearts===1)
  })
  test(name+' holds position during a chat and resumes the same route',t=>{
    const w=dailyWalker(id==='koharu')
    t.after(()=>w.dispose())
    const sky={day:0,phase:0,people:[],rain:0},st={pilot:{speed:.11}}
    for(let j=0;j<20;j++)w.tick(st,.05,sky)
    const n=w.n.clone(),time=w.time,goal=w.id
    sky.paused=true
    for(let j=0;j<80;j++)assert.equal(w.tick(st,.05,sky),0)
    assert.ok(n.equals(w.n))
    assert.equal(w.time,time)
    assert.equal(w.id,goal)
    sky.paused=false
    for(let j=0;j<16;j++)w.tick(st,.05,sky)
    assert.ok(!n.equals(w.n))
  })
}
