import { portraitScale, thirdBody, thirdCuts, thirdHands } from '../../src/art/chibi/third.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Bone, ShaderMaterial, Vector3 } from 'three'
import { batches, migrationRoster, secondBody, secondCuts, handMask } from '../../src/art/chibi/batches.js'
import { approvedWalk, makeWalk, walkProfile } from '../../src/art/chibi/villagerWalk.js'
import { configureInk } from '../../src/art/chibi/outlineStudy.js'
import { VILLAGERS } from '../../src/villagers.js'

test('three cumulative batches cover the remaining cast once, with the original pilot separate', () => {
  for (const n of [-1, 0, 'no', 4, 1.5]) assert.equal(migrationRoster(n),null)
  for (const n of [1,2,3]) {
    assert.equal(batches[n-1].length,6)
    assert.equal(migrationRoster(String(n)).size,n*6)
  }
  const roster = migrationRoster(null)
  assert.deepEqual(roster,migrationRoster('3'))
  assert.deepEqual(migrationRoster(),roster)
  assert.equal(new Set([...Object.keys(approvedWalk), ...Array.from(roster.values(), r=>r[1])]).size,24)
  const remaining = VILLAGERS.filter(v=>!roster.has(v.name))
  assert.deepEqual(remaining.map(v=>v.name).sort(),['angler','cap boy','old lady','sailor girl','tall teen','yukata lady'])
})
test('profiles advance by travel, leave occupied arms alone and solve both ankles',()=>{
  for(const [,name,height,hands] of batches.flat()){
    const p=walkProfile(name,1)
    const gait=makeWalk({hipY:.147,knY:.085,anY:.034},p,height/.5)
    const bones=Object.fromEntries(['root','hips','thL','thR','shLn','shRn','ftL','ftR','chest','head','upL','upR'].map(k=>[k,new Bone()]))
    const st={t:0,move:1}
    for(let n=0;n<64;n++){
      gait.advance(st,gait.stride/64,1/(32*p.pace))
      for(const side of ['L','R']) bones['up'+side].rotation.x=-1.2
      gait.pose(bones,st,hands)
      for(const side of ['L','R']){
        assert.equal(bones['up'+side].rotation.x===-1.2,hands.includes(side))
        assert.ok(Math.abs(bones['th'+side].rotation.x+bones['sh'+side+'n'].rotation.x+bones['ft'+side].rotation.x)<1e-8)
      }
    }
    assert.ok(Math.abs(st.phase-2.5*Math.PI)<1e-8)
  }
})
test('adaptive hull preserves authored per-vertex and fringe masks',()=>{
  for (const mask of ['aInk','(1.-smoothstep(.021,.034,position.y))']){
    const mat=new ShaderMaterial({vertexShader:'mv.xyz += n*uT*'+mask+'*sil*under;'})
    configureInk(mat,'hair',{value:new Vector3(.25,1,640)})
    assert.ok(mat.vertexShader.includes('n*uT*weight*'+mask+'*sil*under'))
  }
})

test('arm fit keeps grip centres, bespoke hands, lower body and head settings',async ()=>{
  const {fitArms,silhouettes}=await import('../../src/art/chibi/batches.js')
  assert.equal(Object.keys(silhouettes).length,20)
  const base={arm:1.32,armR:[1.14,1.3,1.4],leg:1.1,hand:1.12,foot:1.18,head:1.2,armA:.22,handL:1.14}
  for(const [,name] of batches.flat()){
    const refit=fitArms(name,base)
    for(const key of ['arm','armA','leg','head','foot','handL']) assert.equal(refit[key],base[key])
    assert.ok(Math.abs(refit.hand/base.hand-1)<.0351)
    if(['Ishi','Fuku','Genji','Suzu'].includes(name)) assert.equal(refit,base)
  }
})

test('a hidden bound stays behind the planet for all sampled surface points', async()=>{
  const {behindGlobe}=await import('../../src/world/planetOcclusion.js')
  const axis=new Vector3(0,0,1), core=9.4, v=new Vector3()
  let hidden=0
  for(const distance of [9,11,13,19,32]) for(const radius of [.1,.7,1.8,4]) {
    const eye=axis.clone().multiplyScalar(distance)
    for(let angle=0;angle<Math.PI;angle+=.05){
      const centre=new Vector3(11*Math.sin(angle),0,11*Math.cos(angle))
      if (!behindGlobe(centre,radius,axis,distance,core)) continue
      hidden++
      assert.ok(distance>core)
      for(let i=0;i<60;i++){
        v.setFromSphericalCoords(radius,Math.acos(1-2*i/60),2.4*i).add(centre).sub(eye)
        const t=Math.min(1,Math.max(0,-v.dot(eye)/v.lengthSq()))
        assert.ok(v.multiplyScalar(t).add(eye).length() < core)
      }
    }
  }
  assert.ok(hidden>100)
})

test('first batch keeps the limb lengths, shoe and face proportions through fitting',async()=>{
  const {firstBody}=await import('../../src/art/chibi/batches.js')
  const original=Object.freeze({arm:1.2,leg:1,head:1.32,foot:1.02,armR:[1.1,1.3,1.25]})
  for(const [,name] of batches[0]){
    const b=firstBody(name,original)
    for(const key of ['arm','leg','head','foot'])assert.equal(b[key],original[key])
    for(const k of ['bellyZ','chestW'])assert.ok(Math.abs(b[k]-1)<.03)
    assert.ok(b.handStrict>=1)
    assert.ok([1,2].includes(b.thumbDetail))
  }
})

test('walk releases unoccupied hands and respects carried items through transitions',async()=>{
  const {handMask}=await import('../../src/art/chibi/batches.js')
  const props={},group={getObjectByName:key=>props[key]={visible:false}},st={life:{}}
  const hana=handMask('Hana','LR',false,group,st)
  const yui=handMask('Yui','',false,group,st)
  assert.equal(hana(),'')
  props.hanaBasket.visible=true
  assert.equal(hana(),'L')
  props.hanaHandFlower.visible=true
  assert.equal(hana(),'LR')
  props.hanaBasket.visible=false
  st.life.basketW=.15
  assert.equal(hana(),'LR')
  st.life.basketW=0
  assert.equal(hana(),'R')
  for(const k of ['lesson-seedling','scarecrow-tie']){
    props[k].visible=true
    assert.equal(yui(),'R')
    props[k].visible=false
    assert.equal(yui(),'')
  }
  for(const name of ['Aiko','Kenta']){
    assert.equal(handMask(name,'L',false,group,st)(),'L')
    assert.equal(handMask(name,'L',true,group,st)(),'')
  }
})

test('Yui shares the older-child wrist, palm and thumb fit with Hana',async()=>{
  const {firstBody}=await import('../../src/art/chibi/batches.js')
  const body={armR:[1.06,1.2,1.3],foot:1.15,hand:1.15,girth:1.06}
  const yui=firstBody('Yui',body),hana=firstBody('Hana',body)
  for(const k of ['armR','hand','thumbDetail','handStrict'])assert.deepEqual(yui[k],hana[k])
  assert.notEqual(yui.armR,body.armR)
})

test('second batch uses pilot palms and keeps arm weights off shoes',()=>{
  const original={hand:1,armStrict:true}
  for(const [,name] of batches[1]){
    const fit=secondBody(name,original)
    assert.ok([1,2].includes(fit.thumbDetail))
    assert.equal(fit.armStrict,'surface')
    assert.equal(fit.shoeStrict,true)
    const [bodyY,head]=secondCuts[name]
    if(name==='Suzu'||name==='Genji'){
      assert.ok(head>(name==='Suzu'?1.12:1))
      assert.ok(bodyY<(name==='Suzu'?.96:1))
    }else assert.deepEqual([bodyY,head],[1,1])
  }
  assert.deepEqual(original,{hand:1,armStrict:true})
})
test('work grips release the walking arms when props are put away',()=>{
  const st={}, hoe={visible:false},seed={visible:false}
  const group={getObjectByName:k=>({'farm-hoe':hoe,'farm-seedlings':seed})[k]}
  const mask=name=>handMask(name,'LR',false,group,st)
  const farm=mask('Tetsuo'),mill=mask('Suzu'),fish=mask('Gonta')
  assert.equal(farm(),'')
  hoe.visible=true
  assert.equal(farm(),'R')
  seed.visible=true
  hoe.visible=false
  assert.equal(farm(),'L')
  st.holdBale=true
  assert.equal(farm(),'LR')
  for(const [prop,arms] of [['pin','R'],['small','LR'],['cart','LR'],[null,'']]){
    st.millCarry=prop
    assert.equal(mill(),arms)
  }
  st.gRod={visible:true}
  assert.equal(fish(),'R')
  st.catchProp={visible:true}
  assert.equal(fish(),'LR')
  st.catchProp.visible=st.gRod.visible=false
  assert.equal(fish(),'')
})

test('third fit covers exactly the final batch and preserves the hidden clasp rig',()=>{
  assert.deepEqual(Object.keys(thirdCuts),batches[2].map(row=>row[1]))
  const body=Object.freeze({hand:.002,arm:.02,armA:.4,armR:[1,1,1]})
  for(const [,name] of batches[2]){
    const fit=thirdBody(name,body)
    assert.ok(fit.shoeStrict)
    if(name==='Fuku'){
      assert.equal(fit.hand,body.hand)
      assert.equal(fit.arm,body.arm)
      assert.equal(fit.thumbDetail,undefined)
    }else{
      assert.ok(fit.hand>1 && fit.hand<1.3)
      assert.ok(fit.thumbDetail)
      assert.equal(fit.armStrict,'surface')
    }
  }
})
test('third batch respects prop transitions, the clasp and cane',()=>{
  const st={life:{}}
  const masks=Object.fromEntries(batches[2].map(([,name])=>[name,thirdHands(name,st)]))
  const read=()=>Object.values(masks).map(mask=>mask())
  const empty=['','','','','LR','LR']
  assert.deepEqual(read(),empty)
  Object.assign(st,{act:'sell',tool:'spatula',life:{book:.4,watch:1}})
  assert.deepEqual(read(),['LR','R','R','LR','LR','LR'])
  Object.assign(st,{act:null,tool:null,life:{post:.2,station:true},teaGuest:true})
  assert.deepEqual(read(),['','LR','R','LR','LR','LR'])
  Object.assign(st,{teaGuest:false,life:{carryW:.3}})
  assert.equal(masks.Daikichi(),'R')
  st.life.carryW=0
  assert.deepEqual(read(),empty)
})

test('Batch 3 portrait adjustments stay local to the selected models',()=>{
  const identity=[1,1,1,1,1,1]
  for(const name of Object.keys(thirdCuts)) assert.deepEqual(portraitScale(name,0),identity)
  for(const amount of [.5,1]){
    for(const name of ['Kiko','Daikichi','Tanabe']) assert.deepEqual(portraitScale(name,amount),identity)
    const [w,,d,x,,z]=portraitScale('Fuku',amount)
    assert.ok(w>1 && d>1)
    assert.ok(Math.abs(w*x-(1-.01*amount))<1e-9)
    assert.ok(Math.abs(d*z-(1+.025*amount))<1e-9)
    const ishi=portraitScale('Ishi',amount)
    assert.deepEqual(ishi.slice(0,3),[1,1,1])
    assert.ok(ishi[3]>1 && ishi[4]===1 && ishi[5]>1)
  }
})

test('approved Batch 3 uses Hoshino D, Fuku revised B and Ishi B',()=>{
  assert.equal(portraitScale('Hoshino',1)[3],.955)
  assert.equal(portraitScale('Fuku',1)[0],1.115)
  assert.equal(portraitScale('Ishi',1)[3],1.11)
})
