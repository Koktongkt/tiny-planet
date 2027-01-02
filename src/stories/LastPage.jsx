// The letter about the gate, in a frame on her wall, from the day the mystery of lost things is over (src/stories/last.js). The
// words are the ones Tanabe brought her (src/stories/tanabe.js). Guide: docs/characters/village-stories.md
import React, { useEffect, useMemo, useState } from 'react'
import { compose } from '../props/kit.js'
import { G, emit, subscribe } from '../game/store.js'
import { HOME } from '../home/state.js'
import { onWall, polar } from '../home/interior.jsx'
import { atRoom } from '../game/prompt/anchors.js'
import { actLocked, startAct } from '../act.js'
import { told } from './live.js'
import { files } from './index.js'
import { later, paper } from './things/body.js'

const INDOORS = 5, WALL = -103, HIGH = .74, REACH = .24
const hangs = () => told('last').done != null
async function read() {
  const story = (await files['gate-letter']()).default, { letter } = story.chapters.flatMap(c => c.steps).find(s => s.letter)
  startAct('door', { sound: 'page' }); later(() => paper({ letter, done: () => emit(), tell: ['You know the writing now. It presses hard at the start, and then it relaxes.'] }), .4)
}
HOME.near.push(consider => {
  if (!HOME.inside || HOME.busy || HOME.pose || G.ui.lock || actLocked() || !hangs()) return
  const [x, z] = polar(WALL, LEAN), d = Math.hypot(HOME.hp.x - x, HOME.hp.z - z)
  if (d < REACH) consider({ kind: 'ext', inside: true, id: 'last-letter', at: atRoom(x, z, .6), icon: 'note', verb: 'Read', name: 'the letter about the gate', act: read }, d * .6, REACH)
})
/** how far from the middle of the room she stands to read it */
const LEAN = Math.hypot(onWall(WALL, HIGH).x, onWall(WALL, HIGH).z) - .42

/** a narrow frame, and a letter that has been folded in three */
const frame = () => compose(k => {
  const w = .125, h = .165, b = .013
  k.box([w + .01, h + .01, .006], [0, 0, .004], '#e8d8bd', { r: .002, out: false })
  for (const s of [-1, 1]) { k.box([w + b * 2, b, .014], [0, s * (h + b) / 2, .008], '#a9774b', { r: .004 }); k.box([b, h + b * 2, .0145], [s * (w + b) / 2, 0, .008], '#b8875a', { r: .004 }) }
  for (let i = 0; i < 3; i++) k.box([.1, .0435, .003], [0, .0455 - i * .0455, .0088 + (i % 2) * .0012], '#fff8e6', { r: .001, out: false, rot: [(i - 1) * .05, 0, 0] })
  // it presses hard at the start, and then it relaxes
  for (const [y, w, t] of [[.058, .052, .0042], [.047, .07, .0034], [.036, .061, .003], [.012, .078, .0025], [.001, .066, .0022], [-.01, .073, .002], [-.034, .058, .0017], [-.045, .03, .0015]]) k.box([w, t, .001], [(w - .084) / 2, y, .0118], '#5b4a42', { r: 0, out: false })
  k.ball([.0048, .0048, .002], [.034, -.052, .0118], '#d9655b', { out: false, lo: [8, 6] })
  k.ball(.0048, [0, h / 2 + b + .01, .005], '#e9b949'); for (const s of [-1, 1]) k.stick([.0015, .03], [s * .011, h / 2 + b + .003, .004], '#8a5634', { rot: [0, 0, s * 1.05], out: false })
})
export default function LastPage() {
  const [up, set] = useState(hangs)
  useEffect(() => subscribe(() => set(hangs())), [])
  const o = useMemo(() => { if (!up) return null; const o = frame(); o.traverse(x => x.layers.enable(INDOORS)); return o }, [up])
  useEffect(() => () => o?.traverse(x => x.geometry?.dispose()), [o])
  const { x, y, z, yaw } = onWall(WALL, HIGH, .15)
  return o && <group position={[x, y, z]} rotation={[0, yaw, -.015]} name="story-last-letter"><primitive object={o} /></group>
}
