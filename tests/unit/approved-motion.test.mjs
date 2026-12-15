import {createHash} from 'node:crypto'
import {Bone} from 'three'
import {idleLayer} from '../../src/animation/idle.js'
import {secondaryMotion} from '../../src/animation/secondary.js'
import {travelController} from '../../src/animation/travel.js'
import {planeSupport} from '../../src/physics/support.js'
import {makeWalk,walkProfile} from '../../src/animation/villagerWalk.js'
import {installWork} from '../../src/animation/work.js'

// Sample six seconds from the reviewed tree. Round away platform trig noise.
function fingerprint(name){
  const idle=idleLayer(name), spring=secondaryMotion(name)
  const gait=makeWalk({hipY:.135,knY:.082,anY:.034},walkProfile(name,1),1)
  const st={contextual:true,travelLayer:travelController(name,planeSupport(.15))}
  installWork(st,name,false)
  const hash=createHash('sha256')
  for(let i=0;i<180;i++){
    const t=i/30
    const B=Object.fromEntries('root hips thL thR shLn shRn ftL ftR chest head upL upR'.split(' ').map(key=>[key,new Bone()]))
    Object.assign(st,{t,turn:Math.sin(t),brake:i===60?1:0})
    gait.sample(st,t*gait.stride,Math.max(0,1-t/3))
    gait.pose(B,st,'L')
    idle(B,{idleTime:t,move:0})
    const values=[...Object.values(B).flatMap(b=>[...b.position,...b.quaternion]),
      ...Object.values(spring(1/30,Math.cos(4*t),st.brake,st.turn,.25,i===110?1:0)),
      ...['plant','hoe','teaPour'].map(a=>st.sampleWork?.(a,t)??t)]
    hash.update(JSON.stringify(values.map(x=>Math.round(x*1e6))))
  }
  return hash.digest('hex')
}
import test from 'node:test'
import assert from 'node:assert/strict'
import {cast} from '../../src/characters/villagers/cast.js'
const approved={
  Ren: 'a65a38b9e50b3a50203330ff2dd7472133a8d261406d8e8d6afda7e02a8be116',
  Momo: 'afe7279a366deaedf20663bc7d3ec67c9e292b767d425eefdedb416e6afb8780',
  Shizuka: '4a6b0823853d5bd2ed2599a0bdc353a89ceae72d455624d4682e80e90218bb71',
  Ume: '810a300a463b1f7fb1626735fb71ae71d42a1948d6a879a044358ee92464bda8',
  Tetsuo: '91a805b6db4d8aedd270dd96257d3d07521c843b1ce3cfb701c8c4ca79a0dd53',
  Sachi: 'ea9b6dff839077492c231c694798cb5070a5456b481420c775a6f9be4dc14240',
}
test('preserve six reviewed motion profiles from 643b7a3',()=>{
  assert.equal(Object.keys(approved).length,6)
  for(const [name,expected] of Object.entries(approved)){
    assert.equal(fingerprint(name),expected,name)
    assert.equal(cast[name].strength,['Momo','Sachi'].includes(name)?1:.75)
  }
})
