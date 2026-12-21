import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ShaderMaterial} from 'three'
import {newExpression,express,movingSurface,earMotion,tailMotion} from '../../src/pets/pipExpression.js'
import {newRestPose,stepRest} from '../../src/pets/pipRest.js'
import {animalVertex} from '../../src/animals/ink.js'

function fixture() {
  const p={headYaw:0,earBack:0,stretch:0,pant:0,tailWag:.35,tailSpeed:4,mouth:0,tongue:0}
  const goal={...p,eyes:1,lie:1}
  const st={goal,p,blink:1,twL:0,twR:0,t:0}
  const r=newRestPose(),e=newExpression()
  function run(seconds,hz=60){
    for(let i=0;i<Math.round(seconds*hz);i++){
      st.t+=1/hz
      stepRest(r,goal,0,1/hz)
      express(e,st,r,1/hz)
    }
  }
  return {st,r,e,run}
}

test('a blink, a yawn and panting never trigger a nap or dream',()=>{
  const {st,r,e,run}=fixture()
  st.blink=.07
  run(1)
  assert.equal(e.face.value.x,0)
  assert.equal(r.sleep,0)
  st.blink=3
  st.goal.eyes=.2
  st.goal.mouth=st.p.mouth=.8
  run(1)
  assert.ok(e.face.value.y>.98)
  assert.equal(r.age,0)
  st.goal.mouth=st.p.mouth=0
  st.goal.pant=1
  run(6)
  assert.equal(r.dream,0)
  assert.equal(r.chin,0)
})

test('eye closure leads the chin drop, then wake leads the rise at 20–120 Hz',()=>{
  for(const hz of [20,30,60,120]){
    const {st,r,e,run}=fixture()
    run(1,hz)
    st.goal.eyes=0
    run(.6,hz)
    assert.ok(e.eyes>.1 && e.eyes<.6)
    run(.5,hz)
    assert.ok(e.eyes<.02 && r.chin<1)
    run(4.2,hz)
    assert.ok(r.dream>.9 && e.left.x>e.right.x)
    assert.ok(Math.abs(e.tip.x-e.wag.x)>.01)
    st.goal.eyes=1
    run(.15,hz)
    assert.ok(e.eyes>.9 && e.wake>0 && r.fold===1)
    run(.8,hz)
    assert.equal(e.wake,0)
    assert.equal(r.chin,0)
  }
})

test('left and right ears are independent, with separate state for each Pip',()=>{
  const a=fixture(),b=fixture()
  a.st.twL=1
  a.run(.2)
  assert.ok(a.e.ears.value.x>.18)
  assert.equal(a.e.ears.value.y,0)
  assert.equal(b.e.ears.value.x,0)
  assert.notEqual(a.e.tail,b.e.tail)
  assert.notEqual(a.e.face,b.e.face)
})

test('ink and coat use the same bend and retain their source callbacks',()=>{
  const {e}=fixture()
  for(const [control,fn] of [[e.ears,earMotion],[e.tail,tailMotion]]){
    const source=new ShaderMaterial({vertexShader:animalVertex})
    source.onBeforeRender=()=>{}
    const outline=movingSurface(source,control,fn,true)
    const coat=movingSurface(new ShaderMaterial({vertexShader:'vO = position;'}),control,fn)
    assert.equal(outline.uniforms.uPip,coat.uniforms.uPip)
    assert.equal(outline.onBeforeRender,source.onBeforeRender)
    assert.equal(source.uniforms.uPip,undefined)
    assert.equal(source.vertexShader,animalVertex)
    assert.ok(outline.vertexShader.includes(fn) && coat.vertexShader.includes(fn))
  }
})
