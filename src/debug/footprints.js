import {fieldRoute} from '../npc/fieldRoute.js'
import {sisterRounds} from '../npc/forestDays.js'
// ?footprints audits (loaded only with ?footprints; App.jsx records the footsteps). Rules: docs/blocking-framework.md.
//   __footprintAudit()  the recorded footsteps against the blocker list: hits (steps inside a blocker), pushes (steps
//                       the push-out had to correct: a routine walking through something), uses (usable blockers)
//   __planAudit()       the routines on paper: spots, routed walks, pace lines, the path loop, pets' spots
//   __footprints()      the raw traces, per villager
import {anglerRoute,onLakePier,harbourKeys,harbourRoute,harbourStop} from '../npc/harbourLife.js'
import {periodAt} from '../talk/state.js'
import {crossesMarketFence} from '../world/square.js'
import {entersWater} from '../world/playerWater.js'
import {navRoute} from '../world/blockers.js'
import {stops as lakeStops,sisterSpot} from '../npc/lakeVisits.js'
import {dockCompanion} from '../world/lakeRide.js'
import {parties} from '../npc/diary.js'
import {outings,settle,WALK} from '../meadow/meadowCompany.js'
import {crossesYardFence} from '../home/fenceWorld.js'
import {meadowRoute,soaked} from '../meadow/visitRoute.js'
import {millYard} from '../world/meadowLayout.js'
import {OLD_WORLD} from '../world/flag.js'
import * as THREE from 'three'
import { R, pathDir } from '../world.js'
import { BLOCKERS, AUDIT_SPOTS, usedBy, insideBlocker, legBlocked, depth as blockerDepth } from '../world/blockers.js'

export function installFootprintAudit({ FOOT, PUSHES, PACE_TRIMS, NEW_WALKERS, routeVillager, farmTrip, teaSeats }) {
  window.__footprintAudit = ({ grow = 0 } = {}) => {
  const rows = new Map(), uses = new Map(), tag = b => ({ id: b.id, what: b.what, n: b.n.toArray().map(v => +v.toFixed(5)), r: b.r && +(b.r * R).toFixed(3), hw: b.hw, hd: b.hd })
  for (const [key, f] of FOOT) for (const p of f) for (const b of BLOCKERS) {
    if (b.who && !b.who.includes('villager')) continue
    const d = blockerDepth(b, p.n, grow); if (d <= 0) continue
    const used = p.skip.has(b.id), map = used ? uses : rows, id = key + '|' + b.id, r = map.get(id)
    if (!r) map.set(id, { villager: key, blocker: b.id, depth: +d.toFixed(3), steps: 1, act: p.act, stage: p.stage, mode: p.mode, per: p.per, at: p.n.toArray().map(v => +v.toFixed(4)), b: tag(b) })
    else { r.steps++; if (d > r.depth) Object.assign(r, { depth: +d.toFixed(3), act: p.act, stage: p.stage, per: p.per, at: p.n.toArray().map(v => +v.toFixed(4)) }) }
  }
  const sort = m => [...m.values()].sort((a, b) => b.depth - a.depth)
  return { villagers: FOOT.size, points: [...FOOT.values()].reduce((s, f) => s + f.length, 0), hits: sort(rows), pushes: sort(PUSHES), uses: sort(uses) }
}
  // The routines on paper (fast, no waiting): every spot of every villager's plans, every walk between consecutive spots
  // (as routed), every pace line and the path loop, checked against the blocker list. tests/smoke/footprints.spec.js.
  window.__planAudit = () => {
  const who = 'villager', id = n => n.toArray().map(v => +v.toFixed(4)), out = { badSpots: [], badLegs: [], pathHits: [], paceTrims: PACE_TRIMS, uses: [] }
  const tag = b => b.id + (b.what ? ` (${b.what})` : '')
  for (const w of NEW_WALKERS) {
    const key = w.key || w.cfg.name, rounds = []
    if (w.forestRound) rounds.push(["forest",w.forestRound])
    if(!OLD_WORLD && harbourKeys.has(key)){
      // Check each distinct journey once against the actual registered world.
      const seen=new Set()
      for(let day=0;day<6;day++){
        let prev
        for(let i=0;i<=320;i++){
          const a=4+i*Math.PI/160,per=periodAt(a)
          const duty=per==='morning'&&key==='fishwife'?w.plan.day:w.plan[per]
          const st=harbourStop(key,per,day,a,0)??[duty].flat()[0]
          if(prev && prev.n!==st.n){
            const leg=id(prev.n)+'/'+id(st.n)
            if(!seen.has(leg)){
              seen.add(leg)
              const skip=new Set([...usedBy(prev.n,{who}),...usedBy(st.n,{who})])
              let n=prev.n
              for(const end of (w.dock?anglerRoute:harbourRoute)(n,st.n,(x,y)=>navRoute(x,y,{who,skip}))){
                const hit=legBlocked(n,end,{who,skip})
                const blocker=hit?tag(hit):crossesMarketFence(n,end)?'market fence':!(w.dock && onLakePier(n) && onLakePier(end)) && entersWater(n,end)?'water':null
                if(blocker){
                  out.badLegs.push({villager:key,round:'harbour',from:prev.stage,to:st.stage,blocker,at:id(n),end:id(end)})
                  break
                }
                n=end
              }
            }
          }
          prev=st
        }
      }
    }
    if(!OLD_WORLD && key==='scholar'){
      const shifts=Object.values(w.plan).flat()
      for(const start of shifts)for(const stop of shifts){
        if(start===stop)continue
        let n=start.n
        for(const next of fieldRoute(n,stop.n,routeVillager)){
          const hit=legBlocked(n,next,{who})
          if(hit||entersWater(n,next)){
            out.badLegs.push({villager:key,round:'field',from:start.stage,to:stop.stage,blocker:hit?tag(hit):'water',at:id(n)})
            break
          }
          n=next
        }
      }
    }
    if (w.plan) for (const [per, pe] of Object.entries(w.plan)) rounds.push([per, [pe].flat()])
    if (w.mill) rounds.push(['mill delivery',[w.plan.day.at(-1),w.mill.clock.trip[1+w.mill.i],w.plan.day[0]]])
    if(!OLD_WORLD && lakeStops[key]){
      const normal=w.plan ? [w.plan.day].flat()[0] : {n:pathDir(w.t0).normalize()}
      rounds.push(['lakeside',[normal,lakeStops[key]]])
    }
    if(!OLD_WORLD && w.follow==='toddler')rounds.push(['sister',[{n:w.n},{n:sisterSpot},...(w.range===0?sisterRounds:[])]])
    if (w.marketVisit) rounds.push(['marketVisit', w.marketVisit])
    if (w.repairRound) rounds.push(['repairRound', w.repairRound])
    if (w.farmDay) for (let d = 0; d < 4; d++) for (const per of ['morning', 'day', 'evening', 'night']) rounds.push([`farm day ${d} ${per}`, [w.farmDay(d, per)].flat()])
    for (const [round, stops] of rounds) {
      const list = stops.filter(Boolean).flatMap(st => st.teaSeat ? teaSeats.map(t => ({ ...st, n: t.n })) : [st])
      list.forEach((st, k) => {
        const used = usedBy(st.n, { who }); for (const b of used) out.uses.push({ villager: key, round, act: st.act, blocker: tag(b) })
        const b = insideBlocker(st.n, { who, skip: used }); if (b) out.badSpots.push({ villager: key, round, act: st.act, stage: st.stage, blocker: tag(b), depth: +blockerDepth(b, st.n).toFixed(3), at: id(st.n) })
        const nx = list[(k + 1) % list.length]; if (!nx || nx === st || list.length < 2) return
        const skip = new Set([...used, ...usedBy(nx.n, { who })]), pts = [st.n, ...(st.entry ? [st.entry] : []), ...(w.mill || w.route ? (w.mill?.route || w.route)(st.n,nx.n,(from,to)=>routeVillager(from,to,skip)) : routeVillager(st.entry ?? st.n, nx.entry ?? nx.n, skip)), ...(nx.entry ? [nx.n] : [])]
        for (let j = 1; j < pts.length; j++) { const hit = legBlocked(pts[j - 1], pts[j], { who, skip }); if (hit) { out.badLegs.push({ villager: key, round, from: st.act, to: nx.act, blocker: tag(hit), at: id(pts[j - 1]) }); break } }
      })
    }
  }
  // The booked meadow visits: there and back from every stop of the visitors' days, on foot, in the time the booking allows.
  if(!OLD_WORLD)for(const {who:people,visits} of parties)for(const [name,minutes] of visits)for(const sheep of [millYard(-1.34,-.52).n,millYard(-2.7,1.47).n]){
    const marks=settle(outings[name](sheep))
    for(const key of people){
      const w=NEW_WALKERS.find(o=>(o.key||o.cfg.name)===key),mark=marks[key].n
      const own=w.farmDay?[0,1,2,3].flatMap(d=>w.farmDay(d,'day')):['morning','day','evening'].flatMap(per=>w.plan?.[per]||[])
      if(w.n)own.push({n:w.n})
      for(const st of new Set(own.filter(s=>s.n&&!s.teaSeat)))for(const back of [false,true]){
        const [from,to]=back?[mark,st.n]:[st.n,mark],skip=new Set([...usedBy(from,{who}),...usedBy(to,{who})])
        let n=from,far=0,blocker=null
        for(const next of meadowRoute(from,to,w.farm||w.familyChild?(a,b)=>farmTrip(a,b,st.entry?st:null):routeVillager)){
          const hit=legBlocked(n,next,{who,skip})
          blocker??=hit?tag(hit):crossesMarketFence(n,next)?'market fence':crossesYardFence(n,next)?'the player\'s yard':soaked(n,next)?'water':null
          far+=n.distanceTo(next)*R;n=next
        }
        const longest=(out.meadowMinutes??={});longest[name]=Math.max(longest[name]||0,Math.ceil(far/WALK/2.5))
        if(far/WALK/2.5>minutes)blocker??=`${(far/WALK/2.5).toFixed(0)} minutes on foot, ${minutes} booked`
        if(blocker)out.badLegs.push({villager:key,round:'meadow '+name+(back?' back':''),from:st.stage||st.act,blocker,at:id(from)})
      }
    }
  }
  if(!OLD_WORLD){
    const b=insideBlocker(dockCompanion.n,{who:'pet'})
    if(b)out.badSpots.push({villager:'Pip',round:'dock',blocker:tag(b)})
  }
  for (const { who: w2, name, spots } of AUDIT_SPOTS) spots.forEach((n, k) => { const b = insideBlocker(n, { who: w2, skip: usedBy(n, { who: w2 }) }); if (b) out.badSpots.push({ villager: name, round: `spot ${k}`, blocker: tag(b), depth: +blockerDepth(b, n).toFixed(3), at: id(n) }) })
  const LOOP = Array.from({ length: 2880 }, (_, k) => pathDir(k / 2880 * Math.PI * 2).normalize())
  for (const w of NEW_WALKERS.filter(w => w.mode === 'path')) for (let k = 0; k < LOOP.length; k++) {
    const n = LOOP[k], f = LOOP[(k + 1) % LOOP.length].clone().sub(n).normalize(), p = n.clone().addScaledVector(new THREE.Vector3().crossVectors(n, f), w.off / R).normalize()
    const b = insideBlocker(p, { who }); if (b && !out.pathHits.some(h => h.villager === (w.key || w.cfg.name) && h.blocker === tag(b))) out.pathHits.push({ villager: w.key || w.cfg.name, blocker: tag(b), at: id(p) })
  }
  return out
}
  window.__footprints = () => Object.fromEntries([...FOOT].map(([k, f]) => [k, f.map(p => p.n.toArray().map(v => +v.toFixed(4)))]))
}
