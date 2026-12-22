// Little dust puffs (skid heels, later footfalls / landings): one InstancedMesh in world space, 1 draw while any live.
// emit(pos, n, size) at a world point; step(dt, up) each frame (they drift up, grow, then shrink away).
import * as THREE from 'three'
const N = 24, _m = new THREE.Matrix4(), _v = new THREE.Vector3()
export function makePuffs(color = '#e8dcc4') {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color }), N)
  mesh.frustumCulled = false; mesh.visible = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  const P = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 1, life: 0, s: 0 }))
  let head = 0, surface='dirt'
  const rotation=new THREE.Matrix4()
  return { mesh,
    emit(pos, n, size, spread = 1, kind='dirt') {
      surface=kind
      mesh.material.color.set(kind==='wet'?'#b6ebfa':kind==='grass'?'#81b646':color)
      if(kind!=='dirt')n*=2
      for (let i = 0; i < n; i++) { const o = P[head]; head = (head + 1) % N
      o.p.copy(pos).add(_v.set(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(size * 2 * spread)); o.v.set(Math.random() - 0.5, 0.6 + Math.random() * 0.4, Math.random() - 0.5).multiplyScalar(size * (kind==="wet"?13:kind==="grass"?9:3.5))
      o.t = 0; o.life = 0.45 + Math.random() * 0.25; o.s = size * (0.7 + Math.random() * 0.6) } },
    step(dt, up) { let alive = 0
      for (let i = 0; i < N; i++) { const o = P[i]; let r = 0
        if (o.t < o.life) { o.t += dt; const k = o.t / o.life; _v.copy(o.v)
          if(surface!=='dirt')_v.y-=o.t*.51
          if (up) _v.applyQuaternion(up); o.p.addScaledVector(_v, dt); r = o.s * Math.sin(Math.min(1, k) * Math.PI) * (0.6 + 0.6 * k); if (r > 0) alive++ }
        if(surface==='grass')_m.makeScale(.38*r,1.6*r,.32*r).premultiply(rotation.makeRotationZ(i*2.4+o.t*7))
        else if(surface==='wet')_m.makeScale(.49*r,.81*r,.49*r)
        else _m.makeScale(r,r,r)
        if(up&&surface!=='dirt')_m.premultiply(rotation.makeRotationFromQuaternion(up))
        _m.setPosition(o.p); mesh.setMatrixAt(i, _m) }
      mesh.instanceMatrix.needsUpdate = true; mesh.visible = alive > 0 } }
}
