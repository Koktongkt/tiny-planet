// Stage C fishing (pure; unit-tested): species table, catch rolls, the calmer reel minigame and the catch log.
// One named inventory item per catch. Lifetime records survive use, gifting and donation.
// Codor balances w (weights), sizes and filters here.
// The species table is Studio's draft (game/fishTable.js: spots, season, time, weather, rarity); Codor balances it here:
// BAL overrides per species and the rarity weights W. Balance rules (unit-tested): every habitat always has a common
// fish at every time of day in every season and weather, so a cast never comes up empty.
import { FISH as DRAFT, RARE_FISH_ITEMS } from '../game/fishTable.js'
export const W = { common: 10, uncommon: 4, rare: 1.2, legend: 0.3 }
const BAL = {
  mackerel: { time: 'any' }, // harbour had nothing at night
  loach: { weather: 'any' }, // the river's all-weather common (was rain-only)
  catfish: { weather: 'any', w: 3 }, // evenings + nights; rain still doubles it below via RAIN_BONUS
  lake_lord: { w: 0.3 },
}
const RAIN_LOVERS = ['catfish', 'loach', 'lake_lord']
export const FISH = Object.fromEntries(DRAFT.map(f => { const b = BAL[f.id] || {}; return [f.id, { rarity: f.rarity, size: f.size, spots: f.spots, habitat: f.spots[0], season: f.season, time: f.time, weather: f.weather, ...b, w: b.w ?? W[f.rarity] }] }))
export const FISH_IDS = Object.keys(FISH)
export const RARE_ITEMS = RARE_FISH_ITEMS
export const RARE = { common: 0, uncommon: 1, rare: 2, legend: 3 }
export const habitats = [...new Set(DRAFT.flatMap(f=>f.spots))]
export const habitatOf = zone => habitats.includes(zone) ? zone : 'lake'
const fits = (v, x) => v === 'any' || v.includes(x)
// ctx: { season, period, kind: 'clear'|'rain', lucky? }. Returns the weighted candidate list (for tests / journal hints)
export function candidates(habitat, ctx) {
  const out = [], wet = ctx.kind === 'rain'
  for (const id of FISH_IDS) { const f = FISH[id]; if (!f.spots.includes(habitat) || (!fits(f.season, ctx.season) && !(ctx.summerArchive && ctx.season==='summer')) || !fits(f.time, ctx.period)) continue
    if ((f.weather === 'rain' && !wet) || (f.weather === 'clear' && wet)) continue
    let w = f.w; if (wet && (f.weather === 'rain' || RAIN_LOVERS.includes(id))) w *= 2; if (ctx.lucky && RARE[f.rarity] >= 2) w *= 1.5
    out.push([id, w]) }
  return out
}
// rng: () => [0,1). -> { fishId, size } (size in cm, 1 decimal, triangular toward the middle)
export function rollFish(habitat, ctx, rng = Math.random) {
  const c = candidates(habitat, ctx); if (!c.length) return { fishId: habitat === 'harbour' ? 'mackerel' : 'minnow', size: 10 }
  let tot = 0; for (const [, w] of c) tot += w
  let r = rng() * tot, id = c[c.length - 1][0]; for (const [k, w] of c) { if ((r -= w) < 0) { id = k; break } }
  const [a, b] = FISH[id].size, t = (rng() + rng()) / 2
  return { fishId: id, size: Math.round((a + (b - a) * t) * 10) / 10 }
}
// Credit the named portion once. The journal counts all past catches independently.
export function keepCatch(s,{fishId,size},credit){
  if(!Object.hasOwn(FISH,fishId)||!Number.isFinite(size)||size<=0)return null
  const record=recordCatch(s.fish,fishId,size,s.day)
  credit(fishId,1,true)
  return record
}
// catch log: log = G.s.fish. -> { isNew, isRecord }
export function recordCatch(log, fishId, size, day) {
  const e = log[fishId], isNew = !e
  if (isNew) { log[fishId] = { count: 1, best: size, firstDay: day }; return { isNew, isRecord: true } }
  e.count++; const isRecord = size > e.best; if (isRecord) e.best = size
  return { isNew, isRecord }
}

// One clock for the rod, the float and the input window. A short tap is latched
// by the controls even if pointerup lands before the next animation frame.
export const REEL = {castS:1.9, biteS:2.4, slipS:6, landingS:1.16}
export const fishSpeed = rarity => [.25,.35,.47,.6][RARE[rarity] ?? 0]
export function newReel(fishId,seed=1,size=FISH[fishId].size[0]){
  return {state:'cast',t:0,fishId,size,speed:fishSpeed(FISH[fishId].rarity),
    wait:1.65+(seed%1000)*.0024,side:seed%2?1:-1,fx:.5,bv:0,holding:false,
    tension:0,prog:0,idle:0,nibble:0,pressed:false,down:false,quiet:false}
}
export function reelDt(state,elapsed){
  return Math.max(0,Math.min(state==='reel'?.05:state==='cast'||state==='wait'?2:.1,elapsed))
}
function enter(s,state){s.state=state;s.t=0;return s}
export function fishStep(s,dt,holding){
  const tap=s.pressed || holding&&!s.down
  s.pressed=false
  s.down=holding
  s.t+=dt
  if(s.state==='cast')return s.t>=REEL.castS?enter(s,'wait'):s
  if(s.state==='wait'){
    // Two shallow nudges, then a sustained dip.
    const left=s.wait-s.t
    s.nibble=Math.max(0,1-Math.abs(left-1.02)*6,1-Math.abs(left-.45)*7)
    return left<=0?enter(s,'bite'):s
  }
  if(s.state==='bite'){
    if(tap||s.quiet&&s.t>=.52){s.tension=.28;return enter(s,'reel')}
    return s.t>=REEL.biteS*(s.gentle?1.65:1)?enter(s,'slipped'):s
  }
  if(s.state!=='reel')return s
  const pull=.5+.5*Math.sin(s.t*(2+s.speed)+.3)
  s.fx=.5+s.side*.38*Math.sin(s.t*(2+s.speed))*(1-s.prog*.75)
  s.holding=holding
  s.bv=holding?.45:0
  s.idle=holding?0:s.idle+dt
  const load=holding?.13+s.speed*pull*1.12:-.94
  s.tension=Math.max(.04,Math.min(s.quiet?.63:1,s.tension+dt*load))
  if(s.tension>=1 || s.idle>=REEL.slipS*(s.gentle?1.5:1))return enter(s,'slipped')
  if(holding)s.prog=Math.min(1,s.prog+dt/(2.05+2.9*s.speed))
  return s.prog>=1?enter(s,'caught'):s
}

// A landed fish is kept by default, including on page exit. Only the current
// card may return its own portion or move it to a museum case, exactly once.
export function landingChoice(s,fishId){
  const stock=s.inv[fishId],serial=s.fish[fishId]?.count
  let done=false
  return (action,donate,beforeRelease)=>{
    if(done||!serial||!stock||s.fish[fishId]?.count!==serial||s.inv[fishId]!==stock)return false
    done=true
    if(action==='donate'){
      if(!donate?.(fishId)){done=false;return false}
    }else if(action==='release'){
      if(beforeRelease&&!beforeRelease()){done=false;return false}
      if(!--s.inv[fishId])delete s.inv[fishId]
    }else if(action!=='keep'){done=false;return false}
    return true
  }
}
