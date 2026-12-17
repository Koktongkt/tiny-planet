import * as THREE from 'three'

// Bearings in the shrine's frame. Keep the gate opening (+z) and dig (-z)
// between the roots. The outermost ring is below the level clearing.
export const roots = [[.77,1.18],[1.52,1.43],[2.38,1.25],[2.91,.98],[3.99,1.32],[4.76,1.48],[5.54,1.19]]
export function elderBark(k,o) {
  // Metres in the local frame, converted to the tree kit's room scale.
  const rings = [
    [-.09,.70,1.04],[.004,.67,1],[.036,.637,.89],[.084,.596,.72],[.13,.566,.56],
    [.21,.542,.40],[.34,.515,.23],[.58,.477,.095],[.88,.454,.021],
    [1.14,.435,0],[1.47,.42,0],[1.8,.416,0],[2.04,.45,0],[2.27,.32,0],[2.41,.04,0]
  ]
  const count = o.orbit?32:[112,80,48][o.tier]
  const pos=[],idx=[],tones=[]
  rings.forEach(([y,r,spread],i)=>{
    for(let j=0;j<count;j++){
      const a=j*Math.PI*2/count
      const grain=a+.055*Math.sin(3*y+2*a)+y*.045
      const flute=.52*Math.cos(11*grain)+.3*Math.cos(19*grain+1)+.18*Math.cos(28*grain)
      let foot=0
      for (const [bearing,length] of roots) {
        const bend=.16*spread*spread*Math.sin(4*bearing)+.05*Math.sin(5*spread+bearing)
        const lobe=Math.exp((Math.cos(a-bearing-bend)-1)*(26+68*spread))
        const reach=length-.64
        // A smaller fork emerges from one shoulder, tapering under the grass.
        const side=Math.sin(4*bearing)>0?-1:1
        const fork=Math.exp((Math.cos(a-bearing-bend+side*.34*spread)-1)*115)
        foot+=reach*(lobe+fork*.68*spread*spread)
      }
      const radius=r+spread*foot+(.017+.013*spread)*flute
      pos.push((Math.sin(a)*radius+.035*Math.sin(y*3))*.8,(y+.05)*.8,Math.cos(a)*radius*.8)
      tones.push(1+.23*flute+.063*Math.sin(4*grain))
      if(i){
        const b=i*count+j,c=i*count+(j+1)%count
        idx.push(b-count,c-count,b,c-count,c,b)
      }
    }
  })
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  k.add(g,[0,0,0],'#996847',{shade:.25,hi:.18})
  const colors=k.parts.at(-1).geo.attributes.color
  idx.forEach((j,i)=>colors.setXYZ(i,colors.getX(i)*tones[j],colors.getY(i)*tones[j],colors.getZ(i)*tones[j]))
  g.dispose()
}
