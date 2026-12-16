import { roots } from '../art/trees/elder.js'
import { CatmullRomCurve3, Vector3 } from 'three'
import { R, pathDir, place, zv, ZONES, DIG_SITE_POS } from '../world.js'
import { forestPoint, forestEdge } from './forestGround.js'
import { OLD_WORLD } from './flag.js'
import { TREES_OLD } from './treeFlag.js'

export const woodland = !OLD_WORLD && !TREES_OLD
export const woodAt = (x,y) => forestPoint(x,y,R)
const anchor = place(zv(ZONES.giant))
const onShelf = (x,z) => new Vector3(x,0,z).applyQuaternion(anchor.q).add(anchor.pos).normalize()
// Only the raised shoulders are solid. The last few centimetres blend into the lawn.
export const rootBlocks = roots.map(([bearing,length])=>{
  const d=.57+.18*(length-.64)
  return { n:onShelf(Math.sin(bearing)*d,Math.cos(bearing)*d),r:.124/R,what:'camphorRoot' }
})
// Ground-level paving is walkable. The surviving foundations sit to either
// side, leaving the former gate line open and the saved dig target untouched.
export const digLocal = place(DIG_SITE_POS(1)).pos.sub(anchor.pos).applyQuaternion(anchor.q.clone().invert())
// x, z, width, depth, top, rotation. Aligned to the interrupted foundation.
export const footings = [
  [-.75,.94,.33,.24,.085,-.64],
  [-1.01,.66,.40,.26,.15,-.95],
  [-1.15,.31,.28,.26,.079,-1.37],
  [.70,1.03,.37,.26,.099,.59],
  [.99,.75,.37,.28,.145,.96],
  [1.19,.39,.34,.32,.113,1.31],
  [1.25,-.27,.31,.25,.081,1.78],
  [1.09,-.62,.40,.26,.132,2.04],
  [.82,-.94,.34,.26,.089,2.44],
  [-.66,-1.05,.34,.27,.155,-2.6],
  [-.97,-.73,.35,.25,.086,-2.14]
]
export const foundationBlocks = footings.map(([x,z,w,d])=>({
  n:onShelf(x,z), r:Math.hypot(w,d)*.49/R, what:'keeperFooting'
}))
const tau = 2*Math.PI
// A second way around the hill. Leave the uphill road intact for through traffic.
export const turns = [223,268].map(i => i*tau/500)
const walk = new CatmullRomCurve3([
  pathDir(turns[0]), woodAt(-4.06,1.52), woodAt(-3.97,.37), woodAt(-3.2,-.38),
  woodAt(-2.35,-1.34), woodAt(-1.05,-1.52), woodAt(-.08,-2.13),
  woodAt(1.23,-1.87), woodAt(2.02,-.83), woodAt(1.69,.26), woodAt(1.86,1.24),
  pathDir(turns[1])
])
const climb = new CatmullRomCurve3([
  walk.getPoint(5/11), woodAt(-.55,-.74), woodAt(-.72,.09), woodAt(-1.18,.88)
])
export const walks = [walk,climb]
const line = walks.flatMap((c,i)=>c.getPoints(i?32:160).map(p=>p.normalize()))
export const nearWalk = (n,d) => woodland && forestEdge(n,R)<1.35 &&
  line.some(p=>p.distanceToSquared(n)<(d/R)**2)

// Irregular stands, with a gap over the approach to the dig and across the hollow.
// Each tuple gives east, north and scale. Preserve the old shared scatter sequence.
const stands = [
  [[-5.1,1.13,1.14],[-4.98,-.2,1.31],[-4.22,-1.23,1.08],[-4.83,-1.8,.88]],
  [[-3.82,-2.46,1.25],[-2.74,-2.98,1.14],[-1.61,-3.56,1.23],[-.55,-3.75,.92]],
  [[.58,-3.34,1.3],[1.84,-2.88,.94],[2.78,-2.18,1.26],[3.67,-1.57,1.16]],
  [[-2.68,-.24,1.1],[-1.6,-.68,.94],[.36,-1.19,1.01],[1.18,-.6,1.13]],
  [[-4.47,1.03,1.12],[-4.05,.29,1.25],[-3.32,-.55,.93],[-4.32,-.67,.88]],
  [[-3.21,1.91,1.06],[-2.82,1.02,.87],[-5.16,2.3,.92],[-2.15,4.09,1.02],[-1.45,3.96,1.11]],
  [[-3.66,-1.63,1.18],[-2.71,-1.55,1.34],[-2.12,-2.49,1.12],[-1.05,-2.92,1.3],[-.61,-2.7,.84]],
  [[.65,-2.37,1.03],[1.54,-1.94,1.28],[2.35,-1.27,1.11],[2.11,-.36,1.29],[3.06,-.93,.92]],
  [[2.98,-.04,1.06],[3.51,.7,1.1],[.4,1.53,1.01],[-1.75,.15,.86],[.61,.61,1.26],[.26,-.38,.87]],
  [[.15,1.52,1.07],[-.08,2.43,1.19],[.9,3.5,.91],[-.33,3.86,1.24],[2.06,3.11,1.02]]
]
const road = Array.from({length:200},(_,i)=>pathDir((200+i*.5)*tau/500))
export function groveTrees(spots,houses) {
  const trees=[]
  const shrine=zv(ZONES.giant)
  const playEdge=woodAt(-.21,1.62) // downhill end of the existing shared pace line
  for (const [x,y,s] of stands.flat()) {
    // Recess individual trunks when a forage spot occupies a crown group.
    // Prefer the surveyed point. Never fill a gap by moving into the road,
    // the cottages, the dig approach, or another trunk.
    for (let i=0;i<=24;i++) {
      const d=i === 0 ? 0 : i <= 12 ? .27 : .51
      const a=i*2.4
      const n=woodAt(x+d*Math.cos(a),y+d*Math.sin(a))
      if (houses.some(h=>h.angleTo(n)*R<1) || trees.some(t=>n.angleTo(t.n)*R<.78)) continue
      if (n.angleTo(shrine)*R<2.18 || n.angleTo(playEdge)*R<.44) continue
      if (nearWalk(n,.56) || road.some(p=>n.angleTo(p)*R<.49)) continue
      if (spots.some(p=>n.angleTo(p.n)*R<.41 || (p.stand && n.angleTo(p.stand)*R<.38))) continue
      trees.push({n,s,spin:x*3+y,id:'treeCamphor',role:'forest'})
      break
    }
  }
  return trees
}
