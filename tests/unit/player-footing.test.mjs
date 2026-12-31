import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone} from 'three'
import {absorb,makeFooting} from '../../src/animation/footing.js'
import {advanceMotion} from '../../src/animation/controller.js'
import {settleHeight} from '../../src/physics/ground.js'

function rig(){
  const B={};for(const k of ['root','chest','head','upL','upR','foL','foR','thL','thR','shLn','shRn','ftL','ftR'])B[k]=new Bone()
  for(const c of ['L','R']){B['sh'+c+'n'].position.y=-.05;B['ft'+c].position.y=-.05;B['up'+c].position.x=c==='L'?-.04:.04;B['fo'+c].position.y=-.045}
  return B
}
const hill=grade=>({height:z=>grade*z})
function walk(grade,seconds=1.5,reduced=false){
  const f=makeFooting(reduced),st={move:1,footGround:hill(grade)}
  for(let i=0;i<seconds*60;i++)f.step(st,1/60)
  const B=rig(),flow={sink:0}
  return {tip:f.lean(B,st,flow),B,flow,st,f}
}
test('lean into a climb, sit back on a descent, and stay upright on the flat',()=>{
  assert.equal(walk(0).tip,0)
  const up=walk(.35),down=walk(-.35)
  assert.ok(up.tip>.1&&up.tip<=.24&&down.tip<-.08&&down.tip>=-.17)
  assert.ok(up.B.head.rotation.x<0&&down.flow.sink>up.flow.sink)
  assert.ok(Math.abs(walk(.35,1.5,true).tip)<up.tip*.5)
  assert.ok(walk(3).tip<=.24)
})
test('a slope shortens the step and never changes the ground speed',()=>{
  const go=grade=>{
    const st={grade,phase:0};let far=0
    for(let i=0;i<120;i++){advanceMotion(st,.88/60,1/60,null,1,false,false,1.25);far+=.88/60}
    return {step:st.stepLength,phase:st.phase,far}
  }
  const flat=go(0),up=go(.4)
  assert.equal(flat.far,up.far)
  assert.ok(up.step<flat.step*.9&&up.step>flat.step*.7)
  assert.ok(Math.abs(up.phase*up.step-flat.phase*flat.step)<1e-6)
  assert.deepEqual(go(undefined),flat)
})
function jump(vy,hz=60){
  const f=makeFooting(),body={h:0,vy},st={move:0}
  let most=0,aloft=0,ground=null,after=0
  for(let i=0;i<2*hz;i++){
    settleHeight(body,0,1/hz)
    st.air=body.h;f.step(st,1/hz)
    aloft=Math.max(aloft,f.aloft)
    if(f.landing>0&&ground===null)ground=i/hz
    most=Math.max(most,f.landing)
    if(ground!==null&&i/hz-ground>.45)after=Math.max(after,f.landing+f.aloft)
  }
  return {most,aloft,ground,after}
}
test('a jump opens in the air, lands into the knees, and is over in under half a second',()=>{
  for(const hz of [30,60,120]){
    const j=jump(1.9,hz)
    assert.ok(j.aloft>.8&&j.most>.7,JSON.stringify(j))
    assert.ok(j.ground>.5&&j.ground<.62)
    assert.ok(j.after<.02)
  }
  assert.equal(jump(.6).most,0,'a kerb is not a landing')
  assert.equal(absorb(-1),0);assert.equal(absorb(1),0);assert.ok(absorb(.08)>.99)
})
test('a standing landing keeps the soles on the ground',()=>{
  const f=makeFooting(),st={move:0,air:.26}
  f.step(st,1/60);st.air=0;for(let i=0;i<5;i++)f.step(st,1/60)
  const B=rig();B.root.add(B.thL);B.thL.add(B.shLn);B.shLn.add(B.ftL)
  const before=rig();before.root.add(before.thL);before.thL.add(before.shLn);before.shLn.add(before.ftL)
  before.root.updateMatrixWorld(true)
  // Compare the leg alone: remove what is left of the airborne pose.
  for(let i=0;i<20&&f.aloft>.01;i++)f.step(st,1e-9)
  f.pose(B,st,null,false);B.root.updateMatrixWorld(true)
  assert.ok(B.root.position.y<-.01)
  assert.ok(Math.abs(B.ftL.matrixWorld.elements[13]-before.ftL.matrixWorld.elements[13])<.012)
})
test('ground that has no height yet is flat ground: one bad sample never stays in the spring',()=>{
  const f=makeFooting(),st={move:1,footGround:{height:()=>NaN}}
  f.step(st,1/60)
  st.footGround=hill(.35)
  for(let i=0;i<90;i++)f.step(st,1/60)
  assert.ok(Math.abs(st.grade-.35)<.02,String(st.grade))
})
