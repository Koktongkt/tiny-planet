// Tanabe walks the post round (npc/routines.js deals the round). When it passes the square they take the next of these
// stops. An empty one is a sit on the second bench.
import { SLOTS } from '../../world/square.js'
import { browse } from '../spots.js'

export const TANABE_STOPS = [
  browse(SLOTS.kiko, -.12, .82, 'baker', 18),
  null,
  browse(SLOTS.fuku, -.22, .90, 'grandma', 18),
  browse(SLOTS.oharu, .22, .77, 'fishwife', 16),
  null,
]
