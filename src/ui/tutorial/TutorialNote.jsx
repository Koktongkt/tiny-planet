// <TutorialNote steps={Step[]} touch open onToggle onDismiss /> (Stage C) — presentational only.
// The first-day note from Grandma Fuku (profiles key 'grandma'), a small Cloud pocket card in the corner. It never blocks
// the game, so it is not a <Card>. Done steps get a green tick, the next one is yellow, the bar fills with each step.
// Step: { id: 'move'|'look'|'gather'|'craft'|'talk'|'garden'|'sleep', text, textTouch?, icon?, done }
// open (default true): the full note; false: a small slip. onToggle(nextOpen) folds/unfolds; onDismiss() puts it away
// for good (Settings → "Read Grandma's note again" brings it back: SettingsPanel onTutorial).
import React from 'react'
import { TUTORIAL_STEPS } from './steps.js'
import { Face } from '../pocket/Face.jsx'
import './tutorial.css'
const ink = { fill: 'none', stroke: '#3b2f22', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
// tiny hand-inked doodles (viewBox 0 0 32 32)
const DOODLE = {
  move: <><path d="M9 22 q-3 -5 1 -9 q4 2 2 8 Z" {...ink} fill="#e9d3a8" /><path d="M19 16 q-3 -5 1 -9 q4 2 2 8 Z" {...ink} fill="#e9d3a8" /><circle cx="10" cy="25" r="1.6" fill="#3b2f22" /><circle cx="20" cy="19" r="1.6" fill="#3b2f22" /></>,
  look: <><path d="M4 16 Q16 5 28 16 Q16 27 4 16Z" {...ink} fill="#fffaf0" /><circle cx="16" cy="16" r="4.6" {...ink} fill="#7fa3c8" /><circle cx="17.4" cy="14.6" r="1.3" fill="#fff" /></>,
  gather: <><path d="M16 27 Q15 19 16 13" {...ink} stroke="#5a8a44" />{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="16" cy="8.5" rx="2.6" ry="4.4" transform={`rotate(${a} 16 12)`} {...ink} fill="#f4b6c8" strokeWidth="1.6" />)}<circle cx="16" cy="12" r="2.2" fill="#f2c94c" {...ink} strokeWidth="1.4" /></>,
  craft: <><path d="M6 25 L18 13" {...ink} strokeWidth="3" stroke="#8a5a3c" /><path d="M15 8 L23 5 L27 10 L20 15Z" {...ink} fill="#b8b4ae" /><path d="M23 20 l1.5 3 l3 1.5 l-3 1.5 l-1.5 3 l-1.5 -3 l-3 -1.5 l3 -1.5Z" fill="#f2c94c" {...ink} strokeWidth="1.3" /></>,
  talk: <><path d="M5 8 Q5 4 10 4 H22 Q27 4 27 8 V15 Q27 19 22 19 H14 L8 25 L9.5 19 Q5 19 5 15Z" {...ink} fill="#fffaf0" /><path d="M11 11.5 h10 M11 15 h6" {...ink} strokeWidth="1.6" /></>,
  garden: <><path d="M5 25 Q16 21 27 25" {...ink} stroke="#8a5a3c" /><path d="M16 24 V14" {...ink} stroke="#5a8a44" /><path d="M16 16 Q9 15 8 8 Q15 8 16 16Z" {...ink} fill="#9cc46a" /><path d="M16 14 Q22 12 24 6 Q17 6 16 14Z" {...ink} fill="#8fbf6a" /></>,
  sleep: <><path d="M20 5 A11 11 0 1 0 27 21 A9 9 0 0 1 20 5Z" {...ink} fill="#f6e3a6" /><path d="M23 9 h4 l-4 4 h4" {...ink} strokeWidth="1.5" /></>,
}
const Doodle = ({ k }) => <svg className="doodle" viewBox="0 0 32 32" aria-hidden>{DOODLE[k] || DOODLE.gather}</svg>
export function TutorialNote({ steps = TUTORIAL_STEPS, touch = false, open = true, onToggle, onDismiss, className = '', style }) {
  const done = steps.filter(s => s.done).length, all = done >= steps.length, next = steps.find(s => !s.done)
  if (!open) return <div className={'tpt ' + className} style={style}>
    <button className="tpt-slip" onClick={() => onToggle && onToggle(true)} aria-label="Open Grandma's note">
      <Face id="grandma" /><b>{all ? 'All done, dear' : "Grandma's note"}</b><i>{done}/{steps.length}</i></button></div>
  return <div className={'tpt ' + className} style={style}>
    <div className="tpt-note" role="dialog" aria-label="Welcome note">
      <button className="tpt-x" aria-label="Put the note away" onClick={() => onDismiss && onDismiss()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" /></svg></button>
      <div className="tpt-head"><Face id="grandma" /><h3>{all ? 'Well done, dear!' : 'Welcome home, dear'}<small>{all ? 'You\'ll fit right in here.' : 'A few things for your first day'}</small></h3></div>
      <ol>{steps.map(s => <li key={s.id} className={s.done ? 'done' : s === next ? 'next' : ''} aria-current={s === next ? 'step' : undefined}>
        {s.done ? <span className="tpt-tick" role="img" aria-label="Done">✓</span> : <Doodle k={s.icon || s.id} />}<span>{touch && s.textTouch ? s.textTouch : s.text}</span></li>)}</ol>
      <div className="tpt-bar" role="img" aria-label={`${done} of ${steps.length} done`}><i style={{ width: `${done / steps.length * 100}%` }} /></div>
      {all ? <button className="tpt-do go" onClick={() => onDismiss && onDismiss()}>Thank you, Grandma</button>
        : <button className="tpt-do" onClick={() => onToggle && onToggle(false)}>Fold it away</button>}
    </div></div>
}
export default TutorialNote
