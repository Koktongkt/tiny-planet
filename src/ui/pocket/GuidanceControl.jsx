import React from 'react'
import { Switch } from './parts.jsx'
import './guidance.css'

const modes = { natural: 'Natural', gentle: 'Gentle', focus: 'Focus' }
export function GuidanceControl({ s, update }) {
  const mode = s.satchel.guidance || 'gentle'
  return <div className="pp-guidance">
    <Switch label="Guidance" items={Object.values(modes)} value={modes[mode]}
      onChange={label => { s.satchel.guidance = label.toLowerCase(); update() }}/>
    {mode === 'focus' && <small>Track a find to light its area on the map.</small>}
  </div>
}
