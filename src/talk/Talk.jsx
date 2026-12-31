// Villager chat: the shared action bubble expands into a compact in-world conversation.
// E / tap / Enter advances, Esc or ✕ closes; gifting retains its existing G shortcut.
// While it's open her movement keys are swallowed, the touch stick is unmounted and the villager stops and faces her.
import * as THREE from 'three'
import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { VIEW } from '../common.jsx'
import { G, subscribe,emit } from '../game/store.js'
import { HOME } from '../home/state.js'
import { TOUCH, setHideStick } from '../touch.jsx'
import { emitNear } from '../signals.js'
import { NPCS, TALK, talkActor, weatherFor, noteActivity, recentActivity, periodAt, talkWins } from './state.js'
import { Bubble } from '../game/prompt/WorldPrompt.jsx'
import { placeBubble } from '../game/prompt/logic.js'
import { dockDialogue, placeDialogue } from './placement.js'
import { comeBack, dropAside, stepAside } from './aside.js'
import { schedule, shown } from './typing.js'
import { REACH, talkReach } from './reach.js'
import { buildLines, passingLine, PROFILES } from './profiles.js'
import { chatsOf, loadChats } from './chats/index.js'
import { answer, openChat, pickChat, remember } from './chats/pick.js'
import { HeartsBadge } from '../ui/gifts/Hearts.jsx'
import { Face } from '../ui/pocket/Face.jsx'
import './talk.css'

const rosters=[NPCS,TALK.locals]
// The round buttons come with the systems they open, once somebody is near enough to talk to.
const loadThings = () => import('../ui/social/Things.jsx'), Things = lazy(loadThings)
const NEAR = REACH, HEAD = .92, _w = new THREE.Vector3(), _h = new THREE.Vector3(), _up = new THREE.Vector3(), _q = new THREE.Quaternion()
const modal = () => !!(G.ui.panel || G.ui.place || G.ui.fish || G.ui.crafting)
function close(finished = false) {
  if (!TALK.open) return
  // a talk they only wanted heard counts once she has heard it to the end
  if (finished === true && TALK.lines.chat && TALK.lines.chose === undefined && window.__sb) { remember(memoryOf(TALK.open.key, window.__sb), TALK.lines, G.s.day || 0); emit() }
  if (TALK.lines.story && heard()) TALK.stories?.end(TALK.lines)
  const back = finished === true && !!TALK.aside // that was a thank-you, and the talk goes on
  TALK.farewell = finished === true && !back ? TALK.open.key : null
  TALK.open.w.talking = back; TALK.open = null; TALK.lines = null; setHideStick(false)
  if (back) resume(); else dropAside()
  bump() }
// She turns to a card in the middle of a talk (Things.jsx, G). They wait, and she comes back to the same line, already said.
function turn(fn) {
  if (!TALK.open) return
  const kept = TALK.aside || { npc: TALK.open, lines: TALK.lines, page: TALK.page, choice: TALK.choice }
  TALK.farewell = null; TALK.open = null; TALK.lines = null; setHideStick(false); stepAside(kept); bump(); fn()
}
function resume() {
  const kept = comeBack(modal()); if (!kept) return
  TALK.open = kept.npc; TALK.lines = kept.lines; TALK.page = TALK.whole = kept.page; TALK.choice = kept.choice; setHideStick(true); bump()
}
// what they remember of their talks with her, kept on the friendship (docs/characters/village-talk.md)
const memoryOf = (key, sb) => { const f = sb.Fr.friendOf(G.s.friends, key); return f.chats ||= {} }
function conversation(key, ctx, day, sb) {
  const chats = chatsOf(key); if (!chats || !sb) return null
  const friend = G.s.friends.list[key]
  const chat = pickChat(key, chats, { ...ctx, day, recent: ctx.recent?.kind, hearts: friend?.hearts || 0, stories: G.s.stories }, friend?.chats)
  return chat ? openChat(PROFILES[key], chat) : passingLine(key, ctx)
}
function reply(i) {
  const L = TALK.lines, next = TALK.open && replying() && (L.story ? TALK.stories.answer(L, i) : answer(L, i)); if (!next) return
  if (next.chat && window.__sb) remember(memoryOf(TALK.open.key, window.__sb), next, G.s.day || 0)
  TALK.lines = next; TALK.page++; TALK.whole = -1; TALK.choice = 0; emit(); bump()
}
const heard = () => TALK.page === TALK.lines.pages.length - 1 && !TALK.lines.replies // to the end of it
const replying = () => !TYPING.finish && !!TALK.lines?.replies && TALK.page === TALK.lines.pages.length - 1 // they have finished and it is her turn
function open(npc) {
  const rot = window.__rot || { a: 0.4 }
  const sb = window.__sb, friendship = sb?.Fr.heartLine(G.s.friends.list[npc.key])
  const day = G.s.day || 0, ctx = { period: periodAt(rot.a), weather: weatherFor(day), recent: recentActivity(), stage: npc.stage, doing: npc.st?.hobby?.pose, friendship }
  const L = TALK.stories?.open(npc, ctx) || conversation(npc.key, ctx, day, sb) || buildLines(npc.key, ctx)
  TALK.farewell = null; TALK.open = npc; TALK.lines = L; TALK.page = 0; TALK.whole = -1; TALK.choice = 0; npc.w.talking = true; setHideStick(true); TALK.onOpen && TALK.onOpen(); sb && sb.meet && sb.meet(npc.key); bump()
}
// Stage B gifts: G near a villager or in a talk, and the Gift button, open the GiftPicker (systems/Panels.jsx)
function gift(npc) { const sb = window.__sb; if (!npc || !sb) return; if (TALK.open) turn(() => sb.openGift(npc.key)); else sb.openGift(npc.key) }
// Gift and social replies are responses, even on their first page.
if (typeof window !== 'undefined') window.__sbSay = (key, r) => { const npc = talkActor(key); if (!npc) return
  const p = PROFILES[key] || {}, say = { love: `Oh! For me? I love this!`, like: `How thoughtful. Thank you!`, neutral: `Oh… thank you, I suppose.`, dislike: `Hmm. That's… not really for me.` }[r.kind]
  TALK.farewell = null; TALK.open = npc; TALK.lines = { name: p.name || 'Villager', role: p.role || '', gift: r.kind, greetingPage: -1, emotions: [r.emotion], pages: [r.line||say] }; TALK.page = 0; TALK.whole = -1; npc.w.talking = true; setHideStick(true); bump() }
// A line types itself out; the first press shows all of it.
const TYPING = { finish: null }
const hurry = () => { const f = TYPING.finish; f?.(); return !!f }
function advance() { if (!TALK.open || hurry() || replying()) return; if (TALK.page < TALK.lines.pages.length - 1) { TALK.page++; TALK.whole = -1; bump() } else close(true) }
if (typeof window !== 'undefined') window.__openTalk = () => { const n = TALK.near || (window.__npcs || []).find(c => c.ready && c.obj); if (n) open(n) }
const subs = new Set(); function bump() { for (const f of subs) f(); emitNear() } // + the phone Gather button's glow
function useTalk() { const [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); subs.add(g); return () => subs.delete(g) }, []) }

// in-canvas: proximity, bubble placement, recent-activity tracking
export function Talk({ P }) {
  const camera = useThree(s => s.camera), size = useThree(s => s.size), n = useRef(0)
  useEffect(() => {
    TALK.dismiss=close; TALK.start=open; TALK.turn=turn
    const key = (e) => {
      if (TALK.open) {
        // Keep keyboard access to the card without leaking Space to the game's jump handler.
        if (e.code === 'Tab') return
        const button = ['Enter', 'Space'].includes(e.code) && e.target?.closest?.('.tk-dialogue button')
        if (button) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) button.click(); return }
        if (replying()) {
          const n = TALK.lines.replies.length, digit = /^(?:Digit|Numpad)([1-3])$/.exec(e.code), step = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? n - 1 : 0
          const pick = digit ? digit[1] - 1 : ['KeyE', 'Enter', 'Space'].includes(e.code) ? TALK.choice : -1
          if (step || pick >= 0) { e.preventDefault(); e.stopImmediatePropagation(); if (step) { TALK.choice = (TALK.choice + step) % n; bump() } else if (!e.repeat) reply(pick); return }
        }
        if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); advance(); return }
        if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return }
        if (e.code === 'KeyG') { e.preventDefault(); e.stopImmediatePropagation(); gift(TALK.open); return }
        if (!e.metaKey && !e.ctrlKey && e.code !== 'KeyV') { e.preventDefault(); e.stopImmediatePropagation() } // freeze her while talking
        return
      }
      if (e.code === 'KeyE' && talkWins(G.near) && !modal() && !HOME.inside && !HOME.alt && VIEW.mode === 'follow') { e.preventDefault(); e.stopImmediatePropagation(); open(TALK.near) }
      if (e.code === 'KeyG' && TALK.near && !modal() && !HOME.inside && !HOME.alt && VIEW.mode === 'follow') { e.preventDefault(); e.stopImmediatePropagation(); gift(TALK.near) }
    }
    addEventListener('keydown', key, true)
    // recent activity from the game's own toasts (gathers, crafts, pets) — no hooks into game code needed
    let seen = 0
    const un = subscribe(() => { for (const t of G.ui.toasts) { if (t.id <= seen) continue; seen = t.id; const x = t.text
      let m
      if ((m = /^(?:✦ )?Crafted (.+)!$/.exec(x))) noteActivity('craft', m[1].toLowerCase())
      else if ((m = /^(?:New: |\+\d+ )(.+?)!?$/.exec(x))) noteActivity(/fish/i.test(m[1]) ? 'fish' : 'gather', m[1].toLowerCase())
      else if (/purrs|Mochi|opens one eye/.test(x)) noteActivity('cat')
      else if (/Pip|fetch|stick/i.test(x)) noteActivity('dog') } })
    return () => { TALK.dismiss=TALK.start=TALK.turn=null; removeEventListener('keydown', key, true); un() }
  }, [])
  useFrame(() => {
    if (HOME.inside !== TALK.lastInside) { if (TALK.lastInside && !HOME.inside) noteActivity('indoors'); TALK.lastInside = HOME.inside }
    if (n.current++ % 3) return place()
    let best = null, bd = NEAR
    if (VIEW.mode === 'follow' && !HOME.inside && !HOME.alt) for (const roster of rosters) for (const c of roster) { if (!c.obj || !c.obj.visible || !c.ready || c.pendingModel) continue; c.obj.getWorldPosition(_w); const d = talkReach(c, P.n, _w.distanceTo(P.wPos)); if (d < 3) { loadChats(c.key); loadThings() } if (d < bd) { bd = d; best = c } }
    // The keeper can be behind the counter. Use the serving edge for reach
    // and the character's actual head for the shared dialogue overlay.
    if(VIEW.mode==='follow'&&!HOME.inside&&!HOME.alt&&TALK.keeper?.ready){
      const d=TALK.keeper.distance(P)
      if(d<bd){best=TALK.keeper;bd=d}
    }
    if (TALK.open && (HOME.inside || HOME.alt || VIEW.mode !== 'follow')) close()
    TALK.beside = best; resume() // who the open satchel can give to; near (the bubble, E and G) rests while a menu is open
    if (modal()) { best = null; bd = NEAR }
    TALK.nearD = bd; if (best !== TALK.near) { TALK.near = best; bump() }
    place()
  })
  const onScreen = v => { v.project(camera); return { x: (v.x + 1) / 2 * size.width, y: (1 - v.y) / 2 * size.height, behind: v.z > 1 } }
  const herHead = () => onScreen(_h.copy(P.wPos).addScaledVector(P.wUp, HEAD))
  const place = () => {
    const el = BUBBLE.el, who = TALK.open || TALK.near, chatting = !!TALK.open
    if (!el) return
    if (!!window.__sb !== BUBBLE.sb) { BUBBLE.sb = !!window.__sb; bump() }
    if (!who || !who.obj || (!chatting && !talkWins(G.near))) {
      el.style.opacity = 0; el.style.visibility = 'hidden'; return
    }
    who.obj.getWorldPosition(_h)
    _up.set(0, 1, 0).applyQuaternion(who.obj.getWorldQuaternion(_q))
    _h.addScaledVector(_up, who.h || HEAD)
    const scale = size.height / 2 * camera.projectionMatrix.elements[5] / Math.max(.5, _h.distanceTo(camera.position)) // pixels in one unit, that far away
    const pt = onScreen(_h)
    if (!BUBBLE.box) {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return
      BUBBLE.box = { bw: r.width, bh: r.height }
    }
    const viewport = { w: size.width, h: size.height }
    if (!chatting) BUBBLE.side = BUBBLE.dock = undefined
    if (chatting && TOUCH) { // talk.css lays it along the bottom; on its side it keeps the corner it took
      const dock = dockDialogue(pt, viewport)
      if (dock === 'low' || !BUBBLE.dock || BUBBLE.dock === 'low') BUBBLE.dock = dock
      if (el.dataset.dock !== BUBBLE.dock) { el.dataset.dock = BUBBLE.dock; el.dataset.tail = 'none'; el.style.transform = 'none' }
      el.style.visibility = 'visible'; el.style.opacity = 1
      return
    }
    if (el.dataset.dock) delete el.dataset.dock
    const p = chatting
      ? placeDialogue(pt, viewport, BUBBLE.box, { her: herHead(), clear: HEAD_ROOM * scale, side: BUBBLE.side })
      : placeBubble(pt, viewport, { ...BUBBLE.box, bh: BUBBLE.box.bh + 10 })
    if (chatting) BUBBLE.side = p.side
    const tf = `translate(${Math.round(p.left)}px, ${Math.round(p.top)}px)`
    if (el.style.transform !== tf) el.style.transform = tf
    el.style.setProperty('--tail', Math.round(p.tail) + 'px')
    el.dataset.tail = chatting ? p.side : pt.behind ? 'none' : 'down'
    el.style.visibility = 'visible'; el.style.opacity = 1
  }
  return null
}
const BUBBLE = { el: null, box: null, sb: false, side: undefined, dock: undefined }
const HEAD_ROOM = .3 // half a head, hat and hair, and a little air

const still = () => G.s.settings?.reduceMotion || matchMedia('(prefers-reduced-motion:reduce)').matches
// The whole line is laid out from the start and a screen reader gets it in one piece, so the box never grows while it types.
function Typed({ text, whole }) {
  const said = useRef(null), rest = useRef(null)
  useLayoutEffect(() => {
    const show = n => { said.current.textContent = text.slice(0, n); rest.current.textContent = text.slice(n) }
    if (whole || still()) { show(text.length); return }
    const times = schedule(text), start = performance.now()
    let n = 0, frame = 0
    const finish = () => { cancelAnimationFrame(frame); show(text.length); TYPING.finish = null; bump() }
    const tick = () => { const now = shown(times, (performance.now() - start) / 1000, n); if (now === text.length) return finish(); if (now !== n) show(n = now); frame = requestAnimationFrame(tick) }
    show(0); TYPING.finish = finish; frame = requestAnimationFrame(tick); bump()
    return () => { cancelAnimationFrame(frame); if (TYPING.finish === finish) TYPING.finish = null }
  }, [text])
  return <><span className="tk-read">{text}</span><span aria-hidden="true"><span ref={said} /><span ref={rest} className="tk-rest" /></span></>
}

// The same unscaled wrapper anchors both states; the card (not the wrapper) respects HUD zoom.
export function TalkOverlay() {
  useTalk()
  const anchor = useRef(null)
  const L = TALK.lines, pg = TALK.page, chatting = !!L && !!TALK.open
  useEffect(() => {
    const el = anchor.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => { BUBBLE.box = null })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const last = chatting && pg === L.pages.length - 1, replies = chatting && last && L.replies, yours = chatting && L.yours?.[pg]
  const friend = chatting && window.__sb && window.__sb.friend(TALK.open.key)
  const saw = chatting && L.who?.[pg] === '*', other = chatting && !saw && L.who?.[pg] // what she sees, or a page somebody else says
  const teller = other ? PROFILES[other] : L
  const action = fn => e => { e.stopPropagation(); fn() }
  const progress = chatting && <div className="tk-progress" role="img" aria-label={`Page ${pg + 1} of ${L.pages.length}`}>
    {!L.chat && !L.story && L.pages.length > 1 && L.pages.map((_, i) => <span key={i} className={i === pg ? 'active' : i < pg ? 'done' : ''} />)}
  </div>
  return <div className={'tp-ui tk-host' + (chatting ? ' tk-talking' : '')}>
    <div className={'tk-bubble' + (chatting ? ' tk-dialogue' : '')} ref={el => { anchor.current = BUBBLE.el = el; BUBBLE.box = null }}>
      {chatting ? <><div className="tk-box g-glass" role="dialog" aria-label={`Talking with ${L.name}`}
        onPointerDown={e => e.stopPropagation()} onClick={action(advance)}>
        <header className="tk-head">
          <Face id={other || TALK.open.key} />
          <div className="tk-identity"><b>{teller.name}</b><div className="tk-meta"><span>{teller.role}</span>{friend && !other && <HeartsBadge hearts={friend.hearts} size={12} className="tk-hearts" />}</div></div>
          <button type="button" className="tk-x" aria-label="Close" title="Close (Esc)" onClick={action(close)}>×</button>
        </header>
        <div className="tk-say">
          {yours && <div className={'tk-yours' + (yours.act ? ' tk-did' : '')}>{yours.you || yours.act}</div>}
          <p aria-live="polite" className={saw ? 'tk-saw' : undefined}><Typed key={pg + L.pages[pg]} text={L.pages[pg]} whole={TALK.whole === pg} /></p>
          {replies && <div className={'tk-replies' + (TYPING.finish ? ' tk-wait' : '')} role="group" aria-label="Your reply">
            {replies.map((r, i) => <button key={r.you || r.act} type="button" className={'tk-reply' + (r.act ? ' tk-act' : '') + (!TOUCH && i === TALK.choice ? ' on' : '')}
              onPointerEnter={() => { if (!TOUCH && TALK.choice !== i) { TALK.choice = i; bump() } }} onClick={action(() => reply(i))}>
              {r.you || r.act}</button>)}
          </div>}
        </div>
        {replies ? progress : <footer className="tk-footer">
          {progress}
          <button type="button" className="tk-more" onClick={action(advance)}>
            {!TOUCH && <span className="tk-key" aria-hidden="true">E</span>}
            <span>{last && !TALK.aside ? 'Goodbye' : 'Continue'}</span><span className="tk-chevron" aria-hidden="true">▸</span>
          </button>
        </footer>}
      </div>{friend && <Suspense fallback={null}><Things actor={TALK.open} person={PROFILES[TALK.open.key]?.name || L.name} turn={turn} leave={fn => { close(); fn() }} /></Suspense>}</> : TALK.near && <Bubble key={TALK.near.key + (BUBBLE.sb ? '+g' : '')} icon="talk" verb="Talk to" name={(PROFILES[TALK.near.key] || {}).name || 'Villager'}
        alt={BUBBLE.sb ? { key: 'G', icon: 'gift', verb: 'Give a gift' } : null} onAct={() => open(TALK.near)} onAlt={() => gift(TALK.near)} />}
    </div>
  </div>
}
