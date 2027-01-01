// In-world action prompt (DOM side). Full weight: a cream bubble over the target. Several actions (F/G/T) share
// that one bubble as a row of tiles. Light weight (quick pickups): a small E + item chip, shown only as a reminder (hints.js).
// The canvas side calls placePrompt() every frame; it moves the element directly (no React state), like Talk's bubble.
// Spec: docs/superpowers/specs/2026-11-23-in-world-prompts-design.md
import React from 'react'
import * as THREE from 'three'
import { TOUCH } from '../../touch.jsx'
import { G } from '../store.js'
import { ITEMS, decorName } from '../items.js'
import { NEEDS_TOOL } from '../recipes.js'
import { Icon } from '../icons.jsx'
import { placeBubble } from './logic.js'
import { chipShows } from './hints.js'
import { rowOf, tileWord } from './words.js'
import { TALK, talkWins } from '../../talk/state.js'
import { STILL } from './still.js'
import './prompt.css'

export const PROMPT = { el: null, pt: { x: 0, y: 0, behind: false }, idleMs: 0, id: null, box: null, hide: null }
if (typeof window !== 'undefined') window.__prompt = PROMPT

// words and icon for a target (same wording as the old bottom prompt)
export function promptLabel(n) {
  if (n.kind === 'ext') return { icon: n.icon, verb: n.verb, name: n.name }
  if (n.kind === 'bench') return { icon: 'craft', verb: 'Craft at', name: 'the bench' }
  if (n.kind === 'decor') return { icon: n.item, verb: 'Pick up', name: decorName(n.item), item: n.item }
  const it = n.spot.item
  if(it==='fish')return {icon:'rod',item:it,verb:'Cast',name:'a line'}
  return { icon: it, item: it, name: it === 'wool' ? 'the sheep' : ITEMS[it].name, verb: it === 'wool' ? 'Shear' : it === 'firefly' ? 'Catch' : it === 'water' ? 'Fill can with' : 'Gather' }
}
const pickItem = (n) => n.kind === 'spot' ? n.spot.item : n.kind === 'decor' ? n.item : n.icon

// One action: a slim bubble with its full wording. Several: one bubble holding a row of tiles, a picture and a short word
// each, the main one yellow. Every tile is its own button. The tail points down at the target.
const tap = fn => e => { e.stopPropagation(); fn && fn() }
function Tile({ cls, icon, verb, name, lack, keyLabel, onAct }) {
  const w = tileWord({ verb, name })
  return <button className={cls} aria-label={[verb, name, lack && `(needs ${lack})`].filter(Boolean).join(' ')} onClick={tap(onAct)}>
    <Icon id={icon} size={28} /><span className="tp-bw">{w.word}{w.name && <> <b>{w.name}</b></>}{lack && <em>needs {lack}</em>}</span>
    {!TOUCH && <span className="key">{keyLabel}</span>}
  </button>
}
export function Bubble({ icon, verb, name, lack, alt, extra, tidy, onAct, onAlt, keyLabel = 'E', cls = '' }) {
  const more = rowOf({ alt, extra, tidy })
  return <div className={'tp-bubble-in ' + cls}>
    {more.length ? <div className="tpb-row g-glass">
      <Tile cls={'tp-prompt tp-bubble tpb-tile' + (lack ? ' lack' : '')} icon={icon} verb={verb} name={name} lack={lack} keyLabel={keyLabel} onAct={onAct} />
      {more.map(o => <Tile key={o.verb} cls="tp-chip tp-bubble-alt tpb-tile" icon={o.icon} verb={o.verb} name={o.name} keyLabel={o.key || 'F'} onAct={o === alt && onAlt ? onAlt : o.act} />)}
    </div> : <button className={'tp-prompt tp-bubble g-glass' + (lack ? ' lack' : '')} onClick={tap(onAct)}>
      {!TOUCH && <span className="key">{keyLabel}</span>}<Icon id={icon} size={26} /><span className="tp-bw">{verb}{name ? <> <b>{name}</b></> : null}{lack && <em>needs {lack}</em>}</span>
    </button>}
  </div>
}

export function WorldPrompt({ act, hidden }) {
  const n = G.near
  if (!n || hidden || n.quiet) { PROMPT.el = null; return null } // a quiet pet: E works, no bubble
  const L = promptLabel(n), docked = typeof n.at !== 'function'
  const ref = (el) => { PROMPT.el = el; PROMPT.box = null }
  const hint = G.ui.hint
  if (hint && hint.target === n.id) {
    return <div key={n.id} ref={ref} className={'tp-bubble-wrap tp-hint' + (docked ? ' tp-dock' : '')} role="status">
      <Bubble icon={hint.icon} verb={hint.text} alt={n.alt} extra={n.extra} tidy={n.tidy} onAct={act} onAlt={() => n.alt.act()} />
    </div>
  }
  if (n.weight === 'light') {
    const item = pickItem(n), learning = !(G.s.hints && G.s.hints[item] && G.s.hints[item].n >= 3)
    return <div key={n.id} ref={ref} className={'tp-bubble-wrap tp-pickwrap' + (docked ? ' tp-dock' : '')} data-item={item}>
      <button className="tp-chip tp-pick g-glass" aria-label={`${L.verb} ${L.name}`} onClick={e => { e.stopPropagation(); act() }}>
        {!TOUCH && <span className="key">E</span>}<Icon id={L.icon} size={26} />{learning && <span>{L.name}</span>}
      </button>
    </div>
  }
  const need = n.kind === 'spot' && NEEDS_TOOL[n.spot.item], lack = need && !G.s.tools[need] ? ITEMS[need].name : null
  return <div key={n.id} ref={ref} className={'tp-bubble-wrap' + (['bed', 'read', 'furniture-up'].includes(n.id) ? ' tp-furniture' : '') + (docked ? ' tp-dock' : '')}>
    <Bubble icon={L.icon} verb={L.verb} name={L.name} lack={lack} alt={n.alt} extra={n.extra} tidy={n.tidy} onAct={act} onAlt={() => n.alt.act()} />
  </div>
}

// canvas side, every frame after the target is chosen: project the anchor and move the bubble
const _v = new THREE.Vector3(), _p = new THREE.Vector3(), _last = new THREE.Vector3()
const TAIL = 10 // px the tail hangs below the bubble box
export function placePrompt(camera, dt, playerObj) {
  const n = G.near, el = PROMPT.el
  if (playerObj) { playerObj.getWorldPosition(_p); const moved = _p.distanceToSquared(_last) > 1e-8; _last.copy(_p)
    STILL.ms = moved ? 0 : STILL.ms + dt * 1000
    PROMPT.idleMs = !n || moved || PROMPT.id !== n.id ? 0 : PROMPT.idleMs + dt * 1000 }
  PROMPT.id = n ? n.id : null
  if (!el || !n) return
  const tw = !!TALK.open || talkWins(n); if (el.classList.contains('tp-hidden') !== tw) el.classList.toggle('tp-hidden', tw) // the villager / conversation owns E
  if (typeof n.at !== 'function') return
  if (n.weight === 'light' && !G.ui.hint) {
    const show = chipShows(G.s.hints || {}, el.dataset.item, G.s.day, PROMPT.idleMs)
    if (el.classList.contains('tp-off') === show) el.classList.toggle('tp-off', !show)
  }
  n.at(_v).project(camera)
  const w = innerWidth, h = innerHeight, behind = _v.z > 1
  PROMPT.pt.x = (_v.x + 1) / 2 * w; PROMPT.pt.y = (1 - _v.y) / 2 * h; PROMPT.pt.behind = behind
  if (!PROMPT.box) { if (!el.offsetWidth) return; PROMPT.box = { bw: el.offsetWidth, bh: el.offsetHeight + TAIL } } // layout size: the pop-in scale doesn't count
  const p = placeBubble(PROMPT.pt, { w, h }, PROMPT.box)
  const tf = `translate(${Math.round(p.left)}px, ${Math.round(p.top)}px)` // whole pixels: crisp text, no sub-pixel shimmer
  if (el.style.transform !== tf) { el.style.transform = tf; el.style.setProperty('--tail', Math.round(p.tail) + 'px') }
  el.classList.toggle('tp-behind', behind)
}
