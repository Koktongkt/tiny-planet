import {cast} from '../../src/characters/villagers/cast.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {travelController} from '../../src/animation/travel.js'
import {planeSupport} from '../../src/physics/support.js'
import {makeWalk,walkProfile} from '../../src/animation/villagerWalk.js'
import {Bone} from 'three'

for(const name of Object.keys(cast))test(name+' walking on grades and settling',()=>{
  const gait=makeWalk({hipY:.135,knY:.082,anY:.034},walkProfile(name,name==='Ren'?.5:1),1)
  const B=Object.fromEntries('root hips thL thR shLn shRn ftL ftR chest head upL upR'.split(' ').map(key=>[key,new Bone()]))
  for(const grade of [-.15,0,.15]){
    const ground=planeSupport(grade)
    const st={t:0,travelLayer:travelController(name,ground)}
    for(const m of [1,.5,.001,0])for(let i=0;i<80;i++){
      gait.sample(st,i*gait.stride/80,m)
      B.upL.rotation.x=.62
      gait.pose(B,st,'L')
      assert.equal(B.upL.rotation.x,.62)
      for(const side of ['L','R']){
        const a=B['th'+side].rotation.x, b=a+B['sh'+side+'n'].rotation.x
        const z=-.053*Math.sin(a)-.048*Math.sin(b)+.003*(Math.cos(a)-Math.cos(b))
        const y=B.root.position.y+.101-.053*Math.cos(a)-.048*Math.cos(b)-.003*(Math.sin(a)-Math.sin(b))
        assert.ok(y>=ground.height(z)-1e-8)
        assert.ok(Math.abs(b+B['ft'+side].rotation.x+Math.atan(grade))<1e-8)
      }
      if(name==='Ume')assert.ok(st.tipY+B.root.position.y>=ground.height(.091-st.tipZ)-1e-8)
    }
  }
})
