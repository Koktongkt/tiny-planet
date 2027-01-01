import test from 'node:test'
import assert from 'node:assert/strict'
import {createSteps} from '../../src/audio/steps.js'

// Use the five-stop live railway, not the legacy standalone alignment.
globalThis.location={search:'?enter&nosave'}
const {outdoorGround}=await import('../../src/audio/ground.js')
const {stations,trailNormal,summit}=await import('../../src/world/keeperTrail.js')
const {beacon}=await import('../../src/world/harbourPlan.js')
const {stationPlatforms}=await import('../../src/world/stationFloor.js')
const {walks}=await import('../../src/world/forestLayout.js')
const {northWalks}=await import('../../src/world/northWood.js')
const {HUT_TRAIL}=await import('../../src/world/millLayout.js')
const {pathDir}=await import('../../src/world.js')

test('carved steps, shrine, lighthouse granite and every station board match the visible surface',()=>{
  for(const {x,z} of stations)assert.equal(outdoorGround(trailNormal(x,z)),'stone')
  for(const n of [summit,beacon.n])assert.equal(outdoorGround(n),'stone')
  for(const stop of stationPlatforms())for(const b of stop.boards)assert.equal(outdoorGround(b.n),'wood')
})
test('packed earth covers the main and woodland trails except crossings',()=>{
  let dirt=0
  for(let i=0;i<360;i++){
    const surface=outdoorGround(pathDir(i*Math.PI/180))
    if(surface==='dirt')dirt++
    else assert.ok(['bridge','wood','gravel','stone','sand'].includes(surface))
  }
  assert.ok(dirt>320)
  for(const curve of [...walks,...northWalks]){
    for(const n of curve.getPoints(40))assert.equal(outdoorGround(n.normalize()),'dirt')
  }
  assert.equal(outdoorGround(HUT_TRAIL[50]),'dirt')
})

test('earth steps use one rotating, disposable slice per contact from the existing decode',async t=>{
  const saved=globalThis.fetch
  t.after(()=>{globalThis.fetch=saved})
  let fetches=0
  globalThis.fetch=async()=>{fetches++;return {ok:true,arrayBuffer:async()=>null}}
  const data=new Float32Array(9000)
  for(let i=0;i<18;i++)data[i*500]=.5
  const hits=[]
  const ctx={
    currentTime:1,
    decodeAudioData:async()=>({sampleRate:1000,getChannelData:()=>data}),
    createBuffer(_,size){const x=new Float32Array(size);return {getChannelData:()=>x}},
    createGain:()=>({gain:{},connect(){},disconnect(){}}),
    createBufferSource:()=>({playbackRate:{},connect(){},disconnect(){},start(at){hits.push({at,buffer:this.buffer})},stop(){this.onended()}})
  }
  const boots=createSteps(ctx,{})
  await boots.load
  for(let i=0;i<3;i++)assert.ok(boots.play('dirt',{at:2+i}))
  assert.equal(fetches,1)
  assert.deepEqual(hits.map(h=>h.at),[2,3,4])
  assert.notEqual(hits[0].buffer,hits[1].buffer)
  assert.ok(hits[0].buffer.getChannelData(0)[0]>0)
  boots.dispose()
  assert.equal(boots.play('dirt'),false)
})

test('open roofs follow the market counters, harbour stalls and five live platform shelters',async()=>{
  const {coverAt}=await import('../../src/audio/shelter.js')
  const {SLOTS,SQUARE_C}=await import('../../src/world/square.js')
  const {stalls}=await import('../../src/world/harbourPlan.js')
  const {halts}=await import('../../src/world/railReview.js')
  const {railPoint,railBehind,padOffset}=await import('../../src/world/railway.js')
  assert.equal(coverAt(SQUARE_C),0)
  assert.equal(coverAt(SLOTS.kiko.n),1)
  for(const s of stalls)assert.equal(coverAt(s.n),1)
  for(const {lon,side,access} of halts){
    const l=railBehind(lon,-side*(access===0?-.31:.162))
    assert.equal(coverAt(railPoint(l,side*padOffset)),1)
  }
})
