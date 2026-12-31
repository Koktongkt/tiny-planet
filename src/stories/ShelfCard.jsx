// Looking at the keepsake shelf (G.ui.panel 'keepsakes'): the view moves close, she touches a thing, and its neighbour's own
// voice says how that story ended. The things are the real ones on the shelf; a round button lies over each.
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { G, emit } from '../game/store.js'
import { HOME, roomToWorld } from '../home/state.js'
import { line } from '../talk/chats/pick.js'
import { firstName, Face } from '../ui/pocket/Face.jsx'
import { Card } from '../ui/pocket/Card.jsx'
import { load, shelf } from './live.js'
import { cards } from './index.js'
import { AT, SHAPE, STAND, placeAt } from './things/keepsakes.js'
import './shelfCard.css'

const v = new THREE.Vector3()
/** where the view goes: the shelf stands clear of the card, which is on the left of a wide screen and low on a tall one */
const view = () => innerWidth <= 740 && innerHeight > 520
  ? { p: [AT[0] - .02, .60, AT[2] + 1.62], l: [AT[0], .24, AT[2]] }
  : { p: [AT[0] - .10, .62, AT[2] + 1.24], l: [AT[0] - .24, .38, AT[2]] }

export default function ShelfCard() {
  const [at, touch] = useState(null), spots = useRef([]), all = shelf()
  useEffect(() => {
    load(cards.filter(c => G.s.stories[c.id]?.done != null)) // their last words are in the stories' own files
    const yaw = Math.atan2(AT[0] - STAND[0], AT[2] - STAND[1])
    const pose = HOME.pose = { k: 0, goal: 1, rate: 4, y: 0, tilt: 0, x: HOME.hp.x, z: HOME.hp.z, yaw, cam: view() }
    const turn = () => { pose.cam = view() }
    addEventListener('resize', turn)
    let raf = requestAnimationFrame(function put() { raf = requestAnimationFrame(put)
      const cam = HOME.cam; if (!cam) return
      spots.current.forEach((el, i) => { if (!el) return
        const [x, y, z] = placeAt(i); roomToWorld(AT[0] + x, AT[1] + y + .026, AT[2] + z, v).project(cam)
        const size = SHAPE.h * innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.hypot(pose.cam.p[2] - AT[2], .3)) * .98
        el.style.transform = `translate(${(v.x * .5 + .5) * innerWidth}px,${(.5 - v.y * .5) * innerHeight}px)`; el.style.setProperty('--s', Math.max(44, size) + 'px') }) })
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', turn); window.__tpAudio?.recall?.(null); pose.goal = 0; HOME.hp.yaw = yaw }
  }, [])
  const close = () => { if (G.ui.panel === 'keepsakes') G.ui.panel = null; emit() }
  const one = all[at], said = one?.keep && line(one.keep.say)
  const pick = i => { touch(i); const k = all[i].keep; if (k) window.__tpAudio?.recall?.(all[i].who, line(k.say).feel) }
  return <>
    <Card side label="The keepsake shelf" className="ks" close={close}
      title={one ? one.keep?.what || one.title : 'Your keepsakes'} note={one ? `${firstName(one.who)} · ${one.title}` : `${all.length} of ${SHAPE.places}`} icon={one && <Face id={one.who} />}>
      <div aria-live="polite">{one?.keep ? <><p className="ks-end">{one.keep.end}</p><p className="ks-say">“{said.text}”</p></>
        : <p className="ks-end">{all.length ? 'Touch one to hear how its story ended.' : 'Every story you finish leaves a small thing here.'}</p>}</div>
    </Card>
    <div className="ks-spots">{all.slice(0, SHAPE.places).map((x, i) => <button key={x.id} type="button" ref={el => { spots.current[i] = el }} aria-pressed={i === at}
      aria-label={`${x.keep?.what || x.title}, from ${firstName(x.who)}`} onClick={() => pick(i)} />)}</div>
  </>
}
