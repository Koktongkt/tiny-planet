// One small Cloud pocket panel: settings, gifts, the catch card, cottage furniture and spending time together.
// The big pages (satchel, guide, recipes, journal, workbench, museum) have their own layouts on pocket.css.
import React from 'react'
import './pocket.css'
import './card.css'

/** `as="dialog"` for a native modal (pass `hold` to open it); `side` keeps the card off the scene it is changing. */
export function Card({ label, title, note, icon, extra, foot, close, className = '', as: Tag = 'div', side, hold, children, ...rest }) {
  const modal = Tag === 'dialog'
  return <Tag className={`pk pc ${className}`} data-side={side || undefined} ref={hold} aria-label={modal ? label : undefined}
    onPointerDown={e => { if (e.target === e.currentTarget) close?.() }} {...rest}>
    <div className="pc-box">
      <section className="pc-card" role={modal ? undefined : 'dialog'} aria-label={modal ? undefined : label}>
        {title && <header className="pc-head">{icon}<h2>{title}{note && <small>{note}</small>}</h2>{extra}</header>}
        <div className="pk-scroll pc-body">{children}</div>
        {foot && <footer className="pc-foot">{foot}</footer>}
      </section>
      <button className="pk-x" aria-label="Close" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19"/></svg></button>
    </div>
  </Tag>
}
export const Tabs = ({ label, items, value, onChange }) => <div className="pc-tabs" role="group" aria-label={label}>
  {items.map(([k, text = k]) => <button key={String(k)} aria-pressed={k === value} onClick={() => onChange(k)}>{text}</button>)}
</div>
