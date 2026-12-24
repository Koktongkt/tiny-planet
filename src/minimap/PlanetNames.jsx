// Planet view: the map's place names floating over the planet, a Home mark, and a pin where she is. Plain DOM labels moved by
// transform once a frame, only while planet view is open. The places are the map's own (places.js).
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { R, height } from '../world.js'
import { VIEW, subscribeView, planetRef } from '../common.jsx'
import { PLACES } from './places.js'

const LAND = PLACES.filter(p => p.id !== 'sea' && p.id !== 'lighthouse').sort((a, b) => a.p - b.p) // the lighthouse stands beside the harbour's name
const above = (n, lift) => n.clone().multiplyScalar(R + Math.max(0, height(n)) + lift)
export function PlanetNames() {
  const [on, setOn] = useState(VIEW.mode === 'orbit')
  useEffect(() => subscribeView(m => setOn(m === 'orbit')), [])
  return on ? <Names /> : null
}
function Names() {
  const root = useRef()
  useEffect(() => {
    const homeN = window.__layout?.homeN, list = [{ id: 'you' }, ...(homeN ? [{ id: 'home', n: homeN }] : []), ...LAND]
    const items = list.map(p => { const el = root.current.querySelector(`[data-id="${p.id}"]`); return { p, el, at: p.n && above(p.n, .75), w: el.offsetWidth, h: el.offsetHeight, shown: false } })
    const v = new THREE.Vector3(), up = new THREE.Vector3(), eye = new THREE.Vector3(), taken = []; let raf
    const tick = () => { raf = requestAnimationFrame(tick)
      const cam = window.__camera, planet = planetRef.current, P = window.__player; if (!cam || !planet || !P) return
      const W = innerWidth, H = innerHeight; taken.length = 0
      for (const it of items) {
        const you = it.p.id === 'you'
        if (you) v.copy(P.n).multiplyScalar(R + Math.max(0, height(P.n)) + .55); else v.copy(it.at)
        v.applyMatrix4(planet.matrixWorld); up.copy(v).sub(eye.setFromMatrixPosition(planet.matrixWorld)).normalize()
        const facing = up.dot(eye.copy(cam.position).sub(v).normalize()) // 0 at the planet's edge
        v.project(cam); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H
        const box = you ? [x - 17, y - 44, x + 17, y] : [x - it.w / 2 - 3, y - it.h, x + it.w / 2 + 3, y], hit = b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]
        let drop = 0; if (!you && taken.length && hit(taken[0])) { drop = taken[0][3] + 4 - box[1]; box[1] += drop; box[3] += drop } // the place she stands in: its name goes under her pin
        // a name already on screen may stay until it is well over the edge, so names do not blink at the limb
        const show = v.z < 1 && facing > (you ? .02 : it.shown ? .16 : .24) && box[0] > 4 && box[2] < W - 4 && box[1] > 4 && !taken.some(hit)
        if (show) { taken.push(box); it.el.style.transform = `translate3d(${x.toFixed(1)}px,${(y + drop).toFixed(1)}px,0) translate(-50%,-100%)` }
        if (show !== it.shown) { it.shown = show; it.el.classList.toggle('on', show) }
      } }
    tick(); return () => cancelAnimationFrame(raf)
  }, [])
  return <div className="pn" ref={root}>
    <div className="pn-you" data-id="you"><svg viewBox="0 0 34 44" aria-hidden="true"><path d="M17 42 C15 34 4 27 4 16 A13 13 0 0 1 30 16 C30 27 19 34 17 42Z" fill="#ffd45e" stroke="#6a4010" strokeWidth="2.4" strokeLinejoin="round" /><circle cx="17" cy="16" r="5.4" fill="#fff8e4" stroke="#6a4010" strokeWidth="2" /></svg><span className="pn-sr">You are here</span></div>
    <b className="pn-home" data-id="home">Home</b>
    {LAND.map(p => <b key={p.id} data-id={p.id} className={p.water ? 'pn-water' : undefined}>{p.name}</b>)}
  </div>
}
