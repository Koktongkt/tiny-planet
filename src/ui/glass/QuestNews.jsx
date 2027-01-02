// The quest card when it opens by itself (KT, 2 January 2027): a yellow band that says what has happened, whose story it is,
// how far it has come, and what they gave her. It takes the place of the folded card for a few seconds, with one wind chime.
// What there is to tell, and in which order: questNews.js.
import React, { useEffect } from 'react'
import { ITEMS } from '../../game/craft.js'
import { Icon } from '../../game/icons.jsx'
import { Face, firstName } from '../pocket/Face.jsx'
import { band, chime } from './questNews.js'
import './questNews.css'

const Bloom = ({ on, now }) => <svg className={(on ? 'on' : '') + (now ? ' now' : '')} viewBox="0 0 24 24">{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="12" cy="6.600" rx="4.100" ry="4.900" transform={`rotate(${a} 12 12)`} />)}<circle cx="12" cy="12" r="2.700" /></svg>

export function QuestNews({ n, line, still, onClick }) {
  // the recording may still be on its way: it has a second, and then the card stays quiet
  useEffect(() => { if (n.heard) return
    n.heard = true; let tries = 10; const ring = () => window.__tpAudio?.fx?.(chime(n)) || !--tries, id = setInterval(() => { if (ring()) clearInterval(id) }, 100)
    return () => clearInterval(id) }, [n])
  const title = n.title || `A favour for ${firstName(n.who)}`
  return <div className={'qn is-' + n.kind + (still ? ' still' : '')} role="status"><button type="button" onClick={onClick}>
    <b className="qn-band">{band(n)}</b>
    <span className="qn-face"><Face id={n.who} /></span>
    <span className="qn-what"><b>{title}</b>
      {n.kind === 'start' ? line && <span>{line}</span> : n.parts && <i aria-hidden="true">{Array.from({ length: n.parts }, (_, i) => <Bloom key={i} on={i < n.part} now={i === n.part - 1} />)}</i>}</span>
    {n.gifts.map(([id, k]) => <span className="qn-gift" key={id}><Icon id={id} size={38} /><span>{ITEMS[id]?.name || id}{n.from && <small>from {firstName(n.from)}</small>}</span><b>+{k}</b></span>)}
    {n.keep && <span className="qn-gift"><Icon id={n.at === 'wall' ? 'note' : 'shelf'} size={38} /><span>{n.keep}<small>on your {n.at} at home</small></span></span>}
  </button></div>
}
