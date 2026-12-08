// Profiled rows form the V-cuts in the dressed stone. Both column halves sample
// the same fracture and radius function, including where the wave crosses it.
import * as THREE from 'three'

export function stoneGeometry(build) {
  const positions = [], colors = []
  function triangle(a,b,c,hex) {
    positions.push(...a,...b,...c)
    const tint = new THREE.Color(hex)
    for(let i=0;i<3;i++) colors.push(tint.r,tint.g,tint.b)
  }
  build(triangle)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions,3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}
export function column(upper) {
  return stoneGeometry(tri => {
    const count=48, rings=[]
    for(let j=0;j<=count;j++) {
      const a=2*Math.PI*j/count, wave=.28+.055*Math.sin(2*a+.3)
      const fracture=.30+.037*Math.sin(3*a+.4)+.012*Math.sin(7*a)
      const lo=upper?fracture:.082, hi=upper?.51:fracture
      const profile=[wave-.026,wave-.02,wave-.014,wave+.004,wave+.010,wave+.016]
      const ys=[lo,...profile.map(y=>THREE.MathUtils.clamp(y,lo,hi)),hi]
      const corner=Math.cos(Math.PI/12)/Math.cos((a+Math.PI/12)%(Math.PI/6)-Math.PI/12)
      rings.push(ys.map(y=>{
        const groove=Math.max(0,1-Math.min(Math.abs(y-wave+.02),Math.abs(y-wave-.010))/.006)
        const r=(.110-.019*y-.009*groove)*corner
        return [r*Math.cos(a),y,r*Math.sin(a)]
      }))
    }
    for(let i=0;i<count;i++) {
      const l=rings[i],r=rings[i+1]
      for(let k=1;k<l.length;k++) {
        const col=[2,5].includes(k)?'#827966':'#e6ddc5'
        tri(l[k-1],l[k],r[k],col);tri(l[k-1],r[k],r[k-1],col)
      }
      tri(l.at(-1),[0,upper?.51:.30,0],r.at(-1),'#f3ead6')
      tri(l[0],r[0],[0,upper?.30:.082,0],'#f3ead6')
    }
  })
}
export function plinth() {
  return stoneGeometry(tri=>{
    const rings=[]
    for(let i=0;i<=64;i++) {
      const a=2*Math.PI*i/64, x=Math.cos(a), z=Math.sin(a)
      const k=1/Math.max(Math.abs(x),Math.abs(z),.73*(Math.abs(x)+Math.abs(z)))
      const px=.16*x*k,pz=.14*z*k, wave=.004*Math.sin(px*47)
      const rows=[[0,.96],[.008,1],[.022+wave,1],[.026+wave,.968],[.030+wave,1],[.041+wave,1],[.045+wave,.965],[.049+wave,1],[.065,1],[.072,.95]]
      rings.push(rows.map(([y,r])=>[px*r,y+.0016*Math.sin(a*7),pz*r]))
    }
    for(let i=0;i<64;i++) {
      const a=rings[i],b=rings[i+1]
      for(let j=1;j<a.length;j++){
        const c=j<2?'#aaa08b':[3,6].includes(j)?'#a09580':'#d8c8ad'
        tri(a[j-1],a[j],b[j],c);tri(a[j-1],b[j],b[j-1],c)
      }
      tri(a.at(-1),[0,.072,0],b.at(-1),'#dfd1ba')
    }
  })
}
