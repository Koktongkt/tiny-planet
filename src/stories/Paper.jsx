// A sheet of paper from a story (G.ui.panel 'paper', G.ui.paper = { r, letter, replies, tell }): a letter she reads, one she
// answers with a choice, or a few lines about what she finds. A letter counts as read however she puts it away.
import React, { useEffect, useState } from 'react'
import { G, emit } from '../game/store.js'
import { blip } from '../act.js'
import { Card } from '../ui/pocket/Card.jsx'
import { complete } from './live.js'
import './paper.css'

export default function Paper({ sheet }) {
  const { r, letter, replies, tell } = sheet, [chosen, choose] = useState(null)
  useEffect(() => () => { if (letter) { blip('page'); complete(r) } }, [])
  const close = () => { if (G.ui.paper === sheet) { G.ui.paper = null; if (G.ui.panel === 'paper') G.ui.panel = null } emit() }
  const pick = x => { blip('page'); if (complete(r, x.set)) choose(x) }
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
