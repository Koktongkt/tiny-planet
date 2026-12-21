import {west,east} from './world/harbourPlan.js'
import {yardWear, pathGrass, inField} from './world/meadowLayout.js'
import { woodland, turns, walks } from './world/forestLayout.js'
import { northWalks } from './world/northWood.js'
import { KeeperCourt, KeeperWaterline } from './KeeperCourt.jsx'
import { outsideKeeperRocks } from './world/keeperLayout.js'
// round6 (lazy chunk): trail edge stones, river-bank pebbles, stepping stones + marker stakes at the jump spots
import * as THREE from 'three'
import { FARM_TURN_OFF } from './world/millLayout.js'
import { riverNear } from './world/river.js'
import { trailTexture } from './world/trailTexture.js'
import { WATER_DROP } from './world/shoreSetting.js'
import { useLook } from './world/useLook.js'
import { OLD_WORLD } from './world/flag.js'
import React, { useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Outlines } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, K, deckHeight, LANDING_TREAD, villageBridgeBlend, place, pathDir, streamDir, streamHalf, waterAt, onBridge, JUMPS, JUMP_HALF, BRIDGES, height, wind, toonRamp } from './world.js'
import { toon, paint, C, CC, T, INK, MAT, Surface } from './common.jsx'
import { STAIR, SHRINE_SPIN } from './world/village.js'
// round6: edge stones along the trail, pebbles on the river banks, stepping stones + marker stakes at the jump spots.
// One instanced mesh for every stone (8-tri octahedra) and one for the stakes: +2 draw calls, ~6k triangles.
export function RiverStones({ colliders: COLLIDERS, houses: HOUSES, touch: TOUCH }) {
  const { stones, stakes, slabs } = useMemo(() => { let sd_ = 99; const rnd = () => (sd_ = (sd_ * 16807) % 2147483647) / 2147483647 // own RNG: leaves the world scatter sequence untouched
    const COLLIDERS_NEAR = (m) => COLLIDERS.some(c => m.angleTo(c.n) < c.r + 0.004)
    const st = [], sk = [], o = new THREE.Object3D(), c = new THREE.Color(), tan = new THREE.Vector3(), side = new THREE.Vector3()
    const put = (n, s, h, col, spin) => { if (waterAt(n, -0.02) && col !== 'step') return; const p = place(n, -0.01, spin); st.push({ p, s, h, c: col === 'step' ? C('#d8d0c0').multiplyScalar(0.95 + rnd() * 0.08) : c.set(col).multiplyScalar(0.85 + rnd() * 0.25).clone() }) }
    const along = (f, step, halfFn, skipP, cols, fringe) => { for (let t = 0; t < Math.PI * 2; t += step) { const n = f(t).normalize(); tan.copy(f(t + 0.004)).normalize().sub(n).normalize(); side.crossVectors(tan, n).normalize()
      for (const sd of [-1, 1]) { if (rnd() < skipP) continue; const hw = halfFn(t) + fringe * (0.5 + rnd()); const m = n.clone().addScaledVector(side, sd * hw / R).addScaledVector(tan, (rnd() - 0.5) * step * 0.6).normalize()
        if (onBridge(m) || HOUSES.some(h => h.distanceTo(m) < 0.11 * K) || COLLIDERS_NEAR(m)) continue; put(m, 0.022 + rnd() * 0.03, 0.45 + rnd() * 0.35, cols[Math.floor(rnd() * cols.length)], rnd() * 6) } } }
    along(pathDir, 0.0042, (t) => 0.17 * (1 + 0.08 * Math.sin(t * 13)), TOUCH ? 0.66 : 0.55, ['#cfc3b0', '#b8ad9c', '#d9cfbd'], 0.03)
    const trailStoneCount = st.length
    along(streamDir, 0.0045, streamHalf, TOUCH ? 0.66 : 0.55, ['#a59a88', '#8f8778', '#c2b7a4'], 0.04)
    const bankStoneEnd = st.length, near = { d: 0, half: 0, u: 0, side: 1 }
    // From the plunge pool down past the mill to the village bridge the banks keep about one pebble in four.
    const sparseBank = (n) => { const u = riverNear(n, near).u; return u > .12 && u < .34 }
    for (const j of JUMPS) { const n = j.c; for (const sd of [-1, 1]) { const bank = JUMP_HALF + 0.02; for (const [a, o_, s] of [[0, 0.02, 0.07], [0.09, 0.11, 0.05], [-0.08, 0.1, 0.045]]) put(n.clone().addScaledVector(j.side, sd * (bank + o_) / R).addScaledVector(j.tan, a / R).normalize(), s, 0.32, 'step', rnd() * 6)
      if (outsideKeeperRocks(n)) sk.push(place(n.clone().addScaledVector(j.side, sd * (bank + 0.17) / R).addScaledVector(j.tan, (sd * 0.16) / R).normalize(), -0.01, rnd() * 6)) } }
    // the Peak stair (new layout): one level stone slab per step in the stepping stones' colour, a pebble at alternate ends
    const sl = []
    if (OLD_WORLD && STAIR) STAIR.steps.forEach(({ n, up }, i) => { const sd = new THREE.Vector3().crossVectors(n, up)
      sl.push({ pos: n.clone().multiplyScalar(R + height(n)), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(sd, n, up)), yaw: (rnd() - 0.5) * 0.1, w: 0.46 + rnd() * 0.08, c: C('#d8d0c0').multiplyScalar(0.9 + rnd() * 0.12) })
      const e = i % 2 ? 1 : -1; put(n.clone().addScaledVector(sd, e * 0.3 / R).normalize(), 0.045 + rnd() * 0.02, 0.6, 'step', rnd() * 6) })
    const clustered = st.filter(({ p }, index) => {
      if (!outsideKeeperRocks(p.n)) return false
      if (!OLD_WORLD && index < trailStoneCount && Math.sin(p.n.x*120 + p.n.z*80) < .68) return false
      if (!OLD_WORLD && index < trailStoneCount && inField(p.n) && (yardWear(p.n) > .1 || pathGrass(p.n) < .9)) return false
      if (!OLD_WORLD && index >= trailStoneCount && index < bankStoneEnd && sparseBank(p.n) && Math.sin(p.n.x*157 + p.n.y*113 + p.n.z*89) < .7) return false
      const weight = villageBridgeBlend(p.n)
      const pocket = Math.sin(93 * p.n.x + 71 * p.n.y)
      return pocket > weight * 1.65 - 1
    })
    return { stones: clustered, stakes: sk, slabs: sl }
  }, [])
  // ship trim: stones + stakes baked into ONE static vertex-coloured mesh (was two instanced meshes): -1 draw call
  const merged = useMemo(() => { const o = new THREE.Object3D(), parts = []
    const tint = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < a.length; k += 3) { a[k] = c.r; a[k + 1] = c.g; a[k + 2] = c.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
    const base = new THREE.OctahedronGeometry(1, 0); base.translate(0, 0.25, 0); base.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(base.attributes.position.count * 2), 2))
    stones.forEach((s, i) => { o.position.copy(s.p.pos); o.quaternion.copy(s.p.q); o.scale.set(s.s, s.s * s.h, s.s * (0.8 + (i % 5) * 0.08)); o.updateMatrix(); parts.push(tint(base.clone().applyMatrix4(o.matrix), s.c)) })
    const col = (g, h) => { g.attributes.uv.array.fill(0); return tint(g, C(h)) }
    const stake = mergeGeometries([col(new THREE.BoxGeometry(0.022, 0.2, 0.022).translate(0, 0.1, 0), '#8a5a3c'), col(new THREE.BoxGeometry(0.004, 0.035, 0.05).translate(0.012, 0.17, 0.025), '#d9534f'), col(new THREE.BoxGeometry(0.026, 0.012, 0.026).translate(0, 0.2, 0), '#6e4a33')].map(g => g.toNonIndexed()))
    stakes.forEach(p => { o.position.copy(p.pos); o.quaternion.copy(p.q); o.scale.setScalar(1); o.updateMatrix(); parts.push(stake.clone().applyMatrix4(o.matrix)) })
    // stair slabs: top 0.06 above the ground at the step centre, deep enough to cover the downhill edge (slopes up to ~1)
    const slab = new THREE.BoxGeometry(1, 0.22, 0.24).translate(0, -0.05, 0).toNonIndexed(), _y = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0)
    slabs.forEach(b => { o.position.copy(b.pos); o.quaternion.copy(b.q).multiply(_y.setFromAxisAngle(_up, b.yaw)); o.scale.set(b.w, 1, 1); o.updateMatrix(); parts.push(tint(slab.clone().applyMatrix4(o.matrix), b.c)) })
    if (OLD_WORLD && PS.g) parts.unshift(PS.g.toNonIndexed())
    const g = mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)); g.computeBoundingSphere(); return g }, [])
  const mat = useMemo(() => (OLD_WORLD && PS.m) || paint(toon('#ffffff', { vertexColors: true }), 0.12, true, 14), [])
  useEffect(() => { if (OLD_WORLD && PS.g) PS.merged = true; return () => { PS.merged = false } }, [])
  return <mesh geometry={merged} material={mat} />
}
// ribbon along a curve. width: half-width (number or fn(t)); cross: [u in -1..1, colour?] columns across it
// Align the sand and stone approaches at both wide crossings.
function crossing(n) {
  if (OLD_WORLD) return null
  if (n.distanceToSquared(BRIDGES[1].c) < (1.65/R)**2) return BRIDGES[1]
  return villageBridgeBlend(n) ? BRIDGES[0] : null
}
function ribbon(f, width, lift, N = 500, skip, cross = [[-1], [1]], liftFn, colourFn) {
  const pos = [], uv = [], idx = [], col = [], hasC = cross.some(c => c[1]), cc = cross.map(c => c[1] ? C(c[1]) : null), M = cross.length
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2, n = f(t).normalize(), n2 = f(t + 0.01).normalize()
    if (n2.distanceToSquared(n)<1e-15) n2.copy(n).multiplyScalar(2).sub(f(t-.01).normalize())
    const tan = n2.clone().sub(n).normalize(), side = new THREE.Vector3().crossVectors(tan, n).normalize()
    const wob = typeof width === 'function' ? width(t, n) : width * (1 + 0.12 * Math.sin(t * 13))
    const landing = f === pathDir ? crossing(n) : null
    const along = landing ? n.dot(landing.tan) * R : 0
    const approach = landing ? 1 - THREE.MathUtils.smoothstep(
      Math.abs(along) - landing.L / 2 - 2 * LANDING_TREAD, .04, .55
    ) : 0
    const farmMouth = !OLD_WORLD && f === pathDir ? farmOpening(t) : 0
    cross.forEach(([u], j) => {
      const d = n.clone().addScaledVector(side, u * wob / R).normalize()
      if (approach > 0) {
        // Square up to the outer stone, allowing for the transparent fringe in the sand texture.
        const width = (landing.halfWidth + .006) / .89
        const sign = Math.sign(side.dot(landing.side))
        const aligned = landing.c.clone().addScaledVector(landing.tan, along / R)
          .addScaledVector(landing.side, sign * u * width / R).normalize()
        d.lerp(aligned, approach).normalize()
      }
      const opening = woodland && f === pathDir && u>0
        ? 1-THREE.MathUtils.smoothstep(Math.min(Math.abs(t-turns[0]),Math.abs(t-turns[1])),.009,.017) : 0
      const surfaceU = u<0 ? u*(1-farmMouth) : u*(1-opening)
      pos.push(...d.multiplyScalar(R + height(d) + (skip && skip(d) ? coveredTrailLift(d, u, t, n) : liftFn ? liftFn(u, t, n) : lift)).toArray()); uv.push(surfaceU * 0.5 + 0.5, t * 20); if (hasC) { const c = colourFn ? colourFn(n, surfaceU, t, cc[j]) : cc[j]; col.push(c.r, c.g, c.b) } })
    // Stop beneath each landing. The existing timber span carries the route across the bay.
    if (!OLD_WORLD && f === pathDir && n.y < Math.sin(-.63)) {
      const dock=n.z>0?west:east
      if (n.dot(dock.fwd)*R > dock.start*n.dot(dock.n)) continue
    }
    if (i < N) for (let j = 0; j < M - 1; j++) { const k = i * M + j; idx.push(k, k + 1, k + M, k + 1, k + M + 1, k + M) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (hasC) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
// round6: a packed-dirt trail with defined edges: dark trodden rims, a lighter crown, a faint wheel-rut either side
// (vertex colours on one ribbon: no extra draw call), plus edge stones / grass fringe from RiverStones + edgeveg
const PATH_X = [[-1, '#8a6c46'], [-0.86, '#a4855a'], [-0.72, '#c9ad7c'], [-0.4, '#bf9f6e'], [-0.28, '#d6bd8c'], [0.28, '#d6bd8c'], [0.4, '#bf9f6e'], [0.72, '#c9ad7c'], [0.86, '#a4855a'], [1, '#8a6c46']]
// ship trim: the trail ribbon and the stones share one mesh once RiverStones has built (-1 draw call); Path hides itself then
const PS = { g: null, m: null, merged: false }
// Open the farm-facing verge at the two spur mouths so a dark edge never crosses their sand.
function farmOpening(t) {
  const offset=t-BRIDGES[0].t
  const distance=Math.min(Math.abs(offset-FARM_TURN_OFF.mill-.007),Math.abs(offset-FARM_TURN_OFF.hut-.007))
  return 1-THREE.MathUtils.smoothstep(distance,.009,.019)
}
function coveredTrailLift(d, u, t, n) {
  const bridge = crossing(n)
  if (!bridge) return -.3
  const along = Math.abs(d.dot(bridge.tan)) * R
  // Keep the sand visible right up to each threshold, then tuck it beneath the timber.
  const landing = THREE.MathUtils.smoothstep(along, bridge.L / 2 - .13, bridge.L / 2 - .035)
  return THREE.MathUtils.lerp(-.3, trailLift(u, t, n), landing)
}
function landingWidth(t, n) {
  const blend = !OLD_WORLD && crossing(n)===BRIDGES[1] ? 1-THREE.MathUtils.smoothstep(n.distanceTo(BRIDGES[1].c)*R,.75,1.65) : villageBridgeBlend(n)
  return 0.17 * (1 + 0.08 * Math.sin(t * 13)) + blend * (.090 + .008 * Math.sin(t * 79))
}
function trailLift(u) {
  if (OLD_WORLD) return .045 - .012 * Math.max(0, Math.abs(u) - .85) / .15
  return .011 + .003 * (1 - u*u)
}

// The square starts at #f2d7a1 and mixes in #bb9d72 on worn shoulders.
const sandCentre = C('#f2d7a1'), sandShoulder = sandCentre.clone().lerp(C('#bb9d72'), .43), tread = new THREE.Color()
function sandColour(n, u, t, original) {
  if (OLD_WORLD) return original
  const shoulder = THREE.MathUtils.smoothstep(Math.abs(u) + .07*Math.sin(t*61 + u*3), .32, .97)
  return tread.copy(sandCentre).lerp(sandShoulder, shoulder)
    .multiplyScalar(1 + .025*Math.sin(89*t + u*7) + .02*Math.cos(31*t-u*4))
}

export function trailGeometry() {
  const path = ribbon(pathDir, landingWidth, .014, 900, onBridge, PATH_X, trailLift, sandColour)
  if (!OLD_WORLD) {
    // An integral repeat count closes the tile at the world loop seam.
    const uv = path.attributes.uv
    for (let i=0;i<uv.count;i++) uv.setY(i,uv.getY(i) * 96 / (40*Math.PI))
  }
  if (!woodland) return path
  // Reuse the main trail material. The ends sit below its centre at
  // junctions, so the existing road stays uninterrupted.
  const branches = walks.map((curve,i)=>{
    const tau=2*Math.PI
    const at=t=>curve.getPoint(Math.min(1,t/tau))
    const width=t=>(i ? .144 : .17) * (1+.038*Math.sin(5*t))
    const lift=(u,t)=>.009+.003*(1-u*u)-.005*(1-THREE.MathUtils.smoothstep(Math.min(t,tau-t),0,.22))
    const g=ribbon(at,width,0,i?32:154,null,PATH_X,lift,sandColour)
    const uv=g.attributes.uv
    for(let k=0;k<uv.count;k++) uv.setY(k,uv.getY(k)*(i?3:15)/(40*Math.PI))
    return g
  })
  // The north wood's lane and loops (world/northWood.js): the same sand, ends tucked under the road and the lane.
  const tau=2*Math.PI
  const north = northWalks.map(curve=>{
    const length=curve.getLength()*R,steps=Math.ceil(length/.09)
    const at=t=>curve.getPoint(Math.min(1,t/tau))
    const width=t=>.15*(1+.04*Math.sin(5*t+1))
    const lift=(u,t)=>.009+.003*(1-u*u)-.005*(1-THREE.MathUtils.smoothstep(Math.min(t,tau-t),0,.22))
    const g=ribbon(at,width,0,steps,null,PATH_X,lift,sandColour)
    const uv=g.attributes.uv
    for(let k=0;k<uv.count;k++) uv.setY(k,uv.getY(k)*Math.max(1,Math.round(length/.9))/(40*Math.PI))
    return g
  })
  const merged=mergeGeometries([path,...branches,...north])
  for (const g of [path,...branches,...north]) g.dispose()
  return merged
}
export function Path() {
  const g = useMemo(() => (PS.g = trailGeometry()), [])
  const ref = useRef()
  const m = useMemo(() => {
    const material = toon('#ffffff', {vertexColors:true, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4})
    if (!OLD_WORLD) {
      material.map = trailTexture()
      material.alphaTest = .48
    }
    return PS.m = paint(material,.1,true,8)
  }, [])
  useEffect(() => () => m.map?.dispose(), [m])
  useFrame(() => { if (ref.current) ref.current.visible = !PS.merged })
  return <mesh ref={ref} geometry={g} material={m} />
}
function LegacyStream() {
  const g = useMemo(() => ribbon(streamDir, (t) => streamHalf(t), -0.012 - WATER_DROP, 1200, null, [[-1], [-0.6], [0], [0.6], [1]]), [])
  // round6: deeper colour toward the middle, a dark bank line + bright foam at the edges, two layers of drifting flow streaks
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uTime: wind.time, uN: { value: 0 }, uD: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -3,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uTime,uN,uD; void main(){ float e = abs(vUv.x-.5)*2.;
      vec3 c = mix(vec3(.1,.31,.5), vec3(.27,.56,.72), smoothstep(.1,.8,e));
      float w = sin(vUv.x*9.+vUv.y*.3)*1.5;
      float f = sin(vUv.y*1.3 - uTime*2.2 + w); float f2 = sin(vUv.y*3.1 - uTime*3.4 + vUv.x*17. + w*.6);
      c = mix(c, vec3(.78,.93,1.), smoothstep(.86,.93,f)*.7*(1.-e*.5)); c = mix(c, vec3(.55,.8,.92), smoothstep(.9,.97,f2)*.5);
      c = mix(c, vec3(.92,.98,1.), smoothstep(.82,.9,e)*(.7+.3*sin(vUv.y*4.-uTime*3.)));
      c = mix(c, vec3(.29,.24,.2), smoothstep(.93,.985,e));
      c = mix(c, c*vec3(1.,.8,.75)+vec3(.12,.04,.06), uD*.5); c = mix(c, vec3(.1,.16,.32)+vec3(.15,.13,.05)*smoothstep(.85,.93,f), uN*.8);
      gl_FragColor = vec4(c,1.); }` }), [])
  useFrame(() => { m.uniforms.uN.value = T.night; m.uniforms.uD.value = T.dusk })
  return <mesh geometry={g} material={m} />
}
export function Stream() { return OLD_WORLD ? <LegacyStream /> : <ShapedStream /> }
// look A river: the shared water look with flow marks, shallows by its banks (src/world/waterLook.js)
function ShapedStream() { const L = useLook(); return L ? <ShapedStreamL L={L} /> : null }
function ShapedStreamL({ L: { bakeShore, shoreWater } }) {
  const g = useMemo(() => bakeShore(ribbon(streamDir, (t) => streamHalf(t), -0.012 - WATER_DROP, 1200, null, [[-1], [-0.6], [0], [0.6], [1]])), [])
  const m = useMemo(() => shoreWater({ flow: true }), [])
  useFrame(() => { m.uniforms.uN.value = T.night; m.uniforms.uD.value = T.dusk; m.uniforms.uRain.value = T.rain || 0 })
  return <><mesh geometry={g} material={m} /><KeeperWaterline water={g} /></>
}

// the 11 planks merged into one mesh (same shapes / tilts): 2 draw calls per bridge instead of 22
const planksFor = (BL, halfWidth) => { const planks = Math.round(BL * 16), a = []; for (let k = 0; k < planks; k++) { const u = (k / (planks - 1) - 0.5) * BL, y = 0.035 + 0.07 * Math.cos((u / BL) * Math.PI); const g = new THREE.BoxGeometry(halfWidth * 2, 0.022, BL / planks * .9); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.sin((u / BL) * Math.PI) * 0.35, (k % 2 ? 0.03 : -0.03), 0))); g.translate(0, y, u); a.push(g) } return mergeGeometries(a) }
// round6: posts + handrails follow the (longer) arched deck, merged into one mesh: 2 draw calls instead of 14
const railsFor = (b) => { const BL = b.L, halfWidth = b.halfWidth; const a = [], posts = [-0.47, -0.16, 0.16, 0.47].map(u => u * BL / 1.0), y = (u) => deckHeight(b, u)
  for (const s of [-1, 1]) { for (const u of posts) a.push(new THREE.BoxGeometry(0.024, 0.15, 0.024).translate(s * halfWidth, y(u) + 0.065, u))
    for (let k = 0; k < posts.length - 1; k++) { const u0 = posts[k], u1 = posts[k + 1], y0 = y(u0) + 0.13, y1 = y(u1) + 0.13, L = Math.hypot(u1 - u0, y1 - y0); const g = new THREE.BoxGeometry(0.02, 0.018, L + 0.02); g.rotateX(-Math.atan2(y1 - y0, u1 - u0)); g.translate(s * halfWidth, (y0 + y1) / 2, (u0 + u1) / 2); a.push(g) } }
  return mergeGeometries(a) }
// Make each board follow the slope between its ends. A continuous timber bed supports the seams.
function villageDeck(b, tint) {
  const parts = [], count = Math.ceil(b.L / .062), step = b.L / count
  const top = z => deckHeight(b, z)
  for (let i = 0; i < count; i++) {
    const z = -.5 * b.L + i * step, h0 = top(z), h1 = top(z + step)
    const slope = -Math.atan2(h1 - h0, step), pitch = Math.hypot(step, h1 - h0)
    const board = new THREE.BoxGeometry(2 * b.halfWidth, .021, pitch - .0035)
    board.rotateX(slope).translate(0, (h0 + h1) / 2, z + step / 2)
    const bed = new THREE.BoxGeometry(2 * b.halfWidth - .012, .037, pitch + .008)
    bed.rotateX(slope).translate(0, (h0 + h1) / 2 - .023, z + step / 2)
    // A few narrow grain runs pick up the direction of the sawn timber.
    if (i % 3 !== 1) {
      const w = b.halfWidth > .13 ? .08 + .09 * ((i * .618) % 1) : .052
      const grain = new THREE.CircleGeometry(1, 8)
      grain.scale(w, .0018, 1).rotateX(-Math.PI / 2).rotateX(slope)
      grain.translate(Math.sin(i * 2.31) * Math.min(.085,b.halfWidth*.42), (h0+h1)/2 + .0113, z + step * .53)
      parts.push(tint(grain,'#a5734b'))
    }
    const joint = new THREE.BoxGeometry(b.halfWidth * 2 - .004, .002, .004)
    joint.rotateX(slope).translate(0,h0 + .0108,z + .002)
    parts.push(tint(joint,'#70503b'))
    parts.push(tint(board, ['#bc8659', '#b07c51', '#b98255'][i % 3]), tint(bed, '#865a3a'))
  }
  return mergeGeometries(parts)
}
export function footbridgeGeometry(b) {
  const tint = (g, h) => { g = g.index ? g.toNonIndexed() : g; const c = C(h), a = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < a.length; k += 3) { a[k] = c.r; a[k + 1] = c.g; a[k + 2] = c.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g }
    const boards = b.halfWidth > .13 ? villageDeck(b, tint) : tint(planksFor(b.L, b.halfWidth), '#b07a4f')
    const parts = b.halfWidth > .13 ? [boards] : [boards, tint(railsFor(b), '#8a5a3c')]
    if (b.halfWidth > .13) {
      // Both wide crossings share the terrace deck profile and the original
      // top of the cap at deck + .156. Keep the timber inside that envelope.
      for (const end of [-1,1]) {
        b.landingTops[end < 0 ? 0 : 1].forEach((y,i)=>{
          const z=end*(b.L/2+(i+.5)*LANDING_TREAD)
          const tread=new THREE.BoxGeometry(b.halfWidth*2+.012*i,.10,LANDING_TREAD+.006)
          parts.push(tint(tread.translate(0,y-.05,z),i?'#bca384':'#af987b'))
        })
      }
      for(const side of [-1,1]){
        const x=side*b.halfWidth
        const posts=[-.47,-.16,.16,.47].map(t=>t*b.L)
        for(const end of [-1,1]){
          for(let i=0;i<3;i++){
            const stone=new THREE.BoxGeometry(.13-.014*i,.074,.15-.012*i)
            parts.push(tint(stone.translate(x*.88,-.132+i*.073,end*b.L*.46),i===1?'#948975':'#b0a089'))
          }
        }
        posts.forEach((z,i)=>{
          const y=deckHeight(b,z)
          parts.push(tint(new THREE.BoxGeometry(.043,.204,.043).translate(x,y+.035,z),'#925f36'))
          parts.push(tint(new THREE.BoxGeometry(.056,.019,.056).translate(x,y+.1465,z),'#d29e59'))
          const peg=new THREE.CylinderGeometry(.005,.005,.004,8).rotateZ(Math.PI/2)
          parts.push(tint(peg.translate(x+side*.022,y+.121,z),'#5e4436'))
          if(!i)return
          const a=posts[i-1],h=deckHeight(b,a)
          for(const [offset,thickness,color] of [[-.052,.079,'#835439'],[.06,.016,'#ac7645'],[.12,.032,'#cb9152']]){
            const beam=new THREE.BoxGeometry(.036,thickness,Math.hypot(z-a,y-h)+.003)
            parts.push(tint(beam.rotateX(-Math.atan2(y-h,z-a)).translate(x,(y+h)/2+offset,(z+a)/2),color))
          }
        })
      }
    }
    return mergeGeometries(parts)
}
export function Bridge({ b, Basis, DM }) {
  const DECK = useMemo(() => footbridgeGeometry(b), [b])
  const mat = useMemo(() => paint(toon('#ffffff', { vertexColors: true }), 0.18, true, 12), [])
  return <Basis n={b.c} fwd={b.tan} lift={0.0}>
    <mesh geometry={DECK} material={mat}><Outlines thickness={0.007} color={INK} /></mesh>
  </Basis>
}

export function Laundry({ Basis, DM, SPOTS }) {
  const A = SPOTS.laundryA, B = SPOTS.laundryB, f = B.clone().sub(A), mid = A.clone().add(B).normalize(), len = A.angleTo(B) * R
  const cloth = useRef([])
  useFrame(() => { const t = wind.time.value; cloth.current.forEach((c, k) => { if (!c) return; c.rotation.x = 0.25 + Math.sin(t * 3.2 + k * 1.1) * 0.28 + Math.sin(t * 7.3 + k) * 0.06; c.rotation.z = Math.sin(t * 2.1 + k) * 0.05 }) })
  return <Basis n={mid} fwd={f}>
    {[-1, 1].map(s => <mesh key={s} position={[0, 0.25, s * len / 2]} material={DM.rail}><cylinderGeometry args={[0.014, 0.018, 0.5, 6]} /><Outlines thickness={0.005} color={INK} /></mesh>)}
    {[-1, 1].map(s => <mesh key={'r' + s} position={[0, 0.465, s * len / 4]} rotation={[s * 0.12, 0, 0]} material={DM.rope}><boxGeometry args={[0.006, 0.006, len / 2]} /></mesh>)}
    {[-0.3, -0.1, 0.1, 0.3].map((u, k) => <group key={k} ref={el => cloth.current[k] = el} position={[0, 0.455 - (1 - (2 * u) ** 2) * 0.03, u * len]}>
      <mesh position={[0, -0.08, 0]} rotation={[0, Math.PI / 2, 0]} material={DM.cloth[k]}><planeGeometry args={[k % 2 ? 0.15 : 0.12, k % 2 ? 0.13 : 0.17]} /><Outlines thickness={0.004} color={INK} /></mesh>
    </group>)}
  </Basis>
}


export function Cat({ Basis, DM, SPOTS }) {
  const body = useRef(), tail = useRef()
  useFrame(() => { const t = wind.time.value; const b = 1 + Math.sin(t * 1.7) * 0.07; body.current.scale.set(1 + (b - 1) * 0.4, b, 1 + (b - 1) * 0.4); tail.current.rotation.y = Math.sin(t * 0.9) * 0.15 })
  return <Basis n={SPOTS.cat} fwd={BRIDGES[0].tan.clone().negate()}>
    <group scale={1.4}>
      <mesh ref={body} position={[0, 0.035, 0]} scale={[1, 0.62, 1.25]} material={DM.cat}><sphereGeometry args={[0.06, 14, 10]} /><Outlines thickness={0.006} color={INK} /></mesh>
      <group position={[0.045, 0.04, 0.05]}>
        <mesh material={DM.cat}><sphereGeometry args={[0.034, 12, 10]} /><Outlines thickness={0.005} color={INK} /></mesh>
        {[-1, 1].map(s => <mesh key={s} position={[s * 0.018, 0.03, 0]} rotation={[0, 0, -s * 0.3]} material={DM.cat}><coneGeometry args={[0.012, 0.024, 4]} /></mesh>)}
        {[-1, 1].map(s => <mesh key={'e' + s} position={[s * 0.013, 0.002, 0.031]} material={DM.dark}><boxGeometry args={[0.012, 0.0025, 0.003]} /></mesh>)}
        <mesh position={[0, -0.012, 0.028]} material={DM.catW}><sphereGeometry args={[0.014, 8, 6]} /></mesh>
      </group>
      <mesh ref={tail} position={[-0.01, 0.012, -0.01]} rotation={[Math.PI / 2, 0, 0]} material={DM.cat}><torusGeometry args={[0.065, 0.011, 6, 18, Math.PI * 1.1]} /></mesh>
    </group>
  </Basis>
}


export function Shrine({ Basis, DM, SPOTS }) {
  if (!OLD_WORLD) return <KeeperCourt />
  return <Surface n={SPOTS.shrine} spin={SHRINE_SPIN}>
    <mesh position={[0, 0.04, 0]} material={DM.stone}><boxGeometry args={[0.3, 0.08, 0.28]} /><Outlines thickness={0.006} color={INK} /></mesh>
    <mesh position={[0, 0.17, 0]} material={MAT.wood}><boxGeometry args={[0.16, 0.18, 0.14]} /><Outlines thickness={0.006} color={INK} /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[s * 0.07, 0.3, 0]} rotation={[0, 0, s * 0.55]} material={DM.red}><boxGeometry args={[0.15, 0.015, 0.22]} /><Outlines thickness={0.006} color={INK} /></mesh>)}
    <mesh position={[0, 0.13, 0.075]} material={MAT.win}><planeGeometry args={[0.05, 0.06]} /></mesh>
    {[-1, 1].map(s => <mesh key={'t' + s} position={[s * 0.11, 0.13, 0.3]} material={DM.red}><cylinderGeometry args={[0.012, 0.014, 0.26, 6]} /></mesh>)}
    <mesh position={[0, 0.27, 0.3]} material={DM.red}><boxGeometry args={[0.32, 0.024, 0.03]} /><Outlines thickness={0.005} color={INK} /></mesh>
    <mesh position={[0, 0.22, 0.3]} material={DM.red}><boxGeometry args={[0.24, 0.014, 0.02]} /></mesh>
    <mesh position={[0.13, 0.02, 0.06]} material={DM.stone}><icosahedronGeometry args={[0.04, 0]} /></mesh>
  </Surface>
}

export function BusStop({ DM, SPOTS }) {
  const tex = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffd36e'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.lineWidth = 10; x.strokeStyle = '#d9534f'; x.stroke(); x.fillStyle = '#4a3a35'; x.font = '600 34px Fredoka, sans-serif'; x.textAlign = 'center'; x.fillText('BUS', 64, 58); x.font = '500 18px Fredoka, sans-serif'; x.fillText('Inaba', 64, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }, [])
  return <Surface n={SPOTS.bus} spin={2.2}>
    <mesh position={[0, 0.22, 0]} material={MAT.stone}><cylinderGeometry args={[0.012, 0.014, 0.44, 6]} /></mesh>
    <mesh position={[0, 0.44, 0.012]}><circleGeometry args={[0.075, 24]} /><meshToonMaterial map={tex} gradientMap={toonRamp} /></mesh>
    <mesh position={[0, 0.44, 0.008]} rotation={[Math.PI / 2, 0, 0]} material={DM.red}><cylinderGeometry args={[0.078, 0.078, 0.01, 24]} /></mesh>
    <mesh position={[0.2, 0.07, 0]} material={MAT.wood}><boxGeometry args={[0.22, 0.02, 0.07]} /><Outlines thickness={0.005} color={INK} /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[0.2 + s * 0.09, 0.03, 0]} material={MAT.wood}><boxGeometry args={[0.02, 0.06, 0.06]} /></mesh>)}
  </Surface>
}

export function Mailbox({ i, DM, onHouse, at, spin = i * 1.3 }) {
  return <Surface n={at ? onHouse(i, at[0], at[1]) : onHouse(i, -0.42, 0.42)} spin={spin}>
    <mesh position={[0, 0.11, 0]} material={DM.rail}><boxGeometry args={[0.02, 0.22, 0.02]} /></mesh>
    <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} material={DM.red}><cylinderGeometry args={[0.04, 0.04, 0.1, 12, 1, false, 0, Math.PI]} /><Outlines thickness={0.005} color={INK} /></mesh>
    <mesh position={[0, 0.235, 0]} material={DM.red}><boxGeometry args={[0.08, 0.03, 0.1]} /></mesh>
    <mesh position={[0.045, 0.27, -0.02]} material={MAT.roofs[2]}><boxGeometry args={[0.006, 0.05, 0.03]} /></mesh>
  </Surface>
}

export function Smoke({ DM, CHIMNEYS }) {
  const ref = useRef(), K = 6, o = useMemo(() => new THREE.Object3D(), []), side = useMemo(() => new THREE.Vector3(1, 0, 0), [])
  useFrame(() => {
    const t = wind.time.value; let j = 0
    CHIMNEYS.forEach((c, i) => { for (let k = 0; k < K; k++) { const u = (t * 0.22 + k / K + i * 0.13) % 1; o.position.copy(c.top).addScaledVector(c.up, u * 0.75).addScaledVector(side, u * u * 0.35 + Math.sin(t * 1.3 + k + i) * 0.03); o.scale.setScalar((0.035 + u * 0.11) * Math.min(1, u * 8) * (1 - u) ** 0.6); o.updateMatrix(); ref.current.setMatrixAt(j++, o.matrix) } })
    ref.current.instanceMatrix.needsUpdate = true; DM.smoke.color.set('#f4f1ee').lerp(CC('#9aa0c4'), T.night * 0.7); DM.smoke.opacity = 0.85 - 0.25 * T.night
  })
  return <instancedMesh ref={ref} args={[useMemo(() => new THREE.IcosahedronGeometry(1, 2), []), DM.smoke, CHIMNEYS.length * K]} />
}
