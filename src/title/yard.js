import '../props/index.js';
import { Builder } from '../props/kit.js';
import { mat } from '../props/items/exterior.js';
import { YARD, HOME_S, COTTAGE, fenceRuns, yardGate } from '../home/yard.js';
const S = HOME_S;

// The title only draws these batches. Keep the source indices through
// painting and ink, without changing editable props in the game.
function compose(build) {
  const k = new Builder({}, { keepIndices: true })
  build(k)
  return k.bake(null, { shadow: false })
}
// round parts of the yard's bushes and dog house: a middle sphere step (default 20x14; the daisy pots use 12x8)
const BUSH_LO = (() => {
  const v = new URLSearchParams(location.search).get('bushlo');
  return v === '0' ? undefined : v ? v.split('x').map(Number) : [16, 11];
})();
// the yard composition, built in the house's own frame (the group it is mounted under: place(homeN, lift, 0))
function yardFrame() {
  return (x, z, a = 0, s = S) => mat(x, 0, z, a, s);
}
export function buildYard(homeN, onHouse, lift) {
  const at = yardFrame(homeN, onHouse, lift);
  const fence = Object.assign({}, YARD.fence, {
    cx: 0,
    rx: 1.57,
    rz: 1.57,
    gateW: 1.15
  });
  const polar = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
  return compose(k => {
    // the house (at the frame origin, on the house's own lift like every village house)
    k.use('cottage', mat(0, 0, 0, 0, S), {
      chimney: COTTAGE.chimney,
      shadow: false
    });
    k.shadow(1.5, 1.5);
    // entrance, matching the interior's: lantern posts hugging the door frame, steps + mat, daisy pots, bushes
    const fz = 0.55 * S;
    for (const s of [-1, 1]) k.use('lanternPost', at(s * 0.42, fz - 0.02, -s * 0.25));
    k.use('steps', at(0, fz + 0.02, 0), {
      w: 0.4,
      mat: true
    });
    for (const s of [-1, 1]) k.use('flowerPot', at(s * 0.56, fz + 0.0, s), {
      lo: true
    })
    // flowering bushes round the foot of the wall, plain bushes toward the back
;
    [[-150, 1, 5], [150, 1, 4], [-100, 0.9, 3], [100, 0.95, 4], [-65, 0.85, 0], [70, 0.85, 2], [-20, 0.8, 0], [20, 0.8, 0]].forEach(([deg, sc, fl], i) => {
      const [x, z] = polar(deg, 0.66 * S),
        m = at(x, z, -deg * Math.PI / 180 + Math.PI, S * sc);
      fl ? k.use('flowerBush', m, {
        flowers: fl,
        lo: BUSH_LO
      }) : k.use('bush', m, {
        lo: BUSH_LO
      });
    });
    for (const [x, z, a] of YARD.stones.slice(1, 4)) k.use('stepStone', at(x, z, a, S, 0.0));
    YARD.sprouts.forEach(([x, z], i) => k.use('sprout', at(x, z, i * 1.7)));
    // the yard fence: an oval of fence runs round everything (a post where each run starts, so joints aren't doubled)
    for (let i = 0; i < 12; i++) {
      let a = i * 2.4;
      if (Math.cos(a) > .87) continue;
      k.use("flowerBush", at(1.38 * Math.sin(a), .25 + 1.34 * Math.cos(a), a, .65 + .25 * Math.sin(i)), {
        flowers: 4
      });
    }
    for (let i = 0; i < 26; i++) {
      let a = i * .24166;
      if (Math.cos(a) > .96) continue;
      k.use("flowerBush", at(1.69 * Math.sin(a), .25 + 1.71 * Math.cos(a), 0, 1.01 + .27 * Math.cos(i * 4)), {
        flowers: 4
      });
    }
    const runs = fenceRuns(fence);
    runs.forEach(([[x0, z0], [x1, z1]], i) => {
      const L = Math.hypot(x1 - x0, z1 - z0),
        yaw = Math.atan2(z0 - z1, x1 - x0); // the run's +x along (x0,z0) -> (x1,z1)
      k.use('fence', at((x0 + x1) / 2, (z0 + z1) / 2, yaw), {
        len: L / S,
        every: 0.24,
        posts: i === 0 ? 'none' : 'start'
      }); // the gate's own posts close both ends
    });
    // the gate on the path, its posts in line with the fence; flowering bushes either side, outside
    const G = yardGate(fence),
      gy = Math.atan2(G.a[1] - G.b[1], G.b[0] - G.a[0]),
      gw = Math.hypot(G.b[0] - G.a[0], G.b[1] - G.a[1]);
    k.use('gate', at((G.a[0] + G.b[0]) / 2, (G.a[1] + G.b[1]) / 2, gy), {
      w: gw / S - 0.06,
      part: 'posts'
    });
    for (const s of [-1, 1]) k.use('flowerBush', at(G.c[0] + s * (gw / 2 + 0.2), G.c[1] + 0.14, s, S * 0.85), {
      flowers: 3,
      lo: BUSH_LO
    });
  });
}
export function trees() {
  return YARD.trees.map(t => {
    const o = compose(k => k.use('puffTree', mat(0, 0, 0, t.seed, S), {
      seed: t.seed,
      crown: t.crown
    }));
    o.position.set(t.x, 0, t.z);
    return o;
  });
}
