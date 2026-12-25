import React from 'react'
/** how many to make: minus, the number, plus, and Max once there is more than one step to take */
export function Batch({value,max,onChange,noun}){
  const to=n=>onChange(Math.max(1,Math.min(max,n)))
  return <div className="mk-batch" role="group" aria-label={'How many '+noun}>
    <button aria-label="One fewer" disabled={value<=1} onClick={()=>to(value-1)}>−</button>
    <output aria-live="polite">{value}</output>
    <button aria-label="One more" disabled={value>=max} onClick={()=>to(value+1)}>+</button>
    <button className="mk-max" aria-label={'Most, '+max} disabled={value>=max} onClick={()=>to(max)}>Max</button>
  </div>
}
/** the two halves of one menu: things made at a station, and meals */
export function MakingTabs({cooking,craft,cook,disabled}){
  return <nav className="pp-switch mk-tabs" aria-label="Recipes">
    <button aria-pressed={!!cooking} disabled={disabled} onClick={cooking?undefined:cook}>Cooking</button>
    <button aria-pressed={!cooking} disabled={disabled} onClick={cooking?craft:undefined}>Crafting</button>
  </nav>
}
