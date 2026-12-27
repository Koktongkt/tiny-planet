import {actors,bodyRadius} from './blockers.js'
// The underside of her folded thighs sits about .045 above the traveller origin.
export const MARKET_SEAT_TOP = .113
export const MARKET_SEATED_ROOT = MARKET_SEAT_TOP - .045
export const MARKET_SEATED_FORWARD = .032

// Keep the player's standing point so leaving a bench returns her to clear ground.
export function takeMarketSeat(player, seat) {
  if (player.marketSeat || !actors.available(seat.n,bodyRadius.player,player)) return
  player.marketSeat = { leave:seat.leave, forest:seat.forest, companion:seat.companion, pose:seat.pose, n: seat.n, bench: seat.bench, top: seat.top, entry: player.n.clone() }
  player.n.copy(seat.n)
  player.fwd.copy(seat.fwd).projectOnPlane(seat.n).normalize()
  player.face.copy(player.fwd)
  player.target = null
  player.move = player.h = player.vy = 0
}
export function leaveMarketSeat(player) {
  if (!player.marketSeat) return
  if (player.marketSeat.leave) return player.marketSeat.leave(player) // a high seat: she hops down first (OrchardPlay.jsx)
  player.n.copy(player.marketSeat.entry)
  player.marketSeat = null
}
