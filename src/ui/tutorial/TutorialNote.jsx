// <TutorialNote steps={Step[]} touch open onToggle onDismiss /> (Stage C) — presentational only.
// The first-day note from Grandma Fuku (profiles key 'grandma'), a small Cloud pocket card in the corner. It never blocks
// the game, so it is not a <Card>. Done steps get a green tick, the next one is yellow, the bar fills with each step.
// Step: { id: 'move'|'look'|'gather'|'craft'|'talk'|'garden'|'sleep', text, textTouch?, icon?, done }
// open (default true): the full note; false: a small slip. onToggle(nextOpen) folds/unfolds; onDismiss() puts it away
// for good (Settings → "Read Grandma's note again" brings it back: SettingsPanel onTutorial).
import React from 'react'
import { TUTORIAL_STEPS } from './steps.js'
import { Face } from '../pocket/Face.jsx'
import { Icon, withHand } from '../../game/icons.jsx'
import './tutorial.css'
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
        {s.done ? <span className="tpt-tick" role="img" aria-label="Done">✓</span> : <Icon id={s.icon} size={36} />}<span>{withHand(touch && s.textTouch ? s.textTouch : s.text)}</span></li>)}</ol>
      <div className="tpt-bar" role="img" aria-label={`${done} of ${steps.length} done`}><i style={{ width: `${done / steps.length * 100}%` }} /></div>
      {all ? <button className="tpt-do go" onClick={() => onDismiss && onDismiss()}>Thank you, Grandma</button>
        : <button className="tpt-do" onClick={() => onToggle && onToggle(false)}>Fold it away</button>}
    </div></div>
}
export default TutorialNote
