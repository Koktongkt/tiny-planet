import React from 'react'

const modes = [
  ['natural', 'Natural', 'Get a broad clue and explore on your own.'],
  ['gentle', 'Gentle', 'See where to go, what to do and when to return.'],
  ['focus', 'Focus', 'Tap a tracked destination for the map glow. A gold marker points to nearby finds.']
]

export function GuidanceControl({ value = 'gentle', onChange }) {
  return <div className="tps-guidance">
    <div className="tps-l">Item guidance</div>
    <div className="tps-seg" role="group" aria-label="Item guidance">
      {modes.map(([key, label]) => <button key={key} type="button" aria-pressed={value === key}
        className={value === key ? 'on' : ''} onClick={() => onChange(key)}>{label}</button>)}
    </div>
    <p className="tps-help" aria-live="polite">{modes.find(([key]) => key === value)?.[2]}</p>
  </div>
}
