// Stage C DOM side (lazy chunk): journal (fish / relics / forage / photos), ruins museum donations, photo-mode bar, train
// ride chip and the first-day tutorial note. These are Codor's plain fallbacks on the existing paper styles; Studio's
// Journal / DonateCard / PhotoMode / RideOverlay / TutorialNote replace them by props when art-c lands.
import React, { Suspense, lazy, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { G, emit, count } from '../game/store.js'
import { VIEW, subscribeView } from '../common.jsx'
import { ITEMS } from '../game/items.js'
import { Icon } from '../game/icons.jsx'
import { FISH_TEXT } from '../game/itemsC.js'
import { TOUCH } from '../touch.jsx'
import { SC, RIDE, PH, STOP_NAME } from './liveC.js'
import { withProgress, TUTORIAL_SIGNER } from '../ui/tutorial/steps.js'
import { familyLine } from './friendship.js'
import { stitchRow } from './perfectLog.js'
import { registerFishIcons } from '../art/fish/icons.jsx'
import { useBookFits } from '../ui/journal/book/useBookFits.js'
import { ART as BOOK } from '../ui/journal/book/preload.js'
import './panelsC.css'
const TutorialNote = lazy(() => import('../ui/tutorial/TutorialNote.jsx'))
const CatchCard = lazy(() => import('../ui/fish/CatchCard.jsx'))
const PhotoMode = lazy(() => import('../ui/photo/PhotoMode.jsx'))
const TravelHUD=lazy(()=>import('../art/train/TravelHUD.jsx'))
const RideOverlay = lazy(() => import('../ui/ride/RideOverlay.jsx'))
registerFishIcons() // species icons for the journal (Studio, art/fish/icons.jsx)
const close = () => { G.ui.panel = null; emit() }
const label = (e) => e.kind === 'fish' ? FISH_TEXT[e.id]?.name : ITEMS[e.id]?.name
function Book({ title, icon, children }) {
  return <div className="tp-veil" onPointerDown={e => { if (e.target === e.currentTarget) close() }}><div className="tp-panel paper wide tpc-book">
    <div className="tp-head"><Icon id={icon} size={44} /><h3>{title}</h3><button className="tp-x" onClick={close} aria-label="close"><Icon id="close" size={32} wash={false} /></button></div>
    <div className="tp-scroll">{children}</div></div></div>
}
// Studio's field notebook (journal) and Hoshino's catalogue card (museum plinths / tank slots), both lazy
const JournalBook = lazy(() => import('../ui/journal/Journal.jsx'))
const Exhibitions = lazy(()=>import('../ui/museum/Exhibitions.jsx'))

// the leather journal book (Quests, People, Recipes, Discoveries, Memories) when it fits; the notebook on small phones
const LeatherBook = lazy(() => import('../ui/journal/book/JournalBook.jsx'))
function Journal() {
  const [tab, setTab] = useState('fish'), fits = useBookFits()
  const onClose = () => { G.ui.atBench = false; close() }
  // preloaded (preload.js): draw the book straight away like the Bag; only a J pressed before that waits on the lazy chunk
  if (fits) return BOOK.Book ? <BOOK.Book onClose={onClose} /> : <LeatherBook onClose={onClose} />
  return <JournalBook tab={tab} onTab={setTab} entries={SC.journal(tab)} progress={SC.C.progress(G.s)} stitches={stitchRow(G.s)} quiet={familyLine(G.s.friends)} onClose={close} touch={TOUCH} />
}
function Donate() {
  const d=G.ui.donate
  if(!d)return null
  return <Exhibitions s={G.s} initial={d.id} inspect={d.mode==='inspect'}
    ledger={d.mode==='ledger'} donate={SC.donate} season={SC.ctxNow().season} photos={()=>SC.journal('photos')}
    update={emit} close={()=>{G.ui.donate=null;close()}}/>
}
// Studio's PhotoMode, portalled to <body>: its overlay layers blend with the canvas, so no stacking-context ancestor (.tp-ui has z-index)
function Photo() {
  if (!PH.on || !PH.v) return null
  return createPortal(<Suspense fallback={null}><PhotoMode value={PH.v} touch={TOUCH} pets={{ pip: !!window.__dog, mochi: !!(window.__cat && window.__home && window.__home.inside) }} lastShot={PH.last}
    onChange={(v) => SC.setPhoto(v)} onShutter={() => SC.shutter()} onClose={() => SC.photo(false)} /></Suspense>, document.body)
}
function Ride() {
  const [, f] = useState(0)
  useEffect(() => { if (!RIDE.riding) return; const i = setInterval(() => f(x => x + 1), 500); return () => clearInterval(i) }, [RIDE.riding])
  if (!RIDE.riding) return null
  const at = SC.TS.stop // dwelling at a platform: she may step off there
  return <Suspense fallback={null}><RideOverlay from={RIDE.from} to={RIDE.to} progress={RIDE.progress} cost={RIDE.cost} dwelling={!!at} canAlight={!!at} onAlight={() => SC.alight(at)} /></Suspense>
}
function Tutorial() {
  // Planet view folds the letter to its slip, so it does not cover the planet. The saved open / folded choice is untouched and
  // comes back with walking; opening the slip while in planet view shows it for that visit.
  const [orbit, setOrbit] = useState(VIEW.mode === 'orbit'), [again, setAgain] = useState(false)
  useEffect(() => subscribeView(m => { setOrbit(m === 'orbit'); setAgain(false) }), [])
  if (!SC.tutorialVisible() || G.ui.panel || PH.on || RIDE.riding) return null
  const t = G.s.tutorial, open = (t.open ?? !TOUCH) && (!orbit || again) // saved; desktop opens the letter, phone keeps it in the Menu
  if (TOUCH && !open) return null
  return <div className="tpc-tut"><TutorialNote steps={withProgress(t.done)} touch={TOUCH} open={open} onToggle={(o) => { if (orbit) { setAgain(o); if (o) SC.tutorialFold(true) } else SC.tutorialFold(o) }} onDismiss={() => SC.tutorial(false)} signer={TUTORIAL_SIGNER.name} /></div>
}
// Studio's catch card after a landed fish (G.ui.panel = 'catch' keeps the game keys off while it's up)
function Catch() {
  const [c, setC] = useState(null)
  useEffect(() => { window.__scCatch = (x) => { setC(x); G.ui.panel = 'catch'; emit() }; return () => { window.__scCatch = null } }, [])
  if (!c || G.ui.panel !== 'catch') return null
  const decide=action=>{if(c.settle(action)){setC(null);close()}}
  return <CatchCard fish={c.fishId} vessel={c.vessel} onPhoto={c.snapshot?()=>decide('photo'):null} onRelease={()=>decide('release')} onDonate={c.donatable?()=>decide('donate'):null} size={c.size} isNew={c.isNew} isRecord={c.isRecord} where={c.where} period={c.period} weather={c.weather} onClose={()=>decide('keep')} />
}
export function StageCPanels() {
  const p = G.ui.panel
  return <Suspense fallback={null}>{p === 'journal' && <Journal />}{p === 'donate' && <Donate />}<Photo />{SC.service ? <TravelHUD service={SC.service}/> : <Ride />}<Tutorial /><Catch /></Suspense>
}
export default StageCPanels
