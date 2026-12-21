// Woodland-only ground cover. All distances are world units, projected back
// onto the planet so leaves and half-buried wood follow the lower banks.
import { Vector3, BufferGeometry, Float32BufferAttribute } from 'three'
import { R, height, around, zv, ZONES, place, pathDir, distToCurve } from '../world.js'
import { courses, woodAt, timber, nearWalk } from './forestLayout.js'
import { northEdge, nearNorthWalk } from './northWood.js'
import { forestEdge } from './forestGround.js'
import { stoneGeometry } from './keeperStone.js'
import { mulberry32 } from './scatter.js'

const tau=Math.PI*2
const point=(n,lift)=>n.clone().multiplyScalar(R+height(n)+lift)
const ring=(count,f)=>Array.from({length:count},(_,i)=>f(tau*i/count,i))
const bark=['#80553b','#926442','#704936','#865735']
const green=['#728c43','#8da753','#a2b95f']
const litter=['#c79447','#b3ad53','#8e9c43','#be8043','#d2b766']

// Lobed tubes with hand-coloured facets. Roots taper into the slope. The
// exposed broken ends of logs have an inner sapwood ring and darker heart.
function limb(tri,path,radii,cut=false){
  const rings=path.map((p,i)=>{
    const axis=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(i-1,0)]).normalize()
    const side=axis.clone().cross(p).normalize(),up=side.clone().cross(axis)
    return ring(9,(a,j)=>{
      const r=radii[i]*(1+.077*Math.sin(4*a+i))
      const q=p.clone().addScaledVector(side,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a))
      if(cut&&(i===0||i===path.length-1))q.addScaledVector(axis,r*.21*Math.sin(j*17+i))
      return q.toArray()
    })
  })
  for(let i=1;i<rings.length;i++){
    const l=rings[i-1],r=rings[i]
    for(let j=0;j<9;j++){
      const k=(j+1)%9,c=bark[j%4]
      tri(l[j],r[j],r[k],c);tri(l[j],r[k],l[k],c)
    }
  }
  if(!cut)return
  for(const i of [0,rings.length-1]){
    const rim=rings[i],p=path[i],inside=rim.map(v=>new Vector3(...v).lerp(p,.24).toArray())
    const core=rim.map(v=>new Vector3(...v).lerp(p,.58).toArray())
    for(let j=0;j<9;j++){
      const k=(j+1)%9
      for(const [a,b,col] of [[rim,inside,'#68462e'],[inside,core,'#dbb277']]){
        tri(a[j],b[j],b[k],col);tri(a[j],b[k],a[k],col)
      }
      tri(core[j],core[k],p.toArray(),'#bd8757')
    }
  }
}

// Irregular, mostly buried stone with a moss cap on one shoulder.
// Follow the ground separately at each vertex on the curved banks.
function mossStone(tri,n,size,a,rnd){
  const edges=ring(8,t=>{
    const d=size*(.84+.19*rnd())*(.88+.12*Math.cos(2*t))
    return {t,d,b:t+a}
  })
  const belt=(scale,lift)=>edges.map(({d,b,t})=>
    point(around(n,scale*d/R,b),size*(lift+.045*Math.sin(t+.6))).toArray())
  const foot=belt(1,-.18),rim=belt(.91,.17),top=belt(.64,.29)
  const peak=point(n,size*.32).toArray()
  const stone=['#978877','#a79983','#918372','#ad9c82']
  for(let i=0;i<8;i++){
    const j=(i+1)%8,c=stone[i%4]
    tri(foot[i],foot[j],rim[i],'#756859')
    tri(rim[i],foot[j],rim[j],'#756859')
    tri(rim[i],rim[j],top[i],c)
    tri(top[i],rim[j],top[j],c)
    tri(top[i],top[j],peak,'#b2a18a')
  }
  const moss=point(around(n,size*.29/R,a+Math.PI),size*.39).toArray()
  const skirt=edges.map(({d,b,t})=>point(around(n,d*(.56-.33*Math.cos(t))/R,b),
    size*(.25+.135*Math.cos(t)+.04*Math.sin(3*t))).toArray())
  for(let i=0;i<8;i++)tri(moss,skirt[i],skirt[(i+1)%8],green[i%3])
}

// The north wood (northWood.js) passes { trees, pockets, logs, skip(n,d) }: its own wood, litter and soil, drawn after
// the forest's into the same batches with new seeds, so the approved forest floor is unchanged.
const northSkip=(n,d)=>northEdge(n)>1.04||nearNorthWalk(n,d)||nearWalk(n,d)||distToCurve(n,pathDir,300)*R<d+.17
function logs(tri,list,random){
    for(const {a,b,r} of list){
      const path=Array.from({length:6},(_,i)=>point(a.clone().lerp(b,i/5).normalize(),r*(.65+.09*Math.sin(i))))
      limb(tri,path,[1,.98,1.01,.89,.88,.79].map(k=>r*k),true)
      // Soft, overlapping moss cushions wrap the damp upper bark. The
      // irregular skirts sink into the log instead of forming a level band.
      const along=path[5].clone().sub(path[0]).normalize()
      const across=along.clone().cross(a).normalize(),up=across.clone().cross(along)
      for(let j=0;j<15;j++){
        const t=(j<8 ? .18 : .74)+.24*(random()-.5),i=Math.floor(t*5)
        const tilt=(random()-.5)*1.18,normal=up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(across,Math.sin(tilt))
        const tangent=along.clone().cross(normal),size=r*(.19+.33*random())
        const centre=path[i].clone().lerp(path[i+1],t*5-i).addScaledVector(normal,r*(.95-.09*t))
        const top=centre.clone().addScaledVector(normal,size*.46).toArray()
        const rim=ring(8,angle=>centre.clone().addScaledVector(along,Math.cos(angle)*size)
          .addScaledVector(tangent,Math.sin(angle)*size*.8).addScaledVector(normal,-.11*size).toArray())
        for(let k=0;k<8;k++)tri(top,rim[(k+1)%8],rim[k],green[j%3])
      }
      const fork=path[2].clone().addScaledVector(a,1.45*r).lerp(path[1],.24)
      limb(tri,[path[2],fork],[r*.38,r*.25],true)
      const twig=around(a,.21/R,2.1)
      limb(tri,[point(twig,.008),point(around(twig,.18/R,.7),.018),point(around(twig,.29/R,1),-.01)],[.018,.013,.005])
    }
}
// Shallow tapering root tips stay within the understory, off both trails.
function rootTips(tri,trees,off){
    for(const {n,spin,s} of trees){
      if(s<1.02)continue
      for(const angle of [spin,spin+2.31]){
        const run=[0,.19,.31,.44,.54].map((d,i)=>around(n,d/R,angle+.16*Math.sin(i*1.5)))
        if(run.some(p=>off(p,.29)))continue
        limb(tri,run.map((p,i)=>point(p,[.104,.032,.017,.006,-.018][i])),[.072,.051,.038,.024,.008])
      }
    }
}
function stones(tri,pockets,rocks){
    for(const {n,a,size} of pockets){
      mossStone(tri,n,size,a,rocks)
      mossStone(tri,around(n,size*1.22/R,a+.22),size*.54,a+.7,rocks)
      if(rocks()>.48)mossStone(tri,around(n,size*1.17/R,a-1.11),size*.37,a-1.5,rocks)
    }
}
export function forestWood(grove=[],pockets=[],north=null){
  return stoneGeometry(tri=>{
    logs(tri,timber,mulberry32(1034))
    rootTips(tri,grove,(p,d)=>nearWalk(p,d)||forestEdge(p,R)>1.04)
    stones(tri,pockets,mulberry32(20269))
    // Old wall crossings. Heights trace the top of the surviving courses.
    for(const line of [
      [[-4.22,-1.23,.09],[-4.11,-1.51,.045],[-4.08,-1.89,.064],[-4.02,-1.97,.19],[-3.89,-2.04,.19],[-3.80,-2.1,.055],[-3.67,-2.13,-.025]],
      [[.58,-3.34,.08],[.48,-3.25,.045],[.43,-3.17,.10],[.52,-3.10,.10],[.56,-2.99,.05],[.7,-2.96,-.014]],
      [[2.61,-.47,.076],[2.76,-.30,.05],[2.87,-.11,.071],[2.92,-.047,.196],[2.89,.087,.197],[2.86,.16,.06],[2.71,.27,-.018]]
    ]){
      limb(tri,line.map(([x,y,h])=>point(woodAt(x,y),h)),line.map((_,i)=>.071-.061*i/(line.length-1)))
    }
    if(!north)return
    logs(tri,north.logs,mulberry32(20261235))
    rootTips(tri,north.trees,northSkip)
    stones(tri,north.pockets,mulberry32(20261236))
  })
}

export function forestLitter(grove,north=null){
  const rnd=mulberry32(4521)
  return stoneGeometry(tri=>{
    const leaf=(p,axis,side,s,col)=>{
      const mid=p.clone().addScaledVector(p,s*.14/R).toArray()
      const outline=ring(6,a=>p.clone().addScaledVector(axis,Math.cos(a)*s).addScaledVector(side,Math.sin(a)*s*.49).toArray())
      for(let i=0;i<6;i++)tri(mid,outline[i],outline[(i+1)%6],col)
    }
    const fall=(trees,rnd,off)=>{for(const tree of trees){
      const sweep=tau*rnd()
      for(let i=0;i<18;i++){
        const n=around(tree.n,(.21+.49*rnd())/R,sweep+2.4*rnd())
        if(off(n))continue
        const u=around(n,.01,tau*rnd()).projectOnPlane(n).normalize()
        leaf(point(n,.012),u,n.clone().cross(u),.023+.029*rnd(),litter[i%5])
      }
    }}
    fall(grove,rnd,n=>forestEdge(n,R)>1.03||nearWalk(n,.165))
    // New trailing sprigs use the same folded leaves as the ruin ivy.
    // Hang only on mature trees, with a clear gap over head height.
    const sprigs=trees=>{for(const [i,{n,s,spin}] of trees.entries()){
      if(i%3===1||s<1.04)continue
      const tree=place(n,-.02,spin)
      const sweep=new Vector3(1,0,0).applyQuaternion(tree.q)
      const across=sweep.clone().cross(n)
      const start=tree.pos.addScaledVector(n,1.34*s).addScaledVector(sweep,.56*s)
      let previous=start
      for(let j=1;j<=12;j++){
        const sign=j%2?1:-1,t=j/12
        const p=start.clone().addScaledVector(n,-.57*t)
          .addScaledVector(sweep,.063*Math.sin(4*t))
        const a=previous.clone().addScaledVector(sweep,.005).toArray()
        const b=p.clone().addScaledVector(sweep,.005).toArray()
        tri(previous.toArray(),a,b,green[0])
        tri(previous.toArray(),b,p.toArray(),green[0])
        const dir=sweep.clone().multiplyScalar(sign).addScaledVector(n,-.65)
        const width=across.clone().addScaledVector(n,.55)
        const size=.055-.021*t
        leaf(p.clone().addScaledVector(dir,size*.87),dir,width,size,green[(i+j)%3])
        previous=p
      }
    }}
    sprigs(grove)
    // Stagger paired leaves down the outer face of the taller stones.
    for(const [x,y,w,d,h,a] of courses){
      if(h<.085)continue
      const n=woodAt(x,y),edge=around(n,.01,a).projectOnPlane(n).normalize(),side=n.clone().cross(edge)
      for(let i=0;i<9;i++){
        const t=i/8,sign=i%2?1:-1
        const p=point(n,h+.01-Math.max(0,t-.34)*h*1.38)
          .addScaledVector(edge,w*(.09+.05*Math.sin(5*t))+.02*sign)
          .addScaledVector(side,Math.min(.54,t*1.65)*d)
        leaf(p,edge.clone().multiplyScalar(sign).addScaledVector(n,-.33),t<.34?side:n,.032+.018*rnd(),green[i%3])
      }
    }
    if(!north)return
    const big=north.trees.filter(t=>t.role!=='sapling')
    fall(big,mulberry32(20261237),n=>northSkip(n,.165))
    sprigs(big)
  })
}

// Irregular feathered soil patches and sun flecks, each in one vertex-alpha batch.
export function groundPaint(grove,sun,pockets=[],north=null){
  const positions=[],colors=[]
  const add=(p,alpha)=>{positions.push(...p);colors.push(1,1,1,alpha)}
  const patches=(trees,rnd,off)=>{for(const {n} of trees){
    const sweep=rnd()*tau
    for(let i=0;i<(sun?9:3);i++){
      const c=around(n,(sun ? .32+rnd()*.54:rnd()*.31)/R,sweep+2*rnd())
      if(off(c))continue
      const radius=sun ? .046+rnd()*.125:.28+rnd()*.32
      const center=point(c,sun ? .019:.009).toArray()
      const rim=ring(10,a=>point(around(c,radius*(.71+.26*Math.sin(2*a)+.26*rnd())/R,a+sweep),sun ? .017:.007).toArray())
      const strength=.51+rnd()*.48
      for(let j=0;j<10;j++){add(center,strength);add(rim[j],0);add(rim[(j+1)%10],0)}
    }
  }}
  patches(grove,mulberry32(sun?871:491),c=>forestEdge(c,R)>1.04 || nearWalk(c,sun ? .12:.33) || c.angleTo(zv(ZONES.giant))*R<1.52)
  const soilPatches=(pockets,soil)=>{
    for(const {n,a,size} of pockets){
      // Uneven warm centres feather into the existing cooler root shadows.
      const shape=ring(14,t=>({b:a+t,d:(.29+size)*(.59+.26*soil()+.19*Math.cos(2*t)+.09*Math.sin(3*t))}))
      const band=(u)=>shape.map(({b,d})=>point(around(n,d*u/R,b),.013).toArray())
      const inner=band(.54),outer=band(1),center=point(n,.014).toArray()
      const earth=(p,opacity)=>{positions.push(...p);colors.push(1.5,1.26,.86,opacity)}
      for(let i=0;i<14;i++){
        const j=(i+1)%14
        earth(center,1);earth(inner[i],.86);earth(inner[j],.86)
        earth(inner[i],.86);earth(outer[i],0);earth(outer[j],0)
        earth(inner[i],.86);earth(outer[j],0);earth(inner[j],.86)
      }
    }
  }
  if(!sun)soilPatches(pockets,mulberry32(41850))
  if(north){
    patches(north.trees.filter(t=>t.role!=='sapling'),mulberry32(sun?20261238:20261239),c=>northSkip(c,sun ? .12:.33))
    if(!sun)soilPatches(north.pockets,mulberry32(20261240))
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,4))
  return g
}
