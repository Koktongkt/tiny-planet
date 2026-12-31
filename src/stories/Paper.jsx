// A sheet of paper from a story (G.ui.panel 'paper', G.ui.paper = { done, letter, replies, asks, tell }): a letter she reads, one
// she answers with a choice, one she writes a line at a time (`asks`: [{ lead, replies }]), or a few lines about what she
// finds. A letter counts as read however she puts it away.
import React, { useEffect, useState } from 'react'
import { G, emit } from '../game/store.js'
import { blip } from '../act.js'
import { Card } from '../ui/pocket/Card.jsx'
import './paper.css'

/** she chooses each line, and it is finished when the last one is written */
function Written({ sheet, close }) {
  const { asks, letter, tell, done } = sheet, [lines, write] = useState([]), ask = asks[lines.length]
  const pick = x => { const all = [...lines, x]; blip('page'); if (ask !== asks.at(-1) || done(Object.assign({}, ...all.map(l => l.set)))) write(all) }
  return <Card side label="A letter" className="sp" close={close} foot={!ask && <button type="button" className="pc-do" autoFocus onClick={close}>All right</button>}>
    {letter && <div className="sp-sheet">{letter.map(t => <p key={t}>{t}</p>)}</div>}
    <div className="sp-sheet sp-asked" aria-live="polite">
      {lines.map((x, i) => <React.Fragment key={x.act}><p>{asks[i].lead}</p><p>{x.act}</p></React.Fragment>)}
      {ask && <><p>{ask.lead}</p>{ask.replies.map(x => <button type="button" key={x.act} className="sp-line" onClick={() => pick(x)}>{x.act}</button>)}</>}
    </div>
    {!ask && tell.map(t => <p key={t} className="sp-tell">{t}</p>)}
  </Card>
}
export default function Paper({ sheet }) { return sheet.asks ? <Written sheet={sheet} close={() => shut(sheet)} /> : <Sheet sheet={sheet} /> }
const shut = sheet => { if (G.ui.paper === sheet) { G.ui.paper = null; if (G.ui.panel === 'paper') G.ui.panel = null } emit() }
function Sheet({ sheet }) {
  const { done, letter, replies, tell } = sheet, [chosen, choose] = useState(null)
  useEffect(() => () => { if (letter) { blip('page'); done() } }, [])
  const close = () => shut(sheet)
  const pick = x => { blip('page'); if (done(x.set)) choose(x) }
  const said = tell.map(t => <p key={t} className="sp-tell">{t}</p>)
  return <Card side label={letter ? 'A letter' : replies ? 'Your answer' : 'What you find'} className="sp" close={close}
    foot={(!replies || chosen) && <button type="button" className="pc-do" autoFocus onClick={close}>{letter ? 'Keep it safe' : 'All right'}</button>}>
    {(letter || replies) && <div className="sp-sheet">
      {letter?.map(t => <p key={t}>{t}</p>)}
      {replies && (chosen ? <p>{chosen.act}</p> : <><p className="sp-blank">Dear somebody,</p>{replies.map(x => <button type="button" key={x.act} className="sp-line" onClick={() => pick(x)}>{x.act}</button>)}</>)}
    </div>}
    {(!replies || chosen) && said}
  </Card>
}
