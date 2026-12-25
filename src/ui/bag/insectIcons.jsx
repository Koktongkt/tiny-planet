// First-party icons for the insects in the field guide, in the same hand as game/icons.jsx. Loaded with the first
// screen that needs them.
import React from 'react'
import { registerIcons } from '../../game/icons.jsx'
const ink = { stroke: '#4a3a35', strokeWidth: 2.6, strokeLinejoin: 'round', strokeLinecap: 'round' }
const shine = { stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round', fill: 'none', opacity: .7 }
const wing = <>
  <path d="M31 31Q25 11 13 12Q5 14 8 26Q12 36 31 35Z" fill="#f5a55a" {...ink}/>
  <path d="M31 35Q15 35 14 44Q15 54 23 52Q30 48 31 38Z" fill="#ffd27a" {...ink}/>
  <circle cx="16" cy="21" r="3.4" fill="#fff3d6"/><circle cx="21" cy="44" r="2.6" fill="#f5a55a"/>
  <path d="M12 18Q14 15 18 16" {...shine}/>
</>
registerIcons({
  butterfly: ['#d9e8c0', <>{wing}<g transform="translate(64 0) scale(-1 1)">{wing}</g>
    <path d="M31 25Q29 16 23 13M33 25Q35 16 41 13" fill="none" {...ink} strokeWidth={2}/>
    <ellipse cx="32" cy="37" rx="3.4" ry="13" fill="#7a5236" {...ink}/></>],
  grasshopper: ['#e6e8b0', <>
    <path d="M47 27Q52 16 60 14M45 26Q47 14 54 9" fill="none" {...ink} strokeWidth={2}/>
    <path d="M44 41L49 53L54 54M35 43L36 53L41 55" fill="none" {...ink}/>
    <path d="M7 43Q18 31 38 28Q50 23 54 32Q55 40 44 42Q24 48 7 43Z" fill="#a9c75c" {...ink}/>
    <path d="M8 41Q21 29 38 30Q34 39 8 41Z" fill="#7fae5f" {...ink}/>
    <path d="M31 40L17 17Q21 14 25 19L36 38Z" fill="#8fbf6a" {...ink}/>
    <path d="M18 18L10 53L5 54" fill="none" {...ink}/>
    <circle cx="48" cy="31" r="2.5" fill="#4a3a35"/><path d="M20 34Q26 31 32 31" {...shine}/></>],
})
