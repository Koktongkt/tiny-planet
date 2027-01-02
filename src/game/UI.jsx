// DOM side of Gather & Craft: HUD, prompt, bag, recipe book / bench, toasts, fly-to-bag, fishing minigame, placement bar.
import { TOUCH } from '../touch.jsx'
import { VIEW, subscribeView } from '../common.jsx'
import { visible as noteVisible, STEP_IDS } from '../systems/tutorial.js'
import React, { Suspense, lazy, useEffect, useReducer, useState } from 'react'
import { G, subscribe, emit, setPanel, count, reset, toast } from './store.js'
import {decorName} from './items.js'
import { haveFor, known, owned, canCraft, craft, ITEMS, RECIPES } from './craft.js'
import { Icon, IconDefs, withHand } from './icons.jsx'
import { Face } from '../ui/pocket/Face.jsx'
import { WorldPrompt } from './prompt/WorldPrompt.jsx'
import { GAME, confirmPlace, startPlace } from './World.jsx'
import './ui.css'
import '../ui/glass/glass.css'
import { WX, GLYPH_DEFS } from '../ui/glass/glyphs.js'
import PLANET_ART from '../assets/ui/planet-btn.webp'
import { weatherFor } from '../talk/state.js'
const Kitchen=lazy(()=>import('../kitchen/Kitchen.jsx'))
const Workshop=lazy(()=>import('../making/Workshop.jsx'))
const loadBag = () => import('../ui/bag/BagSatchel.jsx')
const BagSatchel = lazy(loadBag)
const BookmarkCue = lazy(() => import('../ui/glass/BookmarkCue.jsx'))
import { Hotbar, fireHot, HOT_N } from '../ui/glass/HudExtras.jsx'
import { QuestGuide } from '../ui/glass/QuestGuide.jsx'
import { armAudio } from '../audio/arm.js'
import { bootStage, BootMark } from '../boot.js'
import { rideShows } from '../ui/ridePlace.js'
const FishingSession=lazy(()=>import('../ui/fish/FishingSession.jsx'))
// Stage B: garden / gifts / errands / buffs / settings. The rules + state wiring (systems/live.js) and the panels load as
// their own chunks a moment after the game UI, so the first game frame doesn't wait for them.
const SBM = { m: null }
const SEM = { m: null }
const StageBPanels = lazy(() => import('../systems/Panels.jsx'))
// Prepare the live systems while the title still covers the game; no forced
// import/React mount several seconds into the player's first walk.
const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 250 }) : setTimeout(f, 16))
idle(async () => {
  SBM.m = await import('../systems/live.js'); window.__sbReady = true; emit()
  SEM.m = await import('../systems/liveE.js'); window.__seReady = true; emit()
  SCM.m = await import('../systems/liveC.js'); window.__scReady = true; emit()
  await import('../stories/live.js')
  if (!TOUCH) loadBag().catch(() => {}) // the first B or J opens at once; phones fetch it when it is opened
  bootStage('systems', 1)
})
const SCM = { m: null }
const StageCPanels = lazy(() => import('../systems/PanelsC.jsx'))
const CookOverlay = lazy(() => import('./cook/ui.jsx'))
const q = new URLSearchParams(location.search)
const useGame = () => { const [, f] = useReducer(x => x + 1, 0); useEffect(() => subscribe(f), []) }
const CottagePanel = lazy(() => import('../home/CottagePanel.jsx'))
const isModal = () => !!(G.ui.panel || G.ui.fish || G.ui.lock || G.ui.cook) // lock: Stage C train ride / photo mode; cook: Stage F overlay
// One menu for everything she makes. The old Recipe Book stands in until the Workshop has loaded.
const openMaking = () => { if (['workshop', 'kitchen'].includes(G.ui.panel)) setPanel(null); else if (G.making) G.making.browse(); else setPanel('recipes') }
export const gameBlocksKeys = () => isModal() || !!G.ui.place

// Identity bar: today's weather in the ring, then the name, time of day and day, with energy along
// the bottom edge. Keeps .tp-clock (and "Day N" in its <small>) for the tests and other modules.
const hourNow = () => { const a = ((window.__rot?.a ?? 0) % 6.283185307 + 6.283185307) % 6.283185307; return (12 + a / 6.283185307 * 24) % 24 }
const WX_NIGHT = { clear: 'night', breezy: 'night', cloudy: 'nightcloudy', drizzle: 'nightrain', rain: 'nightrain' }
const WX_NAME = { clear: 'Sunny', breezy: 'Breezy', cloudy: 'Cloudy', drizzle: 'Drizzle', rain: 'Rain' }
const Svg = ({ html, className = '' }) => <span className={'g-svg ' + className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
function Clock() {
  const [, setT] = useState('') // re-render only when the shown minute / day / weather / energy changes
  useEffect(() => { const k = () => Math.floor(hourNow() * 6) + ':' + G.s.day + ':' + Math.round(G.s.energy ?? 100) + ':' + weatherFor(G.s.day); const i = setInterval(() => setT(k()), 500); return () => clearInterval(i) }, [])
  const hour = hourNow(), night = hour < 6 || hour >= 19
  const kind = weatherFor(G.s.day), wx = night ? WX_NIGHT[kind] || 'night' : kind
  const small = hour >= 6.5 && hour < 17.5 ? 'clear' : night ? 'night' : 'cloudy'
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 6) * 10
  const e = Math.max(0, Math.min(100, Number.isFinite(G.s.energy) ? G.s.energy : 100))
  const label = `${WX_NAME[kind] || 'Clear'}${night ? ' night' : ''}`
  return <div className="tp-clock g-ident" title={label}>
    <div className="g-ring" role="img" aria-label={'Weather: ' + label}><Svg className="g-wx" html={WX[wx] || WX.clear} /></div>
    <div className="g-bar g-glass"><span className="g-ttl">Tiny Planet</span>
      <span className="g-sub"><Svg html={WX[small]} /><small>Day {G.s.day + 1}</small>·<b>{String(hh).padStart(2, '0')}:{String(mm).padStart(2, '0')}</b></span>
      <span className={'tp-nrg' + (e <= 25 ? ' low' : '') + (e <= 0 ? ' empty' : '')} role="meter" aria-valuenow={Math.round(e)} aria-valuemin={0} aria-valuemax={100} aria-label={'Energy ' + Math.round(e)} title={'Energy ' + Math.round(e)}><i style={{ width: e + '%' }} /></span></div>
  </div>
}
function RideChip() {
  const m = SEM.m; if (!m) return null
  const place = rideShows({ touch: TOUCH, mode: m.hudPrompt() })
  if (!place.chip) return null
  return <button className="tp-ride g-glass" onClick={() => m.toggle()}>{!TOUCH && <span className="key">R</span>}<Icon id="bike" size={26} /><span>{place.label}</span></button>
}
function Notice() {
  const t = G.ui.notice
  return <div className="tp-toasts" role="status" aria-atomic="true">
    {t && <div key={t.id} className="tp-toast g-glass">{t.face ? <Face id={t.face} /> : <Icon id={t.icon || 'leaf'} size={30} />}<span>{t.text}</span></div>}
  </div>
}
function BagCue() {
  const cue = G.ui.bagCue
  return <div className="tp-bag-feedback" role="status" aria-atomic="true">
    {cue && <div key={cue.id} className="tp-bag-cue g-glass" style={G.s.settings.reduceMotion ? { animation: 'none' } : undefined}>
      <Icon id={cue.icon} size={26} /><span className="tp-cue-name">{ITEMS[cue.icon]?.name || cue.icon} </span>+{cue.amount}
    </div>}
  </div>
}
function Fly() {
  const [list, setList] = useState([])
  useEffect(() => { if (G.ui.fly.length) { const add = G.ui.fly; G.ui.fly = []; setList(l => [...l, ...add]); if (!q.has('pick')) add.forEach(f => setTimeout(() => setList(l => l.filter(x => x !== f)), 1100)) } })
  const bag = document.querySelector('.tp-bagbtn')?.getBoundingClientRect()
  const hold = q.has('pick')
  return <>{list.map(f => <div key={f.id} className={'tp-fly' + (hold ? ' hold' : '')} style={{ '--x0': f.x + 'px', '--y0': f.y + 'px', '--x1': (bag ? bag.x + bag.width / 2 : innerWidth - 60) + 'px', '--y1': (bag ? bag.y + bag.height / 2 : 60) + 'px' }}><Icon id={f.item} size={46} /></div>)}</>
}
function BagPanel({ start }) {
  return <Suspense fallback={null}><BagSatchel sbm={SBM} album={SCM.m} start={start} onReset={() => {
    if (confirm('Start over? Your bag, tools, decor and the bridge will be reset.')) { reset(); setPanel(null) }
  }} /></Suspense>
}
// Only until the Workshop has loaded, or if it can't: the recipe pages (ui/pocket) and the Workshop do this from then on.
function Recipes() {
  const [made, showResult] = useState(null)
  const bench = G.ui.atBench && G.near?.kind === 'bench' || q.get('ui') === 'craft'
  const cats = ['Tools', 'Food', 'Garden', 'Keepsakes', 'Decor']
  return <Panel title={bench ? 'Crafting Bench' : 'Recipe Book'} icon="recipes" onClose={() => { setPanel(null); G.ui.atBench = false }} wide>
    {!bench && <p className="tp-sub">Craft at the bench beside your <b>Home</b>.</p>}
    {cats.map(c => <React.Fragment key={c}><h4>{c}</h4><div className="tp-recipes">{RECIPES.filter(r => r.cat === c).map(r => {
      const k = known(r), have = haveFor(r), own = owned(r), ok = canCraft(r), busy = G.ui.crafting?.id === r.id
      const prog = busy ? Math.min(1, (performance.now() - G.ui.crafting.t0) / 1100) : 0
      return <div key={r.id} className={'tp-recipe' + (k ? '' : ' locked') + (own ? ' own' : '') + (ok ? ' ready' : '') + (busy ? ' busy' : '')}>
        <div className="out">{k ? <Icon id={r.makes} size={58} /> : <Icon id="unknown" size={58} />}</div>
        <div className="body"><div className="ttl">{k ? ITEMS[r.makes].name : '???'}{own && <span className="badge"><Icon id="check" size={18} wash={false} />owned</span>}{!own && made === r.id && <span className="badge" role="status" aria-label={ITEMS[r.makes].name + ' added to satchel'}>+1</span>}</div>
          <div className="needs">{have.map(({ need: [id, n], have: h, ok: o }, i) => { const ic = typeof id === 'string' ? id : id.any[0]; const nm = typeof id === 'string' ? ITEMS[id].name : id.any.map(x => ITEMS[x].name).join(' / '); const seen = typeof id === 'string' ? G.s.seen[id] : id.any.some(x => G.s.seen[x])
            return <span key={i} className={'need' + (o ? ' ok' : ' miss')} title={nm}><Icon id={seen ? ic : 'unknown'} size={26} dim={!o} /><span>{Math.min(h, n)}/{n}</span></span> })}</div>
          {!own && !ok && k && <div className="miss-l">Missing: {have.filter(h => !h.ok).map(({ need: [id, n], have: h }) => `${n - h} ${typeof id === 'string' ? ITEMS[id].name : 'Herbs or Tea'}`).join(', ')}</div>}
          {!k && <div className="miss-l">Discover its ingredients to learn this recipe.</div>}
        </div>
        {bench && !own && k && r.at === 'stove' && <div className="miss-l">Cook this on the stove at home.</div>}
        {bench && !own && k && r.at !== 'stove' && <button className="tp-craft" disabled={!ok || !!G.ui.crafting} onClick={() => { showResult(null); craft(r, showResult) }} style={{ '--hold': q.get('craft') === r.id ? 'paused' : 'running' }}>{busy ? 'Crafting…' : 'Craft'}</button>}
      </div> })}</div></React.Fragment>)}
  </Panel>
}
function Panel({ title, icon, children, onClose, wide }) {
  return <div className="tp-veil" onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}><div className={'tp-panel paper' + (wide ? ' wide' : '')}>
    <div className="tp-head"><Icon id={icon} size={44} /><h3>{title}</h3><button className="tp-x" onClick={onClose} aria-label="close"><Icon id="close" size={32} wash={false} /></button></div>
    <div className="tp-scroll">{children}</div></div></div>
}
function Fishing(){
  const cast=G.ui.fish,live=SCM.m
  if(!cast||!live)return null
  return <Suspense fallback={null}><FishingSession key={cast.t0} cast={cast} live={live}
    cancel={()=>{if(G.ui.fish===cast){G.ui.fish=null;emit()}}}
    finish={(ok,roll)=>{
      if(G.ui.fish!==cast)return
      if(GAME.actions.fishResult(ok)&&ok){cast.companion?.land(roll.fishId);live.onCatch({...roll,vessel:cast.target?.id.split('-')[2],snapshot:cast.snapshot})}
    }}/></Suspense>
}
function PlaceBar() {
  const p = G.ui.place; if (!p) return null
  return <div className="tp-placebar g-glass"><Icon id={p.item} size={40} /><span>Placing <b>{decorName(p.item)}</b></span>
    <button aria-label="Turn" onClick={() => { p.rot += Math.PI / 4; emit() }}><Icon id="swap" size={26} />{!TOUCH && ' R'}</button>
    <button className="go" onClick={confirmPlace}>Place</button>
    <button aria-label="Cancel" onClick={() => { G.ui.place = null; emit() }}><Icon id="close" size={24} wash={false} />{!TOUCH && ' Esc'}</button></div>
}
const tapKey = (k, code) => { const o = { key: k, code, bubbles: true, cancelable: true }; window.dispatchEvent(new KeyboardEvent('keydown', o)); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', o)), 60) }
const MenuGlyph = () => <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 13.5h22M9 20h22M9 26.5h22" fill="none" stroke="#4a3a35" strokeWidth="2.4" strokeLinecap="round" /></svg>
// a picture on a round corner button, and on a tile of the phone menu
const Pic = ({ id }) => <span className="g-svg g-gl"><Icon id={id} style={{ width: '100%', height: '100%' }} /></span>
const TilePic = ({ id }) => <Icon id={id} style={{ width: 'var(--pic)', height: 'var(--pic)' }} />
// desktop, bottom-left: the Tiny Planet icon on a cream disc toggles planet view (same as V); in planet view it says how to get back
// (src/assets/ui/planet-btn.webp: the clean planet art, drawn above the ring so nothing crops it)
function PlanetBtn() {
  const [mode, setMode] = useState(VIEW.mode)
  useEffect(() => subscribeView(setMode), [])
  const walk = mode === 'follow', label = walk ? 'Planet view' : 'Back to walking'
  return <button className={'g-planet' + (walk ? '' : ' on')} onClick={() => tapKey('v', 'KeyV')} aria-label={label} title={label + ' (V)'}>
    <span className="g-ring g-planet-ring" /><img className="g-planet-art" src={PLANET_ART} alt="" draggable="false" />
    <span className="g-planet-lb g-glass">{label}</span><em className="g-kc">V</em></button>
}
function DeskButtons() {
  return <div className="tp-btns g-top"><BagCue /><button className="tp-btn g-glass tp-bagbtn" onClick={() => setPanel('bag')} aria-label="Bag" title="Bag (B)"><Pic id="bag" /><span>Bag</span><em className="g-kc">B</em></button>
    <button className="tp-btn g-glass" onClick={openMaking} aria-label="Recipes" title="Recipes (C)"><Pic id="recipes" /><span>Recipes</span><em className="g-kc">C</em></button>
    {SCM.m && <><button className="tp-btn g-glass tp-jbtn" onClick={() => setPanel('journal')} aria-label="Journal" title="Journal (J)"><Pic id="journal" /><span>Journal</span><em className="g-kc">J</em></button>
    <button className="tp-btn g-glass tp-cambtn" onClick={() => SCM.m.photo(true)} aria-label="Photo mode" title="Photo (P)"><Pic id="camera" /><span>Photo</span><em className="g-kc">P</em></button></>}
    <button className="tp-btn g-glass tp-gearbtn" onClick={() => setPanel('settings')} aria-label="Settings" title="Settings (Esc)"><Pic id="settings" /><span>Settings</span><em className="g-kc">Esc</em></button></div>
}
function PhoneMenu({ mode, onClose }) {
  const walk = mode === 'follow'
  const go = (fn) => { onClose(); fn() }
  const tut = G.s.tutorial
  const ride = rideShows({ touch: true, mode: SEM.m ? SEM.m.hudPrompt() : null })
  const nDone = tut ? Object.values(tut.done || {}).filter(Boolean).length : 0
  const openNote = () => { if (SCM.m) SCM.m.tutorial(true); else toast('Grandma is still folding her note.', 'leaf') }
  const openMap = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }))
  return <>
    <div className="tp-menu-back" onPointerDown={onClose} />
    <div className="tp-menu" role="menu" aria-label="Menu">
      <div className="tp-menu-grid">
      {ride.menu && <button className="tp-tile tp-ridebtn" onClick={() => go(() => SEM.m.toggle())} aria-label={ride.label}><TilePic id="bike" /><span>{ride.label}</span></button>}
      <button className="tp-tile" onClick={() => go(openMaking)}><TilePic id="recipes" /><span>Recipes</span></button>
      {SCM.m && <button className="tp-tile tp-jbtn" onClick={() => go(() => setPanel('journal'))} aria-label="Journal"><TilePic id="journal" /><span>Journal</span></button>}
      {SCM.m && <button className="tp-tile tp-cambtn" onClick={() => go(() => SCM.m.photo(true))} aria-label="Photo mode"><TilePic id="camera" /><span>Photo</span></button>}
      <button className="tp-tile" onClick={() => go(openMap)} aria-label="Map"><TilePic id="map" /><span>Map</span></button>
      <button className="tp-tile tp-notebtn" onClick={() => go(openNote)} aria-label="Grandma's note"><TilePic id="note" /><span>Grandma's note</span><small>{nDone}/{STEP_IDS.length}</small></button>
      <button className="tp-tile tp-gearbtn" onClick={() => go(() => setPanel('settings'))} aria-label="Settings"><TilePic id="settings" /><span>Settings</span></button>
      <button className="tp-tile" onClick={() => go(() => tapKey('v', 'KeyV'))} aria-label={walk ? 'Planet view' : 'Back to walking'}><img src={PLANET_ART} alt="" draggable="false" /><span>{walk ? 'Planet view' : 'Walk'}</span></button>
      </div>
      <p className="tp-menu-tip">{withHand('Touch the lower-left and drag to walk · drag elsewhere to look · ✋ to gather. Turn sideways for a wider view.')}</p>
    </div>
  </>
}
function PhoneCorners() {
  const [menu, setMenu] = useState(false)
  const [mode, setMode] = useState(VIEW.mode)
  useEffect(() => { const off = subscribeView(setMode); const k = (e) => { if (e.key === 'Escape') setMenu(false) }; addEventListener('keydown', k); return () => { off(); removeEventListener('keydown', k) } }, [])
  const tut = G.s.tutorial
  const dot = !!(tut && noteVisible(tut, G.s.day, false) && !tut.open)
  return <>
    <div className="tp-btns g-top"><BagCue />
      <button className="tp-btn g-glass tp-bagbtn" aria-label="Bag" onClick={() => { setMenu(false); setPanel('bag') }}><Pic id="bag" /><span>Bag</span></button>
      <button className="tp-btn g-glass tp-menubtn" aria-label={dot ? 'Menu, Grandma\'s note is waiting' : 'Menu'} aria-expanded={menu} onClick={() => setMenu(v => !v)}><MenuGlyph />{dot && <i className="tp-dot" />}</button>
    </div>
    {menu && <PhoneMenu mode={mode} onClose={() => setMenu(false)} />}
  </>
}
/** from the workbench or the cookbook to the other tabs */
const visit = k => setPanel(k === 'satchel' ? 'bag' : k)
// The two rows share disclosure state only. Journal and Satchel own their goals.
function Guidance({ showTracker }) {
  const [expanded, show] = useState(TOUCH ? '' : 'quest')
  // Keep the ingredient through temporary panels, but never carry it to a different goal.
  const tracked = G.s.satchel.tracked
  const [selected, choose] = useState(null)
  useEffect(() => {
    choose(null)
    show(was => was === 'quest' ? was : '')
  }, [tracked])
  const toggle = key => show(was => was === key ? '' : key)
  return <div className="g-guidance">
    <QuestGuide open={expanded === 'quest'} toggle={() => toggle('quest')}/>
    {showTracker && <Suspense fallback={null}>
      <BookmarkCue key={tracked} s={G.s} selected={selected} choose={choose} expanded={expanded === 'goal'} toggle={() => toggle('goal')}/>
    </Suspense>}
  </div>
}

export function GameUI() {
  useGame()
  const [view, setView] = useState(VIEW.mode)
  useEffect(() => subscribeView(setView), [])
  useEffect(() => {
    const k = (e) => {
      if (['bag','bookmarks','guide','journal','photos','workshop','kitchen'].includes(G.ui.panel) && (e.code === 'Tab' || (e.target?.matches?.('input,select') && e.code !== 'Escape'))) return
      if (e.repeat || (G.ui.panel === 'cottage' && e.code !== 'Escape')) return
      if (G.ui.fish || G.ui.lock || G.ui.cook || ['catch','together'].includes(G.ui.panel)) return
      if (G.ui.place) { if (e.code === 'KeyR') { G.ui.place.rot += Math.PI / 4; emit() } else if (e.code === 'KeyE' || e.code === 'Enter') confirmPlace(); else if (e.code === 'Escape') { G.ui.place = null; emit() } return }
      if (e.code === 'Escape') { setPanel(null); G.ui.atBench = false }
      else if (e.code === 'KeyB' || e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); setPanel('bag') }
      else if (e.code === 'KeyC') openMaking()
      else if (e.code === 'KeyJ' && SCM.m) setPanel('journal')
      else if (e.code === 'KeyP' && SCM.m && !G.ui.panel) SCM.m.photo(true)
      else if (e.code === 'KeyE' && !G.ui.panel && VIEW.mode !== 'orbit') GAME.actions.act?.()
      else if (e.code === 'KeyT' && !G.ui.panel && G.near?.tidy) G.near.tidy.act()
      else if (e.code === 'KeyG' && !G.ui.panel && G.near?.extra) G.near.extra.act()
      else if (e.code === 'KeyF' && !G.ui.panel && G.near?.alt) G.near.alt.act()
      else if (e.code === 'KeyR' && SEM.m && !G.ui.panel) { e.preventDefault(); SEM.m.toggle() }
      else if (!TOUCH && /^Digit[1-9]$/.test(e.code) && +e.code[5] <= HOT_N && !G.ui.panel && !/input|textarea|select/i.test(e.target?.tagName || '')) fireHot(+e.code[5] - 1, SBM)
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  const panel = G.ui.panel === 'craft' ? 'recipes' : G.ui.panel
  return <div className="tp-ui">
    {G.s.settings.activityCaptions&&<ActivityCaption/>}
    <IconDefs /><span className="g-defs" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GLYPH_DEFS }} />
    <Clock /><RideChip />
    {TOUCH ? <PhoneCorners /> : <DeskButtons />}
    <Guidance showTracker={G.s.satchel.tracked && !G.s.satchel.hideTracked && !panel && !G.ui.fish &&
      !G.ui.place && !G.ui.lock && !G.ui.cook && view !== 'orbit'}/>
    {!TOUCH && <Hotbar sbm={SBM} />}{!TOUCH && <PlanetBtn />}
    <WorldPrompt act={() => GAME.actions.act?.()} hidden={!!(G.ui.panel || G.ui.fish || G.ui.place || G.ui.lock || view === 'orbit')} /><Notice /><Fly /><PlaceBar /><Fishing />
    {G.ui.cook && <Suspense fallback={null}><CookOverlay /></Suspense>}
    {panel === 'cottage' && <Suspense fallback={null}><CottagePanel /></Suspense>}
    {panel==='kitchen'&&G.making&&<Suspense fallback={null}><Kitchen s={G.s} initial={G.ui.kitchen.id} atStove={G.ui.kitchen.atStove} atBench={G.ui.kitchen.atBench} list={G.ui.kitchen.list} go={G.ui.kitchen.go} workshop={()=>G.making.browse()}
      change={emit} close={()=>setPanel(null)} visit={visit} complete={r=>{G.fieldBook?.find(r.id);G.onActivity?.('cook');emit()}} eat={id=>SBM.m?.eatFood(id)}/></Suspense>}
    {panel==='workshop'&&G.making&&<Suspense fallback={null}><Workshop s={G.s} initial={G.ui.making.id}
      available={G.ui.making.stations} list={G.ui.making.list} go={G.ui.making.go} kitchen={()=>G.making.cookbook()} visit={visit} close={()=>setPanel(null)} complete={G.making.complete} change={emit} place={startPlace}/></Suspense>}
    {(panel === 'bag' || panel === 'bookmarks' || panel === 'guide' || ((panel === 'journal' || panel === 'photos') && SCM.m)) && <BagPanel start={panel === 'bag' ? 'satchel' : panel} />}{panel === 'recipes' && <Recipes />}
    {SBM.m && <Suspense fallback={null}><StageBPanels /><BootMark name="panelsB" /></Suspense>}
    {SCM.m && <Suspense fallback={null}><StageCPanels /><BootMark name="panelsC" /></Suspense>}
  </div>
}
// Stage B ambient audio + piano loop (src/audio): arms now, starts on the first gesture via startAudio({ getListener, getZones })
// with Studio's defaults (zones.js). The SettingsPanel replaces the built-in speaker chip.
armAudio({ chip: false })

function ActivityCaption(){
  const [text,show]=useState('')
  useEffect(()=>{
    let timer
    function hear(e){
      clearTimeout(timer)
      show(e.detail)
      timer=setTimeout(()=>show(''),1350)
    }
    window.addEventListener('tp-activity',hear)
    return ()=>{clearTimeout(timer);window.removeEventListener('tp-activity',hear)}
  },[])
  return <span className="tp-activity-caption" role="status" aria-atomic="true">{text}</span>
}
