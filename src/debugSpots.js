import {pt as farmPoint, facing as farmFacing} from './beefarm/layout.js'
// Camera and inspection helpers for explicit ?at= review links.
export function debugSpots({ q, NPCS, P, squareSpot, SLOTS, SQ, CAMH, BREAK_SEAT, BENCH2_FRONT, around, R, CHAT_B, CHAT_A, COOK, SPOTS, BAKERY_TABLES, OVEN, STALL, spotBlocked, OLD_COLLIDERS, HOUSES, distToCurve, pathDir, sqSpot, THREE, tableSpot, NEW_WALKERS, hutPoint }) {
    const at = q.get('at')
    if (at) window.__heights = () => { const top = (g) => { const inv = g.matrixWorld.clone().invert(); let t = 0 // head-top height of each loaded villager and of her (their own frame), to size Daikichi
        g.traverse(o => { if (!o.isMesh || !o.geometry) return; for (let x = o; x && x !== g; x = x.parent) if (!x.visible || x.name.startsWith('dk')) return // skip hidden props (his wok, spatula)
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (b.max.y < 1.5) t = Math.max(t, b.max.y) })
        return +t.toFixed(3) }
      return { her: window.__heroG?.current ? top(window.__heroG.current) : null, ...Object.fromEntries(NPCS.filter(c => c.obj && c.ready).map(c => [c.w.cfg.name, top(c.obj)])) } }
    if(at==='bee-family'||at==='bee-day'){
      P.n.copy(farmPoint(.79,-1.6))
      P.fwd.copy(farmFacing(.79,-1.6,.68,-.63))
      CAMH.fwd.copy(P.fwd)
    }
    if(at==='store'){
      const {n,fwd}=SLOTS.store
      const side=fwd.clone().applyAxisAngle(n,.28)
      P.n.copy(n).addScaledVector(side,1.06/R).normalize()
      P.fwd.copy(n).addScaledVector(P.n,-n.dot(P.n)).normalize()
      CAMH.fwd.copy(P.fwd)
    }
    if (at === 'market-gate') {
      P.n.copy(squareSpot(1.15, SLOTS.gate.b))
      P.fwd.copy(SQ).addScaledVector(P.n, -SQ.dot(P.n)).normalize()
      CAMH.fwd.copy(P.fwd)
    }
    if (at === 'bench2' && BREAK_SEAT) { // debug spot: a little way in front of the square's second bench, facing it (the postman's break)
      const fr = BENCH2_FRONT.clone().sub(BREAK_SEAT).applyAxisAngle(BREAK_SEAT, +(q.get('benchA') || 0)), n = BREAK_SEAT.clone().addScaledVector(fr, +(q.get('benchD') || 1.4)).normalize(), f = BREAK_SEAT.clone().sub(n)
      P.n.copy(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize()); CAMH.fwd.copy(P.fwd) }
    if (at === 'village' || at === 'talk') { // debug spots for the villager round
      const n = at === 'village' ? around(SQ, 0.62 / R, 2.75) : CHAT_B.clone().lerp(CHAT_A, 0.85).normalize(), look = at === 'village' ? SQ : CHAT_B
      P.n.copy(n); const f = look.clone().sub(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize()) }
    if (at === 'cook') { // debug spot: in the square in front of Daikichi's stall, facing it (cookD = distance, cookA = angle round)
      const n = COOK.n.clone().addScaledVector(COOK.fwd.clone().applyAxisAngle(COOK.n, +(q.get('cookA') || 0)), +(q.get('cookD') || 0.55) / R).normalize(), f = COOK.n.clone().sub(n)
      P.n.copy(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize())
      const decor = [...Object.values(SPOTS).filter(v => v && v.isVector3), ...Array.from({ length: 11 }, (_, k) => SPOTS.laundryA.clone().lerp(SPOTS.laundryB, k / 10).normalize()), ...BAKERY_TABLES.map(t => t.n), OVEN, STALL] // the decor spots, the laundry line, Kiko's tables and work spots
      const clear = (x) => ({ blocked: spotBlocked(x), collider: Math.min(...OLD_COLLIDERS.map(c => (x.angleTo(c.n) - c.r) * R)), house: Math.min(...HOUSES.map(h => h.angleTo(x))) * R, path: distToCurve(x, pathDir, 140) * R, decor: Math.min(...decor.map(v => v.angleTo(x))) * R })
      window.__cookSpots = () => Object.fromEntries(['n', 'stove', 'tout', 'strollA', 'strollB'].map(k => [k, Object.fromEntries(Object.entries(clear(COOK[k])).map(([a, v]) => [a, typeof v === 'number' ? +v.toFixed(2) : v]))]))
      window.__cookFind = (d0 = 0.35, d1 = 0.85) => { const out = [] // clear cook spots round the square: him, his stove ahead of him (toward the square) and room out front
        for (let d = d0; d <= d1 + 1e-6; d += 0.05) for (let b = 0; b < 6.28; b += 0.15) { const n = sqSpot(d, b), f = SQ.clone().sub(n); f.addScaledVector(n, -f.dot(n)).normalize()
          const sv = n.clone().addScaledVector(f, 0.205 / R).normalize(), c1 = clear(n), c2 = clear(sv)
          if (!c1.blocked && !c2.blocked && c1.collider > 0.3 && c2.collider > 0.3 && c1.house > 0.6 && c1.path > 0.25 && c2.path > 0.25 && c1.decor > 0.35 && c2.decor > 0.35) out.push([+d.toFixed(2), +b.toFixed(2), +Math.min(c1.collider, c2.collider).toFixed(2), +c1.path.toFixed(2), +Math.min(c1.decor, c2.decor).toFixed(2)]) }
        return out }
      window.__cookDbg = () => { const c = NPCS.find(c => c.w.cfg.name === 'cook'), L = c?.st.life; return c && { stage: c.stage, act: c.st.act, tool: c.st.tool, move: +c.st.move.toFixed(2), fid: L?.fid, station: L?.station, h: c.obj && +new THREE.Box3().setFromObject(c.obj).getSize(new THREE.Vector3()).length().toFixed(3) } } }
    if (at === 'bakery') { // debug spot: in the square, facing the baker's two tables
      const look = OVEN.clone().add(STALL).normalize(), n = tableSpot(look, SQ, +(q.get('bd') || 0.5)).n.applyAxisAngle(look, +(q.get('ba') || 0)).normalize()
      P.n.copy(n); const f = look.clone().sub(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize()) }
    if (at === 'pier') { // debug spot: near the fisherman's spot on the pier (pierA 0 = out over the water, looking back at him; pierD = distance)
      const fm = NEW_WALKERS.find(w => w.cfg.name === 'fisherman'), pl = fm && [fm.plan.day].flat()[0]
      if (pl) { const sea = pl.at.clone().sub(pl.n), side = sea.addScaledVector(pl.n, -sea.dot(pl.n)).normalize().applyAxisAngle(pl.n, +(q.get('pierA') || 0)), n = pl.n.clone().addScaledVector(side, +(q.get('pierD') || 0.6) / R).normalize()
        P.n.copy(n); const f = pl.n.clone().sub(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize()) } }
    if (at === 'momo') { // debug spot: beside Momo (the toddler) wherever he is (momoD = distance), facing him; with ?momoTrip he is in the square
      const go = () => { const o = NPCS.find(c => c.w.cfg.name === 'toddler' && c.n); if (!o) return setTimeout(go, 300)
        const side = new THREE.Vector3(0, 1, 0).cross(o.n).normalize(); let n = null
        for (let k = 0; k < 12 && !n; k++) { const c = o.n.clone().addScaledVector(side.clone().applyAxisAngle(o.n, k * Math.PI / 6), +(q.get('momoD') || 0.6) / R).normalize(); if (!OLD_COLLIDERS.some(cc => c.angleTo(cc.n) < cc.r + 0.06)) n = c }
        n = n || o.n.clone().addScaledVector(side, +(q.get('momoD') || 0.6) / R).normalize(); P.n.copy(n); const f = o.n.clone().sub(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize()) }
      go(); window.__toMomo = go }
    if (at === 'yard') { // debug spot by the paddy hut: stand at hutPoint(yardX, yardZ) looking at hutPoint(lookX, lookZ)
      const n = hutPoint(+(q.get('yardX') ?? 0), +(q.get('yardZ') ?? 1.2)), f = hutPoint(+(q.get('lookX') ?? 0), +(q.get('lookZ') ?? 0)).sub(n)
      P.n.copy(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize()); CAMH.fwd.copy(P.fwd) }
    if (at === 'npc') { // debug spot: beside any villager by key (&npc=farmer, &npc=farm%20wife; npcD = distance, npcA = angle round them); window.__toNpc() follows them again
      const go = (a = +(q.get('npcA') || 0), d = +(q.get('npcD') || 0.6), key = q.get('npc')) => { const o = NPCS.find(c => c.key === key && c.n); if (!o) return setTimeout(() => go(a, d, key), 300)
        const side = new THREE.Vector3(0, 1, 0).cross(o.n).normalize().applyAxisAngle(o.n, a)
        const n = o.n.clone().addScaledVector(side, d / R).normalize(); P.n.copy(n); const f = o.n.clone().sub(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize()) }
      go(); window.__toNpc = go }
    if (at === 'hana') { // debug spot: beside Hana, the basket girl, wherever she is walking (hanaD = distance), facing her
      const go = () => { const o = NPCS.find(c => c.w.cfg.name === 'basket girl' && c.n); if (!o) return setTimeout(go, 300)
        const side = new THREE.Vector3(0, 1, 0).cross(o.n); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize()
        let n = null; for (let k = 0; k < 12 && !n; k++) { const c = o.n.clone().addScaledVector(side.clone().applyAxisAngle(o.n, k * Math.PI / 6), +(q.get('hanaD') || 0.5) / R).normalize(); if (!OLD_COLLIDERS.some(cc => c.angleTo(cc.n) < cc.r + 0.06)) n = c } // a clear spot round her (not on a roof)
        n = n || o.n.clone().addScaledVector(side, +(q.get('hanaD') || 0.5) / R).normalize(); P.n.copy(n); const f = o.n.clone().sub(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize()) }
      go(); window.__toHana = go; window.__clearance = (n) => +(Math.min(...OLD_COLLIDERS.map(c => (n.angleTo(c.n) - c.r) * R)) ).toFixed(2); window.__hanaSpots = () => { const hw = NEW_WALKERS.find(w => w.cfg.name === 'basket girl'), seen = new Map(); for (const [per, pe] of Object.entries(hw.plan)) for (const x of [pe].flat()) seen.set(x.n.toArray().map(v => v.toFixed(4)).join(), { per, blocked: spotBlocked(x.n), house: +(Math.min(...HOUSES.map(h => h.angleTo(x.n))) * R).toFixed(2), collider: +(Math.min(...OLD_COLLIDERS.map(c => (x.n.angleTo(c.n) - c.r) * R))).toFixed(2), path: +(distToCurve(x.n, pathDir, 140) * R).toFixed(2) }); return [...seen.values()] }; window.__npcDbg = () => NPCS.map(c => [c.w.cfg.name, !!c.n, c.ready, c.stage, c.st.life?.fid || null, +(c.st.life?.sit || 0).toFixed(2)]); window.__hanaDbg = () => { const c = NPCS.find(c => c.w.cfg.name === 'basket girl'), L = c?.st.life; return c && { act: c.st.act, actW: +c.st.actW.toFixed(2), move: +c.st.move.toFixed(2), life: !!L, idle: L && +L.idle.toFixed(1), fid: L?.fid, fidN: L && +L.fidN.toFixed(1), rest: L?.P?.restActs, sit: L && +L.sit.toFixed(2), visible: c.obj?.visible } } /* which villagers have loaded (they bake one at a time) */ } // she keeps walking her path: call again to catch up
}
