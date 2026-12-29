// The village record: what every villager plans to do on each of 840 days, in each kind of weather, worked out from the
// game's own routine modules. Guide: docs/characters/village-record.md
import { createHash } from 'node:crypto'

const TAU = Math.PI * 2
export const DAYS = 840 // every fixed pattern in today's calendars lines up again after this many days
// A drizzle day keeps people off the paths though no rain falls, so it is not the same as either of the others.
// Showers are the dry hours of a rainy day: the harbour works on while everyone else stays in, as on a drizzle day.
export const WEATHER = { dry: { rain: 0, kind: 'clear' }, drizzle: { rain: 0, kind: 'drizzle' }, showers: { rain: 0, kind: 'rain' }, rain: { rain: 1, kind: 'rain' } }
const STEP = 4 // game minutes between looks. A change in between is then found to the minute.
const FULL_PAGES = 84 // days written out for someone whose days never repeat. The rest keep only a fingerprint.

const hash = text => createHash('sha1').update(text).digest('hex').slice(0, 7)
export const clockTime = m => { const t = (360 + m) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
// Game day `day` begins at 06:00. The planet's clock m minutes later, a moment past the minute: some windows open on the
// minute itself, and rounding must not decide which side of it a day falls.
const phaseAt = (day, m) => day * TAU - Math.PI / 2 + (m + .02) / 1440 * TAU
const place = n => [n.x, n.y, n.z].map(v => (Math.round(v * 1e4) / 1e4 + 0).toFixed(4)).join(' ')

const PLAIN = new Set(['n', 'at', 'act', 'stage', 'dur', 'face', 'id'])
/** one stop in words: what they do, where they stand, which way they look, for how long, and anything special about it */
export function describe(s) {
  const what = s.stage && s.act && s.stage !== s.act ? `${s.stage} (${s.act})` : s.stage || s.act || s.id
  const out = [what, 'at ' + place(s.n)]
  if (s.at || s.face) out.push((s.at ? 'facing ' : 'turned ') + place(s.at || s.face))
  if (s.dur || s.duration) out.push(`for ${s.dur || s.duration}`)
  for (const k of Object.keys(s).sort()) {
    const v = s[k]
    if (PLAIN.has(k) || k === 'duration' || v == null || v === false || typeof v === 'function') continue
    if (v.isVector3) out.push(`${k} ${place(v)}`)
    else if (typeof v !== 'object') out.push(v === true ? k : `${k} ${v}`)
    else if (k === 'work') out.push('work ' + Object.values(v).join('-'))
    else if (k === 'parent') out.push('with ' + v.key)
  }
  return out.join(', ')
}

/** collects the lists of stops one villager uses, each under a short name that changes when any stop in it does */
function book() {
  const names = new WeakMap(), routines = {}
  return {
    routines,
    name(source, stops) {
      if (typeof stops === 'string') return `${source}:${stops}`
      const had = names.get(stops); if (had?.[source]) return had[source]
      const lines = [stops].flat().map(describe), what = lines.length === 1 ? ':' + lines[0].split(/,| \(/)[0] : ''
      const id = `${source}${what}-${hash(lines.join('\n'))}`
      routines[id] = lines
      names.set(stops, { ...had, [source]: id })
      return id
    },
  }
}

/** One day as [minute, plan] pairs. `look(m)` gives the plan as a list of parts; parts are compared by identity first. */
function dayPage(look, name) {
  const page = []; let was = null, last = null
  const same = parts => was && parts.length === was.length && parts.every((p, i) => p === was[i])
  const note = (m, parts) => { if (same(parts)) return; was = parts.slice(); const id = name(parts); if (id !== last) page.push([m, last = id]) }
  let before = null
  for (let m = 0; m < 1440; m += STEP) {
    const parts = look(m).slice()
    if (before && !same(parts)) for (let k = m - STEP + 1; k < m; k++) note(k, look(k))
    note(m, parts); before = parts
  }
  return page
}
const spell = page => page.map(([m, id]) => `${clockTime(m)} ${id}`).join(' | ')

// ---------- the 26 who share one walker (App.jsx) ----------
// `look` gives parts as source, stops, source, stops... A part that is only sometimes there is left out.
function walkerDay(game, w, day, sky, wet) {
  const { choice, harbour, lake, rail, field, lookout, clock, rice, beeGuests } = game, { key } = w
  const coastal = harbour.harbourKeys.has(key), court = { courtDay: day, courtTime: 0 }
  const guest = beeGuests.guestSlot(day), parts = []
  return m => {
    const a = phaseAt(day, m), per = clock.periodAt(a)
    parts.length = 0
    const forest = choice.forestStop(w, key, day, per, a, wet)
    if (w.mode === 'path') { parts.push('round', 'walks the road'); return parts }
    if (w.follow) { // Natsu keeps an eye on Momo
      parts.push(forest ? 'forest' : 'beside', forest || (per !== 'night' ? w.follow : 'at home'))
      return parts
    }
    if (w.mill) { parts.push('mill', millRound(game, w, day, wet && per !== 'night' ? 'rain' : per)); return parts }
    const visiting = choice.marketDay(w, day, per) && forest?.stage !== 'shelter', repair = choice.repairDay(w, day, per), delivery = choice.deliveryEvening(w, day, per)
    const f = harbour.fraction(a, per), coast = choice.coastDay(per, a, day), farmDay = w.farmDay ? rice.farmClock(a).day : 0
    let dock = coastal ? harbour.harbourStop(key, per, coast, a, choice.harbourRain(sky.rain, sky.kind)) : null
    if (key === 'fisherman' && !wet && choice.seaTripTime(coast, per, f)) dock = harbour.stops.depart
    let plan = choice.itinerary(w, per, farmDay, dock, visiting, repair, delivery, forest)
    const from = p => p === dock ? 'harbour' : p === w.marketVisit ? 'market' : p === w.repairRound ? 'repair' : p === w.eveningDelivery ? 'delivery' : p === w.quietEvening ? 'closing' : p === forest ? 'forest' : w.farmDay ? 'farm' : 'plan'
    const source = from(plan)
    if (key === 'scholar' || key === 'grandpa') {
      const usual = plan; court.courtTime = 0
      plan = lookout.courtStop(key, per, day, usual, court)
      if (plan !== usual) {
        parts.push('lookout', plan); court.courtTime = 30
        const next = lookout.courtStop(key, per, day, usual, court)
        if (next !== plan) parts.push(...next === usual ? [] : ['lookout', next], source, usual) // a short stop, then on with the day
        return parts
      }
    }
    if ((key === 'grandpa' || key === 'toddler') && !visiting && lake.lakeGuest(day, per, wet) === key) parts.push('lake', lake.stops[key])
    if (guest?.[0] === key && per === 'day' && !visiting && !forest && !parts.length && !wet) parts.push('if called over', 'bee garden ' + guest[1])
    if ((key === 'fishwife' || key === 'scholar') && !Array.isArray(plan) && !plan.partner && !plan.exchange && !plan.host) {
      const stop = rail.visitIndex(key, plan.stage, per, coast, f, wet)
      if (stop >= 0) { parts.push('station', rail.railVisit(stop)); return parts }
    }
    if (key === 'scholar' && !Array.isArray(plan)) plan = field.scholarStop(plan, day, visiting)
    parts.push(source, plan)
    if (repair || visiting && (w.farm || w.singleTeaBreak)) { // once round, then the ordinary day
      const rest = choice.itinerary(w, per, farmDay, dock, false, false, delivery, forest)
      parts.push(from(rest), rest)
    }
    return parts
  }
}
const mills = new Map()
function millRound(game, w, day, key) { // the mill keeps its own list; ask a fresh copy of it for today's
  const clock = { trip: w.mill.clock.trip }, i = w.mill.i
  w.mill.stop({ clock, i }, {}, null, key === 'rain' ? 'day' : key, day, 0, false, key === 'rain', false, [])
  const id = `${i} ${clock.key} ${clock.list.length}`
  if (!mills.has(id)) mills.set(id, clock.list.map(([dur, ...stops]) => ({ ...stops[i], dur: dur === Infinity ? 0 : dur })))
  return mills.get(id)
}

// Yui goes wherever her parents' work takes her, so her page lists what each of their stops today would have her do.
function yuiDay(game, farmer, mother, day, wet, seen) {
  const { choice, clock, rice, yui } = game
  return m => {
    const a = phaseAt(day, m), per = clock.periodAt(a), farmDay = rice.farmClock(a).day, trip = choice.marketDay(mother, day, per)
    const list = w => choice.itinerary(w, per, farmDay, null, choice.marketDay(w, day, per), choice.repairDay(w, day, per), false, null)
    const dad = list(farmer), mom = list(mother), id = `${day % 2} ${per === 'evening' && day % 3 === 1}`
    let at = seen.get(mom); if (!at) seen.set(mom, at = new Map())
    let by = at.get(dad); if (!by) at.set(dad, by = {})
    by[per + id] ??= (() => {
      const found = new Map(), person = (key, stop) => ({ key, n: stop.n, farmStop: stop, trip, farmHeading: stop.at.clone().projectOnPlane(stop.n).normalize(), visitHost: stop.host })
      const idle = { n: farmer.homeRow, at: farmer.homeRow, act: 'look' }
      const ask = (one, two) => { for (const time of [0, 24]) { const s = yui.familyStop({}, [person('farmer', one), person('farm wife', two)], per, day, time); found.set(describe({ ...s, stage: s.familyAct || s.stage }), { ...s, stage: s.familyAct || (s.escort ? 'beside her mother' : s.stage) }) } }
      for (const s of [dad].flat()) ask(s, idle)
      for (const s of [mom].flat()) ask(idle, s)
      return [...found.values()]
    })()
    return ['family', by[per + id]]
  }
}

// Sota and Ren deal their own day. Each day is played through from the start, as after a reload, with no time spent walking.
function daybookDay(game, w, day, wet) {
  const { choice, clock, lake, daybook } = game, TICK = 2 // seconds of a day that lasts an hour
  const diary = daybook.daybook(w.key), cue = { day, wet, dt: TICK, held: false, cur: null, her: null, friend: false, lake: null }
  const page = []; let last = null
  for (let s = 0; s < 3600; s += TICK) {
    const m = s / 2.5, a = phaseAt(day, m), per = clock.periodAt(a), forest = choice.forestStop(w, w.key, day, per, a, wet)
    let id
    if (forest) id = 'forest:' + forest.stage
    else {
      cue.a = a; cue.per = per; cue.lake = lake.lakeGuest(day, per, wet) === w.key ? lake.stops[w.key] : null
      cue.cur = (cue.cur || diary.step(cue).n.clone()).copy(diary.step({ ...cue, dt: 0 }).n)
      diary.step(cue); id = diary.activity
    }
    if (id !== last) page.push([Math.round(m), last = id])
  }
  return page
}

// ---------- the three with their own walkers ----------
function masaruDay(game, day, wet) {
  const plan = game.masaru.makeStoreDay(day)
  return m => ['shop', game.masaru.duty(plan, (360 + m) % 1440, wet)]
}
function beeDay(game, kid, day, sky, wet) {
  const { bees, beeVisits, beeSquare, beeFamily, beeGuests } = game, i = Number(kid)
  const together = beeFamily.familySlot(day), guest = beeGuests.guestSlot(day), out = beeVisits.outingDay(day, kid), { chat, stall } = beeSquare.marketRolls(day, kid)
  const host = guest && Number(guest[0] === 'pip' || guest[1] === 'F5') === i && !wet, counter = beeSquare.counters[stall]
  const scene = together && sky.rain <= .12 && !(wet && together[1][0] === 'G') ? together : null
  return m => {
    const per = bees.farmPeriod({ phase: phaseAt(day, m), rain: sky.rain }), list = bees.rounds[per][i], parts = []
    if (scene?.[0] === per) parts.push('together', scene[1])
    if (host && (per === 'day' || per === 'afternoon')) parts.push('guest', `${guest[0]} ${guest[1]}`)
    parts.push('farm', list.length ? list : 'indoors')
    if (out && per === 'day') { // the square, after her first job of the day
      parts.push('square', beeVisits.visits[i]); if (counter) parts.push('stall', counter); if (chat) parts.push('square', 'chats on the way')
    }
    return parts
  }
}

// ---------- everyone ----------
const nameOf = (game, key) => game.profiles.PROFILES[key]?.name || key[0].toUpperCase() + key.slice(1)
const fileOf = name => name.split(' ').at(-1).toLowerCase()

/** the shortest number of days after which a list of pages starts over, or 0 */
export function cycleOf(list) {
  for (let p = 1; p <= list.length / 2; p++) if (list.every((x, i) => i < p || x === list[i - p])) return p
  return 0
}
function pack(who, pages) { // pages: { weather: [[minute, plan] pairs per day] }
  const text = {}, days = {}
  for (const [weather, list] of Object.entries(pages)) {
    const ids = list.map(page => { const words = spell(page), id = hash(words); return { id, words } })
    const cycle = cycleOf(ids.map(x => x.id)), kept = ids.slice(0, cycle || ids.length)
    kept.slice(0, cycle ? kept.length : FULL_PAGES).forEach(x => { text[x.id] = x.words })
    days[weather] = { ...cycle ? { repeats: cycle } : { rolled: kept.length }, days: kept.map(x => x.id).join(' ') }
  }
  return { ...who, days, pages: text }
}

/** Map of file name -> record, for everyone in the village plus the turns they share. */
export function villageRecord(game, count = DAYS) {
  const out = new Map(), { walkers } = game, by = key => walkers.find(w => w.key === key), seen = new Map(), T = game.sky
  const invites = invitations(game)
  const all = [...walkers.map((w, i) => ({ key: w.key, w, i })), { key: 'masaru' }, { key: 'mitsuki' }, { key: 'koharu' }]
  for (const { key, w, i } of all) {
    const name = nameOf(game, key), b = book(), pages = {}
    const title = parts => { const said = []; for (let k = 0; k < parts.length; k += 2) said.push(b.name(parts[k], parts[k + 1])); return said.join(' then ') }
    for (const [weather, sky] of Object.entries(WEATHER)) {
      const wet = game.choice.isWet(sky.rain, sky.kind); T.rain = sky.rain
      if (weather === 'showers' && !game.harbour.harbourKeys.has(key)) continue // the same as drizzle
      if (w?.daybook && weather === 'rain') { pages.rain = pages.drizzle; continue } // the daybook only asks whether it is wet
      pages[weather] = Array.from({ length: count }, (_, day) => w?.daybook ? daybookDay(game, w, day, wet) : dayPage(
        w ? key === 'yui' ? yuiDay(game, by('farmer'), by('farm wife'), day, wet, seen) : walkerDay(game, w, day, sky, wet)
          : key === 'masaru' ? masaruDay(game, day, wet) : beeDay(game, key === 'koharu', day, sky, wet), title))
    }
    T.rain = 0
    const about = { villager: key, name }
    // Greetings, pauses and idle moves are timed from their place in the list.
    if (w) about.placeInList = i
    if (w?.mode === 'path') about.round = { pause: w.pause, speeds: w.speeds, stops: key === 'postman' ? game.routines.TANABE_STOPS.map(s => s ? describe(s) : 'sits on the bench') : undefined }
    if (w?.follow) about.follows = w.follow
    if (w?.daybook) about.offers = Object.fromEntries(Object.entries(w.plan).map(([per, list]) => [per, [...new Set(list.map(describe))]]))
    if (key === 'masaru') about.spots = Object.fromEntries(Object.entries(game.masaruSpots.stops).map(([k, s]) => [k, describe({ ...s, stage: k })]))
    if (invites[key]) about.invitations = invites[key]
    const visits = booked(game, key, count); if (visits) about.booked = visits
    const luck = chances(game.moments, key, count); if (luck) about.chance = luck
    out.set(fileOf(name), { ...pack(about, pages), routines: b.routines })
  }
  out.set('_shared', { listOrder: walkers.map(w => w.key), meadowTurns: game.meadow.turns, harbourEvents: game.harbourEvents.eventOrder })
  return out
}
// What chance may give this person at each stage (npc/moments.js), their rare days, and a fingerprint of every pick.
function chances({ SLOT, carrying, momentAt, moments, rareOf }, key, count) {
  const m = moments[key]; if (!m) return null
  const rows = [...(m.usual || []), ...(m.slip || []), ...(m.rare ? [m.rare] : [])], stages = [...new Set(rows.flatMap(r => r[2]))].sort(), picks = [], rare = []
  for (let day = 0; day < count; day++) {
    for (let minute = SLOT / 2; minute < 1440; minute += SLOT) picks.push(stages.map(s => momentAt(key, day, minute, s)?.pose || '-').join() + (carrying(key, day, minute) || ''))
    if (rareOf(day)?.key === key) rare.push(day)
  }
  return { mayDo: [...rows.map(([pose, secs, at, rule]) => `${pose} ${secs}s at ${at.join(' or ')}${rule ? ' ' + JSON.stringify(rule) : ''}`), ...(m.carry || []).map(([pose, share, rule]) => `carries ${pose} ${share} ${JSON.stringify(rule)}`)], rareDays: rare.join(' ') || undefined, all: hash(picks.join('\n')) }
}
// The visits this person has booked on dry days (npc/diary.js), and a fingerprint of all of them.
let village = null
function booked(game, key, count) {
  if (village?.game !== game) village = { game, book: game.diary.diary(game.walkers) }
  const lines = []
  for (let day = 0; day < count; day++) for (const b of village.book.visitsOn(day)) if (b.who.includes(key)) lines.push(`day ${day} ${clockTime(b.from)} to ${clockTime(b.back)} meadow ${b.name}`)
  return lines.length ? { visits: lines.length, all: hash(lines.join('\n')), first: lines.slice(0, 40) } : null
}
// What the meadow's outings look like when they are on, and the sellers' breaks, which are called at any moment.
function invitations(game) {
  const out = {}, add = (key, what, stop) => { (out[key] ??= {})[what] = describe(stop) }
  const sheep = game.meadow.outings.flowers()['miller girl'].at // a fixed spot stands in for whichever sheep is free
  for (const [name, plan] of Object.entries(game.meadow.outings)) for (const [key, stop] of Object.entries(plan(sheep))) add(key, 'meadow ' + name, stop)
  for (const [key, stop] of Object.entries(game.harbourEvents.outside)) add(key, 'market side', stop)
  return out
}
