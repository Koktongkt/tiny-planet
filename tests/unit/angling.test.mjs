// The fish in the water and on the line: every species, and what one cast owns and releases.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {FISH_IDS,FISH} from '../../src/systems/fish.js'
import {handSession,handStep,handDt,autoHands} from '../../src/systems/handline.js'
import {buildFishGeometry} from '../../src/art/fish/geometry.js'
import {makeWaterView} from '../../src/art/fish/waterView.js'
import {makeFishingCamera} from '../../src/world/fishingCamera.js'

test('every species swims, splashes and hangs from the line, and the cast releases only its own meshes',()=>{
  for(const id of FISH_IDS){
    const water=new Group(),float=new Group(),size=FISH[id].size[1],view=makeWaterView(id,size),s=handSession(id,3,size),shown=new Set()
    water.add(float)
    const shared=buildFishGeometry(id,'fine'),keep=()=>assert.fail('borrowed geometry released')
    shared.addEventListener('dispose',keep)
    for(let t=0;t<90&&!(s.state==='caught'&&s.t>1);t+=1/30){
      handStep(s,1/30,autoHands(s,1/30))
      view.draw(float,s,0,1/30)
      float.traverse(o=>{if(o.isMesh&&o.visible&&o.parent.visible)shown.add(s.state)})
      for(const o of float.children)assert.ok([...o.position].every(Number.isFinite))
    }
    assert.equal(s.state,'caught',id)
    for(const state of ['wait','reel','caught'])assert.ok(shown.has(state),id+' '+state)
    assert.ok(water.children.length>1,'splashes lie on the water, not on the float')
    view.dispose()
    assert.equal(float.children.length,0);assert.equal(water.children.length,1)
    shared.removeEventListener('dispose',keep)
  }
})
test('a stalled frame still finishes the wait, but never skips what she must answer',()=>{
  assert.equal(handDt('wait',5),2);assert.equal(handDt('bite',1),.1);assert.equal(handDt('reel',1),.05);assert.equal(handDt('cast',-1),0)
})
test('Quiet hooks on its own and never snaps; longer windows are opt-in',()=>{
  const quiet=Object.assign(handSession('koi',1),{state:'bite',quiet:true})
  handStep(quiet,.6,{turn:0,pull:0,lean:0});assert.equal(quiet.state,'reel')
  for(let i=0;i<300;i++)handStep(quiet,1/60,{turn:.04,pull:0,lean:0})
  assert.notEqual(quiet.state,'slipped');assert.ok(quiet.tension<=.8)
  for(const gentle of [true,false]){
    const s=Object.assign(handSession('koi',1),{state:'bite',gentle})
    handStep(s,2,{turn:0,pull:0,lean:0});assert.equal(s.state,gentle?'bite':'slipped')
  }
})
test('the fishing camera keeps her and the float in frame, upright and in portrait',()=>{
  const scene=new Group(),world=new Group();scene.add(world)
  const P={wPos:new Vector3(0,10.6,0),wUp:new Vector3(0,1,0),wFwd:new Vector3(0,0,1)}
  for(const aspect of [.55,1,2]){
    const camera=new PerspectiveCamera(42,aspect,.1,100),view=makeFishingCamera({P,world,walls:[]})
    const n=new Vector3(0,10.6,.9).normalize(),cast={target:{n,surface:10.6}}
    for(let i=0;i<200;i++)view.step(camera,cast,1/30)
    assert.ok(view.rating.done)
    camera.position.copy(view.goal);camera.lookAt(view.mid);camera.updateMatrixWorld();camera.updateProjectionMatrix()
    for(const p of [P.wPos.clone(),P.wPos.clone().setY(11.02),n.clone().multiplyScalar(10.6)]){
      p.project(camera);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,aspect+' '+p.toArray())
    }
  }
})
