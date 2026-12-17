import { elderBark } from './elder.js'
// Cottage-style evergreen silhouettes. Positions and radii are in the prop kit's room units.
import * as THREE from 'three'
import { SPHS } from '../vegetation/recipes.js'

const FIR = ['#649777', '#78a783', '#91b992']
const PINE = ['#719b69', '#82ab76', '#97b985']
const CAMPHOR = ['#779e56', '#90b368', '#a4c37f']
const SHRINE = ['#618e53', '#7aa35f', '#99b775']

function puff(k, o, pos, scale, colour) {
  const sphere = o.orbit ? SPHS[3] : SPHS[o.tier + 1]
  k.add(sphere, pos, colour, { scale, leaf: true, hi: 0.25, shade: 0.22 })
}

// Main cushion carries the silhouette from orbit. Overlapping lobes round its edge up close.
function cushion(k, o, [x,y,z], w, h, d, colour) {
  puff(k, o, [x,y,z], [w,h,d], colour)
  if (o.tier === 2) return
  for (const [dx,dy,dz,s] of [[-.55,-.12,.04,.58],[.48,-.09,.16,.59],[-.12,-.12,.51,.58]]) {
    puff(k, o, [x+w*dx,y+h*dy,z+d*dz], [w*s,h*(s+.12),d*s], colour)
  }
}

function branch(k, o, points, radii) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
  const steps = o.orbit ? 2 : [6,4,3][o.tier]
  const sides = o.orbit ? 4 : [8,6,5][o.tier]
  const tube = new THREE.TubeGeometry(curve, steps, 1, sides, false)
  const vertices = tube.attributes.position, v = new THREE.Vector3()
  for (let i=0; i<=steps; i++) {
    const t=i/steps, center=curve.getPointAt(t), f=t*(radii.length-1)
    const j=Math.min(Math.floor(f),radii.length-2), r=THREE.MathUtils.lerp(radii[j],radii[j+1],f-j)
    for (let n=0; n<=sides; n++) {
      const index=i*(sides+1)+n
      v.fromBufferAttribute(vertices,index).sub(center).multiplyScalar(r).add(center)
      vertices.setXYZ(index,v.x,v.y,v.z)
    }
  }
  tube.computeVertexNormals()
  k.add(tube,[0,0,0],'bark',{hi:.07})
  tube.dispose()
}

export function buildFir(k,o) {
  branch(k,o,[[0,0,0],[.012,.85,0]],[.073,.047])
  for (const [y,w,h,x,c] of [[.38,.27,.18,.008,0],[.57,.23,.18,-.016,1],[.75,.153,.173,.013,1],[.90,.084,.144,.003,2]]) {
    // The seven scallops below already define the lower edge.
    if (c===0 || w<.16) puff(k,o,[x,y,0],[w,h,w*.9],FIR[c])
    else cushion(k,o,[x,y,0],w,h,w*.9,FIR[c])
  }
  for (let i=0;i<7;i++) {
    const a=i*2*Math.PI/7+.2
    puff(k,o,[.212*Math.cos(a),.324+.018*Math.sin(3*a),.186*Math.sin(a)],[.118,.103,.112],FIR[i%3===0?1:0])
  }
}

export function buildPine(k,o) {
  branch(k,o,[[-.13,0,0],[-.113,.22,.003],[-.064,.39,.008],[.045,.54,-.004],[.104,.69,-.024],[.16,.94,-.05]],
    [.073,.067,.060,.051,.038,.016])
  const pads=[[-.20,.58,.065,.211,.084],[.36,.735,.025,.248,.095],[.165,.957,-.045,.252,.109]]
  pads.forEach(([x,y,z,w,h],i)=>{
    const root=i===0?[-.064,.39,.008]:[.091,.656,-.019]
    const tip=i===1?.42:x
    branch(k,o,[root,[(root[0]+tip)/2,(root[1]+y)/2-.018,z*.35],[tip,y,z]],[.036,.027,.015])
    cushion(k,o,[x,y,z],w,h,w*.78,PINE[i])
  })
}

function rootedTrunk(k,o,h,r) {
  branch(k,o,[[0,0,0],[-.012,h*.19,.008],[0,h*.44,0],[.045,h*.7,-.03],[-.018,h,-.035]],
    [r,r*.89,r*.78,r*.73,r*.62])
  if (o.tier===2) return
  for(let j=0;j<6;j++) {
    const a=j*Math.PI/3+.42, x=r*Math.sin(a), z=r*Math.cos(a)
    branch(k,o,[[0,h*.27,0],[x*.78,h*.105,z*.78],[x*1.85,.025,z*1.85]],[r*.46,r*.36,r*.10])
  }
}

export function buildCamphor(k,o) {
  // Only the woodland set spreads sideways. Keep the original trunk and roots.
  const h=1.03,w=.64,r=.125, spread=o.grove?1.28:1
  rootedTrunk(k,o,h,r)
  const pads=[[-.59,.15,.02,.52],[.50,.19,.04,.56],[.02,.26,.33,.47],[0,.65,-.11,.66]]
  pads.forEach(([x,y,z,s],i)=>{
    const tip=[x*w*spread,h+y*w,z*w*spread]
    branch(k,o,[[.01,h*.68,-.013],[tip[0]*.49,h*.88,tip[2]*.46],tip],[r*.50,r*.33,r*.12])
    cushion(k,o,tip,w*s*spread,w*s*.77,w*s*.9*spread,CAMPHOR[i===3?2:i%2])
  })
  for(const [x,y,z,r,c] of [[-.38,1.05,.18,.175,0],[-.044,1.06,.30,.19,1],[.32,1.105,.17,.157,0]]) {
    puff(k,o,[x,y,z],[r,r*.89,r*.85],CAMPHOR[c])
  }
}

export function buildShrineTree(k,o) {
  const h=2.18,r=.44,w=1.43
  elderBark(k,o)
  for(const [x,y,z] of [[-1.06,.12,.02],[-.55,.27,-.13],[.68,.31,.01],[-.10,.44,.32],[.27,.84,-.08]]) {
    const tip=[x*w,h+y*w,z*w]
    branch(k,o,[[.01,h*.69,-.013],[tip[0]*.49,h*.86,tip[2]*.46],tip],[r*(x < -1?.74:.50),r*.33,r*.12])
  }
  const layers=[
    [2.48,1.26,1,.86,.43,8,.12],[2.93,.97,.78,.74,.47,7,.57],[3.36,.67,.56,.65,.46,6,.20],
    [3.76,.40,.32,.52,.43,5,.67],[4.08,.17,.14,.37,.36,3,.30],
  ]
  for(const [y,rx,rz,r,h,count,phase] of layers) {
    for(let i=0;i<count;i++) {
      const a=i*2*Math.PI/count+phase, extension=Math.max(0,-Math.cos(a))*.15*(4.3-y)
      puff(k,o,[-.12+(rx+extension)*Math.cos(a),y+.052*Math.sin(2*a+.8),rz*Math.sin(a)],
        [r*(1+.06*Math.cos(a)),h,r*.88],SHRINE[y>3.7?2:y<2.7?0:1])
    }
  }
  puff(k,o,[-.11,4.32,-.03],[.30,.29,.26],SHRINE[2])
}
