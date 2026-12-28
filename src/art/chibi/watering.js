// Her watering (anim pass 6): a watering can in her hands with a real stream of water.
// Pour (garden beds, house plants): lift the can in front with both hands (right on the top handle, left under the
// spout side), tip it forward, sweep gently over the plants while the water pours from the rose, then tip it back.
// Fill (the waterfall / pools, gather item 'water'): crouch, dip the can, lift it heavy and dripping.
// The can hangs from her right fist through the shared ext.HandR hook and is oriented in her root frame each frame
// (pitch canP, yaw canY), like the fishing rod. Droplets are one InstancedMesh in world space (1 draw).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lerp = (a, b, k) => a + (b - a) * k

export function waterPhase(st) {
  const w = typeof window !== 'undefined' ? window : {}
  if (w.__herWater) return w.__herWater
  if (st.act !== 'water') return null
  return { phase: st.actItem === 'water' ? 'fill' : 'pour', k: Math.min(1, (st.actT || 0) / (st.actDur || 1.8)), dur: st.actDur || 1.8 }
}

export function waterPose(Wt, B, st, dt, t, L) {
  // A supplied world-space landing point is only used by indoor pots.
  L.waterTarget = st.furniture?.waterTarget
  const P = Wt ? Wt.phase : null, k = Wt?.k ?? 0
  L.ww = (L.ww ?? 0) + ((P ? 1 : 0) - (L.ww ?? 0)) * Math.min(1, dt * (P ? 9 : 5)); const w = L.ww
  if (w < 0.02) { L.canP = 0; L.pour = 0; return }
  const m = (o, a, v) => { o.rotation[a] += (v - o.rotation[a]) * w }
  let canP = 0, canY = 0, pour = 0, lean = 0.04, head = 0.15, upR = -1.2, foR = -0.45, zR = -0.22, upL = -1.05, foL = -0.85, zL = 0.55, mood = null
  if (P) L.canS = L.waterTarget ? 1.38 : 1 // a chubbier can for the close indoor view
  if (P === 'pour' && L.waterTarget) {
    // Lift and look, tip, circle the pot, tip back, then hug the can and beam at the leaves.
    const s = k * Wt.dur, high = st.furniture.high ?? 0
    const done = sst(2.45, 2.85, s), up = sst(.05, .5, s) * (1 - .66 * done)
    const tip = sst(.42, .78, s) * (1 - sst(2.1, 2.46, s))
    const round = 4.1 * (s - .7), side = Math.sin(round) * tip
    L.sweep = round
    pour = sst(.55, 1, tip)
    canP = -(.78 - 3 * high) * tip
    canY = .2 * side
    lean = .02 + .06 * tip - .05 * done
    head = .2 * (1 - done) - .1 * done
    upR = -.6 - (1.62 + 6 * high) * up; foR = -.3 + .1 * up; zR = .05 - .5 * up + .04 * side
    upL = -.4 - (1.5 + 6 * high) * up; foL = -.6 + .1 * up; zL = .2 + .65 * up + .04 * side
    m(B.chest, 'z', .07 * side - .05 * done)
    m(B.head, 'z', -.06 * side + .2 * done)
    m(B.head, 'y', (st.furniture.smile ?? 0) * done)
    // Up on her toes for a tall pot, then one small happy bounce.
    B.root.position.y += (high * up * (1 - done) + .009 * Math.sin(Math.PI * sst(2.5, 3.1, s))) * w
    if (high) { m(B.ftL, 'x', .4 * up * (1 - done)); m(B.ftR, 'x', .4 * up * (1 - done)) }
    if (done > .4) mood = 'calm'
  } else if (P === 'pour') {
    const up = sst(0, 0.18, k), tip = sst(0.15, 0.32, k) * (1 - sst(0.84, 0.97, k)), sweep = Math.sin((t || 0) * 2.4) * 0.28 * tip
    canP = -0.75 * tip; canY = sweep; pour = sst(0.55, 1, tip)
    upR = lerp(-0.6, -1.3, up) + 0.1 * tip; foR = lerp(-0.3, -0.45, up); zR = lerp(0.05, -0.45, up); upL = lerp(-0.4, -1.0, up); foL = lerp(-0.6, -0.75, up); zL = lerp(0.2, 0.85, up)
    lean = 0.04 + 0.08 * tip; head = 0.18 + 0.12 * tip; mood = tip > 0.4 ? 'calm' : null
    B.chest.rotation.y += sweep * 0.5 * w
  } else if (P === 'fill') {
    const dip = sst(0, 0.25, k) * (1 - sst(0.55, 0.78, k)), lift = sst(0.58, 0.85, k)
    const c = 0.9 * dip; B.root.position.y -= 0.07 * c * w // crouch to dip the can
    m(B.thL, 'x', -1.2 * c); m(B.shLn, 'x', 1.5 * c); m(B.thR, 'x', -0.5 * c); m(B.shRn, 'x', 1.0 * c)
    canP = -1.0 * dip; canY = 0.5 * dip; upR = lerp(-1.25, -0.95, lift); foR = lerp(-0.2, -0.55, lift); upL = lerp(-0.5, -0.9, lift); foL = lerp(-0.7, -0.95, lift)
    lean = 0.3 * dip + 0.02; head = 0.38 * dip + 0.1; mood = lift > 0.2 && lift < 0.9 ? 'strain' : dip > 0.5 ? null : 'wow'
    L.drip = lift > 0.3 ? 1 : 0
  }
  L.canP = canP; L.canY = canY; L.pour = P === 'pour' ? pour : 0; if (P !== 'fill') L.drip = 0
  if (mood) st.actMood = mood
  m(B.upR, 'x', upR); m(B.foR, 'x', foR); m(B.upR, 'z', zR); m(B.upL, 'x', upL); m(B.foL, 'x', foL); m(B.upL, 'z', zL)
  m(B.root, 'x', lean); m(B.chest, 'x', lean * 0.8); B.head.rotation.x += (head - 0.05) * w
}

// ---- the can: grip at the origin (top handle), body below, spout forward and up with a brass rose ----
let CAN = null
const SPOUT_TIP = new THREE.Vector3(0, -0.012, 0.098)
function canGeo() {
  if (CAN) return CAN
  const col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n), 1)); g.deleteAttribute('uv'); return g.toNonIndexed() }
  const body = new THREE.CylinderGeometry(0.03, 0.033, 0.048, 16, 1); body.translate(0, -0.05, 0)
  const top = new THREE.SphereGeometry(0.03, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2); top.scale(1, 0.35, 1); top.translate(0, -0.026, 0)
  const rim = new THREE.TorusGeometry(0.031, 0.003, 6, 18); rim.rotateX(Math.PI / 2); rim.translate(0, -0.073, 0)
  const band = new THREE.TorusGeometry(0.0305, 0.0022, 6, 18); band.rotateX(Math.PI / 2); band.translate(0, -0.04, 0)
  const handle = new THREE.TorusGeometry(0.024, 0.0045, 6, 14, Math.PI); handle.rotateY(Math.PI / 2); handle.scale(1, 0.75, 1); handle.translate(0, -0.024, 0) // over the top, front to back
  const spout = new THREE.CylinderGeometry(0.0045, 0.008, 0.075, 8, 1); spout.translate(0, 0.0375, 0); spout.rotateX(1.0); spout.translate(0, -0.062, 0.025)
  const rose = new THREE.CylinderGeometry(0.011, 0.005, 0.014, 10, 1); rose.translate(0, 0.007, 0); rose.rotateX(1.0); rose.translate(SPOUT_TIP.x, SPOUT_TIP.y - 0.008, SPOUT_TIP.z - 0.006)
  const g = mergeGeometries([col(body, '#6fb3a8'), col(top, '#62a296'), col(rim, '#4d8a80'), col(band, '#4d8a80'), col(handle, '#4d8a80'), col(spout, '#6fb3a8'), col(rose, '#d9a441')])
  g.computeVertexNormals(); g.computeBoundingSphere(); CAN = g; return g
}

// ---- the water: fine jets from the rose, each a chain of short segments that joins up near the can and breaks into
// drops on the way down, with a few crumbs of splash and spreading glints where it lands ----
const N = 210, JETS = 7, STEP = 1 / 42, G_POUR = 2.5
const HOLES = Array.from({ length: JETS }, (_, i) => i ? [Math.sin(i * Math.PI / 3 + .3), Math.cos(i * Math.PI / 3 + .3)] : [0, 0])
const JET = 0, SPLASH = 1, GLINT = 2
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(), _aim = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _ax = new THREE.Vector3(), _az = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0)
// clear blue with a bright core and a deeper edge, so a thin stream still reads against the wall
const waterMat = light => new THREE.ShaderMaterial({ transparent: true, uniforms: { uLight: light },
  vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vec4 p = modelViewMatrix*instanceMatrix*vec4(position,1.);
    mat3 m = mat3(instanceMatrix); vN = normalize(normalMatrix*(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))))); vP = -p.xyz; gl_Position = projectionMatrix*p; }`,
  fragmentShader: `uniform vec3 uLight; varying vec3 vN; varying vec3 vP; void main(){ float f = max(0., dot(normalize(vN), normalize(vP)));
    vec3 c = mix(vec3(.13,.42,.62), vec3(.36,.71,.87), smoothstep(.25,.6,f)); c = mix(c, vec3(.93,.985,1.), smoothstep(.88,.95,f));
    gl_FragColor = vec4(c*mix(vec3(1.), uLight, .6), .86);
    #include <colorspace_fragment>
  }` })
export function makeWatering(celMat, inkMat) {
  const can = new THREE.Group(); can.add(new THREE.Mesh(canGeo(), celMat), new THREE.Mesh(canGeo(), inkMat)); can.visible = false
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), waterMat(celMat.uniforms?.uLight ?? { value: new THREE.Color('#fff') }), N)
  drops.frustumCulled = false; drops.visible = false; drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  const P = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, span: 1, kind: JET, r: 1, part: 1 }))
  for (let i = 0; i < N; i++) { _m.makeScale(0, 0, 0); drops.setMatrixAt(i, _m) }
  return { can, drops, P, acc: 0, head: 0 }
}
function spawn(WS, kind, life, r) {
  const o = WS.P[WS.head]; WS.head = (WS.head + 1) % N
  o.kind = kind; o.life = o.span = life; o.r = r
  return o
}
const jitter = (v, k) => v.add(_x.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(k))

export function waterPost(WS, B, L, dt, root) {
  const w = L.ww ?? 0, vis = w > 0.02; WS.can.visible = vis
  if (vis) {
    // The particles live in the scene, outside the rig's layer traversal.
    WS.drops.layers.mask = WS.can.layers.mask
    root.updateWorldMatrix(true, false); B.foR.updateWorldMatrix(true, false)
    root.getWorldQuaternion(_q); _e.set(-(L.canP ?? 0), L.canY ?? 0, 0, 'YXZ'); _q2.setFromEuler(_e); _q.multiply(_q2)
    B.foR.getWorldQuaternion(_q2).invert(); WS.can.quaternion.copy(_q2.multiply(_q)); WS.can.scale.setScalar(L.canS ?? 1); WS.can.updateWorldMatrix(true, false)
  }
  const pour = vis ? L.pour || 0 : 0, drip = vis ? (L.drip || 0) * 6 + (pour > .02 && pour < .35 ? 26 : 0) : 0
  root.getWorldScale(_s); const ws = _s.y, g = G_POUR * ws
  _up.set(0, 1, 0).applyQuaternion(root.getWorldQuaternion(_q)); root.getWorldPosition(_b)
  const target = L.waterTarget
  if (pour > 0 || drip > 0) {
    const tip = _a.copy(SPOUT_TIP).applyMatrix4(WS.can.matrixWorld)
    _d.set(0, .54, .84).transformDirection(WS.can.matrixWorld) // out of the rose, along the spout
    const ax = _ax.set(1, 0, 0).transformDirection(WS.can.matrixWorld), az = _az.crossVectors(_d, ax), face = .0075 * ws * (L.canS ?? 1)
    if (target) {
      // The stream wanders in a small circle over the soil.
      const a = L.sweep ?? 0, r = .012 * ws
      _aim.set(Math.sin(a) * r, 0, Math.cos(a) * r).applyQuaternion(_q).add(target)
    }
    if (pour >= .35) {
      WS.acc += dt
      while (WS.acc >= STEP) {
        WS.acc -= STEP
        for (let j = 0; j < JETS; j++) {
          const [hx, hz] = HOLES[j]
          const o = spawn(WS, JET, .9, (.0031 + .0008 * Math.random()) * ws * (.6 + .4 * pour))
          o.part = .3 + .4 * Math.random()
          o.p.copy(tip).addScaledVector(ax, hx * face).addScaledVector(az, hz * face)
          if (target) {
            // Solve for the velocity that lands this jet in its own place on
            // the soil. Stop at the pot rather than the floor.
            _one.copy(_aim).addScaledVector(ax, hx * .021 * ws).addScaledVector(_z.crossVectors(ax, _up), hz * .021 * ws).sub(o.p)
            const flight = Math.sqrt(2 * Math.max(0, -_one.dot(_up)) / g) + .07
            o.v.copy(_one).multiplyScalar(1 / flight).addScaledVector(_up, .5 * g * flight)
            o.life = o.span = flight
          } else o.v.copy(_d).multiplyScalar(.42 * ws).addScaledVector(ax, hx * .06 * ws).addScaledVector(az, hz * .06 * ws)
          jitter(o.v, .012 * ws)
          // it left the rose part way through this frame
          o.p.addScaledVector(o.v, WS.acc).addScaledVector(_up, -.5 * g * WS.acc * WS.acc); o.v.addScaledVector(_up, -g * WS.acc); o.life -= WS.acc
        }
      }
    }
    if (Math.random() < drip * dt) {
      // one fat drop: the last of the water still finds the pot
      const o = spawn(WS, JET, .9, .0052 * ws); o.part = -.3; o.p.copy(tip); o.v.set(0, 0, 0)
      if (target) {
        _one.copy(_aim).sub(tip); o.life = o.span = Math.sqrt(2 * Math.max(.0001, -_one.dot(_up)) / g)
        o.v.copy(_one).multiplyScalar(1 / o.life).addScaledVector(_up, .5 * g * o.life)
      }
    }
  } else WS.acc = 0
  let alive = 0
  for (let i = 0; i < N; i++) { const o = WS.P[i]
    if (o.life <= 0) { _m.makeScale(0, 0, 0); WS.drops.setMatrixAt(i, _m); continue }
    alive++; o.life -= dt
    if (o.kind !== GLINT) {
      o.p.addScaledVector(o.v, dt).addScaledVector(_up, -.5 * g * dt * dt); o.v.addScaledVector(_up, -g * dt)
      const floor = _one.copy(o.p).sub(_b).dot(_up) < .004 * ws
      if (o.kind === JET && (floor || (target && o.life <= 0))) {
        // it lands: a crumb of splash, or a glint spreading over the wet soil
        const roll = Math.random(); o.life = 0
        if (roll < .3) { const s = spawn(WS, SPLASH, .2 + .1 * Math.random(), (.0022 + .0014 * Math.random()) * ws); s.p.copy(o.p); s.v.copy(_up).multiplyScalar((.2 + .16 * Math.random()) * ws); jitter(s.v, .3 * ws) }
        else if (roll < .42) spawn(WS, GLINT, .3, .011 * ws).p.copy(o.p).addScaledVector(_up, .003 * ws)
      }
    }
    const age = 1 - Math.max(0, o.life) / o.span, speed = o.v.length()
    if (o.life <= 0) _m.makeScale(0, 0, 0)
    else if (o.kind === GLINT) { const r = o.r * (.35 + .65 * age), h = .0016 * ws * (1 - age); _q.setFromUnitVectors(_y, _up); _m.compose(o.p, _q, _s.set(r, h, r)) }
    else {
      // joined-up threads by the rose, pinching into rounder drops as they fall
      const apart = o.kind === JET ? sst(o.part - .15, o.part + .3, age) : 1, r = o.r * (o.kind === JET ? 1 + .35 * apart : 1 - .5 * age)
      _q.setFromUnitVectors(_y, _one.copy(o.v).multiplyScalar(1 / Math.max(speed, 1e-5)))
      _m.compose(o.p, _q, _s.set(r, Math.max(r * 1.15, lerp(speed * STEP * .85, r * 1.9, apart)), r))
    }
    WS.drops.setMatrixAt(i, _m) }
  WS.drops.instanceMatrix.needsUpdate = true; WS.drops.visible = alive > 0
}
