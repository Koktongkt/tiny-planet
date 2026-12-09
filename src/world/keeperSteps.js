import {R,height} from '../world.js'
import {datum,flights,localPoint,trailNormal} from './keeperTrail.js'
// Trim the existing ledge triangles with each four-sided tread footprint.
// Keep the original vertex colours on the polygons that survive the cut.
import * as THREE from 'three'
import {mulberry32} from './scatter.js'
import {stoneGeometry} from './keeperStone.js'

function split(poly, distance) {
  const inside=[],outside=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a.p),db=distance(b.p)
    ;(da>=0?inside:outside).push(a)
    if((da>=0)!==(db>=0)){
      const t=da/(da-db),v={p:a.p.clone().lerp(b.p,t),c:a.c.clone().lerp(b.c,t)}
      inside.push(v);outside.push(v)
    }
  }
  return [inside,outside]
}
export function approachSteps(bed,floorY) {
  // Each tread's footprint is cut along planes through the planet centre, as the treads themselves are
  // laid out (localPoint), so the notch walls stay over the tread edges however tall the rock above them.
  const treads=flights.map(({a,b,h})=>{
    const scale=p=>(p.y+datum)/datum // a point's map coordinates are p.x/scale, p.z/scale
    const edge=k=>({x0:a.x+k*a.w,dx:(b.x+k*b.w-a.x-k*a.w)/(b.z-a.z)})
    const L=edge(-1),Rt=edge(1)
    const level=p=>Math.sqrt((R+h)**2-p.x*p.x-p.z*p.z)-datum
    const box={z0:b.z,z1:a.z,x0:Math.min(a.x-a.w,b.x-b.w),x1:Math.max(a.x+a.w,b.x+b.w)}
    return {box,h,planes:[
      p=>(a.z+.015)*scale(p)-p.z,
      p=>p.z-(b.z-.015)*scale(p),
      p=>p.x-(L.x0-.02)*scale(p)-L.dx*(p.z-a.z*scale(p)),
      p=>(Rt.x0+.02)*scale(p)+Rt.dx*(p.z-a.z*scale(p))-p.x,
      p=>p.y-level(p)+.022]}
  })
  const positions=[],colors=[],p=bed.attributes.position,c=bed.attributes.color
  for(let i=0;i<p.count;i+=3){
    let polys=[[0,1,2].map(j=>({p:new THREE.Vector3().fromBufferAttribute(p,i+j),c:new THREE.Color().fromBufferAttribute(c,i+j)}))]
    for(const {box,planes} of treads){
      const mx=v=>v.p.x*datum/(v.p.y+datum),mz=v=>v.p.z*datum/(v.p.y+datum)
      if(polys.every(poly=>poly.every(v=>mz(v)>box.z1+.05)||poly.every(v=>mz(v)<box.z0-.05)||poly.every(v=>mx(v)>box.x1+.05)||poly.every(v=>mx(v)<box.x0-.05)))continue
      polys=polys.flatMap(poly=>{
        const saved=[];let remainder=poly
        for(const distance of planes){
          const [inside,outside]=split(remainder,distance)
          if(outside.length>=3)saved.push(outside)
          if(inside.length<3)break
          remainder=inside
        }
        return saved
      })
    }
    for(const poly of polys)for(let j=1;j<poly.length-1;j++)for(const v of [poly[0],poly[j],poly[j+1]]){
      positions.push(...v.p.toArray());colors.push(...v.c.toArray())
    }
  }
  const rock=new THREE.BufferGeometry()
  rock.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));rock.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));rock.computeVertexNormals()
  const steps=stoneGeometry(tri=>{
    const shoulderSlope=(a,b)=>(b[1]-a[1])/(.001+Math.hypot(b[0]-a[0],b[2]-a[2]))
    function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
    flights.forEach(({a,b,h},i)=>{
      const rows=[],rng=mulberry32(87+i*7919),hasMoss=rng()<.34
      const middle=(rng()-.5)*.45, depth=.35+.32*rng(), tilt=(rng()-.5)*.36
      const phase=rng()*Math.PI*2, reach=.71+.19*rng()
      const moss=['#96a773','#8f9f70','#a1ad79'][i%3]
      const rock=['#aaa69a','#a39f92','#afa799'][i%3]
      // Round the worn nose down into the tread below.
      for(let j=0;j<=12;j++){
        const u=j/6-1, margin=Math.abs(u)
        const chip=.009*Math.sin(i*3+j*.9)+.012*Math.sin(j*1.7+i)
        const rowsAt=[[-.005,-Math.min(.10,h-(flights[i-1]?.h??h-.025))-.012],
          [.028+chip,-.022],[.091+chip,-.007],[.48,-.004],[.98,.001],[1.045,.002]]
        rows.push(rowsAt.map(([t,d])=>{
          const x=THREE.MathUtils.lerp(a.x,b.x,t)+u*THREE.MathUtils.lerp(a.w,b.w,t)
          const z=THREE.MathUtils.lerp(a.z,b.z,t)
          return localPoint(x,z,h+d+.007*margin-.006*(1-margin*margin),R)
        }))
      }
      // Clip the colour boundary on the tread itself so the patches lie flush
      // with the cut stone. Leave bare stone around every patch.
      function coverage(u,v){
        const x=(u-middle)/reach
        const seam=depth+tilt*x+.055*Math.sin(x*5+phase)
        const width=.14*(1-x*x)+.055*Math.sin(x*7+phase)+.022*Math.cos(x*16-phase)
        return width-Math.abs(v-seam)
      }
      function paintTriangle(points,levels){
        const bare=[],green=[]
        for(let n=0;n<3;n++){
          const m=(n+1)%3,d=levels[n],e=levels[m]
          ;(d>0?green:bare).push(points[n])
          if((d>0)!==(e>0)){
            const boundary=points[n].map((v,k)=>THREE.MathUtils.lerp(v,points[m][k],d/(d-e)))
            bare.push(boundary);green.push(boundary)
          }
        }
        for(const [polygon,color] of [[bare,rock],[green,moss]]){
          for(let n=2;n<polygon.length;n++)tri(polygon[0],polygon[n-1],polygon[n],color)
        }
      }
      const depths=[-.005,.028,.091,.48,.98,1.045]
      for(let j=0;j<12;j++)for(let k=1;k<rows[j].length;k++){
        if(!hasMoss || (k!==3 && k!==4)){
          quad(rows[j][k-1],rows[j][k],rows[j+1][k],rows[j+1][k-1],k===1?'#8c887a':rock)
          continue
        }
        const rowAt=(col,t)=>rows[col][k-1].map((value,n)=>THREE.MathUtils.lerp(value,rows[col][k][n],t))
        for(let slice=0;slice<3;slice++){
          const t=slice/3,next=(slice+1)/3
          const v=THREE.MathUtils.lerp(depths[k-1],depths[k],t),w=THREE.MathUtils.lerp(depths[k-1],depths[k],next)
          const u=j/6-1,r=(j+1)/6-1
          const a=rowAt(j,t),b=rowAt(j,next),c=rowAt(j+1,next),d=rowAt(j+1,t)
          const la=coverage(u,v),lb=coverage(u,w),lc=coverage(r,w),ld=coverage(r,v)
          paintTriangle([a,b,c],[la,lb,lc]);paintTriangle([a,c,d],[la,lc,ld])
        }
      }
      for(const side of [-1,1]){
        const edge=rows[side<0?0:12]
        function bank(t){
          const z=THREE.MathUtils.lerp(a.z,b.z,t)
          const x=THREE.MathUtils.lerp(a.x,b.x,t)+side*(THREE.MathUtils.lerp(a.w,b.w,t)+.12+.045*Math.sin(9*z))
          const p=localPoint(x,z,h,R)
          const ground=localPoint(x,z,height(trailNormal(x,z)),R)[1]
          const ledge=floorY(p[0],p[2])
          p[1]=Math.max(ground-.012,Math.min(p[1]+.07,ledge-.01))
          return p
        }
        [2,3,4].forEach((k,j)=>{
          const ts=[.028,.091,.48,.98]
          quad(edge[k-1],edge[k],bank(ts[j+1]),bank(ts[j]),Math.abs(shoulderSlope(edge[k],bank(ts[j+1])))>.38?'#999589':'#a6a292')
        })
      }
    })
  })
  return {rock,steps}
}
