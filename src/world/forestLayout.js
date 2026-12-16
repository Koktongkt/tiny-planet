import { CatmullRomCurve3 } from 'three'
import { R, pathDir } from '../world.js'
import { forestPoint, forestEdge } from './forestGround.js'
import { OLD_WORLD } from './flag.js'
import { TREES_OLD } from './treeFlag.js'

export const woodland = !OLD_WORLD && !TREES_OLD
export const woodAt = (x,y) => forestPoint(x,y,R)
const tau = 2*Math.PI
// A second way around the hill. Leave the uphill road intact for through traffic.
export const turns = [223,268].map(i => i*tau/500)
const walk = new CatmullRomCurve3([
  pathDir(turns[0]), woodAt(-3.8,1.57), woodAt(-3.48,.57), woodAt(-2.78,.16),
  woodAt(-2.12,-.52), woodAt(-1.07,-.87), woodAt(-.2,-1.41),
  woodAt(.87,-1.18), woodAt(1.44,-.42), woodAt(1.34,.48), woodAt(1.76,1.28),
  pathDir(turns[1])
])
const climb = new CatmullRomCurve3([
  walk.getPoint(5/11), woodAt(-.76,-.43), woodAt(-.81,.19), woodAt(-1.18,.88)
])
export const walks = [walk,climb]
const line = walks.flatMap((c,i)=>c.getPoints(i?32:160).map(p=>p.normalize()))
export const nearWalk = (n,d) => woodland && forestEdge(n,R)<1.35 &&
  line.some(p=>p.distanceToSquared(n)<(d/R)**2)

// Irregular stands, with a gap over the approach to the dig and across the hollow.
// Each tuple gives east, north and scale. Preserve the old shared scatter sequence.
const stands = [
  [[-4.47,1.03,1.12],[-4.05,.29,1.25],[-3.32,-.55,.93],[-4.32,-.67,.88]],
  [[-3.21,1.91,1.06],[-2.82,1.02,.87],[-3.81,3.16,1.21],[-2.78,3.87,1.27],[-1.45,3.96,1.11]],
  [[-3.66,-1.63,1.18],[-2.71,-1.55,1.34],[-2.12,-2.49,1.12],[-1.05,-2.92,1.3],[-.25,-2.56,.84]],
  [[.65,-2.37,1.03],[1.54,-1.94,1.28],[2.35,-1.27,1.11],[2.11,-.36,1.29],[3.07,-.6,.92]],
  [[2.44,.62,1.06],[3.17,.32,1.25],[2.68,1.52,.94],[1.06,1.59,1.03],[.61,.61,1.26],[.26,-.38,.87]],
  [[-.42,1.55,1.07],[-.08,2.43,1.19],[.9,3.5,.91],[-.33,3.86,1.24],[2.06,3.11,1.02]]
]
const road = Array.from({length:200},(_,i)=>pathDir((200+i*.5)*tau/500))
export function groveTrees(spots) {
  const trees=[]
  for (const [x,y,s] of stands.flat()) {
    const n=woodAt(x,y)
    if (nearWalk(n,.51) || road.some(p=>n.angleTo(p)*R<.49)) continue
    if (spots.some(p=>n.angleTo(p.n)*R<.41 || (p.stand && n.angleTo(p.stand)*R<.38))) continue
    trees.push({n,s,spin:x*3+y,id:'treeCamphor',role:'forest'})
  }
  return trees
}
