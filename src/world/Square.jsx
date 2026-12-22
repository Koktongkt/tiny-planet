import { woodland } from './forestLayout.js'
import { enableOutdoorShadows } from './outdoorLight.js'
import * as THREE from 'three'
import { mergeStaticParts } from '../memory/staticBatch.js'
import { lazy, Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { place } from '../world.js'
import { q, paint, occ, T } from '../common.jsx'
import { HOUSES, CATALOG_HOUSES, houseSpin } from './village.js'
import studio from './studioLayout.json' with { type: 'json' }
import { SQUARE_C, SLOTS, studioSpot, studioFacing } from './square.js'
import { marketPaths } from './marketPaths.js'
import { houseChimneyTop } from '../props/houses/styles.js'
import { Smoke } from '../riverProps.jsx'
import { HOME_S } from '../home/yard.js'
import { buildHouse } from '../props/houses/buildHouse.js'
import { matureTreeInk } from './marketTreeInk.js'
import { MarketDetails } from './MarketDetails.jsx'
import { puffTreeOptions } from '../art/trees/puffTreeVariants.js'
import { RAMP, makeProp } from '../props/kit.js'
import '../props/items/market.js'

// the paving: one instanced mesh of white tiles (a unit tile, 1 x 1 footprint and height 0 to 1, corners softened)
function tileGeo(raised) {
  const s = new THREE.Shape()
  s.moveTo(-.49,-.15)
  for (const [x,y] of [[-.34,-.43],[.15,-.46],[.46,-.26],[.49,.16],[.20,.41],[-.21,.46],[-.46,.25]]) s.lineTo(x,y)
  s.closePath()
  const g=new THREE.ExtrudeGeometry(s,{depth:.8,bevelEnabled:true,bevelSize:raised?.043:.024,bevelThickness:raised?.17:.1,bevelSegments:1})
  g.rotateX(-Math.PI/2)
  if (raised) {
    const normal=g.getAttribute('normal'), colors=[]
    for(let i=0;i<normal.count;i++){
      const up=THREE.MathUtils.smoothstep(normal.getY(i),.05,.95)
      colors.push(.62+.38*up,.53+.47*up,.47+.53*up)
    }
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  }
  return g
}
function Tiles({ items, raised = false }) {
  const ref = useRef()
  const geo = useMemo(() => tileGeo(raised), [raised])
  const mat = useMemo(() => paint(new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: raised, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18 }), 0.05, false, 9), [raised]) // the prop kit's warm toon (shadows go peach, not grey), as her stepping stones
  useEffect(() => {
    const m = ref.current, o = new THREE.Object3D()
    items.forEach((it, i) => { o.position.copy(it.pos); o.quaternion.copy(it.q); o.scale.set(it.sx, it.sy, it.sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, it.c) })
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items])
  return <instancedMesh receiveShadow ref={ref} args={[geo, mat, items.length]} raycast={() => null} />
}

// the market's stalls, tea house, well, lantern gate, lamps and dressing (props/items/market.js), each facing the well,
// at her house scale. The ones with lanterns swap to their lit build (an extra glowing mesh) from dusk until morning.
const review=q.get('masaru')
const previewStore=['opening','restock','straighten','inventory','wrap','serve','delivery','closing'].includes(review)
const StoreDay=lazy(()=>import('../characters/villagers/StoreDay.jsx'))
const StorePerformance=lazy(()=>import('../characters/villagers/StorePerformance.jsx'))
const MARKET = Object.values(SLOTS).filter(s => s.prop)
// one prop build per id; a prop used more than once (the street lamps, the flower barrels) is drawn as instances: one
// instanced mesh per baked part, so four lamps cost what one does
function propGroup(id, lit, slots) {
  const g = makeProp(id, { lit, ...(id===SLOTS.store.prop?{working:true}:{}), movingBucket: id === 'market-well' }), m = new THREE.Matrix4(), out = new THREE.Group()
  const at = slots.map(s => { const p = place(s.n, 0.012, s.d ? spinToWell(s) : 0); return new THREE.Matrix4().compose(p.pos, p.q, new THREE.Vector3().setScalar(HOME_S * (s.scale ?? 1))) })
  if (slots.length === 1) { at[0].decompose(g.position, g.quaternion, g.scale); return g }
  g.updateMatrixWorld(true)
  for (const c of g.children) {
    if (c.isSprite) {
      for (const transform of at) {
        const halo = c.clone()
        halo.applyMatrix4(transform)
        out.add(halo)
      }
    }
    if (!c.isMesh) continue
    const im = new THREE.InstancedMesh(c.geometry, instancedOutline(c.material), at.length); im.renderOrder = c.renderOrder; im.frustumCulled = false
    at.forEach((a, i) => im.setMatrixAt(i, m.multiplyMatrices(a, c.matrix))); out.add(im) }
  return out
}
// the kit's ink outline shader knows nothing of instances: a copy that applies each instance's matrix first
const OUTLINES = new Map()
function instancedOutline(mat) {
  const from = 'vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal);'
  if (!mat.isShaderMaterial || !mat.vertexShader.includes(from)) return mat
  if (!OUTLINES.has(mat)) { const m = mat.clone()
    m.vertexShader = mat.vertexShader.replace(from, 'vec4 p0 = vec4(position,1.); vec3 n0 = normal;\n#ifdef USE_INSTANCING\n p0 = instanceMatrix*p0; n0 = mat3(instanceMatrix)*n0;\n#endif\n vec4 mv = modelViewMatrix*p0; vec3 n = normalize(normalMatrix*n0);')
    OUTLINES.set(mat, m) }
  return OUTLINES.get(mat)
}
function MarketProps() {
  const objs = useMemo(() => { const by = new Map(); for (const s of MARKET) by.set(s.prop, [...(by.get(s.prop) || []), s])
    return [...by].map(([id, slots]) => { const day = propGroup(id, false, slots), lit = CATALOG_LIT.has(id) ? propGroup(id, true, slots) : null
      if (lit) lit.visible = false
      enableOutdoorShadows(day); if (lit) enableOutdoorShadows(lit)
      return { day, lit } }) }, [])
  const lamps = useRef(false)
  useFrame(() => { const on = T.night + T.dusk * 0.8 > 0.35; if (on === lamps.current) return; lamps.current = on
    for (const o of objs) if (o.lit) { o.lit.visible = on; o.day.visible = !on } })
  useEffect(() => { for (const { day } of objs) { let main = null; day.traverse(o => { if (!main && o.isMesh && o.material.type !== 'MeshBasicMaterial') main = o }); if (main) occ(main) } }, [objs])
  return objs.map((o,k)=><group key={k}>
    <primitive object={o.day}/>{o.lit&&<primitive object={o.lit}/>}
    {!previewStore&&o.day.userData.prop===SLOTS.store.prop&&<Suspense fallback={null}><StoreDay store={o.day}/></Suspense>}
    {previewStore&&o.day.userData.prop===SLOTS.store.prop&&
      <group position={o.day.position} quaternion={o.day.quaternion}>
        <Suspense fallback={null}><StorePerformance name={review} scale={o.day.scale.x}/></Suspense>
      </group>}
  </group>)
}
const CATALOG_LIT = new Set(['market-general-store', 'market-fuku-seed-stall', 'market-shizuka-tea-house', 'market-oharu-fish-stall', 'market-red-bakery-stall', 'market-teal-bakery-stall', 'market-soup-cart', 'market-indigo-kiosk', 'market-lantern-string', 'market-streetlamp'])
function spinToWell(s) { const q0 = place(s.n, 0, 0).q, z = new THREE.Vector3(0, 0, 1).applyQuaternion(q0), x = new THREE.Vector3(1, 0, 0).applyQuaternion(q0); return Math.atan2(s.fwd.dot(x), s.fwd.dot(z)) }

// Share the catalog builder, shadows and smoke with the eastern forest cottage.
function Cottages() {
  const objs = useMemo(() => Object.entries(cottages).map(([i, style]) => {
    const p = place(HOUSES[+i], 0, houseSpin(+i)), g = buildHouse(style, { scale: cottageScale(i) })
    g.position.copy(p.pos); g.quaternion.copy(p.q); g.userData.square = style
    return enableOutdoorShadows(g)
  }), [])
  useEffect(() => { for (const g of objs) { let main = null; g.traverse(o => { if (!main && o.isMesh) main = o }); if (main) occ(main) } }, [objs]) // the camera pulls in past them like the other houses
  return objs.map((g, k) => <primitive key={k} object={g} />)
}

// ?dev=square: a flat footprint and a floating label for every slot that has no asset of its own yet
const DEV = (q.get('dev') || '').split(',').includes('square')
const KIND_COL = { stall: '#e2763f', house: '#6b6fa3', building: '#4a4f63', prop: '#3c8f7a' }
function labelTex(text) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 96
  x.fillStyle = 'rgba(40,32,26,.82)'; x.beginPath(); x.roundRect(4, 8, 504, 80, 30); x.fill()
  x.fillStyle = '#fff8ec'; x.font = '600 40px Fredoka, Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 50)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
const LABELS = {
  well: 'Well', kiko: "Kiko's Bakery", daikichi: "Daikichi's Noodle Cart", oharu: "Oharu's Fish Stall", fuku: "Fuku's Seed Stall",
  store: 'General store', kiosk: 'Kiosk', tea: "Shizuka's Tea House", aframe1: 'A-frame (woodpile)', aframe2: 'A-frame (laundry)',
  aframe3: 'A-frame (birdhouse)', teal: 'Teal cottage', terracotta: 'Terracotta cottage', dustyrose: 'Dusty-rose cottage',
  gate: 'Lantern gate', notice: 'Notice board', coin: 'Coin box', board: 'Errands board', bench: 'Bench', bench2: 'Bench', bus: 'Bus stop',
}
const SHOWN = Object.keys(SLOTS).filter(id => !id.startsWith('lamp') && !id.startsWith('barrel'))
function SlotMarkers() {
  const marks = useMemo(() => SHOWN.map(id => { const s = SLOTS[id], p = place(s.n, 0.012, 0)
    const label = LABELS[id] || id
    return { id, p, r: Math.max(0.12, s.r), col: KIND_COL[s.kind], tex: label && labelTex(label), tall: s.kind === 'prop' ? 0.9 : 1.8 } }), [])
  return marks.map(m => <group key={m.id} position={m.p.pos} quaternion={m.p.q}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><circleGeometry args={[m.r, 40]} /><meshBasicMaterial color={m.col} transparent opacity={0.45} depthWrite={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><ringGeometry args={[m.r - 0.03, m.r, 40]} /><meshBasicMaterial color={m.col} /></mesh>
    {m.tex && <sprite position={[0, m.tall, 0]} scale={[1.1, 0.21, 1]} renderOrder={3}><spriteMaterial map={m.tex} depthTest={false} transparent /></sprite>}
  </group>)
}

const cottages = woodland ? {...CATALOG_HOUSES,9:'acorn-cottage'} : CATALOG_HOUSES
const cottageScale = i => +i===9 ? 1.08 : HOME_S
const CHIMNEYS = Object.entries(cottages).map(([i, style]) => { const ct = houseChimneyTop(style); if (!ct) return null
  const p = place(HOUSES[+i], 0, houseSpin(+i)); return { top: p.pos.clone().add(new THREE.Vector3(...ct).multiplyScalar(cottageScale(i)).applyQuaternion(p.q)), up: p.n } }).filter(Boolean)

function StudioGarden(){
 const {garden, flags, materials}=useMemo(()=>{
 const flags=[]
 const group=new THREE.Group()
 // Keep batches small enough for the play camera to cull scenery outside the frame.
 const batches = new Map()
 for(const {id,x,z,scale,yaw,opts} of studio.props){
 if(id.startsWith('market-'))continue
 const n=studioSpot(x,z),p=place(n,.009,spinToWell({n,fwd:studioFacing(x,z,yaw)}))
 // The compact bushes use the same lighter sphere geometry on both devices.
 const mesh = makeProp(id, id === 'flowerBush' ? { ...opts, lo: true } : id === 'puffTree' ? puffTreeOptions(opts) : opts)
 mesh.position.copy(p.pos);mesh.quaternion.copy(p.q);mesh.scale.setScalar(HOME_S*scale)
 mesh.updateMatrixWorld(true)
 for (const child of mesh.children) {
   if (id === 'puffTree' && child.userData.outline) child.material = matureTreeInk
   const geo = child.geometry.clone()
   geo.applyMatrix4(child.matrixWorld)
   const key = [Math.floor(x / 2), Math.floor(z / 2), child.material.uuid, child.renderOrder, Object.keys(geo.attributes).sort().join(',')].join(':')
   if (!batches.has(key)) batches.set(key, { material: child.material, order: child.renderOrder, geos: [] })
   batches.get(key).geos.push(geo)
 }
 }
 // Give the batches a village-local origin for culling and outline fading.
 for (const {material, order, geos} of batches.values()) {
   const geometry = mergeStaticParts(geos)
   if (geometry.index) geometry.userData.flatVertexCount = geometry.index.count
   geometry.computeBoundingSphere()
   const origin = geometry.boundingSphere.center.clone()
   geometry.translate(-origin.x, -origin.y, -origin.z)
   const mesh = new THREE.Mesh(geometry, material)
   mesh.position.copy(origin)
   mesh.renderOrder = order
   group.add(mesh)
   geos.forEach(g => g.dispose())
 }
 const vertex=(x,z,h)=>place(studioSpot(x,z),h).pos
 const brown=new THREE.MeshStandardMaterial({color:'#936846'})
 const poles=new THREE.CylinderGeometry(.022,.029,1.23,8)
 const cloth=['#ce7859','#edca76','#61a39f','#ead8ae','#ca90a3'].map(color=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}))
 for(const [x,z,X,Z] of [[-1.84,-1.37,.07,-2.13],[1.64,-1.99,2.94,-1.04]]){
 const at=t=>vertex(x+(X-x)*t,z+(Z-z)*t,1.23-.13*4*t*(1-t))
 // Keep a culling volume for each string. The pennants still bend individually.
 const support=new THREE.InstancedMesh(poles,brown,2)
 const transform=new THREE.Matrix4(), unit=new THREE.Vector3(1,1,1)
 for(const [i,[a,b]] of [[x,z],[X,Z]].entries()){
   const p=place(studioSpot(a,b),.615)
   support.setMatrixAt(i,transform.compose(p.pos,p.q,unit))
 }
 group.add(support)
 group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:17},(_,i)=>at(i/16))),16,.009,5,false),brown))
 for(let i=0;i<7;i++){
 const t=.10+i*.133,tip=at(t);tip.addScaledVector(tip.clone().normalize(),-.16)
 const geo=new THREE.BufferGeometry().setFromPoints([at(t-.045),at(t+.045),tip]);geo.computeVertexNormals()
 flags.push({position:geo.attributes.position, tip, tangent:studioFacing(x,z,0), phase:t*4+x})
 group.add(new THREE.Mesh(geo,cloth[i%cloth.length]))
 }
 }
 return {garden:enableOutdoorShadows(group),flags,materials:[brown,...cloth]}},[])
 useEffect(()=>{
   // The baked geometry is ours. The kit owns its toon and ink finishes.
   const owned=new Set(materials)
   for(const mesh of garden.children){
     owned.add(mesh.geometry)
     if(mesh.isInstancedMesh)owned.add(mesh)
   }
   return ()=>{for(const resource of owned)resource.dispose()}
 },[garden,materials])
 useFrame(({clock})=>{
   const time=clock.elapsedTime
   for(const {position,tip,tangent,phase} of flags){
     const sway=(.012+.012*(T.rain || 0))*Math.sin(time*2.2+phase)
     position.setXYZ(2,tip.x+tangent.x*sway,tip.y+tangent.y*sway,tip.z+tangent.z*sway)
     position.needsUpdate=true
   }
 })
 return <primitive object={garden}/>
}
// Each gate light follows its paper lantern. A hooded streetlamp sends its light down onto the path.
const fixtures = MARKET.filter(s => ['market-streetlamp', 'market-lantern-string'].includes(s.prop)).map(slot => {
  const post = slot.prop === 'market-streetlamp'
  const foot = place(slot.n, .012, spinToWell(slot))
  const scale = HOME_S * slot.scale
  const centers = post ? [new THREE.Vector3(0,.574,0)] :
    makeProp(slot.prop, {lit:true}).children.filter(child => child.isSprite).map(halo => halo.position.clone())
  const positions = centers.map(v => v.multiplyScalar(scale).applyQuaternion(foot.q).add(foot.pos))
  return {post, positions, ground: foot.pos}
})
function LampLights() {
  const lamps = useMemo(() => {
    const group = new THREE.Group()
    for (const {post, positions, ground} of fixtures) {
      for (const pos of positions) {
        const light = post
          ? new THREE.SpotLight('#ffbd83', 0, 2.05, 1.12, .82, 2)
          : new THREE.PointLight('#ffbd83', 0, 1.47, 2)
        if (post) {
          light.target.position.copy(ground)
          group.add(light.target)
        }
        light.position.copy(pos)
        light.name = post ? 'Hooded market streetlamp' : 'Gate paper lantern'
        light.userData.powerAtNight = post ? 1.7 : .46
        group.add(light)
      }
    }
    return group
  }, [])
  useFrame(() => {
    const amount = lanternStrength()
    for (const light of lamps.children) if (light.isLight) light.intensity = light.userData.powerAtNight * amount
  })
  return <primitive object={lamps} />
}
function lanternStrength() {
  return THREE.MathUtils.smoothstep(T.night + .8 * T.dusk, .35, .93)
}

const PAVING = marketPaths()
// The sand uses an unlit painted material. Bake the fixtures' falloff once in surface coordinates.
const spill = []
const sandPositions = PAVING.dirt.geometry.attributes.position
const vertex = new THREE.Vector3()
for (let i = 0; i < sandPositions.count; i++) {
  vertex.fromBufferAttribute(sandPositions, i)
  spill.push(Math.max(...fixtures.map(({ground}) => Math.exp(-3.4 * vertex.distanceToSquared(ground)))))
}
PAVING.dirt.geometry.setAttribute('lampSpill', new THREE.Float32BufferAttribute(spill, 1))
const lampAmount = { value: 0 }
PAVING.dirt.material.onBeforeCompile = shader => {
  shader.uniforms.lampAmount = lampAmount
  shader.vertexShader = 'attribute float lampSpill; varying float vLampSpill;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLampSpill = lampSpill;')
  shader.fragmentShader = 'uniform float lampAmount; varying float vLampSpill;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb += vec3(.39, .17, .052) * vLampSpill * lampAmount * vColor.rgb;')
}
const flushTiles=PAVING.tiles.filter(t=>!t.raised), raisedTiles=PAVING.tiles.filter(t=>t.raised)
// Linear multipliers for the painted sand. White preserves the authored daytime palette.
const moonlitSand = new THREE.Color(.085, .105, .18)
const sunlitSand = new THREE.Color(1, 1, 1)

export default function Square({ DM }) {
  useFrame(() => { lampAmount.value = lanternStrength(); PAVING.dirt.material.color.lerpColors(moonlitSand, sunlitSand, T.day) })
  return <><StudioGarden/><Cottages /><Tiles items={flushTiles} />{raisedTiles.length>0 && <Tiles items={raisedTiles} raised />}<MarketProps /><LampLights /><MarketDetails /><primitive object={PAVING.dirt} /><mesh receiveShadow geometry={PAVING.dirt.geometry} renderOrder={0} raycast={() => null}><shadowMaterial color="#68583e" opacity={.46} transparent depthWrite={false} side={THREE.DoubleSide}/></mesh>{DM && CHIMNEYS.length > 0 && <Smoke DM={DM} CHIMNEYS={CHIMNEYS} />}{DEV && <SlotMarkers />}</>
}
if (typeof window !== 'undefined') window.__square = { SLOTS, SQUARE_C, tiles: PAVING.tiles.length }
