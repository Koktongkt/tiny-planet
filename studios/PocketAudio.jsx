// The standalone review has no world listener. Use the game's real mixer
// and just the two small recording banks that contain pocket contacts.
import React, { useEffect, useRef, useState } from 'react'
import { createSfx } from '../src/audio/sfx.js'
import { detail } from '../src/audio/detailIndex.js'
import { spans } from '../src/audio/contactIndex.js'
import details from '../src/audio/detail.mp3'
import contacts from '../src/audio/contacts.mp3'

function player() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  const abort = new AbortController()
  const buffers = {}
  const mixer = createSfx(ctx, ctx.destination, null, name => {
    const cut = detail[name] || spans[name]?.[0]
    if (cut) return {buffer:buffers[detail[name] ? 'details' : 'contacts'],offset:cut[0],duration:cut[1]}
  }, () => !document.hidden && ctx.state === 'running')
  const api = {fx:mixer.play}
  window.__tpAudio = api
  const ready = Promise.all([ctx.resume(), ...Object.entries({details,contacts}).map(async ([key,url]) => {
    const response = await fetch(url, {signal:abort.signal})
    if (!response.ok) throw Error('Sound unavailable')
    buffers[key] = await ctx.decodeAudioData(await response.arrayBuffer())
  })])
  return {ready, dispose() {
    abort.abort()
    if (window.__tpAudio === api) delete window.__tpAudio
    mixer.dispose()
    ctx.close().catch(() => {})
  }}
}

export function PocketAudio() {
  const current = useRef(null)
  const [state, set] = useState('off')
  useEffect(() => () => { current.current?.dispose(); current.current = null }, [])
  async function toggle() {
    if (current.current) { current.current.dispose(); current.current = null; set('off'); return }
    let audio
    try {
      audio = current.current = player()
      set('loading')
      await audio.ready
      if (current.current !== audio) return
      set('on')
      window.__tpAudio.fx('ui_pop')
    } catch {
      if (audio && current.current !== audio) return
      audio?.dispose()
      current.current = null
      set('retry')
    }
  }
  return <button className="studio-sound" aria-pressed={state === 'on'} onClick={toggle}>
    {{off:'Sound off',loading:'Loading…',on:'Sound on',retry:'Retry sound'}[state]}
  </button>
}
