// Talk + villager-life shared state (no React). Walkers register here; the Talk component picks who is near her.
export const NPCS = [] ; if (typeof window !== 'undefined') window.__npcs = NPCS // { key, w, obj (THREE.Group in planet space), st }
// a villager wins the prompt (and E) unless a game target is close and she is not (same rule as the E handler)
export const talkWins = (near) => !!TALK.near && !TALK.open && !(near && (near.seatPriority || TALK.nearD > 0.4))
export const TALK = { locals: [], near: null, beside: null, open: null, page: 0, lines: null, onOpen: null, recent: [], lastInside: false }
// simple weather: one kind per in-game day (deterministic), only light touches (dialogue + cloud tint); there was none before
const KINDS = ['clear', 'breezy', 'clear', 'cloudy', 'breezy', 'drizzle', 'clear']
export const dailySkyKind = day => KINDS[((day * 5 + 3) % KINDS.length + KINDS.length) % KINDS.length]
export const WEATHER = { kind: 'clear', day: -1 }
// Stage C: WEATHER.rain(day) (lazy systems/weather.js isRainDay) makes seeded rain days say 'rain'
export function weatherFor(day) { if (day !== WEATHER.day || WEATHER.r !== !!WEATHER.rain) { WEATHER.day = day; WEATHER.r = !!WEATHER.rain; WEATHER.kind = WEATHER.rain && WEATHER.rain(day) ? 'rain' : dailySkyKind(day) } return WEATHER.kind }
// recent activity: newest first, capped
export function noteActivity(kind, what) { TALK.recent.unshift({ kind, what, t: performance.now() }); TALK.recent.length = Math.min(TALK.recent.length, 6) }
export const recentActivity = () => TALK.recent.find(a => performance.now() - a.t < 180000) || null
// time of day from the planet clock phase (rot.a): 0 = noon, pi/2 = sunset, pi = midnight, 3pi/2 = sunrise
export function periodAt(a) { const p = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); if (p < 0.45 || p > 5.6) return 'day'; if (p < 1.95) return p < 1.25 ? 'day' : 'evening'; if (p < 4.3) return 'night'; return 'morning' }
if (typeof window !== 'undefined') window.__talk = TALK

// Area residents have shorter lifetimes than the boot-time walker roster.
export function talkActor(key){
  return TALK.keeper?.key===key?TALK.keeper:TALK.locals.find(o=>o.key===key) || NPCS.find(o=>o.key===key)
}
TALK.find=talkActor
export function registerLocal(npc){
  TALK.locals.push(npc)
  return ()=>{
    const i=TALK.locals.indexOf(npc)
    if(i<0)return
    TALK.locals.splice(i,1)
    npc.ready=false
    if(TALK.beside===npc)TALK.beside=null
    if(TALK.near===npc){TALK.near=null;TALK.nearD=Infinity}
    if(TALK.open===npc)TALK.dismiss?.()
  }
}
