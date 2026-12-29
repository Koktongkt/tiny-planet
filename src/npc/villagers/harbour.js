// Mina, Kenta and Jiro, and Nagi and Mio behind the harbour's two counters. The harbour's own hours come first
// (npc/harbourLife.js). These plans fill the time it leaves open.
import { R, LAKE_W, around, zv, ZONES } from '../../world.js'
import { LAKE_DOCK_B } from '../../zones.jsx'
import { east, west, stalls } from '../../world/harbourPlan.js'
import { merchants } from '../harbourLife.js'
import { A } from '../spots.js'

// Mina and Kenta stagger browsing and shore stops. The two approach the stalls from the open deck.
export const mina = () => {
  const fish = A(east.at(-.55, .16), stalls[0].n, 'look', { dur: 18 }), landing = A(west.at(.32, -.22), east.n, 'look', { dur: 34 })
  return { mode: 'anchor', keeps: 'harbour', plan: { morning: landing, day: [fish, landing], evening: [landing, fish], night: landing } }
}
export const kenta = () => {
  const tray = A(east.at(.54, .17), stalls[1].n, 'look', { dur: 14 }), tide = A(east.at(-.81, -.24), west.n, 'play', { dur: 13 })
  return { mode: 'anchor', keeps: 'harbour', plan: { morning: tide, day: [tray, tide], evening: [tide, tray], night: A(east.at(.135, 1.65), east.n, 'look') } }
}
// Dock() is flat in the shore frame. Use its deck plane and stand one plank back from the posts, clear of the barrel and
// lantern.
export const jiro = onDeck => {
  const lake = zv(ZONES.lake), up = around(lake, ZONES.lake.r * 1.06, LAKE_DOCK_B)
  const deck = onDeck ? { up, radius: R + LAKE_W + .12 + .025 / 2 + .003 } : null
  const n = up.clone().addScaledVector(lake.clone().projectOnPlane(up).normalize(), deck ? .855 / deck.radius : 1.15 / R).normalize()
  const cast = () => A(n, lake, 'fish')
  return { mode: 'anchor', dock: true, deck, plan: { morning: cast(), day: cast(), evening: cast(), night: A(n, lake, 'look') } }
}
export const sellers = () => merchants.map(({ key, work, door, rig, height }) => ({ key, cfg: { name: key, zone: 'harbour' }, mode: 'anchor',
  keeps: 'harbour', vendor: [key, rig, height, ''], plan: { morning: work, day: work, evening: work, night: door } }))
