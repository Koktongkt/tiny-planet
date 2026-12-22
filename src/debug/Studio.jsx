// Character studio (?view=charstudio): a turntable for the traveller / villager models, old vs new and sprite compare.
// Lazy chunk: none of this ships in the startup bundle. Boot (shader precompile + start the loop) is passed in by App
// and mounted together with the scene, so it still compiles what the studio shows.
// DRAFT Grandma Fuku and Professor Hoshino are not the default. They appear only with ?dev=chibi-drafts
// (?char=fuku|hoshino|ishi, or &cast for her beside both drafts; &cast=gonta for her beside Gonta, &gscale= his scale).
import * as THREE from 'three'
import React, { useMemo, lazy, Suspense } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { wind } from '../world.js'
import { T, toon, q, INK_K } from '../common.jsx'
import { PEOPLE } from '../peopleData.js'
import { GhibliPerson } from '../GhibliPerson.jsx'
import { reactionLength } from '../art/chibi/natsuActs.js'
import { CAST_SCALE } from '../art/chibi/castScale.js'
import { chibiDraftName, draftsEnabled } from '../art/chibi/drafts.js'
import { kneadTableGeo, breadTableGeo, TABLE_GAP } from '../world/bakeryTables.js'
// ?table=knead | bread: the baker's table in front of the character, at game scale (characters are 0.8 in the game, 1 here)
const TABLE = { knead: kneadTableGeo, bread: breadTableGeo }[q.get('table')]
function StudioTable() { const geo = useMemo(() => TABLE(), []), mat = useMemo(() => toon('#ffffff', { vertexColors: true }), []); return <group position={[0, 0, TABLE_GAP / 0.8]} rotation={[0, Math.PI, 0]} scale={1.25}><mesh geometry={geo} material={mat} /></group> }
const PersonLazy = lazy(() => import('../people.jsx').then(m => ({ default: m.Person })))
const Person = (p) => <Suspense fallback={null}><PersonLazy {...p} /></Suspense>
const GhibliPersonV1 = lazy(() => import('../GhibliPersonV1.jsx').then(m => ({ default: m.GhibliPersonV1 })))
const SpritePerson = lazy(() => import('../SpritePerson.jsx').then(m => ({ default: m.SpritePerson })))
const SPRITE = q.get('char') === 'sprite'
const ChibiHer = lazy(() => import('../art/chibi/ChibiHer.jsx').then(m => ({ default: m.ChibiHer })))
const ChibiVillagerDraft = lazy(() => import('../art/chibi/ChibiVillagers.jsx').then(m => ({ default: m.ChibiVillager })))
const family = { mitsuki:'Mitsuki', koharu:'Koharu' }[q.get('char')]
const FamilyModel = family && lazy(() => import('../characters/villagers/BeeFamily.jsx').then(m => ({default:m[family]})))
const CHIBI = q.get('chibi') !== '0' && !SPRITE
const NEWCHAR = !q.has('oldchar')
const DRAFTS = draftsEnabled(location.search)
const draftId = chibiDraftName(q.get('char'), location.search)
const CAST = DRAFTS && q.has('cast') // her + draft Fuku, Hoshino and Ishi; &cast=all: her and the whole cast at their game sizes (castScale.js)
const ALL = q.get('cast') === 'all'
const SEQ = q.get('seq'), seqT = { t: 0, yaw: 0 }
if (typeof window !== 'undefined') window.__seqT = seqT
const ANGLES = { front: 0, three: 0.75, side: Math.PI / 2, back: Math.PI }
const faceBuilderPreviewId = import.meta.env.DEV && q.get('_fb')
function FaceBuilderReady() {
  const sent = React.useRef(false)
  useFrame(() => {
    if (sent.current) return
    sent.current = true
    // R3F draws after useFrame callbacks. Signal on the following frame so the old preview stays up through that draw.
    requestAnimationFrame(() => window.parent.postMessage({ type: 'tiny-planet-facebuilder-ready', id: faceBuilderPreviewId }, location.origin))
  })
  return null
}
// Repeat Momo's existing gestures so the pair can be reviewed at game scale.
function SiblingStudy() {
  const sister = useMemo(() => ({ phase: 0, t: 0, move: 0 }), [])
  const brother = useMemo(() => ({ phase: 0, t: 0, move: 0, act: 'play' }), [])
  const timer = React.useRef({ t: 0, next: .5, index: 0 })
  useFrame((_, dt) => {
    if (!brother.life || !sister.life) return
    const clock = timer.current
    clock.t += Math.min(.05, dt)
    brother.t = sister.t = clock.t
    if (clock.t >= clock.next) {
      const gestures = ['toss', 'hops', 'inspect']
      const fid = gestures[clock.index++ % gestures.length]
      const life = brother.life
      life.fid = life.fidPrev = life.seenFid = fid
      life.fu = 0
      life.fidN = 20
      life.spell = {}
      life.fumble = fid === 'toss'
      clock.next = clock.t + life.P.fidgets[fid] + 3
    }
    const event = brother.siblingEvent
    sister.sisterTime = event ? clock.t - event.at : 0
    sister.sisterAct = event && sister.sisterTime < reactionLength[event.kind] ? event.kind : null
  })
  return <Suspense fallback={null}>
    <group position={[-.15, .001, 0]} rotation={[0, .78, 0]}><ChibiVillagerDraft name="natsu" st={sister} scale={CAST_SCALE.natsu} res={52} /></group>
    <group position={[.15, .001, .045]} rotation={[0, -.48, 0]}><ChibiVillagerDraft name="momo" st={brother} scale={CAST_SCALE.momo} res={48} /></group>
  </Suspense>
}
function Studio() {
  const camera = useThree(s => s.camera), scene = useThree(s => s.scene)
  const gl = useThree(s => s.gl)
  React.useEffect(() => { gl.info.autoReset = false }, [])
  useFrame(() => { window.__calls = gl.info.render.calls; window.__tris = gl.info.render.triangles; gl.info.reset() }, -100) // per-view counters (as in the game)
  const compare = q.has('compare'), walk = q.get('pose') === 'walk', ang = ANGLES[q.get('angle')] ?? (q.has('angle') && !isNaN(+q.get('angle')) ? +q.get('angle') : 0.4)
  const seed = q.has('still') ? 0 : undefined // ?still: same idle pose every shot (no random per-character phase)
  const stOld = useMemo(() => ({ phase: 0, move: walk ? 1 : 0, t: 0, seed }), []), stNew = useMemo(() => ({ phase: 0, move: walk ? 1 : 0, t: 0, turn: 0, dist: 0, seed }), [])
  const bg = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec3 vP; void main(){ float y = vP.y*.5+.5; vec3 c = mix(vec3(.98,.93,.86), vec3(.78,.88,.95), smoothstep(.45,.85,y)); gl_FragColor = vec4(c,1.);
    #include <colorspace_fragment>
  }` }), [])
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05); wind.time.value += dt
    if (q.has('frontsun')) T.sun.set(0, 0.2, 1).normalize(); else T.sun.set(0.55, 0.75, 0.6).normalize() // ?frontsun: flat front light for measuring
    T.day = 1; T.dusk = 0; T.night = 0
    // ?seq=walkrun: scripted idle -> walk (with a turn each way) -> run -> sudden stop -> settle, for the anim clips (both models)
    let rate = 9, yawRate = 0
    if (SEQ === 'walkrun') { const u = (seqT.t += dt), k = (a, b) => Math.min(1, Math.max(0, (u - a) / (b - a)))
      const mv = k(1, 1.6) * (1 - k(7, 7.35)); rate = 7.4 + 2.6 * k(4.2, 4.8) * (1 - k(7, 7.35)); yawRate = u > 2.6 && u < 3.4 ? 1.6 : u > 3.4 && u < 4.2 ? -1.6 : 0
      for (const st of [stOld, stNew]) { st.move = mv; st.turn = yawRate * mv } seqT.yaw += yawRate * mv * dt }
    for (const st of [stOld, stNew]) { st.t = wind.time.value; st.phase += dt * rate * st.move; st.dist += dt * 0.27 * st.move }
    if (q.has('freeze')) { stOld.phase = stNew.phase = +q.get('freeze') }
    if (q.has('still')) { stOld.t = stNew.t = 0 } // ?still: freeze idle sway/look for matched before/after shots
    window.__actClock = (window.__actClock || 0) + dt // captures reset it to start an action from the top
    if (q.has('act')) { const dur = +(q.get('dur') || 1.3); for (const s of [stOld, stNew]) { s.act = q.get('act'); s.actItem = q.get('item'); s.actW = 1; s.move = 0; s.actDur = dur; s.actT = q.has('actt') ? +q.get('actt') : (window.__actClock % (dur + 0.5)) } } // ?act=pick&item=flower: loops the action (or freezes it at &actt=)
    if (q.has('teasip')) for (const s of [stOld, stNew]) s.teaSip = q.get('teasip') ? +q.get('teasip') : window.__actClock % 5.2 // ?act=sit&teasip[=t]: drinking Shizuka's tea (acts.js teaSip)
    const a = ang - seqT.yaw + (q.has('spin') ? wind.time.value * +(q.get('spin') || 0.6) : 0) // ?spin=0.6: turntable
    const d = (compare ? 1.35 : 0.95) / (+q.get('zoom') || 1), cx = 0, ly = q.has('ly') ? +q.get('ly') : 0.2 // ?zoom=3&ly=0.33: face close-up
    // ?fov=4: near-orthographic lens for measured overlays (distance scaled so the framing matches fov 30); ?level: eye-level camera
    const fov = +q.get('fov') || 30, dk = Math.tan(Math.PI / 12) / Math.tan(fov * Math.PI / 360)
    if (camera.fov !== fov) { camera.fov = fov; camera.far = Math.max(camera.far, 60 * dk); camera.updateProjectionMatrix() }
    if (q.has('fov')) INK_K.value = gl.domElement.height / (2 * Math.tan(fov * Math.PI / 360)) // ink width stays in screen px under the long lens
    camera.position.set(cx + Math.sin(a) * d * dk, ly + (q.has('level') ? 0 : 0.1 / (+q.get('zoom') || 1)), Math.cos(a) * d * dk); camera.up.set(0, 1, 0); camera.lookAt(cx, ly, 0)
  })
  return <>
    <mesh material={bg}><sphereGeometry args={[30, 32, 16]} /></mesh>
    <directionalLight position={[3, 4, 3.5]} intensity={2.4} color="#fff3dc" /><hemisphereLight args={['#cfe6ff', '#e8d8b8', 0.9]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={useMemo(() => toon('#efe6d2'), [])}><circleGeometry args={[1.6, 48]} /></mesh>
    {FamilyModel && !CAST && <Suspense fallback={null}><FamilyModel st={stNew} /></Suspense>}
    {!FamilyModel && !CAST && (compare ? (SPRITE ? [[-0.25, 'new'], [0.25, 'sprite']] : [[-0.25, 'old'], [0.25, 'new']]) : [[0, q.has('old') ? 'old' : SPRITE ? 'sprite' : 'new']]).map(([x, k]) => <group key={k} position={[x, 0.001, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}><circleGeometry args={[0.09, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.12} depthWrite={false} /></mesh>
      {TABLE && k !== 'old' && <StudioTable />}
      {k === 'old' && CHIBI ? <GhibliPerson st={stOld} /> : k === 'old' ? (NEWCHAR ? <Suspense fallback={null}><GhibliPersonV1 st={stOld} /></Suspense> : <Person cfg={PEOPLE[0]} st={stOld} />) : k === 'sprite' ? <Suspense fallback={null}><SpritePerson st={stNew} /></Suspense> : CHIBI && draftId ? <Suspense fallback={null}><ChibiVillagerDraft name={draftId} st={stNew} scale={1} res={72} />{faceBuilderPreviewId && <FaceBuilderReady />}</Suspense> : CHIBI ? <Suspense fallback={null}><ChibiHer st={stNew} />{faceBuilderPreviewId && <FaceBuilderReady />}</Suspense> : <GhibliPerson st={stNew} />}
    </group>)}
    {CAST && q.get('cast') === 'siblings' && <SiblingStudy />}
    {CAST && q.get('cast') !== 'siblings' && <group>
      {(ALL ? ['hana', 'fuku', 'her', 'ishi', 'hoshino', 'kiko', 'daikichi', 'gonta', 'tanabe'].map((n, i) => [n, (i - 4) * 0.36]) : q.get('cast') === 'trio' ? [['her', -0.3], ['kiko', 0], ['gonta', 0.3]] : q.get('cast') === 'gonta' ? [['her', -0.2], ['gonta', 0.2]] : q.get('cast') === 'tanabe' ? [['her', -0.36], ['gonta', 0], ['tanabe', 0.36]] : q.get('cast') === 'momo' ? [['her', -0.36], ['hana', 0], ['momo', 0.36]] : q.get('cast') === 'natsu' ? [['her', -0.54], ['hana', -0.18], ['natsu', 0.18], ['momo', 0.54]] : [['her', -0.57], ['fuku', -0.19], ['hoshino', 0.19], ['ishi', 0.57]]).map(([name, x]) => <group key={name} position={[x, 0.001, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}><circleGeometry args={[0.09, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.12} depthWrite={false} /></mesh>
        {name === 'her' ? <Suspense fallback={null}><ChibiHer st={stNew} /></Suspense> : <Suspense fallback={null}><ChibiVillagerDraft name={name} st={stNew} scale={name === 'kiko' ? 0.8 /* x BAKER_SIZE inside, as in the game */ : ALL || q.get('cast') === 'tanabe' || q.get('cast') === 'momo' || q.get('cast') === 'natsu' ? CAST_SCALE[name] : name === 'gonta' ? +(q.get('gscale') || (q.get('cast') === 'trio' ? 1.06 : 1)) : 1} res={72} /></Suspense>}
      </group>)}
    </group>}
  </>
}

export default function StudioScene({ Boot, onLive }) { return <><Boot player={false} onLive={onLive} /><Studio /></> }
