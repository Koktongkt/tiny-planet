import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {makeNotice} from '../../src/animation/notice.js'
import {cast} from '../../src/characters/villagers/cast.js'

const n=new Vector3(0,1,0),fwd=new Vector3(0,0,1)
const at=(angle,d)=>new Vector3(Math.sin(angle)*d/10.4,1,Math.cos(angle)*d/10.4).normalize()
function run(name,sights,seconds,extra={},reduced=false,hz=60){
  const notice=makeNotice(name,reduced,()=>.5),st={move:0,act:null,sights,...extra},log=[]
  for(let i=0;i<seconds*hz;i++){
    notice.step(st,1/hz,n,fwd,true)
    const B={head:new Bone(),chest:new Bone()}
    notice.pose(B)
    log.push({t:i/hz,who:notice.who,eyes:notice.regard.x*notice.regard.w,head:B.head.rotation.y})
  }
  return {notice,st,log}
}
test('every villager notices her on both sides and looks the right way',()=>{
  for(const name of Object.keys(cast))for(const side of [-1,1]){
    const {log}=run(name,{her:at(side*.9,.6)},6)
    const held=log.filter(f=>f.who==='her')
    assert.ok(held.length>30,name)
    const last=held.at(-1)
    assert.ok(last.head*side>.05&&last.eyes*side>=0,name)
    for(const f of log)assert.ok(Math.abs(f.head)<1&&Math.abs(f.eyes)<=1)
  }
})
test('the eyes arrive before the head, and both release smoothly',()=>{
  const {log}=run('Natsu',{her:at(1,.6)},14)
  const eyes=log.find(f=>f.eyes>.5).t,head=log.find(f=>f.head>.3).t
  assert.ok(head-eyes>.08&&head-eyes<.6)
  for(let i=1;i<log.length;i++)assert.ok(Math.abs(log[i].head-log[i-1].head)<.08)
  assert.ok(Math.abs(log.at(-1).head)<.02)
})
test('a look ends, waits, and returns when she comes back',()=>{
  const sights={her:at(.5,.6)},{notice,st,log}=run('Tanabe',sights,8)
  const looked=log.filter(f=>f.who).length/60
  assert.ok(looked>1&&looked<3,String(looked))
  assert.equal(notice.who,null)
  sights.her=at(.5,4);for(let i=0;i<120;i++)notice.step(st,1/60,n,fwd,true)
  sights.her=at(.5,.6);notice.step(st,1/60,n,fwd,true)
  assert.equal(notice.who,'her')
})
test('nobody sees behind them, indoors, or during contact work',()=>{
  assert.ok(run('Momo',{her:at(2.8,.6)},6).log.every(f=>!f.who))
  assert.ok(run('Momo',{her:null},6).log.every(f=>!f.who&&!f.head))
  for(const extra of [{act:'teaPour'},{act:'hoe'},{familyLink:{}},{sisterAct:'bread'},{life:{fid:'laugh'}}])
    assert.ok(run('Shizuka',{her:at(.8,.6)},6,extra).log.every(f=>!f.who&&!f.head))
})
test('a chat keeps eye contact, a wave goes to the neighbour, and Pip draws a glance',()=>{
  assert.ok(run('Gonta',{her:at(.4,.5)},20,{talking:true}).log.every(f=>f.who==='her'))
  assert.equal(run('Hana',{her:at(.4,.5)},5,{friend:at(-.8,.4)}).notice.who,'friend')
  assert.ok(run('Hana',{her:null,pip:at(-.6,.5)},6).log.some(f=>f.who==='pip'))
})
test('character sets the size: Momo stares, Gonta barely turns, reduced motion is small',()=>{
  const peak=(name,reduced)=>Math.max(...run(name,{her:at(.9,.6)},8,{},reduced).log.map(f=>f.head))
  const time=name=>run(name,{her:at(.9,.6)},9).log.filter(f=>f.who).length
  assert.ok(peak('Gonta')<peak('Momo')*.4&&time('Momo')>time('Gonta')*2)
  assert.ok(peak('Momo',true)<peak('Momo')*.5)
})
