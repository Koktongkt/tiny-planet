// Review draft only: the game never imports this. Staged studies for the ivy, vines, climbing boughs and monkey crossing,
// waiting for KT to pick a step (A, B or C). Tree space, world units (camphor trunk radius .156, first fork about .87 up).
import * as THREE from 'three'
import {treeGeo} from '../src/art/trees/kit.js'
import {mulberry32} from '../src/world/scatter.js'
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=c=>new THREE.Color(c),{sin,cos,PI,min,max}=Math
const lerp=THREE.MathUtils.lerp,sm=THREE.MathUtils.smoothstep

export function bark(){
  const g=treeGeo('treeCamphor',0,{grove:true}).body,p=g.attributes.position,lm=g.attributes.leafMask,idx=g.index.array,wood=[],under=[]
  for(let i=0;i<idx.length;i+=3){
    const [a,b,c]=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(p,idx[i+k]))
    const n=b.clone().sub(a).cross(c.clone().sub(a)),area=n.length()/2;if(area<1e-7)continue;n.normalize()
    if(lm.getX(idx[i])<.5)wood.push({a,b,c,n})
    else if(n.y<-.3)under.push({p:a.clone().add(b).add(c).divideScalar(3),area})
  }
  return {wood,under}
}
const ray=new THREE.Ray(),hitp=V(0,0,0)
// the bark's surface at a height and bearing, seen from outside
export function surface(wood,y,ang){
  const d=V(cos(ang),0,sin(ang));ray.origin.set(0,y,0).addScaledVector(d,.8);ray.direction.copy(d).negate()
  let best=null,dist=9
  for(const t of wood){if(min(t.a.y,t.b.y,t.c.y)>y||max(t.a.y,t.b.y,t.c.y)<y)continue
    const h=ray.intersectTriangle(t.a,t.b,t.c,true,hitp);if(!h)continue
    const e=h.distanceTo(ray.origin);if(e<dist){dist=e;best={p:h.clone(),n:t.n.clone()}}}
  return best
}
// collects triangles with painted colours
export class Sheet{
  constructor(){this.p=[];this.n=[];this.c=[];this.l=[];this.h=[];this.i=[]}
  v(p,n,c,l=1,h=0){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r,c.g,c.b);this.l.push(l);this.h.push(h);return this.p.length/3-1}
  geo(){const g=new THREE.BufferGeometry(),f=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s))
    f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('leafMask',this.l,1);f('hang',this.h,1);g.setIndex(this.i);g.computeBoundingSphere();return g}
  get tris(){return this.i.length/3}
  tube(pts,r,c,hang=()=>0,sides=4){
    const curve=new THREE.CatmullRomCurve3(pts),n=pts.length-1,fr=curve.computeFrenetFrames(n,false),first=this.p.length/3
    for(let i=0;i<=n;i++){const q=pts[i],rr=typeof r==='function'?r(i/n):r
      for(let j=0;j<sides;j++){const a=j/sides*2*PI,d=fr.normals[i].clone().multiplyScalar(cos(a)).addScaledVector(fr.binormals[i],sin(a));this.v(q.clone().addScaledVector(d,rr),d,c,0,hang(q))}}
    for(let i=0;i<n;i++)for(let j=0;j<sides;j++){const a=first+i*sides+j,b=first+i*sides+(j+1)%sides;this.i.push(a,b,a+sides,b,b+sides,a+sides)}
  }
}
// ---- ivy: rooted stems climbing the bark, lobed leaves shingled over a dark underlayer ----
const LOBED=[[0,-1.15],[.46,-.52],[.95,-.22],[.68,.5],[0,.34]] // tip down, right half; mirrored below
const RING=[...LOBED,...LOBED.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
const BACK=[[0,-1.38],[1.1,-.42],[.78,.62],[-.78,.62],[-1.1,-.42]]
const DEEP=['#3c7843','#4b8a4b','#5f9b51'].map(C),YOUNG=['#7cb058','#98c465'].map(C),SHADE=C('#335a3a'),RINK=C('#3d4a30')
export const IVY={
  A:{stems:3,width:.10,gap:.03,rows:2,skirt:12,top:[.5,.84,.66]},
  B:{stems:4,width:.135,gap:.029,rows:3,skirt:18,top:[.62,.96,.46,.8]},
  C:{stems:6,width:.165,gap:.028,rows:3.6,skirt:26,top:[.6,.88,1.03,.7,.95,.52]},
}
export function ivyLeaves(o,wood,seed=5101){
  const rng=mulberry32(seed),leaves=[],stems=[]
  const put=(y,a,s,age,layer)=>{const h=surface(wood,y,a);if(!h||h.p.y<.012||Math.hypot(h.p.x,h.p.z)>.46)return;leaves.push({...h,s,age,layer,spin:(rng()-.5)*1.5,lift:.2+rng()*.28,shade:rng()})}
  for(let k=0;k<o.stems;k++){
    const a0=.5+(k-(o.stems-1)/2)*(o.width*3.6)+(rng()-.5)*.25,top=o.top[k%o.top.length],ph=rng()*6,line=[]
    const at=y=>a0+.75*y*(k%2?1:-.5)+.2*sin(y*8+ph)
    for(let y=.02;y<=top;y+=.045){const h=surface(wood,y,at(y));if(h)line.push(h.p.addScaledVector(h.n,.005))}
    if(line.length>2)stems.push({line,top})
    for(let y=.02;y<top;y+=o.gap){
      const u=y/top,w=o.width*(1-u)**.75+.012,n=max(1,Math.round(o.rows*(1-u*.72)-rng()*.5))
      for(let j=0;j<n;j++){const side=n===1?(Math.round(y/o.gap)%2?1:-1)*.7:(j+.5)/n*2-1+(rng()-.5)*.5
        put(y+(rng()-.5)*.012,at(y)+side*w/.155,lerp(.05,.025,u)*(.78+rng()*.44),u,rng())}
    }
  }
  for(let k=0;k<o.skirt;k++)put(.02+rng()*.1,.5+(rng()-.5)*o.stems*o.width*9,0.046+rng()*.014,0,rng())
  return {leaves,stems}
}
export function ivySheet({leaves,stems}){
  const g=new Sheet(),X=V(0,0,0),Y=V(0,0,0),col=C(0),tip=C(0)
  for(const {line} of stems)g.tube(line,u=>lerp(.0085,.004,u),C('#6f5a3a'),()=>0,3)
  for(const {p,n,s,age,layer,spin,lift,shade} of leaves){
    X.set(0,1,0).cross(n).normalize();Y.crossVectors(n,X)
    const cs=cos(spin),sn=sin(spin),x2=X.clone().multiplyScalar(cs).addScaledVector(Y,sn),y2=Y.clone().multiplyScalar(cs).addScaledVector(X,-sn)
    const base=.011+.012*layer
    // the underlayer sits beneath every leaf, so ink only shows round the edge of the whole clump
    const b0=g.p.length/3;for(const [x,y] of BACK)g.v(p.clone().addScaledVector(x2,x*s).addScaledVector(y2,y*s).addScaledVector(n,.0045),n,RINK,0)
    g.i.push(b0,b0+1,b0+2,b0,b0+2,b0+3,b0,b0+3,b0+4)
    col.copy(DEEP[Math.floor(shade*2.99)]).lerp(YOUNG[Math.floor(shade*1.99)],sm(age,.35,1)*.8+.12*layer)
    tip.copy(col).lerp(YOUNG[1],.34);const inner=col.clone().lerp(SHADE,.36*(1-age))
    const q0=g.v(p.clone().addScaledVector(n,base+s*.22),n,col.clone().lerp(YOUNG[1],.14))
    RING.forEach(([x,y],i)=>{const out=base+(y<0?-y*lift*s:0)+(i%2?0:-.05*s) // the tip lifts away like a shingle
      const nn=n.clone().addScaledVector(x2,x*.45).addScaledVector(y2,y*.35).normalize()
      g.v(p.clone().addScaledVector(x2,x*s).addScaledVector(y2,y*s).addScaledVector(n,out),nn,i===0||i===2||i===RING.length-2?tip:inner)})
    for(let i=0;i<RING.length;i++)g.i.push(q0,q0+1+i,q0+1+(i+1)%RING.length)
  }
  // face outward
  return g
}
// ---- ivy B tied into the tree: 1 hugs the bark, 2 adds mossy bark and creeping roots, 3 also winds round into the forks
export const IVY_JOIN={
  1:{stems:4,wind:.7,skirt:16,moss:0,ground:0,top:[.62,.96,.5,.8]},
  2:{stems:4,wind:1.1,skirt:16,moss:1,ground:9,top:[.62,.98,.5,.82]},
  3:{stems:5,wind:2.6,skirt:14,moss:1,ground:9,top:[.78,1.2,.6,1.08,.94]},
}
const WARM=['#4c7d42','#5a8b49','#6a9950'].map(C),NEW=['#84ab59','#9dbd6c'].map(C),MOSS=C('#7f9a48'),INKED=C('#4a3a35')
export function ivyJoined(o,wood,seed=5101){
  const rng=mulberry32(seed),g=new Sheet(),geo=treeGeo('treeCamphor',0,{grove:true}).body,bc=geo.attributes.color,bp=geo.attributes.position,bl=geo.attributes.leafMask
  // the bark's own colour at a point, so moss can fade out into it with no visible edge
  const barkAt=q=>{let b=0,d=9;for(let i=0;i<bp.count;i++){if(bl.getX(i)>.5)continue;const e=(bp.getX(i)-q.x)**2+(bp.getY(i)-q.y)**2+(bp.getZ(i)-q.z)**2;if(e<d){d=e;b=i}}return new THREE.Color(bc.getX(b),bc.getY(b),bc.getZ(b))}
  const leaves=[],X=V(0,0,0),Y=V(0,0,0)
  const put=(y,a,s,age,layer,h=surface(wood,y,a))=>{if(h&&h.p.y>.01&&Math.hypot(h.p.x,h.p.z)<.5)leaves.push({...h,s,age,layer,spin:(rng()-.5)*1.7,shade:rng()})}
  const mossy=(y,a,w)=>{ // a soft draped patch: moss in the middle, bark at the rim
    const c=surface(wood,y,a);if(!c)return;const base=g.p.length/3,at=(da,dy)=>{const h=surface(wood,max(.012,y+dy),a+da/.155);return h&&h.p.distanceTo(c.p)<w*2.2?h:c}
    g.v(c.p.clone().addScaledVector(c.n,.003),c.n,barkAt(c.p).lerp(MOSS,.92),0)
    for(const [r,k] of [[.6,.72],[1,0]])for(let i=0;i<8;i++){const t=i/8*2*PI,q=r*(.85+.3*rng()),h=at(cos(t)*w*q,sin(t)*w*1.45*q);g.v(h.p.clone().addScaledVector(h.n,.003),h.n,barkAt(h.p).lerp(MOSS,k),0)}
    for(let i=0;i<8;i++){const a1=base+1+i,b1=base+1+(i+1)%8;g.i.push(base,b1,a1,a1,b1,a1+8,b1,b1+8,a1+8)}
  }
  for(let k=0;k<o.stems;k++){
    const a0=.5+(k-(o.stems-1)/2)*(o.wind>2?.95:.5)+(rng()-.5)*.25,top=o.top[k],ph=rng()*6
    const at=y=>a0+o.wind*y*(k%2&&o.wind<2?-.5:1)+.16*sin(y*8+ph);let line=[]
    const flush=()=>{if(line.length>2)g.tube(line,u=>lerp(.0145,.005,u**.7)*(1-.35*(line.top||0)),C('#8a6844'),()=>0,4);line=[]}
    for(let y=.012;y<=top;y+=.04){const h=surface(wood,y,at(y));if(!h)continue;const q=h.p.addScaledVector(h.n,.003);if(line.length&&line[line.length-1].distanceTo(q)>.11){flush()}line.push(q)}
    flush()
    if(o.moss)for(let y=.05;y<top*.9;y+=.165)mossy(y,at(y)+(rng()-.5)*.9,lerp(.17,.085,y/top))
    for(let y=.02;y<top;y+=.031){const u=y/top,w=.125*(1-u)**.7+.014,n=max(1,Math.round(3*(1-u*.72)-rng()*.5))
      for(let j=0;j<n;j++){const side=n===1?(Math.round(y/.031)%2?1:-1)*.75:(j+.5)/n*2-1+(rng()-.5)*.5;put(y+(rng()-.5)*.012,at(y)+side*w/.155,lerp(.047,.024,u)*(.78+rng()*.44),u,rng())}
      if(rng()<.22)put(y,at(y)+(rng()<.5?-1:1)*(w+.035+rng()*.05)/.155,.021+rng()*.01,1,0) // loose young leaves feather the edge
    }
  }
  for(let k=0;k<o.skirt;k++)put(.02+rng()*.09,.5+(rng()-.5)*4.6,.042+rng()*.014,.1,rng())
  for(let k=0;k<o.ground;k++){const a=.5+(rng()-.5)*4,r=.2+rng()*.17;leaves.push({p:V(cos(a)*r,.024,sin(a)*r),n:V(cos(a)*.25,1,sin(a)*.25).normalize(),s:.036+rng()*.014,age:.35,layer:rng()*.4,spin:rng()*6,shade:rng()})}
  for(const {p,n,s,age,layer,spin,shade} of leaves){
    X.set(0,1,0).cross(n);if(X.lengthSq()<.01)X.set(1,0,0);X.normalize();Y.crossVectors(n,X)
    const cs=cos(spin),sn=sin(spin),x2=X.clone().multiplyScalar(cs).addScaledVector(Y,sn),y2=Y.clone().multiplyScalar(cs).addScaledVector(X,-sn),base=.007+.009*layer
    const b0=g.p.length/3,rim=1+.0052/s // an even pen line, the same width on every leaf
    for(const [x,y] of RING)g.v(p.clone().addScaledVector(x2,x*s*rim).addScaledVector(y2,(y+.1)*s*rim-.1*s).addScaledVector(n,max(.0045,base-.0055)),n,INKED,0)
    for(let i=1;i<RING.length-1;i++)g.i.push(b0,b0+i,b0+i+1)
    const col=WARM[Math.floor(shade*2.99)].clone().lerp(NEW[Math.floor(shade*1.99)],sm(age,.3,1)*.8+.14*layer),tip=col.clone().lerp(NEW[1],.32),inner=col.clone().lerp(SHADE,.25*(1-age))
    const q0=g.v(p.clone().addScaledVector(n,base+s*.17),n,col.clone().lerp(NEW[1],.16))
    RING.forEach(([x,y],i)=>g.v(p.clone().addScaledVector(x2,x*s).addScaledVector(y2,y*s).addScaledVector(n,base+(y<0?-y*.11*s:0)-(i%2?0:.04*s)),n.clone().addScaledVector(x2,x*.4).addScaledVector(y2,y*.3).normalize(),i===0||i===2||i===RING.length-2?tip:inner))
    for(let i=0;i<RING.length;i++)g.i.push(q0,q0+1+i,q0+1+(i+1)%RING.length)
  }
  return g
}
// ---- vines: tufts at the canopy, tapering strands with paired hanging leaves, and swags between anchors ----
export const VINE={A:{hang:5,swag:1,gap:.052},B:{hang:7,swag:2,gap:.044},C:{hang:10,swag:3,gap:.04},L:{hang:4,swag:1,gap:.056,lean:1}}
const HEART=[[0,-1.3],[.66,-.3],[.52,.52],[0,.3],[-.52,.52],[-.66,-.3]]
function leaf(g,p,yaw,pitch,roll,s,c,h){
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ')),n=V(0,0,1).applyQuaternion(q)
  const at=(x,y,z)=>V(x*s,(y-.35)*s,z*s).applyQuaternion(q).add(p),light=c.clone().lerp(YOUNG[1],.22),dark=c.clone().lerp(SHADE,.22)
  const f=g.v(at(0,-.1,.16),n,light,1,h),b=g.v(at(0,-.1,-.1),n.clone().negate(),dark,1,h),r=g.p.length/3
  for(const [x,y] of HEART){const e=V(x,y+.1,0).applyQuaternion(q).normalize();g.v(at(x,y,-.06*Math.abs(x)),e.addScaledVector(n,.55).normalize(),y<-1?light:c,1,h)}
  for(let i=0;i<6;i++){const a=r+i,d=r+(i+1)%6;g.i.push(f,a,d,b,d,a)}
}
export function vineSheet(o,under,seed=5102,cut={}){
  const rng=mulberry32(seed),g=cut.g||new Sheet(),put=cut.blade||leaf,stem=C('#5f7441'),greens=['#4f8c49','#5d9a4d','#6fa853','#82b45b'].map(C)
  const pool=under.filter(t=>t.p.y>.98&&t.p.y<1.55&&Math.hypot(t.p.x,t.p.z)>.3),anchors=[]
  const pick=()=>{let t=rng()*pool.reduce((s,x)=>s+x.area,0);for(const x of pool)if((t-=x.area)<=0)return x.p;return pool[0].p}
  for(let i=0;i<900&&anchors.length<o.hang;i++){const p=pick();if(anchors.every(a=>a.distanceTo(p)>(o.hang>8?.26:.34)))anchors.push(p.clone())}
  const strand=(a,L,seedYaw)=>{
    const bend=V(rng()-.5,0,rng()-.5).multiplyScalar(.2),curl=V(rng()-.5,0,rng()-.5).normalize().multiplyScalar(.035)
    const pts=Array.from({length:8},(_,i)=>{const u=i/7;return a.clone().add(V(bend.x*sin(u*2.6)*.6+curl.x*u**4,-L*(u-.045*u**6)+.03,bend.z*u*u+curl.z*u**4))})
    const hang=q=>max(0,(a.y-q.y)/.9),curve=new THREE.CatmullRomCurve3(pts)
    g.tube(o.lean||o.plain?pts.filter((_,i)=>i%2===1||i===0):pts,u=>lerp(.0085,.003,u),stem,hang,3)
    for(let k=0;k<(o.lean?2:3);k++)put(g,a.clone().add(V(cos(k*2.1+seedYaw)*.03,-.012,sin(k*2.1+seedYaw)*.03)),PI/2-(k*2.1+seedYaw),-.75,0,.052,greens[k%2],0)
    let d=.035,k=0;while(d<L-.006){const u=d/L,p=curve.getPointAt(min(1,u)),s=lerp(.052,.024,u**.8)*(o.lean?1.08:1)*(.88+rng()*.24),yaw=seedYaw+k*2.5
      const pair=!o.lean&&!o.plain&&u<.62?2:1;for(let j=0;j<pair;j++)put(g,p,yaw+j*PI,-.62-.2*rng(),(rng()-.5)*.5,s,greens[min(3,Math.floor(u*2.4+rng()*1.6))],hang(p))
      d+=o.gap*lerp(.9,1.15,u);k++}
  }
  anchors.forEach((a,i)=>strand(a,.3+.5*rng()+(i%3===0?.2:0),rng()*6))
  const pairs=[];for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++){const d=anchors[i].distanceTo(anchors[j]);if(d>.36&&d<.95)pairs.push([i,j,d])}
  pairs.sort((x,y)=>Math.abs(x[2]-.6)-Math.abs(y[2]-.6));const used=new Set()
  for(const [i,j,d] of pairs){if(used.size>=o.swag*2||used.has(i)||used.has(j))continue;used.add(i);used.add(j)
    const a=anchors[i],b=anchors[j],dip=.17+.22*d,pts=Array.from({length:11},(_,k)=>{const u=k/10;return a.clone().lerp(b,u).add(V(0,-4*dip*u*(1-u)+.02,0))})
    // both ends are tied, so the middle sways most
    const curve=new THREE.CatmullRomCurve3(pts),hang=q=>max(0,(lerp(a.y,b.y,.5)-q.y)/1.1)
    g.tube(pts,.0085,stem,hang,3);const n=Math.round(curve.getLength()/o.gap)
    for(let k=1;k<n;k++){const u=k/n,p=curve.getPointAt(u),mid=1-Math.abs(2*u-1);put(g,p,k*2.4,-.35-.3*rng(),(rng()-.5)*.5,.037+.011*(1-mid)+.007*rng(),greens[k%4],hang(p))}
    strand(curve.getPointAt(.46).add(V(0,-.03,0)),.17+.1*rng(),1)
  }
  return g
}

// ---- cheaper vines: one thin blade per leaf, inked inside its own edge by the shader, so there is no second ink hull ----
export const BLADE={1:{base:'A',ring:6,size:1.06,gap:1},2:{base:'A',ring:4,size:1.3,gap:1.2,plain:1}}
const KITE=[[0,-1.3],[.64,-.12],[0,.42],[-.64,-.12]]
export function bladeVines(kind,under){
  const b=BLADE[kind],g=new Sheet(),rim=[],ring=b.ring===6?HEART:KITE,N=ring.length
  const blade=(sheet,p,yaw,pitch,roll,s0,c,h)=>{const s=s0*b.size,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ')),n=V(0,0,1).applyQuaternion(q)
    const at=(x,y,z)=>V(x*s,(y-.35)*s,z*s).applyQuaternion(q).add(p),light=c.clone().lerp(YOUNG[1],.24),f=sheet.v(at(0,-.12,.13),n,c.clone().lerp(YOUNG[1],.05),1,h);rim[f]=.44*s
    const r=sheet.p.length/3;for(const [x,y] of ring){const v=sheet.v(at(x,y,0),V(x*.5,y*.35,1).normalize().applyQuaternion(q),y<-1?light:c,1,h);rim[v]=0}
    for(let i=0;i<N;i++)sheet.i.push(f,r+i,r+(i+1)%N)}
  const sheet=vineSheet({...VINE[b.base],gap:VINE[b.base].gap*b.gap,plain:b.plain},under,5102,{g,blade}),geo=sheet.geo()
  geo.setAttribute('rim',new THREE.Float32BufferAttribute(Array.from({length:sheet.p.length/3},(_,i)=>rim[i]??1),1));return {geo:()=>geo,tris:sheet.tris}
}
export function bladeMaterial(src){
  const m=src.clone(),before=src.onBeforeCompile;m.side=THREE.DoubleSide
  m.onBeforeCompile=(sh,r)=>{before.call(src,sh,r)
    sh.vertexShader='attribute float rim;varying float vRim;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRim=rim;')
    sh.fragmentShader='varying float vRim;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      { float wide=.0042*(.65+.35*clamp(length(vViewPosition)*.35,0.,2.)),aa=max(fwidth(vRim),1e-5);
        outgoingLight=mix(outgoingLight,vec3(.0685,.0423,.0356),1.-smoothstep(wide-aa*.6,wide+aa*.6,vRim)); }
      #include <opaque_fragment>`)}
  m.customProgramCacheKey=()=>'tree-ever-climb-fade-blade2';return m
}

// ================= climbing trees =================
import {Builder} from '../src/props/kit.js'
import {worldTreeMaterials} from '../src/art/trees/kit.js'
const LEAVES=['#779e56','#90b368','#a4c37f']
// a tapered limb with a swollen collar where it leaves the trunk, and a slight knuckle at each bend
function limb(k,pts,r0,r1,{collar=1.5,sides=8,steps=14}={}){
  const curve=new THREE.CatmullRomCurve3(pts),tube=new THREE.TubeGeometry(curve,steps,1,sides,false),p=tube.attributes.position,v=V(0,0,0)
  for(let i=0;i<=steps;i++){const u=i/steps,c=curve.getPointAt(u),r=lerp(r0,r1,u**.85)*(1+(collar-1)*(1-sm(u,0,.24)))*(1+.055*sin(u*17))
    for(let j=0;j<=sides;j++){const q=i*(sides+1)+j;v.fromBufferAttribute(p,q).sub(c).multiplyScalar(r);v.y*=1+.25*(1-sm(u,0,.2));v.add(c);p.setXYZ(q,v.x,v.y,v.z)}}
  tube.computeVertexNormals();k.add(tube,[0,0,0],'bark',{hi:.07});return curve
}
const SP=new THREE.SphereGeometry(1,9,7)
function spray(k,c,r,seed){const rng=mulberry32(seed);for(let i=0;i<4;i++){const a=i*2.2+seed
  k.add(SP,[c.x+cos(a)*r*(i?.75:0),c.y+(rng()-.3)*r*.5,c.z+sin(a)*r*(i?.75:0)],LEAVES[i%3],{scale:[r*(i?.72:1),r*(i?.55:.7),r*(i?.68:.92)],leaf:true,hi:.25,shade:.22})}}
// Tree frame: +x toward the neighbour. style 1..3 = how much there is to climb. Returns the walkable curves.
export function boughs(style,seed=1,reach=.62,clear=false){
  const k=new Builder({bark:'#b6825c'}),out=[],r=mulberry32(seed*97)
  const j=()=> (r()-.5)*.05
  out.push(limb(k,[V(.02,.60,0),V(.17,.665,.015),V(reach*.55,.70,.045+j()),V(reach*.84,.705,.02),V(reach,.735,-.015)],.047,.021))
  spray(k,V(reach+.05,.722,-.03),.066,seed)
  if(!clear)limb(k,[V(reach*.66,.70,.03),V(reach*.78,.672,-.07),V(reach*.86,.655,-.16)],.019,.008,{collar:1.2,steps:7,sides:6});if(!clear)spray(k,V(reach*.88,.645,-.18),.055,seed+3)
  if(style>1){
    out.push(limb(k,[V(-.01,.74,0),V(-.12,.80,.10),V(-.24,.835,.25),V(-.29,.875,.42)],.042,.017));spray(k,V(-.30,.862,.475),.066,seed+1)
  }
  if(style>2){
    out.push(limb(k,[V(0,.50,-.01),V(-.02,.55,-.17),V(-.10,.575,-.33),V(-.24,.61,-.47)],.045,.018));spray(k,V(-.275,.60,-.52),.062,seed+2)
    limb(k,[V(-.10,.575,-.33),V(-.02,.62,-.42),V(.05,.70,-.49)],.02,.009,{collar:1.2,steps:7,sides:6});spray(k,V(.06,.70,-.51),.05,seed+5)
  }
  return {k,curves:out}
}
export function flex(mesh,dip){ // bend grows with the square of the distance from the trunk, so the collar never moves
  for(const m of mesh.children){const p=m.geometry.attributes.position;m.rest??=p.array.slice()
    for(let i=0;i<p.count;i++){const x=m.rest[i*3];p.array[i*3+1]=m.rest[i*3+1]-(x>0?dip*sag(x):0)}
    p.needsUpdate=true}
  mesh.dip=dip
}
export const sag=x=>(max(0,x-.16)/.5)**2
export function boughMesh(k){
  const {body,outline}=k.geos(),m=worldTreeMaterials('treeCamphor'),g=new THREE.Group()
  body.computeBoundingSphere();const a=new THREE.Mesh(body,m.body),b=new THREE.Mesh(outline,m.outline)
  a.castShadow=a.receiveShadow=true;a.frustumCulled=b.frustumCulled=false;g.add(a,b);return g
}
// the strong swinging vine: two twisted strands, a leaf ruff at the top and a frayed curl at the end. Hangs from 0 down.
export function swingVine(L=.6){
  const g=new Sheet(),mesh=new THREE.Group(),wood=[C('#8a7a45'),C('#6f7a3f')]
  for(const s of [0,1]){const pts=Array.from({length:22},(_,i)=>{const u=i/21,a=u*13+s*PI;return V(cos(a)*.0075,-L*u,sin(a)*.0075)});g.tube(pts,u=>lerp(.0105,.0065,u),wood[s],()=>0,5)}
  for(let i=0;i<7;i++)leaf(g,V(cos(i*2.4)*.02,-.012*i,sin(i*2.4)*.02),PI/2-i*2.4,-.7,0,.05-.002*i,C(['#4f8c49','#5d9a4d','#6fa853'][i%3]),0)
  for(const u of [.28,.46,.97])for(const s of [0,1])leaf(g,V(0,-L*u,0),s*PI+u*9,-.6,0,.03,C('#6fa853'),0)
  mesh.geo=g.geo();return mesh
}
export {V,lerp,sm,leaf,THREE}

// ================= monkey poses on the bough (rig millimetres) =================
const up=V(0,1,0)
export function rig(model){
  const get=n=>model.root.getObjectByName(n),body=get('body'),head=get('head'),brush=get('brush'),travel=get('travel')
  const seat=[get('seat'),get('tail'),get('arm1'),get('arm-1')],L={}
  for(const s of [-1,1])for(const e of ['hand','foot'])L[e+s]={paw:get(e+s),a:get(e+'upper'+s),b:get(e+'lower'+s)}
  const bone=(m,a,b)=>{const d=b.clone().sub(a);m.position.lerpVectors(a,b,.5);m.scale.y=d.length()*.5+5;m.quaternion.setFromUnitVectors(up,d.normalize())}
  return function pose({at,lean=0,roll=0,yaw=0,head:h=[0,0,0],tail=[0,0,0],hands,feet,bend=1}){
    travel.visible=true;for(const o of seat)o.visible=false
    body.position.copy(at);body.rotation.set(lean,yaw,roll)
    head.position.set(0,58,3);head.rotation.set(...h)
    brush.position.copy(at).add(V(0,-18,-28).applyEuler(body.rotation));brush.rotation.set(...tail)
    for(const s of [-1,1])for(const e of ['hand','foot']){
      const {paw,a,b}=L[e+s],hand=e==='hand',p=(hand?hands:feet)[s<0?0:1]
      const st=V(s*(hand?31:24),hand?25:-24,hand?8:0).applyEuler(body.rotation).add(at)
      paw.position.copy(p);paw.rotation.set(0,0,0);const j=st.clone().lerp(p,.5);j.x+=s*(hand?9:10)*bend;j.z+=(hand?-9:15)*bend
      bone(a,st,j);bone(b,j,p)
    }
  }
}

// ================= the staged pair of climbing trees =================
import {forestMonkey} from '../src/world/forestMonkey.js'
import {worldTreeMaterials as _m} from '../src/art/trees/kit.js'
const ease=x=>sm(x,0,1)
export function stage(pair,style,climbMat,climbInk){
  const g=new THREE.Group(),{a,b}=pair,mk=(t,o)=>{const n=t.o.clone().normalize(),x=o.o.clone().sub(t.o).projectOnPlane(n).normalize(),z=x.clone().cross(n).normalize()
    const f=new THREE.Group();f.position.copy(t.o);f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,n,z));f.scale.setScalar(t.s);g.add(f);return f}
  const span=a.o.distanceTo(b.o),gapW=.44,FA=mk(a,b),FB=mk(b,a)
  const BA=boughs(style,3,(span-gapW)/2/a.s),BB=boughs(style,5,(span-gapW)/2/b.s)
  const ma=boughMesh(BA.k),mb=boughMesh(BB.k);FA.add(ma);FB.add(mb);g.updateMatrixWorld(true)
  // world-space helpers in the stage's own (planet-local) frame
  const inv=()=>g.matrixWorld.clone().invert()
  const on=(m,c,u)=>{m.updateWorldMatrix(true,false);const q=c.getPointAt(u);if(q.x>0)q.y-=(m.dip||0)*sag(q.x);return q.applyMatrix4(m.matrixWorld).applyMatrix4(inv())}
  const mid=a.o.clone().add(b.o).multiplyScalar(.5),n=mid.clone().normalize(),x=b.o.clone().sub(a.o).projectOnPlane(n).normalize(),z=x.clone().cross(n).normalize()
  const L=.62,tipA=on(ma,BA.curves[0],.97),tipB=on(mb,BB.curves[0],.97)
  const hook=tipA.clone().add(tipB).multiplyScalar(.5).addScaledVector(n,.60)
  const vg=swingVine(L+.12).geo,vine=new THREE.Group(),vm=new THREE.Mesh(vg,climbMat),vi=new THREE.Mesh(vg,climbInk);vm.frustumCulled=vi.frustumCulled=false;vine.add(vm,vi);g.add(vine)
  const basis=new THREE.Matrix4(),q=new THREE.Quaternion()
  const swingVineTo=th=>{vine.position.copy(hook);const y=n.clone().multiplyScalar(cos(th)).addScaledVector(x,-sin(th)),xx=x.clone().multiplyScalar(cos(th)).addScaledVector(n,sin(th));vine.quaternion.setFromRotationMatrix(basis.makeBasis(xx,y,z));return {y,xx}}
  const hero=forestMonkey('capuchin'),sit=forestMonkey('capuchin'),hang=forestMonkey('capuchin'),nap=style>1?forestMonkey('capuchin'):null
  const rigs=new Map();for(const m of [hero,sit,hang,nap].filter(Boolean)){g.add(m.root);rigs.set(m,rig(m));m.root.getObjectByName('ground').visible=false}
  const face=(m,pos,fwd,upv=n)=>{const f=fwd.clone().projectOnPlane(upv).normalize();m.root.position.copy(pos);m.root.quaternion.setFromRotationMatrix(basis.makeBasis(upv.clone().cross(f).normalize(),upv.clone(),f))}
  const R0=.026 // bough radius near the walk
  const grip=.50 // how far down the vine the hands hold
  const damp=(t,k=3.2,w=11)=>t<0?0:Math.exp(-k*t)*sin(w*t)
  function clingPose(m,pos,upv,fwd,sweep){face(m,pos,fwd,upv)
    rigs.get(m)({at:V(0,-138,-70-6*sweep),lean:-.10-.16*sweep,head:[.05+.18*sweep,.12,0],tail:[-.35-.5*sweep,0,.1],
      hands:[V(-7,10,-4),V(8,-18,-4)],feet:[V(-13,-214,-8+4*sweep),V(12,-196,-8)]})}
  const T={walk:1.15,leap:.34,release:3.05,drop:.36}
  const W=4.35 // rad/s
  function at(t){
    const land=T.release+T.drop,theta=t<T.walk+T.leap?.03*sin(t*1.7):t<T.release?(()=>{const s=t-T.walk-T.leap;return (.30+.24*ease(s/1.2))*sin(W*s-.25)})():.50*Math.exp(-1.1*(t-T.release))*cos(W*(t-T.release)+.2)
    const dipA=t<T.walk?.012*ease(t*2):.012*Math.exp(-5*(t-T.walk))*cos(9*(t-T.walk)),dipB=t<land?0:.012*ease((t-land)*6)+.013*damp(t-land,5,9)
    flex(ma,dipA);flex(mb,dipB);g.updateMatrixWorld(true)
    const {y,xx}=swingVineTo(theta),hand=hook.clone().addScaledVector(y,-grip)
    const top=(m,c,u,r=R0)=>on(m,c,u).addScaledVector(n,r)
    const hands=new THREE.Vector3()
    if(t<T.walk){const u=lerp(.36,.93,t/T.walk),p=top(ma,BA.curves[0],u,.027),p2=top(ma,BA.curves[0],min(1,u+.05),.027);face(hero,p,p2.sub(p).lengthSq()>1e-9?p2:x);hero.move(t,{mode:'balance',distance:t*430,turn:.1*sin(t*5)})}
    else if(t<T.walk+T.leap){const u=(t-T.walk)/T.leap,p=top(ma,BA.curves[0],.93,.027),e=hand.clone().addScaledVector(n,-.2).addScaledVector(x,-.07)
      p.lerp(e,u).addScaledVector(n,.30*u*(1-u));face(hero,p,x);const w=ease(u)
      rigs.get(hero)({at:V(0,lerp(72,62,w),0),lean:lerp(.75,-.1,w),head:[lerp(-.7,-.02,w),0,0],tail:[.15,0,0],hands:[V(-22,lerp(120,205,w),lerp(55,66,w)),V(22,lerp(112,180,w),lerp(60,66,w))],feet:[V(-24,lerp(6,10,w),lerp(-60,40,w)),V(24,lerp(2,-6,w),lerp(-72,20,w))]})}
    else if(t<T.release)clingPose(hero,hand,y,xx,Math.max(-1,min(1,2.2*theta)))
    else if(t<land){const u=(t-T.release)/T.drop,th0=(.54)*sin(W*(T.release-T.walk-T.leap)-.25),p=hook.clone().addScaledVector(n,-grip*cos(th0)-.2).addScaledVector(x,grip*sin(th0)-.03),e=top(mb,BB.curves[0],.86,.027)
      p.lerp(e,u).addScaledVector(n,.34*u*(1-u));face(hero,p,x);rigs.get(hero)({at:V(0,lerp(66,60,u),0),lean:lerp(.1,.62,u),head:[lerp(0,-.5,u),0,0],tail:[-.55,0,0],hands:[V(-42,lerp(170,52,ease(u)),66),V(42,lerp(150,46,ease(u)),70)],feet:[V(-24,lerp(-12,5,u),lerp(30,24,u)),V(24,lerp(-20,2,u),lerp(10,18,u))]})}
    else {const s=t-land,cr=Math.exp(-5*s)*cos(9*s),settle=ease((s-.55)/.5),p=top(mb,BB.curves[0],lerp(.86,.74,ease((s-.35)/.75)),.027)
      const turnK=ease((s-1.05)/.45),out=pair.side,f=x.clone().multiplyScalar(1-turnK).addScaledVector(out,turnK);face(hero,p,f)
      if(s<.35)rigs.get(hero)({at:V(0,58-20*cr,4),lean:.55+.25*cr,head:[-.5-.1*cr,0,0],tail:[.3*cr-.1,0,0],hands:[V(-28,14,44),V(28,14,48)],feet:[V(-26,13,-16),V(26,13,-10)]})
      else if(s<1.15)hero.move(t,{mode:'balance',distance:(s-.35)*300})
      else hero.activity(t,'look',min(.99,(s-1.15)/3),1)}
    // neighbours
    const ps=top(mb,BB.curves[0],.42,.030);face(sit,ps,pair.side.clone().addScaledVector(x,-.45));sit.activity(t+2,t>land-.1&&t<land+1.1?'peek':'eat',t>land-.1&&t<land+1.1?min(1,(t-land+.1)/1.2):((t+.8)/4.6)%1,2)
    const ph=on(ma,BA.curves[0],.50).addScaledVector(n,-.022),sw=.17*sin(t*2.1),hy=n.clone().multiplyScalar(cos(sw)).addScaledVector(x,sin(sw)).normalize()
    face(hang,ph,pair.side,hy);rigs.get(hang)({at:V(0,-158,0),roll:PI,lean:0,head:[-.12+.1*sin(t*1.3),.35*sin(t*.9),0],tail:[PI/2+.1*sin(t*2.1-.6),0,0],hands:[V(52+8*sin(t*2.1-.8),-262,34),V(-50+10*sin(t*2.1-1.1),-276+12*sin(t*1.7),30)].reverse(),feet:[V(-34,-96,30),V(34,-90,24)].map(v=>v),bend:.8})
    if(nap){const pn=top(mb,BB.curves[1],.62,.026);face(nap,pn,pair.side.clone().addScaledVector(x,.3));nap.activity(t,'nap',.45,3)}
  }
  at(0)
  return {g,at,total:T.release+T.drop+2.6}
}
