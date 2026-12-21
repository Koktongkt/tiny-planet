// Read the existing clocks. A visibility decision must never rewind a route,
// schedule an encounter, consume random numbers or mutate the weather.
export function shelter(time) {
  return time.rain > .08 || /rain|storm|drizzle/.test(time.kind)
}
export const forestAwake = sky => sky.night < .6 && !shelter(sky)
export const roofDaylight = sky => sky.night < .45 && !shelter(sky)
export const birdMorning = (day, period, rain) => period === 'morning' && day % 2 === 0 && rain < .1
export const gullWeather = rain => rain <= .08
export const dragonflyWeather = sky => sky.day > .46 && (sky.rain || 0) < .1 && (sky.wet || 0) < .82
export const fishJumpWeather = sky => sky.day > .4 && (sky.rain || 0) < .5
export const duckDay = (day, daylight, wet) => !wet && daylight >= .35 && day % 4 !== 3
export const gatheringDay = day => day % 16 === 6

// Meadow insects follow different paths. Input is the original elapsed
// seconds and normalised progress, including the landing on the last hop.
export function insectHeight(hopper, progress, seconds, grass, hops) {
  return hopper
    ? Math.sin(Math.PI * progress) * .13 + grass * .85 * progress * (hops <= 1 ? 1 : 0)
    : grass + .08 + Math.sin(Math.PI * progress) * .25 + Math.sin(seconds * 5) * .03
}
