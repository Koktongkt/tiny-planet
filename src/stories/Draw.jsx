// A face for a stone (G.ui.panel 'draw', G.ui.draw = { stone, done(strokes), over() }): she draws on it with a finger or the
// mouse, or takes one of three. Strokes are kept as [x, y] pairs, 0..99 from the top left, and drawn on the stone itself in the
// world (things/children.js). Closing it without a line leaves the face to Momo.
import React, { useEffect, useRef, useState } from 'react'
import { G, emit } from '../game/store.js'
import { blip } from '../act.js'
import { Card } from '../ui/pocket/Card.jsx'
import { STONES } from './things/children.js'
import './draw.css'

const MOST = 12, LONG = 26, STEP = 4.5
const READY = [
  ['A smile', [[[31, 40], [31, 46]], [[69, 40], [69, 46]], [[34, 64], [42, 71], [50, 73], [58, 71], [66, 64]]]],
  ['A surprise', [[[30, 36], [30, 45]], [[70, 36], [70, 45]], [[50, 62], [44, 67], [50, 73], [56, 67], [50, 62]]]],
  ['A nap', [[[24, 44], [31, 48], [38, 44]], [[62, 44], [69, 48], [76, 44]], [[42, 67], [50, 70], [58, 67]]]]]
const line = s => s.length < 2 ? `M${s[0]}l.01 0` : 'M' + s.map(p => p.join(' ')).join('L')

export default function Draw({ sheet }) {
  const { name, r, c } = STONES[sheet.stone], [strokes, set] = useState([]), now = useRef(null), box = useRef(), wide = r[0] / Math.max(r[0], r[1]), tall = r[1] / Math.max(r[0], r[1])
  useEffect(() => () => sheet.over?.(), [])
  const at = e => { const b = box.current.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top].map((v, i) => Math.max(0, Math.min(99, Math.round(v / (i ? b.height : b.width) * 100)))) }
  const down = e => { if (strokes.length >= MOST) return; e.currentTarget.setPointerCapture(e.pointerId); now.current = e.pointerId; const p = at(e); set(s => [...s, [p]]) }
  const move = e => { if (now.current !== e.pointerId) return; const p = at(e); set(s => { const last = s.at(-1), q = last.at(-1); return last.length >= LONG || Math.hypot(p[0] - q[0], p[1] - q[1]) < STEP ? s : [...s.slice(0, -1), [...last, p]] }) }
  const up = () => { now.current = null }
  const close = () => { if (G.ui.draw === sheet) { G.ui.draw = null; if (G.ui.panel === 'draw') G.ui.panel = null } emit() }
  const done = () => { blip('place'); sheet.done(strokes); close() }
  return <Card side label="Draw a face" title="Draw a face" note={`For ${name}`} className="dr" close={close}
    foot={<><button type="button" className="pc-do dr-again" disabled={!strokes.length} onClick={() => set([])}>Start again</button><button type="button" className="pc-do" disabled={!strokes.length} onClick={done}>That’s the face</button></>}>
    <svg ref={box} className="dr-stone" viewBox="0 0 100 100" role="img" aria-label={`${name}, a stone. Draw on it, or choose a face below.`} style={{ '--stone': c, '--w': wide, '--h': tall }}
      preserveAspectRatio="none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <ellipse cx="50" cy="50" rx="48" ry="48" /><ellipse className="dr-light" cx="40" cy="30" rx="26" ry="15" />{strokes.map((s, i) => <path key={i} d={line(s)} vectorEffect="non-scaling-stroke" />)}
    </svg>
    <div className="dr-ready" role="group" aria-label="Or one of these">{READY.map(([label, face]) => <button key={label} type="button" onClick={() => { blip('page'); set(face) }}>{label}</button>)}</div>
  </Card>
}
