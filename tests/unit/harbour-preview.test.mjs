import test from 'node:test'
import assert from 'node:assert/strict'

globalThis.location={search:'?coast=D'}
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
