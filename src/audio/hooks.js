// Game events -> SFX, wired from INSIDE the audio chunk: no game file imports, nothing new in the startup chunk.
// Three kinds of hook, all cheap:
//  1. act.js blip(kind) uses window.__tpAudio.play(kind) (every startAct: pick, cast, reel, door, craft, pet, home acts…)
//  2. wraps on the lazy systems' public objects (window.__sc.shutter / digAt, window.__sb.giveGift / deliverErrand),
//     installed once they exist (liveC loads ~4 s after the first frame)
//  3. a 10 Hz diff of state the game already exposes (dialogue page, open panel, bag + coins,
//     tutorial ticks, train ride, photo mode) plus footsteps predicted from her stride phase
import { HER_LAND } from '../world/footfall.js'
import { ACT_SFX } from './sfx.js'
import { pipNear } from './pip.js'
import { mochiNear } from './mochi.js'
export function hookGame(S, w = window) {
  const st = { panel: undefined, inv: -1, coin: -1, tut: -1, done: -1, ride: false, photo: false, k: -1, ph: 0, pt: 0, lastBag: -Infinity, wrapped: {} }
  const play = (n, o) => S.play(n, o)
  let book, turn=0
  function cottage(L) {
    const h=w.__home
    const indoors=h?.inside && !h.alt && L.mode!=='orbit'
    const pose=indoors && h.pose?.kind==='read' && h.pose.book>.2 ? h.pose : null
    const page=pose ? Math.floor(pose.page+.65) : 0
    // The opening rustle belongs to the read action. Only follow visible turns.
    if(pose && pose===book && page===turn+1 && pose.page%1>0)
      play('page',{vol:.48,rate:page===1?.91:1.07})
    book=pose
    turn=page
  }
  function act(kind) {
    if (kind === 'pet') {
      // Dog.jsx tags the action just after startAct. The cats voice their own replies.
      setTimeout(() => {
        const last = w.__lastAct
        if (last?.kind === 'dog' && performance.now() - last.t < 200)
          w.__tpAudio?.pip?.('woof', { delay: .25 })
      }, 0)
      return true
    }
    const n = ACT_SFX[kind]; return n ? play(n) : false
  }
  const wrap = (o, k, after) => { const f = o && o[k]; if (typeof f !== 'function' || f.__tpa) return; const g = function (...a) { const r = f.apply(this, a); try { after(r, a) } catch (e) {} return r }; g.__tpa = 1; o[k] = g }
  function install() {
    const SC = w.__sc, SB = w.__sb
    if (SC && !st.wrapped.sc) { st.wrapped.sc = 1
      wrap(SC, 'shutter', (p) => { play('shutter'); if (p && p.then) p.then(() => play('photo_saved', { delay: 0.15 }), () => {}) })
      wrap(SC, 'digAt', (f) => { if (f) { play('dig'); play('relic', { delay: 0.55 }) } }) }
    if (SB && !st.wrapped.sb) { st.wrapped.sb = 1
      wrap(SB, 'giveGift', (r) => { if (r) play(r.kind === 'dislike' ? 'slip' : 'gift') })
      wrap(SB, 'deliverErrand', (r) => { if (r) play('quest', { delay: 0.1 }) }) }
  }
  /** 10 Hz: L = listener (ambient.js), Z = zones, now = ctx time, look = scheduling horizon (s) */
  function tick(L, Z, now, look = 0.15) {
    install()
    cottage(L)
    const G = w.__game && w.__game.G
    S.dialogue?.tick(w.__talk,L,S.life?.tick(L,w))
    if (G) {
      const p = G.ui.panel || null
      if (st.panel !== undefined && p !== st.panel) play(p === 'journal' ? 'page' : p ? 'ui_open' : 'ui_close')
      st.panel = p
      const inv = G.s.inv || {}; let n = 0; for (const k in inv) if (k !== 'coin') n += inv[k] || 0
      const c = inv.coin || 0
      if (st.inv >= 0 && n > st.inv && performance.now() - st.lastBag > 250) { play('bag'); st.lastBag = performance.now() }
      if (st.coin >= 0 && c !== st.coin) play(c > st.coin ? 'coin' : 'coin_spend')
      st.inv = n; st.coin = c
      const tu = G.s.tutorial && G.s.tutorial.done ? Object.keys(G.s.tutorial.done).length : 0
      // Consume progress during a scene fade silently so it cannot chime on arrival.
      if (st.tut >= 0 && tu > st.tut && !w.__home?.fade && !w.__museum?.busy) play('tut')
      st.tut = tu
    }
    const R = w.__scRide, riding = !!(R && R.riding)
    if (riding !== st.ride) play(riding ? 'bell' : 'alight'); st.ride = riding
    const PH = w.__sc && w.__sc.PH, ph = !!(PH && PH.on)
    if (ph !== st.photo) play(ph ? 'photo_open' : 'ui_close'); st.photo = ph
    steps(L, Z, now, look, G, riding || ph || Z.riding || L.loc==='train')
    // Pip's panting: DOG.breath (Dog.jsx: hard after a run, light while he gallops or is being fussed) at his distance
    if (S.pip) { const D = w.__dog; S.pip.breathe(D && !D.photo && !D.houseVisit?.active ? D.breath || 0 : 0, pipNear(L, D), now) }
    // Mochi's purr: CAT.purr (Cat.jsx: petted, weaving round her ankles, kneading) at her distance, indoors only
    if (S.mochi) { const C = w.__cat; S.mochi.purring(C && !C.photo ? C.purr || 0 : 0, mochiNear(w.__home, C), now) }
  }
  // The fitted walk uses the same boot contact as wet footprints. Museum
  // and legacy rigs still land at the outer point of their swing.
  function steps(L, Z, now, look, G, off) {
    const P = w.__player; if (!P || typeof P.phase !== 'number') return
    const first=st.pt===0
    const dt = now - st.pt, rate = dt > 0 && dt < 0.5 ? (P.phase - st.ph) / dt : 0; st.ph = P.phase; st.pt = now
    const FOOT=P.stepK!=null&&!w.__home?.alt&&!P.moveTrolley&&!w.__kiteMove?HER_LAND:Math.PI/2
    const k0 = Math.floor((P.phase - FOOT) / Math.PI)
    const bike = w.__bike && w.__bike.RIDE && w.__bike.RIDE.mounted // pedalling: no footsteps
    if (first || Math.abs(rate)>22 || off || bike || P.rowing || P.sailing || P.marketSeat || w.__talk?.open || L.mode === 'orbit' || (G && (G.ui.fish || G.ui.panel)) || P.move < 0.25 || Math.abs(rate) < 2 || (P.groundClearance ?? P.h ?? 0) > 0.02) {
      S.steps?.silence?.(true)
      st.k = rate < 0 ? k0 + 1 : k0
      return
    }
    const indoor=w.__home?.inside||w.__museum?.inside||L.inside
    const wet=indoor?0:Math.min(1,Math.max(Z.rain||0,L.wet||0))

    // how hard she lands: soft on a slow stroll, firmer at a run (the phase rate is ~7.4/s walking, ~10/s running)
    const v = Math.min(1.3, 0.55 + 0.45 * Math.abs(rate) / 7.4), back = rate < 0 // pushing the cart backwards: the phase runs down
    if (k0 < st.k - 2 || k0 > st.k + 6) st.k = back ? k0 + 1 : k0
    for (;;) {
      const nk = back ? st.k - 1 : st.k + 1, t = now + (nk * Math.PI + FOOT - P.phase) / rate
      if (!(t <= now + look)) break; st.k = nk; if (t < now - 0.01) continue
      const at = Math.max(now, t)
      const surf=w.__home?.inside||L.loc==='house'?'wood':indoor?'stone':
        (P.n&&S.ground?.(P.n))||(Z.village>.6?'stone':'grass')
      const damp=wet>.15
      S.steps?.play(surf,{at,vol:v*(damp ? .78 : 1)})
      if(damp)S.steps?.wet?.({at,vol:v*wet*(surf==='bridge' ? .42 : .68)})
    }
  }
  return { act, tick, st }
}
