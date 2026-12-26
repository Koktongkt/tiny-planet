// The coast railway: rails, sleepers, ballast, platforms, the train and the trestle over the river. Drawn by zones.jsx in its
// own chunk, so it stays out of the startup download. The route and timetable are in railway.js. No shared rnd() here.
import {steam,effectCapacity,vapourMaterial} from '../art/train/vapour.js'
import {drive} from '../art/train/runningGear.js'
import {stationPlatforms} from './stationFloor.js'
import * as THREE from 'three'
import React, { useEffect, useState, useMemo, useRef, lazy, Suspense } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame } from '@react-three/fiber'
import { Outlines } from '@react-three/drei'
import { R, height, place, TRAIN_LAT, wind } from '../world.js'
import { INK, T, toon, Instanced, paint } from '../common.jsx'
import { TRAIN } from './village.js'
import { OLD_WORLD } from './flag.js'
import { halts } from './railReview.js'
import { chunkGround } from './spatialChunks.js'
import { Cull, ZM } from '../zones.jsx'
import { liveRail, travelActive, passenger, exhaustHistory, railTour, tourActive, halfGauge, axlePose, useLongD, reviewScale, bridgeEdge, railTerrain, bodyScale, padOffset, vergeHeight, railEngineering, railStudy, railDraft, railDir, railPoint, railTangent, railHeight, railBehind, onTrestle, deckHeight, lonAtArc, RAIL_LEN, TRESTLE, railSpan } from './railway.js'
const RM = { bridge: railTerrain ? paint(toon('#ffffff',{vertexColors:true}), .18, true, 12) : null, rail: toon('#8a8f98'), sleeper: paint(toon('#7a5a42'), 0.2, false, 20), eng: toon('#3f6f5a'), engRed: toon('#c9473f'), black: toon('#33302e'), brass: toon('#e0b24a'), coachRoof: toon('#6a4a3a'), smoke: toon('#f4f1ee', { transparent: true, opacity: 0.85 }) }
const toward = (a, b) => b.clone().addScaledVector(a, -a.dot(b)).normalize()

const TRAIN_SPEED = 0.05, TRAIN_LIFT = 0.055
const trainAt = new URLSearchParams(location.search).get('trainAt')
const _tn = new THREE.Vector3(), _ts = new THREE.Vector3(), _tu = new THREE.Vector3(), _tm = new THREE.Matrix4()
// the ring (world/railway.js): today's constant latitude under ?world=old; the coast ring round the Harbour bay and over
// the river trestle otherwise. Rails, sleepers and carriages sit on railHeight (the ground, or the trestle deck).
const ringPos = (lon, lift = TRAIN_LIFT) => railDir(lon).multiplyScalar(R + railHeight(lon) + lift)
const _rt = (lon) => { const t = railTangent(lon); return new THREE.Vector3(t.x, t.y, t.z) }

// Preserve the painted edges and UVs while allowing the camera to skip distant track.
function trackSections(g){
  if(!liveRail)return [g]
  const sections=chunkGround(g)
  g.dispose()
  return sections
}
const PlatformLife=liveRail||travelActive?lazy(()=>import('../art/train/PlatformLife.jsx')):null
const SurveyCars = railStudy || liveRail ? lazy(()=>import('../art/train/TrainSkin.jsx')) : null
function SurveyHalts(){
  const [details,setDetails]=useState(null)
  useFrame(({camera})=>{
    details?.userData.cullRail(camera)
    const lamps=details?.userData.lamps
    if(!lamps)return
    const glow=Math.min(1,T.night+.48*T.dusk)
    for(const lamp of lamps){lamp.visible=glow>.02;lamp.scale.setScalar(.338*glow)}
  })
  useEffect(()=>{
    if(!railEngineering)return
    let active=true
    import('./railEngineering.js').then(({buildDetails})=>{
      if(active)setDetails(buildDetails())
    })
    return ()=>{active=false}
  },[])
  useEffect(()=>()=>details?.dispose(),[details])
  const geometry=useMemo(()=>{
    const wood=[], pos=[], idx=[]
    function board(lon,x,y,w,h,d){
      const n=railPoint(lon,x), f=_rt(lon).projectOnPlane(n).normalize()
      const frame=new THREE.Matrix4().makeBasis(n.clone().cross(f),n,f)
      const g=new THREE.BoxGeometry(w,h,d)
      wood.push(g.applyMatrix4(frame.setPosition(n.multiplyScalar(R+y))))
    }
    if(railTerrain){
      for(const stop of stationPlatforms())for(const b of stop.boards){
        const cap=b.run?.018:0
        board(b.l,b.x,b.y-(b.depth+cap)/2,b.w,b.depth-cap,b.d)
      }
    }else for(const {lon,side,access,length} of halts){
      const at=railBehind(lon,-access), top=railHeight(lon)+.095
      for(let j=0;j<16;j++){
        const l=railBehind(lon,(j-7.5)*.08)
        board(l,side*padOffset,top-.093,.34,.186,.078)
      }
      // Short timber approaches, descending from the raised platform.
      const end=height(railPoint(at,side*(padOffset+.17+length)))+.014
      const count=Math.ceil(length/.085)
      for(let j=0;j<count;j++){
        const t=(j+.5)/count
        board(at,side*(padOffset+.17+length*t),top+(end-top)*t-.033,length/count-.002,.066,.27)
      }
    }
    const crossings=[1.35558,1.83759,...halts.filter(h=>h.side<0).map(h=>railBehind(h.lon,-h.access))]
    if(!railEngineering)for(const lon of crossings)for(let j=-2;j<=2;j++){
      const l=railBehind(lon,j*.066)
      for(const x of [-.215,0,.215]) board(l,x,railHeight(l)+.026,x===0?.105:.258,.041,.063)
    }
    // Ballast shoulders run down to the actual bank and stop at the bridge.
    const uv=[], ties=Math.floor(RAIL_LEN/.13)
    let prev=false
    for(let i=0;i<=1800;i++){
      const l=lonAtArc(i*RAIL_LEN/1800)
      if(onTrestle(l)){prev=false;continue}
      const base=pos.length/3
      const phase=2*Math.PI*i/1800
      for(const offset of [-.23,-.125,.125,.23]){
        let x=offset
        if(railEngineering){
          if(Math.abs(x)>.2)x+=.008*Math.sin(phase*127+x*17)+.006*Math.sin(phase*384+x*29)
          const turns=TRESTLE && i<1800 && l<TRESTLE.lon0 ? 1 : 0
          uv.push((offset+.23)/.46,(i/1800+turns)*ties/9)
        }
        const n=railPoint(l,x), h=Math.abs(x)>.2?vergeHeight(l,x,n)-.016:railHeight(l)+.018
        pos.push(...n.multiplyScalar(R+h).toArray())
      }
      if(prev)for(let k=base;k<base+3;k++)idx.push(k-4,k,k-3,k-3,k,k+1)
      prev=true
    }
    const bed=new THREE.BufferGeometry()
    bed.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    if(railEngineering)bed.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    bed.setIndex(idx); bed.computeVertexNormals()
    const deck=mergeGeometries(wood)
    wood.forEach(g=>g.dispose())
    return {deck,bed:trackSections(bed)}
  },[])
  return <>{details && <primitive object={details}/>}<mesh geometry={geometry.deck} material={ZM.plank}/>{geometry.bed.map((g,i)=><mesh key={i} geometry={g} material={details?.userData.bedMaterial ?? ZM.stone}/>)}</>
}
function Train() {
  const rails = useMemo(() => { const mk = (off) => { const pos = [], idx = []; const N = 900; for (let i = 0; i <= N; i++) { const lon = (i / N) * Math.PI * 2; for (const s of [-1, 1]) { const n = railPoint(lon, off + s * (-0.011)); pos.push(...n.multiplyScalar(R + railHeight(lon) + 0.05).toArray()) } if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
    const pair=[mk(-halfGauge),mk(halfGauge)]
    if(!liveRail)return pair
    const steel=mergeGeometries(pair)
    pair.forEach(g=>g.dispose())
    return trackSections(steel)
  }, [])
  const sleepers = useMemo(() => { const a = [], L = OLD_WORLD ? 2 * Math.PI * R * Math.cos(TRAIN_LAT) : RAIL_LEN, N = Math.floor(L / 0.13); for (let i = 0; i < N; i++) {
    const lon = OLD_WORLD ? (i / N) * Math.PI * 2 : lonAtArc(i / N * L), n = railDir(lon), pos = OLD_WORLD ? place(n, 0.025, 0).pos : n.clone().multiplyScalar(R + railHeight(lon) + 0.025)
    const f = OLD_WORLD ? toward(n, new THREE.Vector3(Math.cos(lon), 0, -Math.sin(lon))) : _rt(lon); a.push({ pos, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, f), n, f)), s: 1 }) } return a }, [])
  const cars = useRef([]), puffs = useRef()
  const o = useMemo(() => new THREE.Object3D(), [])
  function pose(t,lon0){
    TRAIN.cars = cars.current
    const {size,width,length}=reviewScale
    cars.current.forEach((g, k) => { if (!g) return; const lon = railBehind(lon0, k * 0.44 * length)
      if(railTerrain)g.scale.set(width,size,length)
      if(useLongD)return axlePose(lon,k===0,g.position,g.quaternion)
      const p = ringPos(lon), p2 = ringPos(lon + 0.01); const n = _tn.copy(p).normalize(), f = p2.sub(p).normalize(); g.position.copy(p); g.quaternion.setFromRotationMatrix(_tm.makeBasis(_ts.crossVectors(n, f), n, f)); g.position.addScaledVector(n, railDraft ? .005*(size-1) : Math.abs(Math.sin(t * 12 + k)) * 0.004) })
    if(useLongD){
      const running=tourActive
      const distance=running ? railTour.travel(t) : 0
      const before=running ? railTour.travel(t-.065) : 0
      const after=running ? railTour.travel(t+.065) : 0
      const speed=(after-before)/.13,acceleration=(before+after-2*distance)/(.065**2)
      drive(cars.current,distance,speed,acceleration,T.night+.32*T.dusk)
      passenger.current?.doors(cars.current[2])
      steam(puffs.current,o,cars.current,t,speed,acceleration,Math.min(1,T.night+.32*T.dusk),exhaustHistory,T.rain||0)
      return
    }
    const eng = cars.current[0]; if (eng) { const up = _tu.copy(eng.position).normalize(); for (let k = 0; k < 8; k++) { const u = (t * 0.6 + k / 8) % 1; o.position.set(0, (railTerrain?.375*size-.005:.26) + u * 0.5, (railTerrain?.107*length:.12) - u * 0.5).applyQuaternion(eng.quaternion).add(eng.position); o.scale.setScalar((0.03 + u * 0.09) * Math.min(1, u * 6) * (1 - u) ** 0.5); o.updateMatrix(); puffs.current.setMatrixAt(k, o.matrix) } puffs.current.instanceMatrix.needsUpdate = true }
  }
  useFrame(() => {
    const t = passenger.current?.time ?? wind.time.value, lon0 = liveRail && trainAt!=null ? +trainAt : tourActive ? lonAtArc(railTour.position(t)) : railStudy && window.railSurvey ? window.railSurvey[0] : (trainAt != null ? +trainAt : TRAIN.fn ? TRAIN.fn(t) : t * TRAIN_SPEED)
    pose(t,lon0)
  })
  return <>
    {rails.map((g, i) => <mesh key={i} geometry={g} material={RM.rail} />)}
    <Instanced items={sleepers} geo={useMemo(() => new THREE.BoxGeometry(2*halfGauge+.08, 0.02, 0.05), [])} mat={RM.sleeper} />
    {liveRail ? [0,1,2,3,4].map(k=><group key={k} ref={el=>cars.current[k]=el}/>) : <>
    <group ref={el => cars.current[0] = el}>
      <group scale={[bodyScale,bodyScale,1]} position={[0,.07*(1-bodyScale),0]}>
      <mesh position={[0, 0.12, 0.04]} rotation={[Math.PI / 2, 0, 0]} material={RM.eng}><cylinderGeometry args={[0.07, 0.07, 0.26, 16]} /><Outlines thickness={0.006} color={INK} /></mesh>
      <mesh position={[0, 0.17, 0.17]} rotation={[Math.PI / 2, 0, 0]} material={RM.brass}><cylinderGeometry args={[0.04, 0.04, 0.01, 12]} /></mesh>
      <mesh position={[0, 0.22, 0.11]} material={RM.black}><cylinderGeometry args={[0.025, 0.018, 0.08, 10]} /></mesh>
      <mesh position={[0, 0.2, 0.0]} material={RM.brass}><sphereGeometry args={[0.025, 10, 8]} /></mesh>
      <mesh position={[0, 0.15, -0.14]} material={RM.engRed}><boxGeometry args={[0.16, 0.18, 0.12]} /><Outlines thickness={0.006} color={INK} /></mesh>
      <mesh position={[0, 0.25, -0.14]} material={RM.black}><boxGeometry args={[0.19, 0.02, 0.15]} /></mesh>
      {[-1, 1].map(s => <mesh key={s} position={[s * 0.081, 0.17, -0.14]} rotation={[0, s * Math.PI / 2, 0]} material={ZM.win}><planeGeometry args={[0.06, 0.05]} /></mesh>)}
      </group>
      <mesh position={[0, 0.045, 0.19]} rotation={[0.6, 0, 0]} material={RM.engRed}><boxGeometry args={[0.14, 0.05, 0.05]} /></mesh>
      {[-0.12, 0, 0.12].flatMap(z => [-1, 1].map(s => <mesh key={z + '' + s} position={[s * 0.07, 0.04, z]} rotation={[0, 0, Math.PI / 2]} material={RM.engRed}><cylinderGeometry args={[0.035, 0.035, 0.015, 12]} /></mesh>))}
    </group>
    {(railTerrain ? [1,2,3,4] : [1,2,3]).map(k => <group key={k} ref={el => cars.current[k] = el}>
      <mesh position={[0, 0.13, 0]} material={ZM.coach[(k - 1) % 3]}><boxGeometry args={[0.17, 0.15, 0.36]} /><Outlines thickness={0.006} color={INK} /></mesh>
      <mesh position={[0, 0.215, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.35, 1, 1]} material={RM.coachRoof}><cylinderGeometry args={[0.1, 0.1, 0.38, 14, 1, false, 0, Math.PI]} /></mesh>
      {[-1, 1].flatMap(s => [-0.11, 0, 0.11].map(z => <mesh key={s + '' + z} position={[s * 0.0855, 0.15, z]} rotation={[0, s * Math.PI / 2, 0]} material={ZM.win}><planeGeometry args={[0.07, 0.055]} /></mesh>))}
      {[-0.12, 0.12].flatMap(z => [-1, 1].map(s => <mesh key={z + '' + s} position={[s * 0.07, 0.04, z]} rotation={[0, 0, Math.PI / 2]} material={RM.black}><cylinderGeometry args={[0.03, 0.03, 0.015, 10]} /></mesh>))}
    </group>)}
    </>}
    <instancedMesh ref={puffs} args={[useMemo(() => useLongD ? new THREE.PlaneGeometry() : new THREE.IcosahedronGeometry(1, 1), []), useMemo(()=>useLongD ? vapourMaterial() : RM.smoke,[]), useLongD ? effectCapacity : 8]} frustumCulled={!useLongD} />
  </>
}

// the plank trestle where the coast railway crosses the river (new layout): a plank deck under the sleepers, timber bents
// (three posts, a cap beam, an X brace) down to the valley floor every ~0.34, and a hand rail each side. Two merged
// meshes (planks, timber), each with an ink hull.
function Trestle() {
  const geos = useMemo(() => {
    const T = TRESTLE, planks = [], timber = [], stone = [], m = new THREE.Matrix4(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3()
    // a box w x h x d placed in the track frame at lon: x across (off), y up (y above R), z along the track
    const put = (out, w, h, d, lon, off, y, rotZ = 0, len) => { const n = railPoint(lon, off), f = _rt(lon); _x.crossVectors(n, f).normalize(); _z.crossVectors(_x, n)
      const g = new THREE.BoxGeometry(w, h, len ?? d); m.makeBasis(_x, n, _z).setPosition(_p.copy(n).multiplyScalar(R + y)); if (rotZ) g.applyMatrix4(new THREE.Matrix4().makeRotationZ(rotZ)); g.applyMatrix4(m); out.push(g) }
    const span = (T.lon1 - T.lon0), L = railSpan(T.lon0, T.lon1) // along the ring (it climbs the bay ramp)
    // Follow the actual chord between supports on the curved, climbing bank.
    const link = (out, a, b, w, h) => {
      const mid = a.clone().lerp(b, .5), along = b.clone().sub(a).normalize()
      const side = mid.clone().cross(along).normalize()
      m.makeBasis(side, along.clone().cross(side), along).setPosition(mid)
      out.push(new THREE.BoxGeometry(w, h, a.distanceTo(b) + .006).applyMatrix4(m))
    }
    const anchor = (lon, off, rise) => railPoint(lon, off).multiplyScalar(R + deckHeight(lon) + rise)
    for (let i = 0, N = Math.ceil(L / (railTerrain ? .081 : .11)); i < N; i++) {
      const lon = T.lon0 + span * i / N
      link(planks, anchor(lon, 0, .004), anchor(lon + span / N, 0, .004), 2*bridgeEdge-.01, .022)
      if (railTerrain) {
        planks.at(-1).userData.tint = ['#bc8659','#b07c51','#b98255'][i % 3]
        put(planks, 2*bridgeEdge-.01, .002, .003, lon, 0, deckHeight(lon) + .015)
        planks.at(-1).userData.tint = '#70503b'
      }
    }
    const B = Math.max(2, Math.round(L / 0.34))
    for (let i = 0; i <= B; i++) { const lon = T.lon0 + span * i / B, dh = deckHeight(lon)
      if (i === 1 || i === B - 1) {
        // Stagger the joints and step the lowest course into the bank.
        put(stone, .62, .055, .23, lon, 0, dh - .083)
        for (const x of [-.15, .15]) put(stone, .295, .102, .20, lon, x, dh - .164)
        for (const x of [-.21, 0, .21]) put(stone, .205, .125, .24, lon, x, dh - .281)
      }
      const foot = (off) => Math.min(dh - 0.1, height(railPoint(lon, off))) - 0.08 // posts reach into the valley floor
      for (const off of [-0.22, 0, 0.22]) { const g = foot(off), h = dh - 0.03 - g; if (h > 0.03) put(timber, 0.045, h, 0.045, lon, off, g + h / 2) }
      put(timber, 2*bridgeEdge+.02, 0.04, 0.07, lon, 0, dh - 0.03) // cap beam under the deck
      const lo = Math.max(foot(-0.22), foot(0.22)) + 0.04, hb = dh - 0.07 - lo // X brace between the outer posts
      if (hb > 0.12) for (const sg of [-1, 1]) put(timber, Math.hypot(0.44, hb), 0.025, 0.025, lon, 0, lo + hb / 2, sg * Math.atan2(hb, 0.44))
      for (const off of [-bridgeEdge, bridgeEdge]) {
        if (railTerrain) {
          put(timber, .043, .20, .043, lon, off, dh + .064)
          timber.at(-1).userData.tint = '#925f36'
        } else put(timber, 0.03, 0.15, 0.03, lon, off, dh + 0.085)
      } } // hand-rail posts
    for (let i = 0; i < B; i++) { const a = T.lon0 + span * i / B, b = T.lon0 + span * (i + 1) / B // hand rails, post to post
        for (const sign of [-1, 1]) {
          const edge = sign * bridgeEdge
          if (railTerrain) {
            // Use the village bridge's beam courses on the changing grade.
            for (const [rise,w,h,tint] of [[-.042,.052,.079,'#835439'],[.072,.024,.018,'#ac7645'],[.135,.04,.033,'#cb9152']]) {
              link(timber, anchor(a,edge,rise), anchor(b,edge,rise), w,h)
              timber.at(-1).userData.tint = tint
            }
            link(timber,anchor(a,sign*(halfGauge+.017),-.047),anchor(b,sign*(halfGauge+.017),-.047),.061,.084)
          } else {
            link(planks, anchor(a, edge, .16), anchor(b, edge, .16), .036, .03)
            link(timber, anchor(a, edge, -.036), anchor(b, edge, -.036), .048, .064)
          }
          if (i >= 2 && i < B - 2) {
            for (const slope of [-1, 1]) {
              const x = sign * (.225 + slope * .014)
              link(planks, anchor(a, x, -.135 + slope * .089), anchor(b, x, -.135 - slope * .089), .024, .033)
            }
          }
        }
    }
    const mg = (list) => {
      if (railTerrain) for (const [i,part] of list.entries()) {
        const base = list === stone ? (i%2 ? '#948975' : '#b0a089') : list === planks ? '#b07a4f' : '#7a4e34'
        const c = new THREE.Color(part.userData.tint ?? base)
        const rgb = new Float32Array(part.attributes.position.count*3)
        for(let j=0;j<rgb.length;j+=3)c.toArray(rgb,j)
        part.setAttribute('color',new THREE.BufferAttribute(rgb,3))
      }
      const g = mergeGeometries(list); list.forEach(x => x.dispose()); g.computeBoundingSphere(); return g }
    return { planks: mg(planks), timber: mg(timber), stone: stone.length ? mg(stone) : null }
  }, [])
  return <>
    {geos.stone && <mesh geometry={geos.stone} material={RM.bridge ?? ZM.stone}><Outlines thickness={.004} color={INK}/></mesh>}
    <mesh geometry={geos.planks} material={RM.bridge ?? ZM.plank}><Outlines thickness={0.005} color={INK} /></mesh>
    <mesh geometry={geos.timber} material={RM.bridge ?? ZM.post}><Outlines thickness={0.005} color={INK} /></mesh>
  </>
}

export default function Railway() {
  return <>
    <Train />
    {PlatformLife && <Suspense fallback={null}><PlatformLife/></Suspense>}
    {railDraft && <SurveyHalts />}
    {SurveyCars && <Suspense fallback={null}><SurveyCars heritage={railTerrain} wheelAspect={reviewScale.size/reviewScale.length} upperScale={bodyScale} /></Suspense>}
    {TRESTLE && <Cull n={railDir(TRESTLE.lonC)} d={16}><Trestle /></Cull>}
  </>
}
