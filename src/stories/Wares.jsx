// Masaru's shelf of things that turned up (G.ui.panel 'wares'): three a week, one of each, for a few coins. Rules: things/after.js
import React from 'react'
import { G, add, emit } from '../game/store.js'
import { ITEMS } from '../game/items.js'
import { blip } from '../act.js'
import { Card } from '../ui/pocket/Card.jsx'
import '../ui/social/visit.css'
import { Art, Face } from '../ui/pocket/parts.jsx'
import { buy, shelf } from './things/after.js'

export default function Wares({ close }) {
  const coins = G.s.inv.coin || 0, take = id => { if (buy(G.s, id)) { blip('bag'); add(id, 1, true); emit() } }
  return <Card label="Masaru’s shelf" title="Things that turn up" note={`You have ${coins} ${coins === 1 ? 'coin' : 'coins'}`} icon={<Face id="masaru" />} className="visit" close={close}>
    {shelf(G.s).map(({ id, price, sold }) => <article className="pc-row" key={id}><Art id={id} /><span>{ITEMS[id].name}<small>{sold ? 'It has gone home with you.' : `${price} coins`}</small></span>
      {!sold && <button type="button" className="pc-do" disabled={coins < price} onClick={() => take(id)}>Take it</button>}</article>)}
    <p className="pc-tip">Something else will have turned up next week.</p>
  </Card>
}
