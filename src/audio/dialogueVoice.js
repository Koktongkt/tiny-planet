import { voices, emotions, renderVoice, sampleRate } from './villagerVoices.js'
import { spatial } from './spatial.js'

export function expression(lines, page) {
  const text = lines?.pages?.[page] || ''
  if (lines?.gift) return ({love:'happy',like:'happy',dislike:'sad',neutral:'chat'})[lines.gift] || 'chat'
  const hint = lines?.emotions?.[page]
  if (emotions.includes(hint)) return hint
  if (!page) return 'hello'
  if (/\b(ha ha|hehe|heh|giggl\w*|tickles|laugh\w*|funny)\b/i.test(text)) return 'laugh'
  if (/\b(oops|wow|goodness|whoa|surprise)\b|\boh!|!\?|\?!/i.test(text)) return 'surprise'
  if (/\b(sorry|sad|disappointed|miss you|too bad)\b/i.test(text)) return 'sad'
  if (text.includes('?')) return 'curious'
  if (text.includes('!')) return 'happy'
  return 'chat'
}

export function dialogueVoice(ctx, bus, radius, enabled, recordings) {
  let live, actor, lines, page, last = -Infinity, bye, take = 0
  const cache = new Map()
  let pending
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
  function play(speaker, feeling, place) {
    const key=speaker.key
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
    const source = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner?.()
    source.buffer = buffer
    source.connect(g)
    if (p) { g.connect(p); p.connect(bus); p.pan.value = place.pan*.65 }
    else g.connect(bus)
    g.gain.value = .59*place.gain
    live = {source,g,p,actor:speaker}
    source.onended = () => {
      if (live?.source === source) live = null
      source.disconnect(); g.disconnect(); p?.disconnect()
    }
    last = ctx.currentTime
    if (clip) source.start(last,clip.offset,clip.duration)
    else source.start(last)
  }
  function available(speaker) {
    return speaker.ready !== false && speaker.obj?.visible !== false && (speaker.n || speaker.obj?.position)
  }
  function tick(T,L,socialKey) {
    const who = T?.open || null
    const allowed = enabled() && !L.inside && L.mode !== 'orbit'
    const closing = !who && T?.farewell && T.farewell !== bye && T.farewell === actor?.key
    const changed = who !== actor || lines !== T?.lines || page !== T?.page
    const starting = who && (who !== actor || lines !== T?.lines)
    const speaker = who || (closing ? actor : pending?.speaker || live?.actor)
    const key = (who || closing || pending) ? speaker?.key : socialKey || T?.near?.key
    const loading = recordings?.warm(allowed ? key : null)
    actor = who; page = T?.page; lines = T?.lines; bye = T?.farewell
    if ((!who && !closing && changed) || !speaker || !Object.hasOwn(voices,speaker.key) || !allowed) {
      stop()
      return
    }

    // Retain only the current cue while a nearby walker finishes becoming
    // visible or its recording loads. Never queue missed pages or a muted cue.
    if (changed || closing) {
      if (!starting && ctx.currentTime-last < .39) {
        if (!who || !live) stop()
        return
      }
      const advancing = pending && !starting && !closing
      stop()
      pending = { speaker, feeling: closing ? 'bye' : expression(lines,page), until: ctx.currentTime+.35 }
      // If the old page never sounded, let a rapid tap sequence settle for
      // one tick. The current page can still respond once the bank arrives.
      if (advancing) return
    }
    if (pending && !pending.place && ctx.currentTime > pending.until) { stop(); return }
    if (!available(speaker)) {
      if (!pending || ctx.currentTime >= pending.until) stop()
      return
    }
    const place = spatial(L.n,speaker.n || speaker.obj?.position,L.right,radius,2.8)
    if (!place.gain) { stop(); return }
    if (live) {
      live.g.gain.setTargetAtTime(.59*place.gain,ctx.currentTime,.06)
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
          (T.open || null) !== actor || T.lines !== lines || T.page !== page || T.farewell !== bye) {
        stop()
        return
      }
      if (!available(speaker)) {
        if (ctx.currentTime >= cue.until) stop()
        return
      }
      pending = null
      play(speaker,cue.feeling,cue.place)
    }
    if (!loading || ctx.currentTime >= cue.until) start()
    else {
      cue.timer = setTimeout(start,(cue.until-ctx.currentTime)*1000)
      loading.then(start)
    }
  }
  return { tick, stop, dispose() { stop(); recordings?.dispose(); cache.clear() } }
}
