// The photo that Ren painted for her, over the desk in the cottage, from the morning after she gave it. She can give Ren another
// one from her album whenever she likes: the button is on the photo's own page (G.painter, ui/pocket/JournalPages.jsx).
// How a photo becomes a painting, and where it is kept: things/painting.js. Guide: docs/characters/village-stories.md
import React, { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RAMP, compose } from '../props/kit.js'
import { G, emit, subscribe, toast } from '../game/store.js'
import { HOME } from '../home/state.js'
import { LAYOUT, local, onWall, polar } from '../home/interior.jsx'
import { atRoom } from '../game/prompt/anchors.js'
import { actLocked, blip } from '../act.js'
import { starts } from './live.js'
import { KEY, asked, handed, hangs, paint, wet } from './things/painting.js'

const INDOORS = 5, LONG = .3, OVER = -82, HIGH = .8, STAND = local(LAYOUT.desk, -.24, .52) // between the stool and the reading chair
let kept = null
const keep = () => { if (!kept) { try { kept = JSON.parse(localStorage.getItem(KEY)) || {} } catch { kept = {} } } return kept }
const onTheWall = () => asked(G.s) ? hangs(G.s, keep()) : null

G.painter = {
  /** Ren would like one, and hasn't had any yet */
  wants: () => asked(G.s) && G.s.taken.painting == null,
  /** what the page of a photo says about it: `{ note, src }`, or `{}` if she can give it to Ren */
  about(id) {
    if (!asked(G.s)) return null
    const up = hangs(G.s, keep())
    return wet(G.s, keep())?.id === id ? { note: 'Ren is painting this one tonight. Look over your desk in the morning.' }
      : up?.id === id ? { note: 'Ren painted this one. It’s over your desk.', src: up.url } : {}
  },
  async give({ id, src }) {
    const url = await paint(src), next = handed(G.s, keep(), { id, url })
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { toast('There’s no room to keep a painting. Storage full.', 'camera', 3400); return false }
    kept = next; G.s.taken.painting = G.s.day; blip('page'); emit(); return true
  },
}
/** after the last talk she looks through her album, if she has one */
starts.album = () => {
  if (G.s.photos.list.length) { G.ui.panel = 'photos'; emit() } else toast('Take a photo of something you stop for. Then give it to Ren, in your journal.', 'camera', 6400)
}

let view = null
function look() {
  const { x, y, z } = onWall(OVER, HIGH), [nx, nz] = polar(OVER, 1), far = .72, { hp } = HOME
  HOME.cancelIdle?.(); hp.yaw = Math.atan2(x - hp.x, z - hp.z)
  view = HOME.pose = { k: 0, goal: 1, rate: 3, y: 0, tilt: 0, x: hp.x, z: hp.z, yaw: hp.yaw, left: 5, cam: { p: [x - nx * far, y + .03, z - nz * far], l: [x, y, z] } }
  blip('page'); toast('Something you stopped for, the way Ren saw it.', 'look', 4200)
}
/** the look ends by itself, or as soon as she walks on */
function seeing(dt) {
  if (HOME.pose !== view) return void (view = null)
  const { hp } = HOME; view.left -= dt
  if (view.left < 0 || Math.hypot(hp.x - view.x, hp.z - view.z) > .01) view.goal = 0
  view.x = hp.x; view.z = hp.z; view.yaw = hp.yaw
}
HOME.near.push(consider => {
  if (!HOME.inside || HOME.busy || HOME.pose || G.ui.lock || actLocked() || !onTheWall()) return
  const d = Math.hypot(HOME.hp.x - STAND[0], HOME.hp.z - STAND[1])
  if (d < .2) consider({ kind: 'ext', inside: true, id: 'painting', at: atRoom(...STAND, .6), icon: 'look', verb: 'Look at', name: 'Ren’s painting', act: look }, d * .5, .2)
})

function Hung({ url }) {
  const [pic, set] = useState(null)
  useEffect(() => { let gone = false; const map = new THREE.TextureLoader().load(url, t => gone ? t.dispose() : set(t)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return () => { gone = true; map.dispose() } }, [url])
  const o = useMemo(() => {
    if (!pic) return null
    const { width, height } = pic.image, w = width >= height ? LONG : LONG * width / height, h = w * height / width, b = .016
    const frame = compose(k => {
      k.box([w + .012, h + .012, .008], [0, 0, .005], '#fbf1de', { r: .002, out: false })
      for (const s of [-1, 1]) { k.box([w + b * 2, b, .016], [0, s * (h + b) / 2, .009], '#c98a55', { r: .005 }); k.box([b, h + b * 2, .0165], [s * (w + b) / 2, 0, .009], '#d89c63', { r: .005 }) }
      k.ball(.0052, [0, h / 2 + b + .012, .006], '#e9b949'); for (const s of [-1, 1]) k.stick([.0016, .04], [s * .014, h / 2 + b + .003, .005], '#8a5634', { rot: [0, 0, s * 1.05], out: false })
    })
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: pic, gradientMap: RAMP })); sheet.position.z = .0105; frame.add(sheet)
    frame.traverse(x => x.layers.enable(INDOORS)); frame.userData.sheet = sheet; return frame
  }, [pic])
  useEffect(() => () => { if (!o) return; o.traverse(x => x.geometry?.dispose()); o.userData.sheet.material.dispose() }, [o])
  const { x, y, z, yaw } = onWall(OVER, HIGH, LONG)
  return o && <group position={[x, y, z]} rotation={[0, yaw, .018]} name="story-painting"><primitive object={o} /></group>
}
export default function Painting() {
  const [up, set] = useState(onTheWall)
  useEffect(() => subscribe(() => set(onTheWall())), [])
  useFrame((_, dt) => { if (view) seeing(Math.min(dt, .05)) })
  return up && <Hung key={up.url} url={up.url} />
}
