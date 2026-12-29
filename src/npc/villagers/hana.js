// Hana walks between a few spots and stays a while at each, so her own idle moves get time to play (sniff, pick, twirl,
// bounce, the butterfly) and, on the longer stays, the life layer sits her down on the grass to rest. Flower spots are on
// the grass just off the path where it passes the village; the others are in the square.
// 'look' is one of her rest acts (HANA_MOTION.restActs), so standing at a spot still counts as idle for her moves.
import { Vector3 } from 'three'
import { R, pathDir } from '../../world.js'
import { SLOTS } from '../../world/square.js'
import { A, SQ, browse, sqSpot } from '../spots.js'

function hanaPlan() {
  const onPath = (t, side) => { const p = pathDir(t).normalize(), q = pathDir(t + 0.01).normalize(), tan = q.sub(p).normalize(), sd = new Vector3().crossVectors(p, tan); return p.addScaledVector(sd, side / R).normalize() }
  // a flower patch beside the path (t along the path, side off it): she stands there facing out over the grass
  const patch = (t, side) => ({ n: onPath(t, side), face: onPath(t, side * 5) })
  const F1 = patch(0.42, 0.24), F2 = patch(0.48, -0.26), F3 = patch(0.38, -0.3) // each > 0.6 clear of houses, yards, trees (checked with ?at=hana: __hanaSpots())
  const S1 = sqSpot(0.95, 1.55), S2 = sqSpot(1.0, 5.55) // the village square, clear of the bench, stalls and the chat spot
  const look = (n, face, dur, extra) => A(n, face, 'look', { dur, stage: 'idle', ...extra })
  const flowers = (F, dur, extra) => look(F.n, F.face, dur, extra)
  return {
    morning: [flowers(F2, 34), flowers(F1, 30, { drift: 0.3 }), flowers(F3, 36)],
    day: [flowers(F1, 30), browse(SLOTS.fuku,.36,.91,'grandma',22), browse(SLOTS.oharu,-.18,.78,'fishwife',14), flowers(F2, 32), flowers(F3, 40), look(S2, SQ, 24, { drift: 0.25 })],
    evening: [look(S1, SQ, 36), flowers(F1, 26), browse(SLOTS.kiko,-.18,.83,'baker',22), look(S2, SQ, 34)],
    night: look(S2, SQ, 60),
  }
}
export const hana = () => ({ mode: 'anchor', plan: hanaPlan(), farForest: true })
