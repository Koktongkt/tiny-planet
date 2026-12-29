// Stage C fishing (pure; unit-tested): species table, catch rolls and the catch log. The fishing itself is systems/handline.js.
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
export const habitatOf = zone => habitats.includes(zone) ? zone : zone === 'coast' ? 'harbour' : 'lake'
const fits = (v, x) => v === 'any' || v.includes(x)
// ctx: { season, period, kind: 'clear'|'rain', lucky? }. Returns the weighted candidate list (for tests / journal hints)
export function candidates(habitat, ctx) {
  const out = [], wet = ctx.kind === 'rain'
  for (const id of FISH_IDS) { const f = FISH[id]; if (!f.spots.includes(habitat) || (!fits(f.season, ctx.season) && !(ctx.summerArchive && ctx.season==='summer')) || !fits(f.time, ctx.period)) continue
    const rainNight = ctx.period === 'night' && ctx.afterRain
    if ((f.weather === 'rain' && !wet && !rainNight) || (f.weather === 'clear' && wet)) continue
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
// A bigger fish that comes for a small one on the line, or null. Common at sea, a surprise elsewhere. Never a legend,
// and never for one: a legend on the line is hers to land. rng as above.
export const CHASERS={sea:.55,harbour:.35,rocks:.3,falls:.2,lake:.15,river:.12}
export function rollChaser(habitat,small,ctx,rng=Math.random,always=false){
  if(FISH[small.fishId]?.rarity==='legend'||!always&&rng()>=(CHASERS[habitat]||0))return null
  const least=Math.max(24,small.size*1.5),c=candidates(habitat,ctx).filter(([id])=>RARE[FISH[id].rarity]<3&&FISH[id].size[1]>=least)
  if(!c.length)return null
  let r=rng()*c.reduce((n,[,w])=>n+w,0),id=c.at(-1)[0];for(const [k,w] of c)if((r-=w)<0){id=k;break}
  const [a,b]=FISH[id].size,from=Math.max(a,least)
  return {fishId:id,size:Math.round((from+(b-from)*(rng()+rng())/2)*10)/10}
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

// A landed fish is kept by default, including on page exit. Only the current
// card may return its own portion or move it to a museum case, exactly once.
export function landingChoice(s,fishId){
  const stock=s.inv[fishId],serial=s.fish[fishId]?.count
  let done=false
  return (action,donate)=>{
    if(done||!serial||!stock||s.fish[fishId]?.count!==serial||s.inv[fishId]!==stock)return false
    if(action==='release'){if(!--s.inv[fishId])delete s.inv[fishId]}
    else if(action==='donate'){if(!donate?.(fishId))return false}
    else if(action!=='keep')return false
    return done=true
  }
}
