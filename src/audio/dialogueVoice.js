import { voices, renderVoice, sampleRate } from './villagerVoices.js'
import { spatial } from './spatial.js'
import { delivery } from './conversation.js'

export function expression(lines, page) {
  return delivery(lines, page).feeling
}

const current = talk => talk?.open ? talk : talk?.desk || talk

export function dialogueVoice(ctx, bus, radius, enabled, recordings) {
  let live, actor, lines, page, last = -Infinity, bye, take = 0
  const cache = new Map()
  let pending, previous
  function stop() {
    if (pending) {
      clearTimeout(pending.timer)
      pending = null
    }
    if (!live) return
    const t = ctx.currentTime
    live.g.gain.setTargetAtTime(0,t,.006)
    live.source.stop(t+.025)
    live = null
  }
  function sound(key, feeling) {
    const clip=recordings?.clip(key, feeling)
    const variant = take++ % 3
    const id = key+'/'+feeling+'/'+variant
    let buffer = clip?.buffer || cache.get(id)
    if (!buffer) {
      const x = renderVoice(key, feeling, variant)
      buffer = ctx.createBuffer(1,x.length,sampleRate)
      buffer.getChannelData(0).set(x)
      if (cache.size >= 16) cache.delete(cache.keys().next().value)
      cache.set(id,buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    return { source, clip }
  }
  function play(speaker, {feeling, level}, place) {
    const { source, clip } = sound(speaker.key, feeling), g = ctx.createGain(), p = ctx.createStereoPanner?.()
    source.connect(g)
    if (p) { g.connect(p); p.connect(bus); p.pan.value = place.pan*.65 }
    else g.connect(bus)
    const gain = .59 * level
    g.gain.value = gain*place.gain
    live = {source,g,p,gain,actor:speaker}
    source.onended = () => {
      if (live?.source === source) live = null
      source.disconnect(); g.disconnect(); p?.disconnect()
    }
    last = ctx.currentTime
    if (clip) source.start(last,clip.offset,clip.duration)
    else source.start(last)
    previous = feeling
  }
  // A keepsake on her shelf: the neighbour's own take, remembered. It is hers and in the room, so it needs nobody near.
  let memory
  function hush() { memory?.g?.gain.setTargetAtTime(0,ctx.currentTime,.02); memory?.source?.stop(ctx.currentTime+.08); memory = null }
  function recall(key, feeling) {
    hush()
    if (!key || !enabled()) return
    const mine = memory = { key }
    const begin = () => {
      if (memory !== mine || !enabled()) return
      const said = delivery({ emotions: [feeling], greetingPage: -1 }, 0) // the same reading a talk gives it
      const { source, clip } = sound(key, said.feeling), g = mine.g = ctx.createGain()
      mine.source = source
      g.gain.value = .5 * said.level
      source.connect(g); g.connect(bus)
      source.onended = () => { if (memory === mine) memory = null; source.disconnect(); g.disconnect() }
      if (clip) source.start(ctx.currentTime,clip.offset,clip.duration)
      else source.start(ctx.currentTime)
    }
    const loading = recordings?.warm(key)
    if (loading?.then) loading.then(begin, begin)
    else begin()
  }
  function available(speaker,hall) {
    if (hall) return speaker.key === 'scholar' && speaker.inMuseum && speaker.hallModel?.visible
    return speaker.ready !== false && speaker.obj?.visible !== false && (speaker.n || speaker.obj?.position)
  }
  function tick(talk,L,socialKey) {
    const T = current(talk)
    const hall = T?.hall
    const who = T?.open || null
    const other = who && T.lines?.who?.[T.page] // in a story, somebody else who is there may say a page; '*': nobody does
    const allowed = enabled() && other !== '*' && (hall ? L.inside && L.loc === 'museum' : !L.inside) && L.mode !== 'orbit'
    const closing = !who && T?.farewell && T.farewell !== bye && T.farewell === actor?.key
    const changed = who !== actor || lines !== T?.lines || page !== T?.page
    const starting = who && (who !== actor || lines !== T?.lines)
    if (starting) previous = undefined
    const speaker = (other && T.find?.(other)) || who || (closing ? actor : pending?.speaker || live?.actor)
    const key = (who || closing || pending) ? speaker?.key : socialKey || T?.near?.key || T?.beside?.key
    const loading = recordings?.warm(memory ? memory.key : allowed ? key : null)
    actor = who; page = T?.page; lines = T?.lines; bye = T?.farewell
    if (starting && T.whole === page) { stop(); return } // she is back at a line she has already heard
    if ((!who && !closing && changed) || !speaker || !Object.hasOwn(voices,speaker.key) || !allowed) {
      stop()
      return
    }

    // Retain only the current cue while a nearby walker finishes becoming
    // visible or its recording loads. Never queue missed pages or a muted cue.
    // A writer can put the farewell on the final page. Let that take
    // finish when the player taps through, without starting it again.
    if (closing && previous === 'bye' && !pending) return
    if (changed || closing) {
      if (!starting && ctx.currentTime-last < .39) {
        if (!who || !live) stop()
        return
      }
      const advancing = pending && !starting && !closing
      stop()
      const reaction = closing ? {feeling:'bye', level:1} : delivery(lines,page,previous)
      pending = { speaker, reaction, until: ctx.currentTime+.35 }
      // If the old page never sounded, let a rapid tap sequence settle for
      // one tick. The current page can still respond once the bank arrives.
      if (advancing) return
    }
    if (pending && !pending.place && ctx.currentTime > pending.until) { stop(); return }
    if (!available(speaker,hall)) {
      if (!pending || ctx.currentTime >= pending.until) stop()
      return
    }
    // The desk prompt enforces face-to-face range. The outdoor model stays hidden at the entrance.
    const place = hall ? {gain:1,pan:0} : spatial(L.n,speaker.n || speaker.obj?.position,L.right,radius,2.8)
    if (!place.gain) { stop(); return }
    if (live) {
      live.g.gain.setTargetAtTime(live.gain*place.gain,ctx.currentTime,.06)
      live.p?.pan.setTargetAtTime(place.pan*.65,ctx.currentTime,.06)
    }
    if (!pending) return
    const cue = pending
    cue.place = place
    if (cue.timer != null) return
    const start = () => {
      if (pending !== cue) return
      clearTimeout(cue.timer)
      cue.timer = null
      // A tap may have closed the dialogue between the last poll and decode.
      if (!enabled() || (ctx.state && ctx.state !== 'running') ||
          current(talk) !== T || (T.open || null) !== actor || T.lines !== lines || T.page !== page || T.farewell !== bye) {
        stop()
        return
      }
      if (!available(speaker,hall)) {
        if (ctx.currentTime >= cue.until) stop()
        return
      }
      pending = null
      play(speaker,cue.reaction,cue.place)
    }
    if (!loading || ctx.currentTime >= cue.until) start()
    else {
      cue.timer = setTimeout(start,(cue.until-ctx.currentTime)*1000)
      loading.then(start)
    }
  }
  return { tick, stop, recall, dispose() { hush(); stop(); recordings?.dispose(); cache.clear() } }
}
