import {shelter} from '../world/wildlifeWeather.js'
// Sky dome (watercolour gradient, sun, moon, stars), sun / moon / hemisphere lights, clouds, birds and fireflies.
// All of it follows the shared day state T (common.jsx) that the Clock updates each frame.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { useFrame } from '@react-three/fiber'
// clouds (and their ~42 KB cloudModels.json) live in their own lazy chunk: keeps the startup chunk small
const CloudsLazy = lazy(() => import('./Clouds.jsx').then(m => ({ default: m.Clouds })))
export function Clouds() { return <Suspense fallback={null}><CloudsLazy /></Suspense> }
import { R, WS, rnd, randDir, wind } from '../world.js'
import { lightAnchor } from './outdoorLight.js'
import { planetRef, T, ss, C, CC, toon, VIEW } from '../common.jsx'
import { VILLAGE, HAMLET } from './village.js'
import { HOME } from '../home/state.js'
import { rot } from '../time/clock.js'
import { addSwarm } from './liveFlies.js'
const MOON_OFF = new THREE.Vector3(6, 0, 8)
// Colours are authored in sRGB and linearised at the end: written raw they were brightened a second time by the
// output encoding, which is what turned the cornflower sky into a pale grey-cream.
// Sky gradient is measured from the camera's own "up" (the traveller's local up in walk view), not world Y: on a tiny
// planet world Y is only "up" at the north pole, so elsewhere the walk camera only ever saw the pale horizon band.
// yw: 0.5 is the planet's visible rim, which dips well below level on a tiny planet (uDip). Washes are kept light.
// In planet view (uOrbit) the backdrop stretches the same palette across the frame and adds a soft halo around the globe.
export function Sky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uCover: {value:0}, uRainSky:{value:0}, uElevation:{value:1}, uSun: { value: T.sun }, uDay: { value: 1 }, uDusk: { value: 0 }, uNight: { value: 0 }, uTime: wind.time, uUp: { value: new THREE.Vector3(0, 1, 0) }, uOrbit: { value: VIEW.mode === 'orbit' ? 1 : 0 }, uHalo: { value: 0.95 }, uDip: { value: 0 } },
    vertexShader: `varying vec3 vP, vW; void main(){ vP = normalize(position); vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP, vW; uniform vec3 uSun, uUp; uniform float uElevation,uCover,uRainSky; uniform float uDay,uDusk,uNight,uTime,uOrbit,uHalo,uDip;
    float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
    float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
    void main(){ vec3 vD = normalize(vW - cameraPosition);
      float yw = .5 + .5*sin(clamp(asin(clamp(dot(vD, normalize(uUp)),-1.,1.)) + uDip, -1.5707, 1.5707));
      float yo = clamp(.5 + (yw-.5)*2.6, 0., 1.);
      float y = mix(yw, yo, uOrbit);
      vec3 dT=vec3(.49,.74,.91);
      float band = smoothstep(.48,.79,y);
      float facing = smoothstep(-.75,.85,dot(vD,normalize(uSun)));
      float over = uCover;
      float rain = uRainSky;
      vec3 noonH=mix(vec3(.98,.94,.83),vec3(.79,.84,.87),over);
      vec3 noonT=mix(dT,mix(vec3(.63,.75,.85),vec3(.50,.62,.71),rain),over);
      vec3 goldH=mix(vec3(.93,.76,.80),vec3(1.,.68,.43),.35+.65*facing);
      goldH=mix(goldH,mix(vec3(.89,.76,.72),vec3(.72,.64,.68),rain),over);
      vec3 goldT=mix(vec3(.53,.64,.86),mix(vec3(.63,.65,.75),vec3(.50,.55,.65),rain),over);
      vec3 blueH=mix(vec3(.88,.65,.75),mix(vec3(.73,.63,.72),vec3(.54,.54,.65),rain),over);
      vec3 blueT=mix(vec3(.34,.39,.66),mix(vec3(.38,.42,.58),vec3(.29,.35,.47),rain),over);
      vec3 nightH=mix(vec3(.22,.26,.46),vec3(.19,.23,.32),over);
      vec3 nightT=mix(vec3(.07,.09,.23),vec3(.095,.13,.20),over);
      vec3 horizon=mix(noonH,goldH,1.-smoothstep(.075,.52,uElevation));
      vec3 top=mix(noonT,goldT,1.-smoothstep(.075,.52,uElevation));
      horizon=mix(horizon,blueH,1.-smoothstep(-.16,.09,uElevation));
      top=mix(top,blueT,1.-smoothstep(-.16,.09,uElevation));
      horizon=mix(horizon,nightH,1.-smoothstep(-.48,-.16,uElevation));
      top=mix(top,nightT,1.-smoothstep(-.48,-.16,uElevation));
      vec3 c=mix(horizon,top,band);
      float peachBand=exp(-pow((y-.54)/.060,2.)) * over * (1.-rain) * uDusk;
      c=mix(c,vec3(1.,.72,.54),peachBand*(.21+.13*facing));
      float veil=fbm(vD*vec3(5.,11.,5.)+vec3(uTime*.006,0.,0.));
      c += (veil-.5)*over*.13;
      float wash = fbm(vP*3.+vec3(uTime*.01,0,0)); c *= .96 + .08*wash;
      float sd = dot(vD, normalize(uSun));
      float sunDisc = smoothstep(.99895,.9992,sd);
      c += vec3(.21,.14,.065)*pow(max(sd,0.),52.)*(1.-uNight);
      c = mix(c,vec3(1.,.956,.785),sunDisc*(1.-uNight)*(1.-.83*uCover));
      vec3 md = normalize(-uSun + vec3(.3,0.,.4));
      float moonDot = dot(vD,md);
      float moonDisc = smoothstep(.99895,.99918,moonDot);
      vec3 moonPaper = mix(vec3(.81,.85,.92),vec3(.96,.94,.85),smoothstep(.22,.75,n(vD*96.)));
      c += vec3(.08,.11,.17)*pow(max(moonDot,0.),78.)*uNight;
      c = mix(c,moonPaper,moonDisc*uNight*(1.-.79*uCover));
      float st = step(.9965, h(floor(vP*220.)))*(.6+.4*sin(uTime*3.+h(floor(vP*220.))*40.)); c += st*(1.-.94*uCover)*uNight*vec3(1.,.97,.85);
      float ca = dot(vD, normalize(-cameraPosition)), rim = (uHalo - ca) / max(1. - uHalo, 1e-3);
      float halo = exp(-max(rim, 0.)*5.) * step(ca, uHalo + .02);
      vec3 hc = mix(mix(vec3(.62,.75,1.), vec3(1.,.8,.62), uDusk), vec3(.45,.55,.95), uNight);
      c = mix(c, c*.8 + hc*.4, halo*uOrbit);
      gl_FragColor = vec4(pow(max(c, 0.), vec3(2.2)),1.); }` }), []) // palette above is sRGB (ART_DIRECTION hex values); the buffer is linear
  useFrame(({ camera }) => {
    const u = mat.uniforms;
    const rain = T.rain || 0
    u.uRainSky.value = rain
    u.uCover.value = Math.min(1, (1 - (T.sunShadowScale ?? 1)) * 1.12)
    u.uElevation.value = Math.cos(rot.a)
    u.uDay.value = T.day; u.uDusk.value = T.dusk; u.uNight.value = T.night; u.uUp.value.copy(camera.up)
    u.uOrbit.value += ((VIEW.mode === 'orbit' ? 1 : 0) - u.uOrbit.value) * 0.08
    const d = camera.position.length(); u.uDip.value = Math.acos(Math.min(1, R / Math.max(d, R))); u.uHalo.value = Math.sqrt(Math.max(0, 1 - (R * 1.04 / Math.max(d, R * 1.1)) ** 2)) // cos of the globe's angular radius
  })
  return <mesh material={mat} renderOrder={-1}><sphereGeometry args={[80 * WS, 48, 32]} /></mesh>
}

export function Lights() {
  const sun = useRef(), hemi = useRef(), moon = useRef()
  const shadowFrame = useRef(0)
  const lastMode = useRef(null)
  const weatherStrength = useRef(null)
  const center = useMemo(() => new THREE.Vector3(), [])
  const localUp = useMemo(() => new THREE.Vector3(), [])
  const [snapX, snapY, snapZ] = useMemo(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], [])
  const cDay = C('#fff3dc'), cDusk = C('#ffa070'), tmp = new THREE.Color()
  useFrame((_, dt) => {
    sun.current.position.copy(T.sun).multiplyScalar(20)
    if (planetRef.current && !HOME.inside) {
      const orbit = VIEW.mode === 'orbit'
      center.copy(lightAnchor).multiplyScalar(orbit ? 0 : R).applyMatrix4(planetRef.current.matrixWorld)
      const shadowCamera = sun.current.shadow.camera, radius = orbit ? R + 3 : 6
      if (shadowCamera.right !== radius) {
        shadowCamera.left = shadowCamera.bottom = -radius
        shadowCamera.right = shadowCamera.top = radius
        shadowCamera.updateProjectionMatrix()
      }
      // Move the shadow box in whole shadow-map texels, across the light's view. Recentred freely on every step, each
      // static shadow edge resampled differently and crawled over rocks and fields as she walked.
      snapZ.copy(T.sun).normalize(); snapX.crossVectors(shadowCamera.up, snapZ)
      if (snapX.lengthSq() > 1e-6) {
        snapX.normalize(); snapY.crossVectors(snapZ, snapX)
        const texel = 2 * radius / sun.current.shadow.mapSize.width, x = center.dot(snapX), y = center.dot(snapY)
        center.addScaledVector(snapX, Math.round(x / texel) * texel - x).addScaledVector(snapY, Math.round(y / texel) * texel - y)
      }
      sun.current.target.position.copy(center)
      sun.current.target.updateMatrixWorld()
      sun.current.position.add(center)
      if (orbit) localUp.set(0, 1, 0)
      else localUp.copy(lightAnchor).transformDirection(planetRef.current.matrixWorld)
      hemi.current.position.copy(localUp)
      const targetStrength = T.sunShadowScale ?? 1
      weatherStrength.current = THREE.MathUtils.damp(weatherStrength.current ?? targetStrength, targetStrength, 2, dt)
      const shadow = sun.current.shadow
      shadow.intensity = .58 * T.day * weatherStrength.current
      // Keep slow-moving landscape shadows cached between updates. Mode switches refresh immediately.
      if (shadow.intensity > .0001 && (lastMode.current !== VIEW.mode || ++shadowFrame.current % 5 === 0)) shadow.needsUpdate = true
      lastMode.current = VIEW.mode
    } else {
      sun.current.target.position.set(0,0,0)
      sun.current.target.updateMatrixWorld()
      hemi.current.position.set(0, 1, 0)
      sun.current.shadow.intensity = 0
      lastMode.current = null
    }
    // In walk view the sun follows the player's horizon on the curved planet.
    const elevation = HOME.inside ? T.sun.y : T.sun.dot(localUp)
    sun.current.color.copy(cDay).lerp(cDusk, T.dusk); sun.current.intensity = 2.6 * ss(-0.2, 0.2, elevation)
    moon.current.position.copy(T.sun).multiplyScalar(-20).add(MOON_OFF); const inN = HOME.inside ? T.night : 0 // indoors at night the room is lit by its lamp and stove, not the cool moon fill
    moon.current.intensity = 1.1 * T.night * (1 - 0.7 * inN)
    hemi.current.color.copy(tmp.set('#cfe6ff').lerp(CC('#ffb59a'), T.dusk).lerp(CC('#4a5fa0'), T.night))
    hemi.current.groundColor.set('#b9d48c').lerp(CC('#2a2f55'), T.night); hemi.current.intensity = (0.9 + 0.25 * T.dusk - 0.3 * T.night) * (1 - 0.35 * inN)
    if (HOME.inside) { // indoors: a warm peach fill from above and a honey bounce off the wooden floor (the sky's blue + the grass green made the room's shadows grey)
      hemi.current.color.copy(tmp.set('#ffe6d2').lerp(CC('#ffd6bc'), T.dusk * 0.5).lerp(CC('#7a5a8a'), T.night)); hemi.current.groundColor.set('#e8b48a').lerp(CC('#6a4040'), T.night)
      sun.current.color.set('#ffead2').lerp(CC('#ffcfa8'), T.dusk * 0.6); sun.current.intensity *= 0.85; hemi.current.intensity = (0.95 + 0.1 * T.dusk - 0.35 * T.night) } // keeps a soft cream light all afternoon (the outdoor dusk orange made the room glow)
  })
  return <><directionalLight ref={sun} castShadow shadow-autoUpdate={false} shadow-mapSize-width={1024} shadow-mapSize-height={1024}
      shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6}
      shadow-camera-near={1} shadow-camera-far={40} shadow-normalBias={.009} shadow-bias={-.00025} /><directionalLight ref={moon} color="#9db4ff" /><hemisphereLight ref={hemi} /></>
}

export function Birds() {
  const birds = useMemo(() => Array.from({ length: 12 }, (_, i) => ({ f: Math.floor(i / 4), k: i % 4 })), []); const refs = useRef([]); const mat = useMemo(() => toon('#3f3a4a', { side: THREE.DoubleSide }), [])
  useFrame(() => { const t = wind.time.value; birds.forEach((b, i) => { const g = refs.current[i]; g.visible=!shelter(T); if(!g.visible)return; const a = t * 0.25 + b.f * 2.1 - b.k * 0.05, r = (10.5 + b.f * 0.6) * WS, y = (3.4 + b.f * 1.6) * WS - Math.abs(b.k - 1.5) * 0.15 + Math.sin(t + b.f) * 0.3; g.position.set(Math.cos(a) * r + (b.k % 2) * 0.2, y, Math.sin(a) * r); g.lookAt(Math.cos(a + 0.1) * r, y, Math.sin(a + 0.1) * r); const fl = Math.sin(t * 10 + i) * 0.6; g.children[0].rotation.z = fl; g.children[1].rotation.z = -fl }) })
  return birds.map((b, i) => <group key={i} ref={el => refs.current[i] = el} scale={0.6}>{[1, -1].map(s => <group key={s}><mesh position={[s * 0.12, 0, 0]} material={mat}><boxGeometry args={[0.24, 0.01, 0.07]} /></mesh></group>)}</group>)
}
// KEEP: share of the 520 planet-wide fireflies that are drawn (a calm sprinkle; same ratio as the Drift fireflies, .3 / .7).
// The seeded layout above is untouched (same rnd() draws), the rest are just given zero size.
const FIREFLY_KEEP = 0.43
export function Fireflies() {
  const { geo, mat } = useMemo(() => {
    const HAM = HAMLET; const N = 520, p = [], s = []; for (let i = 0; i < N; i++) { const n = i < 90 ? VILLAGE.clone().add(randDir().multiplyScalar(0.4)).normalize() : i < 200 ? HAM.clone().add(randDir().multiplyScalar(0.4)).normalize() : randDir(); p.push(...n.multiplyScalar(R + 0.15 + rnd() * 0.6).toArray()); s.push(rnd() * 6) }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1))
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uTime: wind.time, uN: { value: 0 } },
      vertexShader: `attribute float seed; uniform float uTime; varying float vA; void main(){ vec3 p = position + vec3(sin(uTime*.7+seed*3.),cos(uTime*.9+seed*5.),sin(uTime*.5+seed))*.12; float k = step(fract(seed*13.7), ${FIREFLY_KEEP}); vA = (.5+.5*sin(uTime*2.5+seed*7.))*k; vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = 150./-mv.z*k; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uN; varying float vA; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); gl_FragColor = vec4(vec3(.9,1.,.55)*3.*a*vA*uN, a*vA*uN); }` })
    return { geo, mat }
  }, [])
  // the same path as the vertex shader, so she can catch one of these (world/liveFlies.js)
  useEffect(() => {
    const p = geo.attributes.position, seed = geo.attributes.seed, own = seed.array.slice(), OFF = .05 // a seed that KEEP leaves out
    return addSwarm({ size: seed.count,
      at(i, out) {
        const s = seed.array[i], f = s * 13.7; if (T.night <= .5 || f - Math.floor(f) > FIREFLY_KEEP) return -1
        const t = wind.time.value
        out.fromBufferAttribute(p, i); out.x += Math.sin(t * .7 + s * 3) * .12; out.y += Math.cos(t * .9 + s * 5) * .12; out.z += Math.sin(t * .5 + s) * .12
        return .5 + .5 * Math.sin(t * 2.5 + s * 7)
      },
      hide(i, hidden) { seed.array[i] = hidden ? OFF : own[i]; seed.needsUpdate = true } })
  }, [geo])
  useFrame(() => { mat.uniforms.uN.value = T.night })
  return <points geometry={geo} material={mat} />
}
