// Granny Ume's gossip (G.ui.panel 'gossip'): once a day she names one thing that a neighbour would love. Rules: things/after.js
import React, { useState } from 'react'
import { G, emit } from '../game/store.js'
import { name } from '../ui/bag/inventory.js'
import { blip } from '../act.js'
import { PREFS } from '../systems/friendship.js'
import { PROFILES } from '../talk/profiles.js'
import { Card } from '../ui/pocket/Card.jsx'
import '../ui/social/visit.css'
import { Art, Face, firstName } from '../ui/pocket/parts.jsx'
import { gossip, talkedAbout, whisper } from './things/after.js'

export default function Gossip({ close }) {
  const [who] = useState(() => talkedAbout(G.s, PREFS)), [told, tell] = useState(null)
  const ask = key => { const id = gossip(G.s, key, PREFS); if (!id) return; blip('page'); tell({ key, id }); emit() }
  if (told) return <Card label="Granny Ume’s gossip" title={`About ${firstName(told.key)}`} icon={<Face id="old lady" />} className="visit" close={close} foot={<button type="button" className="pk-pill" onClick={close}>Thank you</button>}>
    <article className="pc-row"><Art id={told.id} /><span>{whisper(G.s, firstName(told.key), name(told.id))}<small>It’s in your journal now.</small></span></article>
    </Card>
  return <Card label="Granny Ume’s gossip" title="Who shall we talk about?" note="One a day" icon={<Face id="old lady" />} className="visit" close={close}>
    {who.map(key => <article className="pc-row" key={key}><Face id={key} /><span>{firstName(key)}<small>{PROFILES[key].role}</small></span>
      <button type="button" className="pc-do" onClick={() => ask(key)}>Ask</button></article>)}
  </Card>
}
