// What Sota and Ren do with their hands: 17 poses KT picked (docs/characters/chibi-character-design.md, "Sota and Ren ·
// what they carry"), each with a little motion, and the items that go with them. npc/daybook.js chooses the pose; this
// layer places the items, reaches both hands for them and eases from one pose to the next.
//
// Items sit in rig space (root bone, y up, facing +z). A pose places its items first, then `hold` reaches for a grip
// point on the item, so a hand never floats off it.
import { Vector3 } from 'three'
import { reachHand } from '../../art/chibi/cartGrip.js'
import { spec } from '../../GhibliPerson.jsx'
import { pathProp } from '../villagers/ChibiPath.jsx'
import * as I from './activityItems.js'
import { arm, crouch, hold, HUG, lerp, poseLayer, put } from './poseLayer.js'
import { KICK, KICK_AT, SWING_AT, STROKE, smooth, dipping, lookUp, tapping } from '../../animation/hobby.js'

const { sin, cos, PI, max, min } = Math
const v = new Vector3()
function jarHands(B, S, jar) { hold(B, S, 'R', jar, 0.033, -0.016, 0.004, HUG); hold(B, S, 'L', jar, -0.033, -0.016, 0.004, HUG) }

// `items` are the ones shown; `face` feeds castFace.jsx, `gasp` is how long an open mouth lasts before he settles to a smile; `still` is the time that gives the picture KT approved.
const sota = {
  free: {},
  net: { items: ['net'],
    pose(B, S, { net }, { step }) { put(net, 0.078, S.chestY - 0.035 + 0.003 * step, 0.075, -0.95 + 0.03 * step, 0, -0.2); hold(B, S, 'R', net, 0, -0.01, 0) } },
  stalk: { items: ['net'], face: { mood: 'focus', gy: -0.4 },
    pose(B, S, { net }, { t }) { // creeping on the spot: weight from foot to foot, eyes on the grass
      const sway = sin(t * 1.9), creep = sin(t * 0.8)
      crouch(B, S, 0.62 + 0.05 * creep, 0.16 * cos(t * 0.95)); B.root.rotation.x += 0.16; B.root.rotation.z += 0.035 * sway
      B.chest.rotation.x += 0.22; B.chest.rotation.y += 0.07 * sway; B.head.rotation.x -= 0.08; B.head.rotation.y += 0.24 * sin(t * 0.62)
      put(net, 0.03, S.chestY + 0.012 + 0.004 * creep, 0.115, 0.5 + 0.05 * creep, 0, -0.42 + 0.05 * sway)
      hold(B, S, 'R', net, 0, 0.036, 0, [-0.7, 0.2, -1, -0.3]); hold(B, S, 'L', net, 0, -0.028, 0) } },
  swing: { items: ['net'], face: { mood: 'excited' }, still: 1,
    pose(B, S, { net }, { u }) { // up and back, a held breath, then down in one go
      const back = smooth(u / 0.3) * (1 - smooth((u - 0.38) / 0.16)), down = smooth((u - 0.38) / (SWING_AT - 0.3)), hop = sin(PI * max(0, min(1, (u - 0.34) / 0.26)))
      crouch(B, S, lerp(0.34, 0.4, down) - 0.2 * back, lerp(0.1, 0.3, down)); B.root.position.y += 0.022 * hop
      B.chest.rotation.x += lerp(0.1, 0.2, down) - 0.2 * back; B.chest.rotation.y += -0.3 * down + 0.25 * back; B.head.rotation.y += 0.2 * down
      put(net, lerp(0.04, 0.05, down), S.chestY - 0.012 + 0.05 * back, 0.115 - 0.04 * back, lerp(0.5, 1.95, down) - 1.15 * back, 0.1 * down, lerp(-0.42, 0.08, down))
      hold(B, S, 'R', net, 0, 0.03, 0, [-0.9, 0.1, -0.6, -0.2]); arm(B, 'L', lerp(-0.5, 0.5, down), 0.75, -0.5) } },
  jar: { items: ['jar'], face: { mood: 'excited', gy: 0.1 }, gasp: 1.9,
    pose(B, S, { jar }, { t }) { // tilts it to see underneath, taps the glass
      const tilt = 0.22 * sin(t * 0.9) * smooth(t / 1.5), tap = tapping(t)
      put(jar, 0.012 * sin(t * 0.9) * smooth(t), S.chestY - 0.014 + 0.004 * sin(t * 1.7), 0.142, 0, 0, -tilt); B.head.rotation.x += 0.12; B.head.rotation.z += 0.5 * tilt
      if (tap) { hold(B, S, 'L', jar, -0.033, -0.016, 0.004, HUG); hold(B, S, 'R', jar, 0.044 + 0.016 * (1 - tap), 0.012, 0.012, HUG) } else jarHands(B, S, jar) } },
  hide: { items: ['jar'], face: { mood: 'happy', gx: -0.35, blush: 1 },
    pose(B, S, { jar }, { t }) { // rocks on his heels, looking anywhere else
      const rock = sin(t * 2.6)
      put(jar, 0.022, S.bellyY + 0.012, -0.112); B.root.rotation.z += 0.03 * rock; B.chest.rotation.y += 0.12 + 0.06 * rock; B.head.rotation.z += 0.12; B.head.rotation.y -= 0.12
      hold(B, S, 'R', jar, 0.032, -0.012, 0.004, [0.75, 0.25, 0.5, -0.6]); hold(B, S, 'L', jar, -0.033, -0.012, 0.004, [0.75, 0.25, 0.5, -0.6]) } },
  kick: { items: ['ball'], face: { mood: 'excited' }, still: KICK_AT, gasp: 1.6,
    pose(B, S, { ball }, { t }) { // keepy-uppy: the leg comes through, the ball goes up and drops back to his foot
      const k = ((t - KICK_AT) / KICK % 1 + 1) % 1, away = min(k, 1 - k) * KICK, hit = smooth(1 - away / 0.3), back = k > 0.5 ? smooth((k - 0.52) / 0.2) * (1 - smooth((k - 0.76) / 0.2)) : 0
      put(ball, 0.05, 0.05 + 0.235 * 4 * k * (1 - k), 0.155, 5 * k, 0, 0); B.head.rotation.x += 0.12 - 0.42 * 4 * k * (1 - k) * 0.6
      B.root.rotation.x -= 0.1 * hit; B.thR.rotation.x = -0.75 * hit + 0.4 * back; B.shRn.rotation.x = 0.25 * hit + 0.75 * back + 0.06; B.thL.rotation.x = 0.12 * hit; B.shLn.rotation.x = 0.1
      arm(B, 'L', lerp(-0.2, -0.7, hit), 0.28 + 0.1 * back, -0.6); arm(B, 'R', lerp(-0.1, 0.5, hit), 0.35 + 0.1 * back, -0.5) } },
  ball: { items: ['ball'],
    pose(B, S, { ball }, { step }) { put(ball, 0.112, S.bellyY + 0.022 + 0.003 * step, 0.012); hold(B, S, 'R', ball, 0.034, -0.022, 0.026, [-0.1, 0.55, -0.5, -0.2]) } },
  ants: { face: { mood: 'focus', gy: -0.5 }, slow: true,
    pose(B, S, _, { t }) { // flat on his tummy, chin in his hands, feet going
      const kick = sin(t * 2.3)
      B.root.rotation.set(PI / 2 - 0.06, 0, 0); B.root.position.set(0, 0.072, -0.22)
      B.chest.rotation.set(-0.42, 0, 0); B.head.rotation.set(-0.82, 0.16 * sin(t * 0.5), 0.08 + 0.05 * sin(t * 0.37))
      for (const [k, a] of [['L', 1.5 - 0.7 * smooth(0.5 - 0.5 * cos(t * 2.3))], ['R', 0.75 + 0.6 * smooth(0.5 - 0.5 * cos(t * 2.3)) + 0.02 * kick]]) { B['th' + k].rotation.set(0.05, 0, 0); B['sh' + k + 'n'].rotation.set(a, 0, 0); B['ft' + k].rotation.set(0.5, 0, 0) }
      for (const [k, s] of [['L', -1], ['R', 1]]) { B['up' + k].rotation.set(-1.5, 0, s * 0.2); B['fo' + k].rotation.set(-1.6, 0, -s * 0.1)
        for (let i = 0; i < 4; i++) reachHand(B, S, k, B.head.localToWorld(v.set(s * 0.047, S.headC.y - B.head.userData.rest.y - S.headR.y * 0.62, S.headR.z * 0.86))) } } },
}

const ren = {
  free: {},
  book: { items: ['closed'],
    pose(B, S, { closed }, { step }) { put(closed, -0.088, S.bellyY + 0.045 + 0.002 * step, 0.012, 0, PI / 2 + 0.12, 0); hold(B, S, 'L', closed, -0.012, -0.05, -0.004, [-0.12, 0.4, -0.35, -0.2]) } },
  sketch: { items: ['lines', 'pencil'], face: { mood: 'focus', gy: -0.35 },
    pose(B, S, { lines, pencil }, { t, live }) { // draws, glances up at what he is drawing, draws again
      const up = live ? lookUp(t) : 0, w = live ? 1 - up : 0
      put(lines, -0.008, S.chestY - 0.012, 0.128, -0.95, 0, 0)
      put(pencil, 0.024 + w * 0.013 * sin(t * 5.6), S.chestY + 0.004 + w * 0.006 * sin(t * 2.9) + 0.006 * up, 0.132 - w * 0.004 * sin(t * 2.9), 0.35, 0, -0.6)
      B.head.rotation.x += lerp(0.22, -0.1, up); B.head.rotation.z += 0.05 * up
      hold(B, S, 'L', lines, -0.058, -0.03, -0.006, [-0.5, 0.12, -1.2, -0.4]); hold(B, S, 'R', pencil, 0, 0.028, 0, [-0.6, 0.3, -1.3, -0.3]) } },
  paint: { items: ['easel', 'palette', 'brush'], face: { mood: 'focus' },
    pose(B, S, { easel, palette, brush }, { t, live, turn }) { // short strokes across the canvas, then back to the palette for more
      const dip = live ? dipping(t) : 0, w = live ? 1 - dip : 0, row = sin(t * 0.31), s = sin(t * PI / STROKE)
      stand(easel, 0.03, 0.215, turn); put(palette, -0.07, S.bellyY + 0.05, 0.105, 0.35, 0.3, -0.1)
      put(brush, lerp(0.045 + w * 0.026 * s, -0.036, dip), lerp(S.chestY + 0.03 + w * (0.02 * row + 0.006 * sin(t * 4.1)), S.bellyY + 0.088, dip), lerp(0.176, 0.118, dip), lerp(-1.15, -0.25, dip), 0, lerp(-0.3 + 0.12 * w * s, -0.5, dip))
      B.thL.rotation.x -= 0.12; B.thR.rotation.x += 0.1; B.head.rotation.z += 0.07 + 0.03 * w * row; B.head.rotation.x += 0.2 * dip; B.chest.rotation.y += 0.04 * w * s
      hold(B, S, 'L', palette, 0.026, -0.006, -0.018, [-0.4, 0.15, -1.2, -0.3]); hold(B, S, 'R', brush, 0, 0.066, 0, [-0.9, 0.3, -1, -0.3]) } },
  step: { items: ['easel', 'palette', 'brush'], face: { mood: 'focus', squint: 0.2 },
    pose(B, S, { easel, palette, brush }, { t, live, turn }) { // leans back, head one way and then the other
      const w = live ? smooth(t / 1.2) : 0, tilt = lerp(0.2, 0.2 * sin(t * 1.1 + 1), w)
      const away = live ? 0.04 * smooth(t / 0.7) : 0
      stand(easel, 0.03, live ? 0.215 + away : 0.3, turn); put(palette, -0.085, S.bellyY + 0.02, 0.075, 0.3, 0.4, -0.1)
      put(brush, 0.066, S.headC.y - S.headR.y - 0.082, 0.112, -0.1, 0, 0.55); B.root.rotation.x -= 0.07; B.head.rotation.z += tilt; B.thR.rotation.x += 0.2; B.shRn.rotation.x += 0.05
      B.root.position.z = -away
      hold(B, S, 'L', palette, 0.026, -0.006, -0.018, [-0.2, 0.2, -1, -0.3]); hold(B, S, 'R', brush, 0, 0.03, 0, [-0.5, 0.3, -1.5, -0.3]) } },
  hug: { items: ['closed'], face: { mood: 'happy', gx: 0.4, gy: -0.1, blush: 1.6 },
    pose(B, S, { closed }, { t }) {
      put(closed, 0, S.chestY + 0.004 + 0.003 * sin(t * 2.2), 0.085, -0.1, 0, 0.06 + 0.03 * sin(t * 1.3)); B.head.rotation.y += 0.25; B.head.rotation.x += 0.1; B.head.rotation.z -= 0.06; B.root.rotation.z += 0.018 * sin(t * 1.3)
      hold(B, S, 'L', closed, -0.05, -0.047, 0.012, [-0.35, 0.2, -1.3, -0.6]); hold(B, S, 'R', closed, 0.05, -0.047, 0.012, [-0.35, 0.2, -1.3, -0.6]) } },
  show: { items: ['page'], face: { mood: 'happy', blush: 1.2 },
    pose(B, S, { page }, { t, live }) { // holds it out, and checks her face
      const out = live ? smooth(t / 0.7) : 1
      put(page, 0, S.chestY - 0.004 + 0.003 * sin(t * 2), 0.12 + 0.028 * out, -0.12, 0, 0.03 * sin(t * 1.4)); B.head.rotation.z += 0.08
      hold(B, S, 'L', page, -0.062, -0.034, -0.002, [-0.6, 0.1, -1, -0.3]); hold(B, S, 'R', page, 0.062, -0.034, -0.002, [-0.6, 0.1, -1, -0.3]) } },
  bread: { items: ['basket'],
    pose(B, S, { basket }, { step }) { put(basket, 0.118, S.bellyY - 0.052, 0.045, 0.07 * step, 0.35, 0); hold(B, S, 'R', basket, 0, 0.094, 0, [-0.2, 0.25, -0.7, -0.2]) } },
  lap: { items: ['lines', 'pencil'], face: { mood: 'focus', gy: -0.35 }, // on the lake bank, knees up
    pose(B, S, { lines, pencil }, { t }) {
      put(lines, 0, S.bellyY + 0.035, 0.125, -0.85, 0, 0); put(pencil, 0.024 + 0.014 * sin(t * 5.6), S.bellyY + 0.052, 0.13, 0.35, 0, -0.6); B.head.rotation.x += 0.17 * (0.5 + 0.5 * sin(t * 1.22))
      hold(B, S, 'L', lines, -0.058, -0.03, -0.006, [-0.5, 0.12, -1.2, -0.4]); hold(B, S, 'R', pencil, 0, 0.028, 0, [-0.6, 0.3, -1.3, -0.3]) } },
}
// The easel stands in the world: turn it back by as much as he has turned away from the view.
function stand(easel, x, z, turn = 0) { const c = cos(turn), s = sin(turn); put(easel, x * c + z * s, 0, z * c - x * s, 0, 0.06 + turn, 0) }

export const activityPoses = { Sota: sota, Ren: ren }
const build = {
  Sota: { net: () => I.netItem(1.25), jar: () => I.jarItem(1.6), ball: () => pathProp('sota') },
  Ren: { closed: I.closedBookItem, lines: () => I.sketchbookItem('lines'), page: () => I.sketchbookItem('lake'), pencil: I.pencilItem, brush: I.brushItem, palette: I.paletteItem, easel: () => I.easelItem(1, 0.43),
    basket() { const g = pathProp('ren'); g.add(I.basketHandle()); g.scale.setScalar(0.8); return g } },
}
const onRight = new Set(['net', 'ball', 'bread'])
const cueLean = (B, st) => { // something in the wood caught Sota's eye
  const cue = st.woodCue
  if (!cue || cue.name !== 'rabbitStudy' && cue.name !== 'insects') return
  const w = sin(PI * cue.u) ** 2
  B.chest.rotation.x += 0.28 * w; B.head.rotation.x += (cue.name === 'insects' ? -0.16 : 0.22) * w; B.head.rotation.z += 0.12 * w
}
export const activityLayer = (name, cfg) => poseLayer(spec(cfg.body), activityPoses[name], build[name], { onRight, before: name === 'Sota' ? cueLean : null, eager: true })
