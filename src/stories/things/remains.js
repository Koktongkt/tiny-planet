// What a finished story leaves about the village, as shapes: Kiko's stone bread on the counter with its card, the loaf on her
// own step, and the candle in Masaru's shop. Where and when: Remains.jsx. The rules: after.js.
import { compose } from '../../props/kit.js'
import { things } from './keepsakes.js'
import { at, bear, bowlSlate, half, hookCup, marmalade, mossJar, mothAtRest, sailorHat, teaSlate } from './models.js'

/** a loaf and the card: "Stone bread. Our mistake." */
export const breadOnCounter = set => compose(k => {
  k.box([.07, .004, .062], [0, .002, 0], '#8a5f3f', { r: .0015 })
  k.within(at(0, .004, -.014, 1.1), () => things.loaf(k, set))
  k.box([.034, .02, .003], [.02, .0135, .027], '#fffaf0', { r: .001, rot: [-.32, 0, 0] })
  for (const [y, w] of [[.0165, .022], [.0115, .016]]) k.box([w, .002, .001], [.02, y, .0293 + (.0115 - y) * .33], '#7a5a48', { r: .0004, rot: [-.32, 0, 0], out: false })
})
/** on a folded cloth, still warm */
export const breadOnStep = set => compose(k => {
  k.box([.115, .005, .085], [0, .0025, 0], '#f7ecd6', { r: .002, rot: [0, .12, 0] })
  for (const e of [-1, 1]) k.box([.108, .0015, .006], [e * .004, .0055, e * .032], '#d9655b', { r: .0005, rot: [0, .12, 0], out: false })
  k.within(at(0, .005, 0, 1.55, -.15), () => things.loaf(k, set))
})
/** the one that is always put by. Its light is only a glow: no lamp of its own. */
export const candle = () => compose(k => {
  k.pill([.034, .008], [0, .005, 0], '#c9a15f', { bevel: .4 }); k.pill([.0165, .05], [0, .033, 0], '#fff3d6', { bevel: .22 }); k.ball([.0055, .013, .0045], [.0145, .042, .006], '#fff3d6', { out: false, lo: [8, 6] })
  k.stick([.0016, .012], [0, .062, 0], '#4a3a35', { out: false }); k.fire([0, .062, 0], .02, .036); k.halo([0, .078, 0], .11, '#ffc870', { flicker: true })
})

/** Daikichi's cart, in its own units: the hat on its corner post, and the new bowl on a slate at the end of the counter */
export const onStall = () => compose(k => {
  k.stick([.006, .04], [-.304, .585, .245], '#8a5f3f', { rot: [Math.PI / 2, 0, 0], out: false })
  k.within(at(-.304, .592, .262, 1.2, .35, .3, .16), () => sailorHat(k)); k.within(at(-.29, .339, .345, .84, .22, -.14), () => bowlSlate(k))
})
/** Shizuka's front, in its own units: her cup on its hook, the tea she named, and a jar of marmalade on the table */
export const onTea = tea => compose(k => {
  k.within(at(-.325, .585, .322), () => hookCup(k)); k.within(at(-.31, .345, .318, .98, 0, -.03), () => teaSlate(k, tea)); k.within(at(-.045, .16, .617, .82, .25), () => marmalade(k))
})
/** a small bear in a coat with both halves of the sandwich, and what somebody left him */
export const bearsPlace = gift => compose(k => {
  k.within(at(0, 0, 0, 1.1), () => bear(k)); k.within(at(-.088, 0, .05, .82, .5), () => half(k)); k.within(at(.09, 0, .045, .82, -.4), () => half(k, false))
  if (gift === 'nut') { k.ball([.0125, .015, .0125], [.02, .014, .105], '#c98d50', { rot: [.5, 0, .4] }); k.ball([.0138, .008, .0138], [.0265, .0235, .098], '#8a5c38', { out: false, rot: [.5, 0, .4] }) }
  if (gift === 'biscuit') { k.pill([.021, .009], [.01, .0055, .108], '#dba765', { bevel: .4 }); for (const [x, z] of [[.004, .1], [.018, .105], [.008, .116]]) k.ball([.003, .002, .003], [x, .0105, z], '#8a5c38', { out: false, lo: [8, 6] }) }
})
export const jars = (places, lit) => compose(k => { for (const m of places) k.within(m, () => { mossJar(k, lit); if (lit) k.halo([0, .072, 0], .15, '#b6f0a6') }) })
/** hundreds of them, in rows. These are the ones that show. */
export const folded = () => compose(k => { for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const w = Math.sin(i * 5.1 + r * 2.3); k.within(at((i - 3) * .052 + r * .024 + w * .004, .196 - r * .052, 0, 1.3, 0, 0, w * .16), () => mothAtRest(k, ['#efe0c4', '#e2c79c', '#f6ead2'][(i * 2 + r) % 3], '#8a5c38')) } })
/** she leaves it on until morning */
export const lamp = () => compose(k => k.halo([0, 0, 0], .2, '#ffcf7d', { flicker: true }))
