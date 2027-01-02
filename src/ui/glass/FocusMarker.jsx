import React, { useLayoutEffect, useRef } from 'react'
import { G } from '../../game/store.js'
import { createFocusCue } from '../../collections/focusCue.js'
import './focusMarker.css'

// One painted bookmark, projected by the world's existing proximity pass.
// The tracker owns its lifetime, including when a menu hides the HUD.
export function FocusMarker({ focus: { item, area } }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const guide = createFocusCue(ref.current, item, area)
    G.findGuide = guide
    return () => {
      guide.hide()
      if (G.findGuide === guide) G.findGuide = null
    }
  }, [item, area])
  return <span className="g-focus-marker" ref={ref} data-still={G.s.settings.reduceMotion || undefined} aria-hidden="true" hidden>
    <svg viewBox="0 0 48 48" fill="none" stroke="#60442c" strokeWidth="2" strokeLinejoin="round">
      <path d="M24 45C19 39 8 27 8 18a16 16 0 0 1 32 0c0 9-11 21-16 27Z" fill="#ffbd4d" stroke="#fff7d6" strokeWidth="5"/>
      <path d="M24 45C19 39 8 27 8 18a16 16 0 0 1 32 0c0 9-11 21-16 27Z" fill="#ffcd58"/>
      <path d="M12 18a12 12 0 0 1 24 0c0 8-8 13-12 13s-12-5-12-13Z" fill="#fff8db" stroke="none"/>
      <path d="M19 11h10a1 1 0 0 1 1 1v14l-6-4-6 4V12a1 1 0 0 1 1-1Z" fill="#527c47" stroke="#45643b" strokeWidth="1.5"/>
      <path d="M14 9q4-5 10-4" stroke="white" strokeLinecap="round"/>
    </svg>
  </span>
}
