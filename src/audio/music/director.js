// Pure control logic. Times are seconds on the audio clock, never wall time.
const regional = { village: '03', forest: '04', harbour: '05', lake: '06',
  meadow: '13', farm: '14', terraces: '15', peak: '16' }
const specials = { house: '09', bed: '20', museum: '17', train: '18', sail: '19' }
const periods = { morning: '10', sunset: '07', night: '08', rain: '12' }
const daytime = ['02', '11', '01']

export function lightPeriod(phase, fallback) {
  if (!Number.isFinite(phase)) return fallback === 'evening' ? 'sunset' : fallback || 'day'
  const hour = ((phase*12/Math.PI + 12) % 24 + 24) % 24
  if (hour < 5.5 || hour >= 19) return 'night'
  if (hour < 9) return 'morning'
  return hour >= 16.5 ? 'sunset' : 'day'
}

export function createDirector(random = Math.random) {
  let candidate, entered, area, place, weather, selection, clock, last, quietUntil = 0
  let opened = false, dayIndex = 0, raining = false, lastRegion = null
  function next(s, now, ended) {
    const nextPlace = s.loc === 'house' && s.sleeping ? 'bed' :
      s.loc === 'outdoor' && s.sailing ? 'sail' : s.loc
    const moved = nextPlace !== place
    place = nextPlace
    raining = raining ? s.rain > .2 : s.rain > .5
    const period = lightPeriod(s.phase, s.period)
    const change = weather !== raining || clock !== period
    weather = raining
    clock = period

    const zone = place === 'outdoor' && !s.orbit ? s.region : null
    if (zone !== candidate || moved) { candidate = zone; entered = now }
    if (moved) area = null
    const previous = area
    if (now - entered >= 24) area = zone
    const arrived = area && previous !== area
    if (moved) { quietUntil = 0; lastRegion = null }
    else if (ended && selection) {
      quietUntil = now + 20 + random()*40
      selection = null
    }
    if (now < quietUntil) return null
    if (selection && !moved && !(place === 'outdoor' && (change || arrived))) return selection

    let cue = specials[place]
    if (!cue) {
      const local = area === candidate ? regional[area] : null
      const mood = periods[raining ? 'rain' : period]
      if (mood) cue = mood
      else if (local && (arrived || lastRegion !== area)) { cue = local; lastRegion = area }
      else {
        lastRegion = null
        if (!opened) { cue = '01'; opened = true }
        else {
          cue = daytime[dayIndex++ % daytime.length]
          if (cue === last) cue = daytime[dayIndex++ % daytime.length]
        }
      }
    }
    last = selection = cue
    return cue
  }
  return { next, get quietUntil() { return quietUntil } }
}
