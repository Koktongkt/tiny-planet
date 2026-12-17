// Remnants in the giant camphor's level frame. Stone and moss are
// baked once for the grove, including the same fractured column as the Peak.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { stoneGeometry, column, plinth } from './keeperStone.js'
import { footings, courses, woodAt } from './forestLayout.js'
import { R, height, zv, ZONES } from '../world.js'
import { mulberry32 } from './scatter.js'

const paving=[
  [.055,1.66,.34,.19,.017,-.14],[-.036,1.44,.41,.193,.021,.085],
  [.02,1.21,.38,.20,.018,.04],[-.012,.975,.34,.185,.021,-.11],
  [-.342,1.135,.255,.21,.015,-.25],[.36,1.17,.235,.18,.021,.36],
  [-.57,.70,.38,.24,.032,-.72],[.615,.66,.42,.205,.033,.70],
  [-.985,-.035,.30,.40,.027,-.24],[1.02,.065,.32,.45,.025,.17],
  [.43,-1.072,.32,.25,.028,-.32],[-.55,-.79,.26,.23,.03,.29],
  [-.80,-.51,.34,.22,.033,-.7],[.76,-.56,.30,.26,.026,.91]
]
const limestone=['#c1b8a0','#ccc4ab','#bbb49f','#d0c8b3']
const moss=['#839553','#92a85e','#708e4c']

function stoneBuilder(){
  const rnd=mulberry32(1684)
  // Short bevels and uneven clipped corners keep the old blocks recognisable
  // where the roots have pressed the stones down to lawn level.
  function slab(tri,[x,z,w,d,h,yaw],i,base=-.055){
    const a=w/2,b=d/2,c=Math.cos(yaw),s=Math.sin(yaw)
    const point=(u,y,v)=>[x+c*u+s*v,y,z+c*v-s*u]
    const edge=[[-.66,-1],[.7,-1],[1,-.6],[1,.68],[.64,1],[-.75,1],[-1,.61],[-1,-.68]]
      .map(([u,v])=>[u*a*(.91+.09*rnd()),v*b*(.9+.1*rnd())])
    const ring=(k,y)=>edge.map(([u,v])=>point(u*k,y,v*k))
    const levels=[ring(.98,base),ring(1,h-.018),ring(.90,h)]
    for(let j=0;j<8;j++){
      const t=(j+1)%8
      for(let f=0;f<2;f++){
        const lo=levels[f],hi=levels[f+1],col=f?'#b2aa94':'#968e79'
        tri(lo[j],hi[j],hi[t],col);tri(lo[j],hi[t],lo[t],col)
      }
      tri([x,h,z],levels[2][t],levels[2][j],limestone[i%4])
    }
  }
  // Low organic patches against the damp edges, with some bare paving.
  function patch(tri,x,z,y,w,d,col,spin=0,rise=.006){
    const c=Math.cos(spin),s=Math.sin(spin),rim=[]
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,k=.82+.18*rnd(),u=w*k,v=d*k*Math.sin(a)
      const dx=u*Math.cos(a)
      rim.push([x+dx*c+v*s,y,z+v*c-dx*s])
    }
    for(let j=0;j<12;j++)tri([x,y+rise,z],rim[(j+1)%12],rim[j],col)
  }
  return {rnd,slab,patch}
}

export function forestRuins(){
  const {rnd,slab,patch}=stoneBuilder()
  const blocks=stoneGeometry(tri=>[...footings,...paving].forEach((v,i)=>slab(tri,v,i)))
  const [cx,cz,,,top,angle]=footings[5]
  const fragment=[plinth(),column(false)].map(g=>g.scale(.93,1,.91).rotateY(angle).translate(cx,top-.012,cz))
  const masonry=mergeGeometries([blocks,...fragment])
  for(const g of [blocks,...fragment])g.dispose()
  const details=stoneGeometry(tri=>{
    ;[...footings,...paving].forEach(([x,z,w,d,h,a],i)=>{
      if(i===5 || (i>=footings.length && i%3===0))return
      const side=i%2?1:-1
      for(let j=0;j<4;j++){
        const u=w*(j*.132-.23),v=side*d*(.25+.066*rnd())
        patch(tri,x+u*Math.cos(a)+v*Math.sin(a),z+v*Math.cos(a)-u*Math.sin(a),
          h+.001+j*.0005,w*(.12+rnd()*.11),d*(.08+rnd()*.1),moss[(i+j)%3],a)
      }
      if(h>.06)patch(tri,x+.056,z+.064,.003,w*.58,d*.56,moss[i%3],a)
    })
    // Worn spiral on opposite sides of the trunk.
    for(const i of [1,9]){
      const [x,z,,,h]=footings[i]
      let prev
      for(let j=0;j<=52;j++){
        const t=j/52,a=t*11.9,r=.006+.075*t
        const pair=[r-.005,r+.005].map(k=>[x+k*Math.cos(a),h+.004,z+k*Math.sin(a)])
        if(prev){tri(prev[0],pair[0],pair[1],'#756951');tri(prev[0],pair[1],prev[1],'#756951')}
        prev=pair
      }
    }
  })
  return {masonry,details}
}

// Project each corner onto the hill, so the short walls follow its slope.
export function settlementStones(){
  const {rnd,slab,patch}=stoneBuilder()
  const east=new THREE.Vector3(0,1,0).cross(zv(ZONES.forest)).normalize()
  return stoneGeometry(tri=>courses.forEach(([x,y,w,d,h,a],i)=>{
    const n=woodAt(x,y),u=east.clone().projectOnPlane(n).normalize(),v=u.clone().cross(n)
    function project([dx,dy,dz]){
      const p=n.clone().multiplyScalar(R).addScaledVector(u,dx).addScaledVector(v,dz).normalize()
      return p.multiplyScalar(R+height(p)+dy).toArray()
    }
    const emit=(p,q,r,col)=>tri(project(p),project(q),project(r),col)
    if(h>.15){
      slab(emit,[0,0,w,d,h*.52,a],i)
      slab(emit,[.005,0,w*.95,d*.98,h,a+.045],i+1,h*.52-.007)
    }else slab(emit,[0,0,w,d,h,a],i)
    if(i%3!==1){
      const side=i%2?1:-1
      for(let j=0;j<5;j++){
        const t=w*(j*.106-.26),v=d*side*(.21+.08*rnd())
        patch(emit,t*Math.cos(a)+v*Math.sin(a),v*Math.cos(a)-t*Math.sin(a),
          h+.002+j*.0006,w*(.1+.07*rnd()),d*(.08+.09*rnd()),moss[(i+j)%3],a)
      }
    }
    if(h>.065)patch(emit,.031,.034,.005,w*.61,d*.53,moss[i%3],a)
  }))
}
