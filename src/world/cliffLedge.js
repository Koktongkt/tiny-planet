import * as THREE from 'three'
import { R, naturalHeight as height } from '../world.js'

// grounded: the base ring reaches down to the terrain. A slab spanning a gap (the arch over the Keeper's
// steps) floats instead, with a closed underside.
export function ledge([x,y,z,w,d,h],i,rng,origin,q,bankSlope=0,grounded=true,axes=null){
  const pos=[],colors=[],stone=new THREE.Color(['#ada99d','#918f86','#b5a997','#9e9b91'][i%4])
  const moss=new THREE.Color(['#96b75d','#87ac54','#a2bb60'][i%3])
  const sides=8,phase=rng()*.35
  const rim=Array.from({length:sides},(_,j)=>{
    const a=phase+2*Math.PI*(j+rng()*.32)/sides
    return [Math.cos(a)*(.88+rng()*.15),Math.sin(a)*(.88+rng()*.15),rng()-.5]
  })
  const seam=.34+.18*rng(),tilt=.11*(rng()-.5)
  const profile=[[.75,0],[1,.20],[.98,seam],[.91,seam+.036],[.995,seam+.077],[.95,.73],[.82,.91],[.75,.964],[.62,1]]
  const rings=profile.map(([radius,e],k)=>rim.map(([u,v,j])=>{
    const bedding=k>=2 && k<=4,r=radius+(bedding?.05*j:0)
    return [x+w*(r*u+.12*e),y+h*(e+j*(bedding?.14:.09)+u*(bedding?tilt:.045*e)),z+d*(v*r+.035*e)]
  }))
  // turned in plan: its own across and along axes as [ax,az],[dx,dz] (a rotation, so the faces keep their winding)
  if(axes)for(const ring of rings)for(const c of ring){
    const X=c[0]-x,Z=c[2]-z
    c[0]=x+X*axes[0][0]+Z*axes[1][0];c[2]=z+X*axes[0][1]+Z*axes[1][1]
  }
  if(grounded)for(const corner of rings[0]){
    const point=new THREE.Vector3(...corner).applyQuaternion(q).add(origin)
    const gap=Math.max(0,point.length()-R-height(point.normalize())+.16)
    corner[1]-=bankSlope ? Math.min(gap,.06) : gap
  }
  function tri(a,b,c,tint,tints=null){
    // Pitch the complete slab after colouring so its moss follows its surface.
    ;[a,b,c].forEach(([px,py,pz],k)=>{
      const t=tints?tints[k]:tint
      pos.push(px,py-bankSlope*(pz-z),pz)
      colors.push(t.r,t.g,t.b)
    })
  }
  const coverage=([px,py,pz])=>{
    const u=(px-x)/w,v=(pz-z)/d
    return (py-y)/h-.83+.15*Math.sin(4*u+2*v+i)*Math.cos(3*v-i)+.1*Math.sin(7*v-3*u+i*.7)+.045*Math.cos(13*u+11*v+i)+(h<.52?-.15:0)
  }
  const mixPoint=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
  const span=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  // the moss's own shade at a point, darker at its edge and fuller toward its middle, blended across each face
  const mossAt=level=>moss.clone().multiplyScalar(.84+.2*THREE.MathUtils.smoothstep(level,0,.3))
  // Faces the moss edge crosses are split finely along it, so the edge runs as a smooth curve and not in teeth;
  // the rest stay whole.
  function mossFace(a,b,c,rock,depth=0){
    const vertices=[a,b,c],levels=vertices.map(coverage)
    if(Math.max(...levels)<-.26)return tri(a,b,c,rock)
    const lo=Math.min(...levels),hi=Math.max(...levels),size=Math.max(span(a,b),span(b,c),span(c,a))
    if(depth<4&&lo<.02&&hi>-.02&&size>.13){
      const ab=mixPoint(a,b,.5),bc=mixPoint(b,c,.5),ca=mixPoint(c,a,.5)
      for(const face of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])mossFace(...face,rock,depth+1)
      return
    }
    const green=[],bare=[]
    vertices.forEach((p,j)=>{
      const next=(j+1)%3,d=levels[j],e=levels[next],polygon=d>=0?green:bare
      polygon.push([p,d])
      if((d>=0)!==(e>=0)){
        const edge=mixPoint(p,vertices[next],d/(d-e))
        green.push([edge,0]);bare.push([edge,0])
      }
    })
    for(let j=2;j<green.length;j++){const f=[green[0],green[j-1],green[j]];tri(...f.map(q=>q[0]),null,f.map(q=>mossAt(q[1])))}
    for(let j=2;j<bare.length;j++)tri(bare[0][0],bare[j-1][0],bare[j][0],rock)
  }
  for(let k=1;k<rings.length;k++)for(let j=0;j<sides;j++){
    const l=(j+1)%sides,lower=rings[k-1],upper=rings[k],face=k>=6&&i!==12?mossFace:tri
    const shade=[0,.72,.90,.64,.81,.99,1.04,1.08,.96][k]
    const col=stone.clone().multiplyScalar(shade*(.94+.10*rng()))
    face(lower[j],upper[j],upper[l],col);face(lower[j],upper[l],lower[l],col.clone().multiplyScalar(.95+.06*rng()))
  }
  if(!grounded){
    const under=new THREE.Color('#8a867b')
    for(let j=0;j<sides;j++)tri(rings[0][(j+1)%sides],[x,y,z],rings[0][j],under)
  }
  const cap=rings.at(-1),capFace=i===12?tri:mossFace
  for(let j=0;j<sides;j++)capFace(cap[j],[x+.12*w,y+h*1.01,z],cap[(j+1)%sides],stone)
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  g.computeVertexNormals();return g
}
