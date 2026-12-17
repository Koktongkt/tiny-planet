// Times are in shared wind seconds. No persisted state or timers.
export const awakening = { start: -Infinity }
export const pulseDuration = 8
export function awaken(now) {
  if(now-awakening.start < pulseDuration) return false
  awakening.start=now
  return true
}
export function skyLight(out, phase, rain=0, wet=0, cloud=0) {
  const horizon=Math.max(0,1-Math.abs(Math.cos(phase)-.16)/.46)
  const clear=(1-rain)*(1-.6*cloud)
  out.dawn=Math.sin(phase)<0 ? horizon*clear : 0
  out.gold=Math.sin(phase)>0 ? horizon*clear : 0
  out.moon=Math.max(0,-Math.cos(phase))*clear
  out.dew=Math.max(out.dawn,wet*.55)
  return out
}
export function bellStrike(t, last, gust, range, outdoors) {
  return outdoors && range<2.65 && t-last>=17 && gust>.88
}
