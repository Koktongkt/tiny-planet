import {useEffect,useRef} from 'react'

// Intercept the active job before the global panel shortcuts. No key repeats.
export function useJobKeys(active,cancel,taste){
  const actions=useRef()
  actions.current={cancel,taste}
  useEffect(()=>{
    if(!active)return
    const key=e=>{
      const fn=e.code==='Escape'?actions.current.cancel:e.code==='KeyT'?actions.current.taste:null
      if(!fn||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('details[open]'))return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)fn()
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[active])
}
