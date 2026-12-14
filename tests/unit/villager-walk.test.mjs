import assert from 'node:assert/strict'
import test from 'node:test'
import { contact, makeWalk, walkProfile } from '../../src/art/chibi/villagerWalk.js'
import { fits } from '../../studios/bodyProfiles.js'
import { Bone, Vector3 } from 'three'

test('planted feet and cane stay in place through support, clear ground on return',()=>{
  for (const name of Object.keys(fits)) for (const strength of [.5,1]) {
    const p=walkProfile(name,strength)
    for (const support of [p.support,.62]) for (let i=0;i<=500;i++){
      const t=i/500
      const pt=contact({},t,support,p.step,p.lift)
      if(t<=support){
        assert.ok(Math.abs(pt.z+2*p.step*t-support*p.step)<1e-10)
        assert.equal(pt.y,0)
      }else if(t<1) assert.ok(pt.y>0 && pt.y<=p.lift)
    }
  }
})
test('actual two-link ankle positions follow the contact path without stretching',()=>{
  for (const [name,fit] of Object.entries(fits)) {
    const p=walkProfile(name,1)
    const S={hipY:.135,knY:.082,anY:.034}
    const scale=fit.scale*(fit.z??1)
    const gait=makeWalk(S,p,scale)
    const B=Object.fromEntries(['root','hips','thL','thR','shLn','shRn','ftL','ftR','chest','head','upL','upR'].map(n=>[n,new Bone()]))
    B.root.add(B.hips)
    for (const k of ['L','R']){
      B.hips.add(B['th'+k])
      B['th'+k].add(B['sh'+k+'n'])
      B['sh'+k+'n'].add(B['ft'+k])
      B['sh'+k+'n'].position.set(.001,-.053,.003)
      B['ft'+k].position.set(.001,-.048,-.003)
    }
    const st={t:0}
    for(let i=0;i<=400;i++){
      const phase=i/200
      gait.sample(st,phase*gait.stride,1)
      gait.pose(B,st)
      for(const k of ['L','R']){
        const pos=B['ft'+k].getWorldPosition(new Vector3())
        const target=contact({},phase+(k==='L'?0:.5),p.support,p.step*.101,p.lift*.101)
        assert.ok(Math.abs(pos.z-target.z)<1e-8,name)
        assert.ok(Math.abs(pos.y+.101-target.y)<1e-8,name)
      }
    }
    const fixed=st.phase
    gait.sample(st,2*gait.stride,0)
    gait.pose(B,st)
    assert.equal(st.phase,fixed)
    assert.ok(Math.abs(B.root.position.y)<1e-10)
    assert.equal(st.tipY,0)
  }
})
test('cadence is personal and phase depends only on travel',()=>{
  const rate=n=>walkProfile(n,1).pace
  assert.ok(rate('Ume')<rate('Jiro') && rate('Jiro')<rate('Shizuka') && rate('Sota')>rate('Mina'))
  const gait=makeWalk({hipY:.135,knY:.082,anY:.034},walkProfile('Ume',1),1)
  const st={}
  gait.sample(st,.13,1)
  const phase=st.phase
  gait.sample(st,.13,.5)
  assert.equal(st.phase,phase)
})

test('approved world gait stops when blocked and ignores placement jumps', async () => {
  const { approvedWalk } = await import('../../src/art/chibi/villagerWalk.js')
  assert.equal(approvedWalk.Ren, 'A')
  for (const name of Object.keys(fits)) {
    if (name !== 'Ren') assert.equal(approvedWalk[name], 'B')
    const p = walkProfile(name, approvedWalk[name] === 'A' ? .5 : 1)
    const walk = makeWalk({hipY:.135,knY:.082,anY:.034},p,1)
    const st = { move: 0 }
    for (let i=0; i<20; i++) walk.advance(st, walk.speed/20, .05)
    assert.ok(Math.abs(st.phase - Math.PI*(p.pace+.5)) < 1e-10)
    const phase = st.phase
    for (let i=0; i<20; i++) walk.advance(st, 0, .05)
    walk.advance(st, .45, .05)
    assert.equal(phase, st.phase)
    assert.ok(st.move < .001)
    walk.advance(st, walk.speed/20, .05)
    assert.ok(st.phase > phase)
  }
})
