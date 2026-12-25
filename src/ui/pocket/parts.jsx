// Small shared pieces of the phone's Cloud pocket pages (satchel, field guide, recipes, journal).
import React, { useLayoutEffect, useRef } from 'react'
import { artwork } from '../bag/artStyle.js'
import '../bag/insectIcons.jsx'
import { Icon } from '../../game/icons.jsx'
import { ITEMS } from '../../game/items.js'
import { name } from '../bag/inventory.js'
import { PROFILES } from '../../talk/profiles.js'
import sheet from './faces.webp'
import faces from './faces.json' with { type: 'json' }

export function Art({ id, hidden }) {
  const art = artwork(id)
  return <span className="pk-art" data-ghost={hidden || undefined} aria-hidden="true" style={art}>
    {!art && id && <Icon id={id} size={56} wash={false} style={{ width: '100%', height: '100%' }}/>}
    {id?.endsWith('_perfect') && <i className="pp-perfect">✦</i>}
  </span>
}

const marks = {
  back: 'M15 5l-7 7 7 7', close: 'M5 5 19 19M19 5 5 19', more: 'M5 12h.01M12 12h.01M19 12h.01',
  star: 'M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.8Z',
  heart: 'M12 21C3 14 2 9 3.500 6.500 6 2.500 10.500 3.500 12 7c1.500-3.500 6-4.500 8.500-.5C22 9 21 14 12 21Z',
}
export const Mark = ({ k }) => <svg className={'pp-mark ' + k} viewBox="0 0 24 24" aria-hidden="true"><path d={marks[k]}/></svg>

/** "Mushroom" is enough on a small page; the desktop satchel gives the full field name. */
export function brief(id) {
  const long = name(id), short = ITEMS[id]?.name
  return short && long.toLowerCase().includes(short.toLowerCase()) ? short : long
}
export const Hero = ({ children }) => <div className="pp-hero">{children}</div>
export const Title = ({ children }) => <h2 className="pp-title">{children}</h2>
export const Chip = ({ children }) => <span className="pp-chip">{children}</span>

const plain = id => (PROFILES[id]?.name || id).replace(/^(Grandma|Grandpa|Granny|Professor|Mr\.) /, '')
export const firstName = plain
/** A neighbour's face, baked from the model that walks the planet (studios/bakeFaces.mjs). */
export function Face({ id, unmet }) {
  const i = faces.ids.indexOf(id), rows = Math.ceil(faces.ids.length / faces.columns)
  if (unmet || i < 0) return <span className="pp-face" aria-hidden="true">{unmet ? '?' : plain(id)[0]}</span>
  return <span className="pp-face" aria-hidden="true" style={{ backgroundImage: `url(${sheet})`, backgroundSize: `${faces.columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${i % faces.columns * 100 / (faces.columns - 1)}% ${Math.floor(i / faces.columns) * 100 / Math.max(1, rows - 1)}%` }}/>
}

/** One row of round picture buttons that slides sideways when they don't all fit. */
export function Rail({ label, items, value, onChange }) {
  const row = useRef(null)
  useLayoutEffect(() => {
    const on = row.current.querySelector('[aria-pressed=true]')
    if (on) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2
  }, [value])
  return <div className="pp-rail" role="group" aria-label={label} ref={row}>
    {items.map(([k, art]) => <button key={k} aria-label={k} title={k} aria-pressed={k === value} onClick={() => onChange(k)}><Art id={art}/></button>)}
  </div>
}
export function Switch({ label, items, value, onChange }) {
  return <div className="pp-switch" role="group" aria-label={label}>
    {items.map(k => <button key={k} aria-pressed={k === value} onClick={() => onChange(k)}>{k}</button>)}
  </div>
}
