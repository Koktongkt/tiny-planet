import './_dom-stub.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rhythm,remember,familiarity,forestWeather} from '../../src/world/forestRhythm.js'
import {offers} from '../../src/world/forestSocial.js'
import {monkeyFamily} from '../../src/world/monkeyFamily.js'

test('even a full clearing stays quiet, never double books or repeats a participant too soon',()=>{
  let total=0,busy=0
  for(let seed=1;seed<=30;seed++){
    const r=rhythm(seed),cast=[{},{},{},{}]
    let ended=-900,previous=null
    for(let i=0;i<36000;i++){
      const event=r.tick(.1,true,kind=>cast.map((a,j)=>({
        name:kind+j,actors:[a],duration:6,valid:()=>true,
        start(){
          assert.ok(i-ended>=900)
          assert.ok(i-(a.last??-2400)>=2400)
          assert.notEqual(previous,this.name)
          previous=this.name;a.last=i;total++
        },
        end(){ended=i}
      })))
      if(event)busy++
    }
  }
  console.log({hours:30,total,busySeconds:busy/10})
  assert.ok(total>250&&total<650)
  assert.ok(busy<36000*30*.05)
})
test('weather, personal familiarity and unique Silver use separate constraints',()=>{
  const ledger={}
  for(let day=1;day<=5;day++)for(let attempt=0;attempt<10;attempt++){
    for(const id of [1,3,4])remember(ledger,id,day)
    if(day===1)assert.equal(familiarity(ledger,1),1)
  }
  assert.deepEqual([0,1,2,3,4].map(i=>familiarity(ledger,i)),[0,3,0,2,0])
  assert.equal(forestWeather({night:0,kind:'drizzle',rain:.17}),'shelter')
  assert.equal(forestWeather({night:0,kind:'storm',rain:.7}),'quiet')
})
test('a staged visitor releases on interruption and only one Silver story can start per day',()=>{
  const family=monkeyFamily([],null,rhythm(4)),taken={}
  const a=family.monkeys[4],player={n:a.points[5].clone(),move:0}
  family.update(.04,player,4,{night:0,rain:0},'day',false,taken)
  const get=()=>offers('rare',{family,life:{visitors:[]},player,day:4,taken,period:'day',npcs:[],choices:[],dry:true})
  const e=get().find(o=>o.name==='moonleaf')
  assert.ok(e.valid())
  e.start()
  assert.equal(a.social,true)
  e.end()
  assert.equal(a.social,false)
  assert.equal(get().some(o=>o.monkey===a),false)
  family.hide()
})

test('Pip can leave and a villager can resume a route without waiting for the pose',()=>{
  const director=rhythm(5),family=monkeyFamily([],null,director),taken={}
  const a=family.monkeys[1],player={n:a.points[5].clone(),move:0}
  family.update(.05,player,2,{night:0,rain:0},'day',false,taken)
  const npc={key:'toddler',ready:true,n:a.points[6],st:{move:0,forestAct:'bug'},w:{}}
  family.dog(npc.n)
  const pip=family.takePip()
  const list=offers('cross',{family,life:{visitors:[]},player,day:2,taken,period:'day',npcs:[npc],pip,choices:[],dry:true})
  const mimic=list.find(e=>e.name==='copycat'&&e.monkey===a)
  const bow=list.find(e=>e.name==='bow'&&e.monkey===a)
  assert.ok(mimic.valid()&&bow.valid())
  mimic.start()
  assert.equal(npc.st.woodCue,mimic)
  npc.st.move=.5
  assert.ok(!mimic.valid())
  mimic.end()
  assert.equal(npc.st.woodCue,undefined)
  bow.start()
  family.takePip()
  assert.ok(!bow.valid())
  bow.end()
  assert.ok(!a.social)
  family.hide()
})

test('a reunion cannot be restarted by re-entering the wood on the same evening',()=>{
  const taken={},family=monkeyFamily([],null,rhythm(18))
  const a=family.monkeys[4],player={n:a.points[7].clone(),move:0}
  const visit=()=>family.update(.05,player,18,{night:0,rain:0},'evening',false,taken)
  visit()
  assert.equal(family.gathering,true)
  assert.equal(taken['silver-visit'],18)
  family.hide()
  visit()
  assert.equal(family.gathering,false)
  family.hide()
})
