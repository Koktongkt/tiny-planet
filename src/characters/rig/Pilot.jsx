import {liveMotion} from '../../animation/live.js'
import { installIdle } from '../../animation/idle.js'
import { installMoments } from './moment.js'
import { villagePoses } from './villagePoses.js'
import { setDown } from './setDown.js'
import { smooth } from '../../animation/hobby.js'
import { installWork } from '../../animation/work.js'
import { approvedInk, lineSteps } from '../../art/chibi/outlineStudy.js'
import { Euler, Matrix4, Quaternion, Sphere, Vector3 } from 'three'
import { applySurface, finishEyes } from '../../art/chibi/surface.js'
import { addTailoring } from './tailor.js'
import { gripSetup } from './grips.js'
import { activityLayer, activityPoses } from './activities.js'
import React, { useRef, useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { approvedWalk, makeWalk, walkProfile } from '../../animation/villagerWalk.js'
import { Character, spec } from '../../GhibliPerson.jsx'
import { cast, dress } from '../villagers/ChibiPath.jsx'
import { models as harbour, clothes } from '../villagers/ChibiHarbour.jsx'
import { models as lake, dress as jacket } from '../villagers/ChibiLakeside.jsx'
import { SHIZUKA } from '../villagers/ChibiShizuka.jsx'
import { tailored, approvedTrim } from './sleeves.js'
import { fits, studyBody, approvedBody, fitBody, approvedTailoring } from './bodyProfiles.js'

const sources = {
  Ren: [cast.ren, dress, 'ren'],
  Mina: [harbour[0], clothes, false, 0.9, 60],
  Sota: [cast.sota, dress, 'sota'],
  Jiro: [lake[1], jacket, true],
  Shizuka: [SHIZUKA, null, null, 1.06],
  Ume: [cast.ume, dress, 'ume'],
}
const tools = new Set(['Ume', 'Mina', 'Jiro'])
const laid = new Matrix4().compose(new Vector3(.21, .012, -.2), new Quaternion().setFromEuler(new Euler(Math.PI / 2 - .05, 0, -.1)), new Vector3(1, 1, 1)) // Jiro's rod on the boards beside him
export function PilotModel({ name, walker, options, update, controls, surface=1, resolution, combine=true }) {
  const step = options?.step ?? null
  const trim = options?.trim ?? 'approved'
  const cut = options?.cut ?? 'approved'
  const ref = useRef()
  const [base, attach, arg, scale = 1, res = 56] = sources[name]
  const finish =
    cut === 'approved' ? approvedTailoring[name].cut : Number(cut)
  const fit = fits[name],
    { x = 1, y = 1, z = 1, head = 1 } = fit
  const selected = useMemo(
    () =>
      tailored(
        { ...base, body: step === null ? approvedBody(name, base.body) : studyBody(base.body, fit, step) },
        name,
        trim === 'approved' ? approvedTrim[name] : Number(trim),
      ),
    [base, fit, name, step, trim],
  )
  const cfg = useMemo(() => {
    const fitCfg = { ...selected, body: fitBody(selected.body, name, finish) }
    const S = spec(fitCfg.body)
    const gait = (amount) => makeWalk(S, walkProfile(name,amount), S.H * scale * fit.scale * z)
    const walks = {A:gait(.5), B:gait(1)}
    const activity = walker && activityPoses[name] ? activityLayer(name, fitCfg) : null
    const makeGrip = n => activity ? null : !walker || approvedTailoring[name].grip === n ? gripSetup(name, fitCfg, n) : null
    const grips = [null, makeGrip(1), makeGrip(2)], lay = setDown()
    let rest
    return {
      ...fitCfg,
      grips, walks, activity,
      ext: {
        ...fitCfg.ext,
        life(B, st, ...args) {
          if (walker && st.act && st.actW > .01 && name === 'Shizuka') {
            if(st.act==='teaIdle')st.idleLayer?.(B,st)
            selected.ext.life?.(B, st, ...args)
            st.momentPose?.(B, S)
            return
          }
          if (walker && name === 'Jiro') {
            const { item, home } = grips[1]
            if (!st.hobby || villagePoses.Jiro[st.hobby.pose]?.keeps) { // else it lies on the boards
              lay(item); item.position.fromArray(home.at); item.scale.setScalar(1)
              item.rotation.set(st.act === 'fish' ? (.98 + .055*Math.sin(st.t*1.7))*st.actW : 0, 0, home.angle)
            }
          }
          if (!walker || !st.act || st.move > .03) walks[st.style]?.pose(B,st)
          else {
            st.tipY = st.tipZ = 0
            if (name === 'Ume') { B.root.position.y = 0; B.root.rotation.x = 0 }
          }
          st.idleLayer?.(B,st)
          st.motionDriver?.pose(B,S,st)
          st.actionPose?.(B, S)
          if (!tools.has(name)) st.momentPose?.(B, S)
          if (activity) return activity.pose(B, st)
          const pose = grips[st.grip]?.pose ?? selected.ext.life
          pose?.(B, st, ...args)
          if (tools.has(name)) { // over the grip: both hands are free unless the pose keeps the tool
            const { item } = grips[st.grip], free = st.hobby && !villagePoses[name][st.hobby.pose]?.keeps
            if (name === 'Jiro') { if (free) lay(item, true, rest ||= { space: item.parent.parent, local: laid }, smooth(st.hobby.t / .5)) }
            else if (free) item.visible = false; else if (name === 'Ume') item.visible = true
            st.momentPose?.(B, S)
          }
        },
      },
    }
  }, [selected, name, finish, scale, fit.scale, z, walker])
  const local = useMemo(
    () => ({
      finishEyes: surface ? (off) => finishEyes(off, surface) : null,
      move: 0,
      phase: 0,
      t: 0,
      seed: 0,
      wave: 0,
      look: 0,
    }),
    [],
  )
  const st = walker || local
  if (walker) {
    st.finishEyes = local.finishEyes
    st.style = approvedWalk[name]
    st.grip = approvedTailoring[name].grip
  }
  const motionDriver=useMemo(()=>st.contextual?liveMotion(name,window.matchMedia('(prefers-reduced-motion: reduce)').matches):null,[st,name])
  if(motionDriver){
    st.motionDriver=motionDriver
    st.secondary=motionDriver.secondary
    st.travelLayer=motionDriver.travel
  }
  useLayoutEffect(()=>installIdle(st,name,window.matchMedia('(prefers-reduced-motion: reduce)').matches),[st,name])
  useLayoutEffect(()=>installWork(st,name,window.matchMedia('(prefers-reduced-motion: reduce)').matches),[st,name])
  useLayoutEffect(()=>installMoments(st,name,window.matchMedia('(prefers-reduced-motion: reduce)').matches),[st,name])
  useLayoutEffect(() => {
    if (walker) walker.pilot = cfg.walks[approvedWalk[name]]
    const g = ref.current
    g.getObjectByName('head').scale.set(head / x, head / y, head / z)
    const remove = attach?.(g, cfg, arg)
    const undo = addTailoring(g, cfg, name, finish, combine)
    const root = g.getObjectByName('root')
    for (const grip of cfg.grips)
      if (grip?.item) {
        grip.item.visible = !!walker
        grip.item.userData.surfaceRole = 'prop'
        root.add(grip.item)
      }
    if (cfg.activity) {
      cfg.activity.group.userData.surfaceRole = 'prop'
      root.add(cfg.activity.group)
    }
    // The stock body disables frustum checks for deforming geometry. These
    // pilots use a conservative fixed envelope in skeleton space. Rigid
    // props (especially the rod) retain their own independent mesh bounds.
    if (walker) g.traverse(mesh => {
      if (mesh.isSkinnedMesh) {
        mesh.boundingSphere = new Sphere(new Vector3(0,.24,0),.52)
        mesh.frustumCulled = true
      }
    })
    const restore = applySurface(g, surface, fit.scale * scale, controls)
    return () => {
      if (walker) delete walker.pilot
      restore()
      remove?.()
      undo?.()
      for (const grip of cfg.grips) grip?.item?.removeFromParent()
      cfg.activity?.dispose()
      delete st.face
    }
  }, [cfg, attach, arg, head, x, y, z, finish, combine, surface, controls, walker])
  useFrame((state, dt) => {
    if (!walker) return update(ref, cfg, st, state, dt)
    controls.value.z = state.size.height
  }, -1)
  return (
    <group name={name} ref={ref} scale={[x, y, z].map((k) => k * fit.scale)}>
      <Character cfg={cfg} st={st} scale={scale} res={resolution ?? res} />
    </group>
  )
}

export default function Pilot({ name, st, touch }) {
  const controls = useMemo(() => ({value:new Vector3(lineSteps[approvedInk.strength], Number(approvedInk.adaptive), 640)}), [])
  return <PilotModel name={name} walker={st} controls={controls} resolution={touch ? 40 : undefined}/>
}
