import { BufferGeometry, Float32BufferAttribute, DynamicDrawUsage } from 'three'

// One narrow strip reefed against the first bay of each open sail. Both
// edges are tied down at every crosspiece, even on the strongest gust.
export function sailCloth({ L, W, bars }) {
  const vertices = [], indices = [], slack = []
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI * (.25 + i * .5), c = Math.cos(angle), s = Math.sin(angle)
    for (let j = 0; j <= bars * 2; j++) {
      const t = j / (2 * bars), y = L * (.2 + .8 * t)
      const first = vertices.length / 3
      for (const x of [.016, .016 + W/3]) {
        vertices.push(x*c-y*s, x*s+y*c, .012)
        slack.push(j % 2 ? t + i * 1.5 : -1)
      }
      if (j) indices.push(first-2,first-1,first, first,first-1,first+1)
    }
  }
  const geo = new BufferGeometry()
  const pos = new Float32BufferAttribute(vertices,3).setUsage(DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return {geo, update(time,gust){
    for (let i=0; i<slack.length; i++){
      const t = slack[i]
      if (t>=0) pos.setZ(i,.016 + (.003 + .007*gust)*(.5+.5*Math.sin(t*9-time*6)))
    }
    pos.needsUpdate=true
    geo.computeVertexNormals()
  }}
}

export function axleVolume(distance) {
  const x = Math.max(0,Math.min(1,(3.8-distance)/3))
  return x*x*(3-2*x)
}
