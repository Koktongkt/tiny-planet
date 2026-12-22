import test from 'node:test'
import assert from 'node:assert/strict'

const {height,R,dir,SEA_W}=await import('../../src/world.js')
const {east,west,harbourPath,keeperPath,coastPosts,coastGarden,skerries,coastTrees,beacon,cottages,stalls,boats,overlook,harbourLift}=await import('../../src/world/harbourPlan.js')
const {addBlockers,depth,BLOCKERS}=await import('../../src/world/blockers.js')
const {entersWater}=await import('../../src/world/playerWater.js')
const {takeMarketSeat,leaveMarketSeat}=await import('../../src/world/marketSeat.js')

addBlockers('harbourFixture',[...coastGarden,...coastPosts,...skerries,...coastTrees.map(({n})=>({n,r:.14/R})),...cottages,...stalls,{n:beacon.n,r:.402/R}])
function walk(path,pad){
  for(let i=1;i<path.length;i++){
    const start=path[i-1],end=path[i], count=Math.ceil(start.angleTo(end)*R/.013)
    let prev=start
    for(let j=1;j<=count;j++){
      const n=start.clone().lerp(end,j/count).normalize()
      for(const b of BLOCKERS)assert.ok(depth(b,n,pad)<=0,`${b.id} overlaps leg ${i}`)
      assert.equal(entersWater(prev,n),false)
      assert.ok(Math.abs(height(n)+harbourLift(n)-height(prev)-harbourLift(prev))<.06)
      prev=n
    }
  }
}
test('the two shore entrances, bridge and keeper paths stay open',()=>{
  assert.equal(boats.length,2)
  walk(harbourPath,.02)
  walk([...harbourPath].reverse(),.02)
  keeperPath.forEach(path=>walk(path,.045))
  walk([west.at(.32),keeperPath[0][0]],.02)
  walk([east.at(-.81,-.24),east.at(.54,.17)],.02)
})
test('the keeper shore eases west without a notch',()=>{
  let prev=-.8
  for(let i=0;i<=36;i++){
    const lon=.84+i*.01
    let lat=-1
    while(lat<-.7 && height(dir(lat,lon))<SEA_W)lat+=.001
    assert.ok(lat<prev+.002 && lat>prev-.009)
    prev=lat
  }
  assert.ok(prev<-.925)
})
test('the bench faces the sea and returns the player to the path',()=>{
  const n=keeperPath[1].at(-1),fwd=overlook.fwd.clone()
  assert.ok(n.angleTo(overlook.n)*R<.34)
  assert.ok(fwd.y<0)
  const p={n:n.clone(),fwd:fwd.clone(),face:fwd.clone()}
  takeMarketSeat(p,{...overlook,bench:overlook.n})
  assert.ok(p.n.equals(overlook.n))
  leaveMarketSeat(p)
  assert.ok(p.n.equals(n))
})

test('market bench is on dry land and reachable from the side of the fish counter',async()=>{
  const {marketBench}=await import('../../src/world/harbourPlan.js')
  const entry=marketBench.n.clone().addScaledVector(marketBench.fwd,.225/R).normalize()
  assert.ok(height(marketBench.n)>SEA_W && marketBench.fwd.y<0)
  walk([east.at(.135,1.7),dir(-.85,2.119),dir(-.909,2.118),entry],.025)
  const p={n:entry.clone(),fwd:entry.clone(),face:entry.clone()}
  takeMarketSeat(p,{...marketBench,bench:marketBench.n})
  assert.ok(p.n.equals(marketBench.n))
  leaveMarketSeat(p)
  assert.ok(p.n.equals(entry))
})
test('the harbour keeps both lawns open and omits static sea beads',async()=>{
  const {buildShoreKit}=await import('../../src/world/shoreKit.js')
  assert.equal('beads' in buildShoreKit(),false)
  assert.equal(coastGarden.filter(o=>o.id==='market-bench').length,2)
  assert.ok(coastGarden.every(o=>!['rocks','fence','market-lantern-string','stepStone'].includes(o.id)))
  assert.ok(skerries.every(o=>height(o.n)<SEA_W))
})

test('the market boards cover the corner and stay walkable past the gear',async()=>{
  const {deckLevel,marketBench}=await import('../../src/world/harbourPlan.js')
  for(const x of [-.35,.5,1.3])assert.ok(deckLevel(east.at(1.74,x))>0)
  assert.equal(deckLevel(east.at(1.88,.5)),null)
  walk([east.at(.43,0),east.at(1.68,0),east.at(1.68,1.3)],.04)
  for(const id of ['quay-baskets','market-rinse','market-mooring']){
    assert.equal(coastGarden.filter(o=>o.id===id&&deckLevel(o.n)!==null).length,1)
  }
  assert.ok(coastGarden.some(o=>o.id==='market-streetlamp'&&o.n.angleTo(marketBench.n)*R<.6))
})
test('the cottage shore joins the eastern bank gradually',()=>{
  let prev=-.951
  for(let i=0;i<=39;i++){
    let lat=-1
    while(lat<-.7&&height(dir(lat,2.10+i*.01))<SEA_W)lat+=.001
    assert.ok(lat>=prev-.002&&lat<prev+.009)
    prev=lat
  }
  assert.ok(prev>-.84)
})

test('saved day phase blends B at low tide into C at high tide twice a day',async()=>{
  const {sprayStrength}=await import('../../src/world/harbourTide.js')
  for(const phase of [-Math.PI,0,Math.PI,2*Math.PI]){
    assert.equal(sprayStrength(phase),3)
    assert.equal(sprayStrength(phase+Math.PI/2),2)
    assert.ok(Math.abs(sprayStrength(phase+Math.PI/4)-2.5)<1e-8)
  }
})
test('coastal spray tracks both banks, stays off the quays and fits the instance pool',async()=>{
  const {shoreBreaks,lanes,duration}=await import('../../src/world/harbourTide.js')
  const {deckLevel}=await import('../../src/world/harbourPlan.js')
  const sites=shoreBreaks()
  for(const lon of [1.086,2.273])assert.ok(sites.some(p=>p.n.angleTo(dir(-.9,lon))*R<.3))
  for(const {n,south} of sites){
    assert.equal(deckLevel(n,-.35),null)
    assert.ok(Math.abs(height(n)-SEA_W)<.006)
    assert.ok(height(n.clone().addScaledVector(south,.08/R).normalize())<SEA_W)
  }
  for(let i=0;i<6000;i++)assert.ok(sites.filter(b=>(i*.05+b.offset)%b.period<duration).length<=lanes)
})

test('the shallow bridge bend leaves the full walkway clear of landing posts',async()=>{
  const {crossing,half,deckLevel}=await import('../../src/world/harbourPlan.js')
  const normal=crossing[0].n.clone().cross(crossing.at(-1).n).normalize()
  for(const {n,side} of crossing){
    assert.ok(Math.abs(normal.dot(n))*R<.21)
    for(const post of coastPosts)assert.ok(n.angleTo(post.n)>post.r+half/R)
    for(const x of [-.14,0,.14]){
      assert.notEqual(deckLevel(n.clone().addScaledVector(side,x/R).normalize()),null)
    }
  }
})
test('each bench follows its own shore with a dry strip in front',async()=>{
  const {coastBenches}=await import('../../src/world/harbourPlan.js')
  const {shoreDist}=await import('../../src/world/shore.js')
  for(const {n,fwd,hw} of coastBenches){
    const side=n.clone().cross(fwd)
    const margins=[-hw,0,hw].map(x=>shoreDist(n.clone().addScaledVector(side,x/R).normalize()))
    assert.ok(Math.min(...margins)>.45)
    assert.ok(Math.max(...margins)-Math.min(...margins)<.025)
    const front=shoreDist(n.clone().addScaledVector(fwd,.25/R).normalize())
    assert.ok(front>.18&&front<.30)
  }
})

test('both skiffs have room beyond the footbridge and stay clear of the pier',async()=>{
  const {crossing,half}=await import('../../src/world/harbourPlan.js')
  // Allow for the flared gunwales, end caps and a little roll.
  for(const {n,fwd} of boats){
    const side=n.clone().cross(fwd).normalize()
    for(const z of [-.42,0,.42])for(const x of [-.22,0,.22]){
      const hull=n.clone().multiplyScalar(R+SEA_W-.05).addScaledVector(side,x).addScaledVector(fwd,z).normalize()
      assert.ok(crossing.every(p=>p.n.angleTo(hull)*R>half+.12))
      assert.ok(hull.dot(east.side)*R/hull.dot(east.n)<east.minX-.08)
      assert.ok(height(hull)<SEA_W)
    }
  }
  assert.ok(boats[0].n.angleTo(boats[1].n)*R>1.08)
})

test('the entire coastal train loop retreats inland, stays dry and keeps carriage spacing',async()=>{
  const {railDir,railLat,railBehind,railPoint,railHeight,TRESTLE,onTrestle}=await import('../../src/world/railway.js')
  const {waterAt,seaDepth}=await import('../../src/world.js')
  const ease=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
  assert.equal(TRESTLE.runs.length,1)
  for(let i=0;i<6000;i++){
    const lon=i*Math.PI/3000
    const before=-.62+.10*(ease(1.34,1.48,lon)-ease(1.70,1.98,lon))
    assert.ok(railLat(lon)>before)
    const gap=railDir(lon).angleTo(railDir(railBehind(lon,.44)))*R
    assert.ok(gap>.42&&gap<.4401)
    if(onTrestle(lon)){
      const clearance=railHeight(lon)-height(railDir(lon))
      const [start,end]=TRESTLE.runs[0]
      assert.ok(clearance>(lon>start&&lon<end ? .12 : -.02))
    }else for(const offset of [-.2,0,.2]){
      const n=railPoint(lon,offset)
      assert.ok(!waterAt(n)&&!seaDepth(n))
    }
  }
})
test('both platforms stay level and clear of the loop path and river',async()=>{
  const {railLat,onTrestle}=await import('../../src/world/railway.js')
  const {TRAIN_STOP_LONS}=await import('../../src/world/regions.js')
  const {distToCurve,pathDir,waterAt,onBridge}=await import('../../src/world.js')
  const {riverNear}=await import('../../src/world/river.js')
  for(const lon of Object.values(TRAIN_STOP_LONS)){
    const center=dir(railLat(lon)+.3/R,lon),river=riverNear(center)
    assert.ok(distToCurve(center,pathDir,1200)*R>.4)
    assert.ok(river.d-river.half>.5)
    for(const x of [-.65,0,.65]){
      const l=lon+x/(R*Math.cos(railLat(lon)))
      assert.equal(railLat(l),railLat(lon))
      assert.ok(!onTrestle(l))
      for(const z of [0,.13,.30,.47]){
        const n=dir(railLat(l)+z/R,l)
        assert.ok(!waterAt(n)&&!onBridge(n))
      }
    }
  }
})
test('new work yards are dry and clear of the railway, the cottages and trees',async()=>{
  const {railOff}=await import('../../src/world/railway.js')
  for(const yard of coastGarden.filter(o=>o.id.startsWith('harbour-'))){
    const side=yard.n.clone().cross(yard.fwd)
    for(const x of [-yard.hw,0,yard.hw])for(const z of [-yard.hd,0,yard.hd]){
      const n=yard.n.clone().multiplyScalar(R).addScaledVector(side,x).addScaledVector(yard.fwd,z).normalize()
      assert.ok(railOff(n)*R<-.31&&height(n)>SEA_W, yard.id)
      for(const b of BLOCKERS)if(b.n!==yard.n)assert.ok(depth(b,n,.035)<=0,b.id+' overlaps '+yard.id)
    }
  }
})
test('one rack per bank with a clear working strip in front of the market net',()=>{
  const racks=coastGarden.filter(o=>o.id==='harbour-drying-rack')
  assert.equal(racks.length,2)
  assert.equal(racks.filter(o=>o.n.angleTo(west.n)<o.n.angleTo(east.n)).length,1)
  const rack=racks.find(o=>o.n.angleTo(east.n)<o.n.angleTo(west.n))
  const side=rack.n.clone().cross(rack.fwd)
  const spot=x=>rack.n.clone().multiplyScalar(R).addScaledVector(rack.fwd,.4).addScaledVector(side,x).normalize()
  walk([spot(-rack.hw),spot(rack.hw)],.12)
})
test('the lawn beyond the market bridge landing stays open beside the net in both directions',()=>{
  const route=[east.at(-1.41,.09),east.at(-1.55,.11),dir(-.639,1.908),dir(-.604,1.908)]
  walk(route,.12)
  walk(route.reverse(),.12)
})
test('the plank apron slopes continuously from the bridge landing to the net lawn',()=>{
  for(const x of [.09,.54,.85]){
    const path=[east.at(-1.175,x),east.at(-1.53,x)]
    walk(path,.04)
    walk(path.reverse(),.04)
    let h=east.level
    for(let i=0;i<=32;i++){
      const n=east.at(east.start-.27*i/32,x)
      const next=height(n)+harbourLift(n)
      assert.ok(Math.abs(next-h)<.012)
      h=next
    }
  }
})

const {walks,wearDistance,verge}=await import('../../src/world/coastWalk.js')
const {railOff}=await import('../../src/world/railway.js')
for(const [i,row] of walks.entries())test('worn harbour path '+i+' stays walkable',()=>{
  walk(row,.025)
  for(const n of row) assert.ok(wearDistance(n)<.001)
})
test('railway planting leaves sleepers, water and routes clear',()=>{
  for(const {n,id,s} of verge){
    const radius=(id==='sprout'?.04:.15)*s
    assert.ok(Math.abs(railOff(n))*R>.16+radius)
    assert.ok(height(n)>SEA_W+.05)
    assert.ok(wearDistance(n)>.23+radius)
  }
})
test('the stream and inlet share an estuary shader without changing the museum lake',async()=>{
  const {shoreWater}=await import('../../src/world/waterLook.js')
  const {ZONES,zv}=await import('../../src/world.js')
  const water=[{flow:true},{centre:zv(ZONES.harbour)},{centre:zv(ZONES.lake)}].map(shoreWater)
  assert.equal(water[0].uniforms.uSwell.value,water[1].uniforms.uSwell.value)
  assert.equal(water[2].uniforms.uSwell,undefined)
  for(const [i,m] of water.entries()){
    assert.equal(m.vertexShader.includes('vEstuary=position'),i<2)
    assert.equal(m.fragmentShader.includes('c=mix(c,currentWater,mixZone)'),i<2)
    m.dispose()
  }
})

test('the west drying rack has a dry working strip along its full face',()=>{
  const rack=coastGarden.find(o=>o.id==='harbour-drying-rack' && o.n.angleTo(west.n)<o.n.angleTo(east.n))
  const side=rack.n.clone().cross(rack.fwd)
  const at=x=>rack.n.clone().multiplyScalar(R).addScaledVector(rack.fwd,.44).addScaledVector(side,x).normalize()
  walk([at(-rack.hw),at(rack.hw)],.12)
  walk([at(rack.hw),at(-rack.hw)],.12)
})
