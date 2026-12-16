// Remnants in the giant camphor's level frame. Stone, moss and earth are
// baked once for the grove, including the same fractured column as the Peak.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { stoneGeometry, column, plinth } from './keeperStone.js'
import { footings, digLocal } from './forestLayout.js'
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

export function forestRuins(){
  const rnd=mulberry32(1684)
  // Short bevels and uneven clipped corners keep the old blocks recognisable
  // where the roots have pressed the stones down to lawn level.
  function slab(tri,[x,z,w,d,h,yaw],i){
    const a=w/2,b=d/2,c=Math.cos(yaw),s=Math.sin(yaw)
    const point=(u,y,v)=>[x+c*u+s*v,y,z+c*v-s*u]
    const edge=[[-.66,-1],[.7,-1],[1,-.6],[1,.68],[.64,1],[-.75,1],[-1,.61],[-1,-.68]]
      .map(([u,v])=>[u*a*(.91+.09*rnd()),v*b*(.9+.1*rnd())])
    const ring=(k,y)=>edge.map(([u,v])=>point(u*k,y,v*k))
    const levels=[ring(.98,-.055),ring(1,h-.018),ring(.90,h)]
    for(let j=0;j<8;j++){
      const t=(j+1)%8
      for(let f=0;f<2;f++){
        const lo=levels[f],hi=levels[f+1],col=f?'#b2aa94':'#968e79'
        tri(lo[j],hi[j],hi[t],col);tri(lo[j],hi[t],lo[t],col)
      }
      tri([x,h,z],levels[2][t],levels[2][j],limestone[i%4])
    }
  }
  const blocks=stoneGeometry(tri=>[...footings,...paving].forEach((v,i)=>slab(tri,v,i)))
  const [cx,cz,,,top,angle]=footings[5]
  const fragment=[plinth(),column(false)].map(g=>g.scale(.93,1,.91).rotateY(angle).translate(cx,top-.012,cz))
  const masonry=mergeGeometries([blocks,...fragment])
  for(const g of [blocks,...fragment])g.dispose()
  const details=stoneGeometry(tri=>{
    // Low organic patches against the damp edges, with some bare paving.
    function patch(x,z,y,w,d,col,spin=0,rise=.006){
      const c=Math.cos(spin),s=Math.sin(spin),rim=[]
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,k=.82+.18*rnd(),u=w*k,v=d*k*Math.sin(a)
        const dx=u*Math.cos(a)
        rim.push([x+dx*c+v*s,y,z+v*c-dx*s])
      }
      for(let j=0;j<12;j++)tri([x,y+rise,z],rim[(j+1)%12],rim[j],col)
    }
    ;[...footings,...paving].forEach(([x,z,w,d,h,a],i)=>{
      if(i===5 || (i>=footings.length && i%3===0))return
      const side=i%2?1:-1
      for(let j=0;j<4;j++){
        const u=w*(j*.132-.23),v=side*d*(.25+.066*rnd())
        patch(x+u*Math.cos(a)+v*Math.sin(a),z+v*Math.cos(a)-u*Math.sin(a),
          h+.001+j*.0005,w*(.12+rnd()*.11),d*(.08+rnd()*.1),moss[(i+j)%3],a)
      }
      if(h>.06)patch(x+.056,z+.064,.003,w*.58,d*.56,moss[i%3],a)
    })
    // Two exposed courses of soil surround the original interactive spot.
    const {x,z}=digLocal
    patch(x,z,.004,.216,.178,'#aa8056',.22,.003)
    patch(x,z,.009,.164,.133,'#916747',.13,.004)
    for(let j=0;j<8;j++){
      const a=j*2.4
      patch(x+.168*Math.cos(a),z+.126*Math.sin(a),.012,.019+rnd()*.023,.018,j%2?'#c0a580':'#bf935c',a,.013)
    }
    // Worn spiral inlaid in the front footing and on the stone at the dig.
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
