// The moments of the square and road villagers: 27 poses KT picked from pictures on 29 December 2026
// (docs/characters/village-moments.md), each with its motion. npc/moments.js chooses them, moment.js plays them.
//
// Positions are in rig space (y up, facing +z) and come from the body's own measures, so a pose fits the villager it is
// drawn for. Heads and chests add to the breathing and the glances underneath; hands always reach for the item.
import { arm, crouch, hold, HUG, lerp, put } from './poseLayer.js'
import * as I from './villageItems.js'
import { Vector3 } from 'three'
import { smooth } from '../../animation/hobby.js'
import { BEAD, CARVE, CHOIR, CLICK, FLUTTER, GRIND, HOP, POUR, RUB, SIFT, SLURP, SNORE, STEP, TOSS, TOWER, WHISK, beat, between, blowing, counting, dealing, eating, grinding, growling, loop, pouring, rubbing, sifting, singing, sipping, tossing, turning, whisking } from '../../animation/moments.js'

const { sin, cos, PI, max, min, abs } = Math
const SEAT = 0.085
const mouth = S => S.headC.y - 0.034, face = S => S.headC.z + S.headR.z
// what the pose asks of the head gives way while they talk to her
const head = (B, h, x = 0, y = 0, z = 0) => { const k = 1 - 0.85 * h.talk, r = B.head.rotation; r.x = r.x * 0.4 + x * k; r.y = r.y * 0.4 + y * k; r.z = r.z * 0.4 + z * k }
const chest = (B, x = 0, y = 0, z = 0) => { const r = B.chest.rotation; r.x = r.x * 0.4 + x; r.y = r.y * 0.4 + y; r.z = r.z * 0.4 + z }
// how far the body comes down onto what they sit on: their bench or stool (h.seat, moment.js), or a low seat in the studio
const lapY = (S, h) => S.hipY - (h.seat == null ? 0.022 + SEAT : S.lr[0] + h.seat)
function sit(B, S, h, swing = 0) {
  B.root.position.y = -lapY(S, h)
  for (const [k, s] of [['L', -1], ['R', 1]]) { B['th' + k].rotation.set(-1.45, 0, s * 0.06); B['sh' + k + 'n'].rotation.set(1.4 + s * swing, 0, 0); B['ft' + k].rotation.set(0.05, 0, 0) }
}
// Ume's cane hangs by its handle from her left forearm while both hands are busy
const _c = new Vector3(), UP = new Vector3(0, 1, 0)
function hangCane(B, S, cane) {
  B.foL.updateWorldMatrix(true, false); B.foL.localToWorld(_c.subVectors(S.hdL, S.elL).multiplyScalar(0.62)); cane.parent.worldToLocal(_c)
  put(cane, _c.x, _c.y + 0.012, _c.z, 0.06)
}
const crownY = S => S.headC.y + S.headR.y + 0.066 // on top of a cap, not inside it
const PILE = [0, 0.022, 0.0425, 0.06, 0.0745] // how high each stone of Momo's tower sits
const show = (it, k) => { it.visible = k > 0.03; it.scale.setScalar(max(0.03, k)) }

export const villagePoses = {
  Kiko: {
    // holds the warm tray out, leans in for the smell, then offers it round
    tray: { items: ['tray'], face: { mood: 'happy' },
      pose(B, S, { tray }, h) { const { t, step } = h, smell = between(t, 0.9, 2.1), offer = between(t, 2.3, 60, 0.5)
        put(tray, 0, S.chestY - 0.012 + 0.012 * smell + 0.002 * sin(t * 2.1) + 0.003 * step, 0.142 + 0.012 * offer, 0, 0, 0.02 * sin(t * 1.3))
        chest(B, 0.05 * smell, 0.12 * offer * sin(t * 0.8)); head(B, h, 0.16 + 0.14 * smell - 0.12 * offer, 0.2 * offer * sin(t * 0.8), 0.05)
        hold(B, S, 'R', tray, 0.088, -0.006, 0.005, HUG); hold(B, S, 'L', tray, -0.088, -0.006, 0.005, HUG) } },
    whisk: { items: ['mixbowl', 'whisk'], face: { mood: 'focus', gy: -0.3 },
      pose(B, S, { mixbowl, whisk }, h) { const { t } = h, w = whisking(t), a = t * 2 * PI / WHISK, lift = 1 - w
        put(mixbowl, -0.022, S.bellyY + 0.008, 0.118, 0.16, 0, 0.12 + 0.02 * w * sin(a))
        put(whisk, -0.004 + 0.012 * w * cos(a), S.chestY - 0.012 + 0.03 * lift, 0.122 + 0.009 * w * sin(a), 0.18 + 0.1 * w * sin(a), 0, -0.62 + 0.1 * w * cos(a))
        chest(B, 0.08, -0.08 + 0.02 * w * sin(a)); head(B, h, 0.26 - 0.1 * lift, -0.08, -0.08 + 0.1 * lift)
        hold(B, S, 'R', whisk, 0, 0.05, 0, HUG); hold(B, S, 'L', mixbowl, -0.05, 0.02, 0.01, HUG) } },
    // jumps back from the smoke, blows on it, and laughs at it in the end
    burnt: { items: ['burnt', 'cloth', 'smoke'], face: h => h.t < 1.4 ? { mood: 'excited', gy: -0.3 } : h.t < 4.6 ? { mood: 'focus', gy: -0.3 } : { mood: 'laugh', shut: 1 },
      pose(B, S, { burnt, cloth, smoke }, h) { const { t } = h, start = 1 - smooth((t - 0.5) / 0.9), blow = between(t, 2, 3.2, 0.3), laugh = between(t, 4.6, 60, 0.4), shake = laugh * sin(t * 13)
        const y = S.chestY + 0.004 + 0.03 * start + 0.003 * shake, z = 0.158 + 0.02 * start
        put(burnt, 0.004, y, z, 0.1, 0.25, 0); put(cloth, 0.004, y - 0.028, z - 0.002, 0, 0.25, 0)
        smoke.position.set(0.004, y + 0.03, z); smoke.children.forEach((c, i) => { const k = loop(t * 0.45 + i * 0.25, 1); c.position.set(0.014 * sin(k * 6 + i) + 0.05 * blow * k, 0.11 * k, 0.05 * blow * k); show(c, sin(PI * k) ** 0.6 * (t < 5 ? 1 : max(0.3, 1 - (t - 5) / 4))) })
        chest(B, -0.14 * start + 0.1 * blow + 0.02 * shake, 0.1); head(B, h, 0.06 - 0.1 * start + 0.1 * blow + 0.03 * shake, 0.16, -0.12 + 0.05 * shake)
        hold(B, S, 'R', cloth, 0.026, 0.002, 0, [-1.2, 0.1, -0.4, -0.2]); hold(B, S, 'L', cloth, -0.026, 0.002, 0, [-1.2, 0.1, -0.4, -0.2]) } },
  },
  Daikichi: {
    taste: { items: ['ladle'], face: h => sipping(h.t) > 0.5 || loop(h.t, 6) > 3 && loop(h.t, 6) < 4.6 ? { mood: 'happy', shut: 1 } : { mood: 'happy', gy: -0.3 },
      pose(B, S, { ladle }, h) { const { t } = h, up = sipping(t), glad = between(loop(t, 6), 3.2, 4.8), bob = glad * abs(sin(t * 5))
        put(ladle, lerp(0.03, 0.012, up), lerp(S.chestY + 0.01, mouth(S) - 0.02, up), lerp(0.15, face(S) + 0.03, up), 0, 0, 0.05)
        chest(B, 0.05 - 0.1 * up, -0.05); head(B, h, 0.14 - 0.2 * up + 0.05 * bob, 0, 0.08 * up - 0.06 * glad); B.root.position.y += 0.003 * bob
        hold(B, S, 'R', ladle, 0.076, -0.04, 0.004, [-1.2, 0.5, -1.5, -0.2]); arm(B, 'L', 0.35, 0.55, -1.35, -1.0) } },
    slurp: { items: ['ramen', 'sticks'], slow: true, face: h => eating(h.t) > 0.6 ? { mood: 'happy', shut: 1 } : { mood: 'happy', gy: -0.3 },
      pose(B, S, { ramen, sticks }, h) { const { t } = h, up = eating(t), dip = 1 - up
        sit(B, S, h, 0.05 * sin(t * 1.7))
        put(ramen, -0.012, S.chestY - 0.014 + 0.01 * up, 0.128, 0.08); put(sticks, 0.012, S.chestY + lerp(0.034, 0.06, up), 0.134, -0.35, 0, -0.55 + 0.05 * dip * sin(t * 9))
        chest(B, 0.06 + 0.07 * up); head(B, h, 0.1 + 0.12 * up, -0.03, -0.05 + 0.03 * sin(t * PI * 2 / SLURP))
        hold(B, S, 'R', sticks, 0.002, 0.075, 0, HUG); hold(B, S, 'L', ramen, -0.042, 0.016, 0.012, HUG) } },
    // a bowl in each hand, a little dance, held out to whoever is near
    bowls: { items: ['ramen', 'ramen2'], face: { mood: 'excited' },
      pose(B, S, { ramen, ramen2 }, h) { const { t } = h, d = sin(t * 3.1), up = abs(d), k = 1 - h.talk
        put(ramen, 0.128, S.shY + 0.028 + 0.012 * d * k, 0.075, 0.02, 0, -0.05 + 0.04 * d); put(ramen2, -0.112, S.bellyY + 0.034 - 0.012 * d * k, 0.098 + 0.02 * (1 - k), 0.02, 0, 0.05 + 0.04 * d)
        chest(B, -0.04, 0.1 * d * k, -0.05 * d * k); head(B, h, 0, 0.12 * d, 0.07 * d); B.root.position.y += 0.007 * up * k; B.root.rotation.z = 0.035 * d * k
        hold(B, S, 'R', ramen, 0, -0.006, 0, [-1.1, 0.6, -1.5, 0.4]); hold(B, S, 'L', ramen2, 0, -0.006, 0, [-0.4, 0.5, -1.2, 0.1])
        const lift = max(0, d) * k, other = max(0, -d) * k
        B.thL.rotation.x = -0.4 * lift; B.shLn.rotation.x = 0.6 * lift; B.thR.rotation.x = -0.4 * other; B.shRn.rotation.x = 0.6 * other } },
  },
  Fuku: {
    knit: { items: ['knit', 'yarn'], slow: true, face: h => loop(h.t, 11) > 8.6 ? { mood: 'happy', shut: 1 } : { mood: 'happy', gy: -0.4 },
      pose(B, S, { knit, yarn }, h) { const { t } = h, look = between(loop(t, 11), 8.6, 10.8), w = 1 - look, c = sin(t * PI / CLICK * 2)
        sit(B, S, h)
        put(knit, 0.002 * w * c, S.bellyY + 0.036 + 0.035 * look + 0.002 * w * c, 0.128 + 0.012 * look, -0.25 + 0.05 * w * c, 0, 0.05 * w * c); put(yarn, 0.085 + 0.003 * sin(t * 0.8), 0.002 + lapY(S, h), 0.1, 0, 0.3 * sin(t * 0.8), 0)
        chest(B, 0.08); head(B, h, 0.24 - 0.12 * look, 0.05, 0.05 + 0.1 * look)
        hold(B, S, 'R', knit, 0.034, 0.012, 0, HUG); hold(B, S, 'L', knit, -0.034, 0.012, 0, HUG) } },
    // over the seedling bed beside her stall
    water: { items: ['can', 'drops'], face: { mood: 'happy', gy: -0.4 },
      pose(B, S, { can, drops }, h) { const { t } = h, tip = pouring(t), pleased = between(loop(t, POUR), 4.3, 5.4)
        put(can, -0.035, S.bellyY + 0.034 + 0.006 * tip, 0.15, 0, -0.35, -0.05 - 0.37 * tip)
        drops.position.set(0.052, 0, 0.184); drops.children.forEach((c, i) => { const k = loop(t * 1.7 + i * 0.2, 1), top = S.bellyY + 0.03, low = 0.036; c.position.set(0.004 * sin(i * 9), top + (low - top) * k * k, 0.004 * cos(i * 7)); show(c, smooth((tip - 0.7) / 0.2)) })
        chest(B, 0.16 + 0.06 * tip, 0.12); head(B, h, 0.2, 0.2, 0.08 * pleased)
        hold(B, S, 'R', can, -0.058, 0.006, 0, HUG); hold(B, S, 'L', can, -0.03, -0.02, 0.02, HUG) } },
    // sinks a little further with each breath, then starts up
    doze: { items: ['cup', 'zed'], slow: true, face: h => loop(h.t, SNORE * 3) > SNORE * 3 - 0.9 ? { mood: 'happy' } : { mood: 'sleepy', shut: 1 },
      pose(B, S, { cup, zed }, h) { const { t } = h, round = loop(t, SNORE * 3), sink = smooth(round / 9) * (1 - smooth((round - SNORE * 3 + 1) / 0.2)), br = sin(t * 2 * PI / SNORE)
        sit(B, S, h); put(cup, 0, S.bellyY - 0.002 + 0.002 * br, 0.112)
        zed.position.set(0.07, S.headC.y + 0.05, 0.04); zed.children.forEach((c, i) => { const k = loop(t / SNORE + i * 0.22, 1); c.position.set(0.06 * k + 0.008 * sin(k * 9), 0.1 * k, 0); show(c, sin(PI * k) * (0.5 + 0.7 * k) * sink) })
        chest(B, 0.08 + 0.09 * sink + 0.015 * br, 0, 0.06 * sink); head(B, h, 0.08 + 0.22 * sink + 0.03 * br, 0.1 * sink, 0.24 * sink)
        hold(B, S, 'R', cup, 0.02, 0.014, 0.002, HUG); hold(B, S, 'L', cup, -0.02, 0.014, 0.002, HUG) } },
  },
  Ishi: {
    whittle: { items: ['carving', 'knife', 'shavings'], slow: true, face: h => loop(h.t, 10) > 8 ? { mood: 'happy' } : { mood: 'focus', gy: -0.4 },
      pose(B, S, { carving, knife, shavings }, h) { const { t } = h, look = between(loop(t, 10), 8, 9.9), k = loop(t, CARVE) / CARVE, cut = (k < 0.55 ? smooth(k / 0.55) : 1 - smooth((k - 0.55) / 0.45)) * (1 - look)
        sit(B, S, h); put(shavings, 0, lapY(S, h), 0.12)
        put(carving, -0.012, S.bellyY + 0.03 + 0.045 * look, 0.124 + 0.01 * look, 0, -0.4 + 1.2 * look, 0.15); put(knife, 0.03 - 0.02 * cut + 0.03 * look, S.bellyY + 0.046 - 0.012 * cut - 0.02 * look, 0.136, 0.2, 0, 0.95 + 0.2 * cut)
        chest(B, 0.12 - 0.05 * look); head(B, h, 0.28 - 0.14 * look, -0.06, -0.05 + 0.12 * look)
        hold(B, S, 'L', carving, -0.014, -0.004, 0, HUG); hold(B, S, 'R', knife, 0, -0.022, 0, HUG) } },
    crumbs: { items: ['birds', 'crumbs', 'pouch'], slow: true, face: { mood: 'happy', gy: -0.4 },
      pose(B, S, { birds, crumbs, pouch }, h) { const { t } = h, toss = tossing(t), down = lapY(S, h)
        sit(B, S, h); put(crumbs, 0, down, 0.185)
        birds.position.set(0, down, 0.185)
        birds.children.forEach((b, i) => { const [x, z, r] = [[-0.075, 0.02, 0.9], [-0.004, 0.05, -0.5], [0.078, 0.015, -1.1]][i], n = Math.floor(t / 1.7 + i * 0.37), k = loop(t / 1.7 + i * 0.37, 1), hop = beat(k, 0, 0.16), peck = beat(k, 0.3, 0.12) + beat(k, 0.48, 0.12)
          b.position.set(x + 0.012 * sin(n * 2.3 + i), 0.02 * hop + 0.004, z + 0.01 * cos(n * 1.7 + i)); b.rotation.set(0.75 * peck, r + 0.6 * sin(n * 1.9 + i * 2), 0) })
        put(pouch, -0.036, S.bellyY + 0.006, 0.104); chest(B, 0.16 + 0.06 * toss, 0.1); head(B, h, 0.16, 0.1 * sin(t * 0.7), 0.06)
        hold(B, S, 'L', pouch, -0.012, 0.006, 0.006, HUG); arm(B, 'R', lerp(-0.55, -1.05, toss), 0.2 + 0.1 * toss, lerp(-1.1, -0.3, toss), lerp(-0.4, 0.1, toss)) } },
    // up on his toes with his paws out, a stomp to each side, then the chuckle
    bear: { face: h => h.t < 4.2 ? { mood: 'excited' } : { mood: 'laugh', shut: 1 },
      pose(B, S, _, h) { const { t } = h, g = growling(t) * (1 - h.talk), s = sin(t * 3.4), laugh = between(t, 4.2, 60, 0.5), shake = laugh * sin(t * 12)
        crouch(B, S, 0.1 + 0.1 * g, 0.1 * s * g); chest(B, 0.1 * g + 0.02 * shake, 0.12 * s * g, 0.06 * s * g); head(B, h, -0.04 + 0.03 * shake, 0.06 + 0.12 * s * g, 0.1 * g)
        B.root.rotation.z = 0.06 * s * g; B.root.position.y += 0.002 * abs(shake)
        for (const k of ['L', 'R']) arm(B, k, lerp(-0.55, -1.5, g), lerp(0.1, 0.95, g), lerp(-1.3, -1.15 + 0.25 * sin(t * 6.8), g), lerp(-0.7, 0.5, g)) } },
  },
  Shizuka: {
    // the vase stands on her tea table (props/items/market.js); she finds the place for one more sprig
    vase: { items: ['sprig'], face: { mood: 'happy', gy: -0.1 },
      pose(B, S, { sprig }, h) { const { t } = h, k = loop(t, 5), near = between(k, 1.6, 4.2, 0.7)
        put(sprig, lerp(0.045, -0.02, near), S.chestY + lerp(0.012, 0.03, near), lerp(0.15, 0.142, near), 0.1, 0, -0.35 + 0.25 * near)
        chest(B, 0.08, -0.1 * near); head(B, h, 0.12, -0.16 * near, -0.08 + 0.14 * (1 - near))
        hold(B, S, 'R', sprig, 0, -0.012, 0, HUG); arm(B, 'L', -0.3, 0.2, -0.75, -0.2) } },
    fan: { items: ['fan'], face: h => h.t > 0.6 ? { mood: 'laugh', blush: 1 } : { mood: 'happy' },
      pose(B, S, { fan }, h) { const { t } = h, out = smooth(t / 0.4), giggle = between(t, 0.7, 3, 0.4) + 0.4 * between(t, 5, 6.4, 0.4), shake = giggle * sin(t * 14), wave = 0.1 * sin(t * 3.4) * between(t, 3, 60)
        put(fan, 0.016, mouth(S) - 0.088, face(S) + 0.034, -0.1 + wave, 0, 0.2); fan.scale.x *= max(0.08, out)
        chest(B, 0.03 * shake, -0.1); head(B, h, 0.08 + 0.03 * shake, -0.12, 0.1 + 0.03 * shake); B.root.position.y += 0.0015 * abs(shake)
        hold(B, S, 'R', fan, 0, -0.002, 0, [-1.1, 0.4, -1.6, -0.4]); arm(B, 'L', -0.45, 0.1, -1.5, -0.8) } },
    // the one that hangs over her tea table: steadies it, smooths the paper down, then looks if it is straight
    lantern: { items: ['lantern'], face: { mood: 'happy', gy: 0.4 },
      pose(B, S, { lantern }, h) { const { t } = h, up = smooth(t / 1.2), k = loop(t, 5.4), stroke = between(k, 0.4, 3.6, 0.4), down = 0.5 - 0.5 * cos(k * 3.4), look = 1 - stroke
        put(lantern, 0.12, 0.422, 0.15)
        chest(B, -0.06 * up, -0.1 * up); head(B, h, -0.16 * up, -0.22 * up, 0.12 * look - 0.03)
        hold(B, S, 'R', lantern, lerp(0.03, 0.044, stroke), lerp(-0.055, 0.035 - 0.06 * down, stroke), -0.016, [-2.1, 0.3, -0.5, 0]); hold(B, S, 'L', lantern, -0.04, -0.03, -0.01, [-1.7, -0.1, -0.6, -0.2]) } },
  },
  Hana: {
    chain: { items: ['chain'], face: { mood: 'happy', gy: -0.3 },
      pose(B, S, { chain }, h) { const { t } = h, sway = sin(t * 1.9), hold2 = between(loop(t, 8), 5.4, 7.6)
        put(chain, 0, S.chestY - 0.002 + 0.02 * hold2, 0.142 + 0.008 * hold2, 0, 0, 0.06 * sway); chest(B, -0.04, 0, 0.03 * sway); head(B, h, 0.14 - 0.16 * hold2, 0, 0.09 * sway); B.root.rotation.z = 0.02 * sway
        hold(B, S, 'R', chain, 0.08, 0.022, 0, HUG); hold(B, S, 'L', chain, -0.08, 0.022, 0, HUG) } },
    puff: { items: ['stalk', 'puff', 'seeds'], face: h => h.t > 3.2 ? { mood: 'excited', gy: 0.5 } : h.t > 1 ? { mood: 'happy', shut: 1 } : { mood: 'happy' },
      pose(B, S, { stalk, puff, seeds }, h) { const { t } = h, breath = between(t, 0.4, 1.6, 0.4), blow = blowing(t), gone = smooth((t - 1.6) / 1), after = smooth((t - 3) / 0.6)
        const x = 0.012, y = mouth(S) - 0.036 - 0.05 * after, z = face(S) + 0.04
        put(stalk, x, y, z, 0.15, 0, -0.1); put(puff, x + 0.002, y + 0.022, z + 0.003); puff.scale.multiplyScalar(max(0.03, 1 - gone)); if (gone > 0.96) puff.visible = false
        seeds.position.set(x, y + 0.022, z); seeds.children.forEach((c, i) => { const k = max(0, t - 1.6 - i * 0.09), far = 1 - Math.exp(-k * 0.9); c.position.set(0.05 * sin(i * 2.4) * far + 0.012 * sin(k * 2 + i), 0.13 * far * (0.4 + 0.09 * i) + 0.02 * k, 0.2 * far + 0.01 * i); c.rotation.z = 0.4 * sin(k * 2.3 + i); show(c, smooth(k / 0.2) * (1 - smooth((k - 3.4) / 1.2))) })
        chest(B, 0.02 - 0.08 * breath + 0.14 * blow); head(B, h, -0.02 - 0.08 * breath + 0.06 * blow - 0.2 * after, 0, -0.05)
        hold(B, S, 'R', stalk, 0, -0.036, 0, [-1.1, 0.3, -1.5, -0.4]); arm(B, 'L', 0.35 - 0.2 * after, 0.35, -0.4, 0) } },
    bouquet: { items: ['bouquet'], face: h => ({ mood: h.t < 2.4 ? 'excited' : 'happy', blush: 1 }),
      pose(B, S, { bouquet }, h) { const { t } = h, hop = (1 - smooth((t - 1.8) / 0.4)) * abs(sin(t * 5.2)), smell = between(loop(t, 7), 3.4, 5.2), sway = sin(t * 1.7)
        put(bouquet, 0, S.chestY + 0.002 + 0.014 * smell, 0.168 - 0.018 * smell, 0.3, 0, 0.05 * sway); chest(B, 0.08 + 0.05 * smell, 0, 0.02 * sway); head(B, h, -0.06 + 0.22 * smell, 0, 0.1); B.root.position.y += 0.014 * hop
        hold(B, S, 'R', bouquet, 0.01, -0.032, 0, [-1.2, 0.1, -0.5, -0.3]); hold(B, S, 'L', bouquet, -0.01, -0.032, 0, [-1.2, 0.1, -0.5, -0.3]); B.thR.rotation.x = 0.25 * hop; B.shRn.rotation.x = 0.5 * hop } },
  },
  Aiko: {
    laundry: { items: ['laundry'], face: { mood: 'happy' }, walk: true,
      pose(B, S, { laundry }, h) { const { step } = h
        put(laundry, -0.098, S.bellyY - 0.004 + 0.003 * step, 0.052, 0, 0.35, -0.05 + 0.02 * step); chest(B, 0, 0, 0.08); head(B, h, 0, 0.06, -0.05)
        hold(B, S, 'L', laundry, 0, 0.044, 0.05, [-0.5, 0.5, -1.1, -0.3]) } },
    groceries: { items: ['groceries'], face: { mood: 'happy' }, walk: true,
      pose(B, S, { groceries }, h) { const { step } = h
        put(groceries, -0.026, S.chestY - 0.032 + 0.003 * step, 0.114, 0.03, 0.15, 0.02 * step); chest(B, -0.08); head(B, h, -0.02, 0.14, 0.07)
        hold(B, S, 'L', groceries, -0.02, -0.028, 0.036, HUG); hold(B, S, 'R', groceries, 0.046, -0.012, 0.018, HUG) } },
    sock: { items: ['sock'], face: h => h.t > 3.6 ? { mood: 'laugh', shut: 1 } : { mood: 'focus' },
      pose(B, S, { sock }, h) { const { t } = h, puzzled = 1 - smooth((t - 3.4) / 0.5)
        put(sock, 0.09, S.headC.y - 0.034, 0.135, 0, -0.2 + 1.1 * sin(t * 1.4) * puzzled, 0.06 + 0.12 * sin(t * 3)); chest(B, -0.05, 0.1); head(B, h, -0.04, 0.2, 0.17 * (puzzled * 2 - 1))
        hold(B, S, 'R', sock, 0, 0.046, 0, [-1.7, 0.3, -1.0, -0.2]); arm(B, 'L', 0.3, 0.55, -1.35, -1.0) } },
    // one, and turn, and… the festival steps, at her own door (stories/aiko.js). Only a story asks for them.
    steps: { face: h => loop(h.t, 5.6) > 2.6 ? { mood: 'laugh', shut: 1, blush: 1 } : { mood: 'excited', blush: 1 },
      pose(B, S, _, h) { const { t } = h, k = loop(t, 5.6), beatAt = t * PI / 0.52, s = sin(beatAt), up = abs(s), turn = smooth((k - 2.7) / 1.5), out = between(k, 2.5, 4.4, 0.35)
        B.root.rotation.y = 2 * PI * turn + 0.16 * s * (1 - out); B.root.position.y += 0.012 * up; B.root.position.x += 0.022 * s * (1 - out)
        chest(B, -0.05, -0.14 * s * (1 - out), 0.07 * s); head(B, h, -0.06, 0.16 * s * (1 - out), -0.08 * s)
        arm(B, 'R', lerp(-1.15, -0.25, out) - 0.25 * max(0, s), lerp(0.35, 1.2, out), lerp(-0.9, -0.25, out), -0.1); arm(B, 'L', lerp(-0.45, -0.25, out) - 0.35 * max(0, -s), lerp(0.55, 1.2, out), lerp(-0.7, -0.25, out), -0.1)
        const l = max(0, s) * 0.6, r = max(0, -s) * 0.6; B.thL.rotation.x = -l; B.shLn.rotation.x = 0.9 * l; B.thR.rotation.x = -r; B.shRn.rotation.x = 0.9 * r } },
  },
  Tanabe: {
    // deals the letters one by one from the fan in his left hand onto the pile on his knee
    sort: { items: ['letters', 'pile', 'letter'], slow: true, face: { mood: 'focus', gy: -0.3 },
      pose(B, S, { letters, pile, letter }, h) { const { t } = h, k = dealing(t)
        sit(B, S, h); put(letters, -0.026, S.chestY - 0.006, 0.14, -0.3, 0, 0.06); put(pile, 0.055, S.hipY + 0.012, 0.078)
        put(letter, lerp(0.026, 0.058, k), lerp(S.chestY + 0.008, S.hipY + 0.05, k), lerp(0.148, 0.1, k), lerp(-0.3, -1.3, k), 0, lerp(-0.42, 0, k)); letter.scale.multiplyScalar(0.85)
        chest(B, 0.08); head(B, h, 0.22, lerp(-0.1, 0.1, k), 0)
        hold(B, S, 'L', letters, -0.012, -0.022, 0.002, HUG); hold(B, S, 'R', letter, 0.022, -0.004, 0.004, HUG) } },
    squint: { items: ['letter'], face: { mood: 'focus', squint: 1 },
      pose(B, S, { letter }, h) { const { t } = h, far = 0.5 + 0.5 * sin(t * 1.6 - 1.2), tip = 0.35 * between(t, 2.8, 60, 0.6)
        put(letter, 0.012, S.shY + 0.026, lerp(0.162, 0.2, far), -0.25, PI, tip * sin(t * 2.2)); chest(B, 0.04 - 0.16 * far); head(B, h, 0.1, 0, 0.12 + tip * 0.4)
        hold(B, S, 'R', letter, -0.034, -0.012, 0, [-1.3, 0.1, -0.3, -0.1]); hold(B, S, 'L', letter, 0.034, -0.012, 0, [-1.3, 0.1, -0.3, -0.1]) } },
    // too big to see over: leans back, peers round the side, shifts his grip
    parcel: { items: ['parcel'], face: { mood: 'excited' }, walk: true,
      pose(B, S, { parcel }, h) { const { t, step } = h, peer = sin(t * 0.9), shift = beat(loop(t, 5), 0.6, 0.5)
        put(parcel, 0, S.chestY - 0.004 + 0.006 * step + 0.012 * shift, 0.145, -0.06, 0.06, 0.05 * sin(t * 1.3) + 0.03 * step); chest(B, -0.16, 0, -0.03 * step); head(B, h, -0.06, 0.34 * peer, 0.1 * peer); B.root.rotation.z = 0.035 * step
        hold(B, S, 'R', parcel, 0.07, -0.062, 0.01, HUG); hold(B, S, 'L', parcel, -0.07, -0.062, 0.01, HUG) } },
  },
  Hoshino: {
    read: { items: ['book'], walk: true, face: { mood: 'focus', gy: -0.3 },
      pose(B, S, { book }, h) { const { t, step } = h, turn = turning(t)
        put(book, 0, S.shY - 0.012 + 0.002 * step, 0.138, -0.5, PI, 0); chest(B, 0.06); head(B, h, 0.24, 0.06 * sin(t * 0.8), -0.05)
        hold(B, S, 'R', book, lerp(-0.05, 0.03, turn), -0.02 + 0.03 * turn, 0.006 - 0.02 * turn, HUG); hold(B, S, 'L', book, 0.05, -0.02, 0.006, HUG) } },
    // over whatever he is studying there
    magnify: { items: ['glass'], slow: true, face: { mood: 'focus', gy: -0.4 },
      pose(B, S, { glass }, h) { const { t } = h, near = smooth(t / 1.6) * (0.85 + 0.15 * sin(t * 1.1)), x = 0.02 * sin(t * 0.7)
        crouch(B, S, lerp(0.7, 0.95, near), 0.25); put(glass, 0.012 + x, S.chestY - 0.03, 0.15 + 0.018 * near, -0.5, 0, -0.35)
        chest(B, 0.2 + 0.12 * near, 0.1 * x / 0.02); head(B, h, 0.18, 0.05 + 4 * x, 0.06 * near)
        hold(B, S, 'R', glass, 0, -0.03, 0, HUG); arm(B, 'L', -0.45, 0.2, -0.9, -0.2) } },
    // three pages on the wind: a hop and a grab at each, and in the end they come back to him
    chase: { items: ['pages'], face: { mood: 'excited' },
      pose(B, S, { pages }, h) { const { t } = h, k = loop(t / FLUTTER, 1), hop = sin(PI * k) ** 2 * (1 - h.talk), side = Math.floor(t / FLUTTER) % 2 ? 1 : -1
        pages.position.set(0, S.headC.y + 0.1, 0.1); pages.children.forEach((c, i) => { const a = t * (0.9 + 0.13 * i) + i * 2.1; c.position.set(0.17 * sin(a), 0.05 * sin(a * 1.7 + i) + 0.03 * i, 0.06 + 0.07 * cos(a)); c.rotation.set(0.7 * sin(a * 2), 0.6 * cos(a * 1.3), a * 0.6) })
        chest(B, -0.1, 0.12 * side * hop, -0.08 * side * hop); head(B, h, -0.2, 0.3 * side, 0); B.root.position.y += 0.028 * hop; B.root.rotation.x += 0.05
        arm(B, side > 0 ? 'R' : 'L', lerp(-1.2, -2.35, hop), 0.38, lerp(-0.7, -0.1, hop)); arm(B, side > 0 ? 'L' : 'R', -0.7, 0.75, -0.5, 0.1)
        const [up, down] = side > 0 ? ['L', 'R'] : ['R', 'L']; B['th' + up].rotation.x = 0.5 * hop; B['sh' + up + 'n'].rotation.x = 0.75 * hop; B['th' + down].rotation.x = -0.2 * hop; B['sh' + down + 'n'].rotation.x = 0.15 * hop; B['ft' + down].rotation.x = 0.35 * hop } },
  },
  // The forest: Granny Ume at her bench and door, Natsu, and Momo
  Ume: {
    // round and round in the mortar on her workbench, then a pinch to smell
    grind: { items: ['pestle', 'mortar', 'cane'], face: { mood: 'happy', gy: -0.4 },
      pose(B, S, { pestle, mortar, cane }, h) { const { t } = h, a = t * 2 * PI / GRIND, k = grinding(t), bob = 0.004 * sin(a * 2) * k
        put(mortar, 0.004, S.bellyY - 0.022, 0.13); put(pestle, 0.006 + 0.016 * cos(a) * k, S.bellyY + 0.014 + bob, 0.13 + 0.012 * sin(a) * k, 0.2 * sin(a) * k + 0.1, 0, -0.22 - 0.2 * cos(a) * k)
        chest(B, 0.12, 0.03 * cos(a) * k); head(B, h, 0.24, 0.05, 0.05 + 0.03 * sin(a) * k)
        hold(B, S, 'R', pestle, 0, 0.056, 0, HUG); hold(B, S, 'L', mortar, -0.042, 0.03, 0.012, HUG); hangCane(B, S, cane) } },
    // a good deep sniff of the dried bunch. Too good
    sneeze: { items: ['herbs', 'achoo', 'cane'], face: h => h.t < 2 ? { mood: 'happy', shut: 1 } : h.t < 3 ? { mood: 'focus', squint: 1 } : h.t < 3.7 ? { mood: 'laugh', shut: 1 } : { mood: 'happy' },
      pose(B, S, { herbs, achoo, cane }, h) { const { t } = h, sniff = between(t, 0.4, 2, 0.5), wind = between(t, 2.1, 3, 0.35), choo = beat(t, 3, 0.7), after = smooth((t - 3.8) / 0.6)
        put(herbs, 0.03 + 0.05 * choo + 0.03 * after, mouth(S) - 0.03 - 0.03 * choo - 0.05 * after, face(S) + 0.045 + 0.04 * choo, 0.15, 0.2, PI - 0.25)
        achoo.position.set(-0.01, mouth(S) - 0.012, face(S) + 0.075); achoo.children.forEach((c, i) => { const k = min(1, max(0, (t - 3.02 - i * 0.03) / 0.9)); c.position.set(0.055 * sin(i * 2.4) * k, 0.03 * cos(i * 1.7) * k + 0.01 * k, 0.12 * k ** 0.6 + 0.01 * i); show(c, sin(PI * k) * (0.7 + 0.2 * (i % 3))) })
        chest(B, 0.03 * sniff - 0.17 * wind + 0.24 * choo); head(B, h, 0.1 * sniff - 0.26 * wind + 0.32 * choo, 0, 0.05 * after); B.root.position.y += 0.008 * choo
        hold(B, S, 'R', herbs, 0.004, 0.022, 0, [-1.1, 0.3, -1.5, -0.4]); arm(B, 'L', lerp(-0.3, 0.25, choo), 0.2 + 0.4 * choo, -1.25, -0.2); hangCane(B, S, cane) } },
    // her own medicine: the whole face goes, then she nods. It works
    bitter: { items: ['cup', 'cane'], face: h => loop(h.t, 7) < 1.6 ? { mood: 'happy', gy: -0.2 } : loop(h.t, 7) < 4.2 ? { mood: 'focus', shut: 1, squint: 1 } : { mood: 'happy' },
      pose(B, S, { cup, cane }, h) { const { t } = h, k = loop(t, 7), sip = between(k, 0.7, 1.8, 0.4), yuck = between(k, 1.9, 4, 0.25), shiver = yuck * sin(t * 26), nod = between(k, 4.6, 6.2, 0.4) * abs(sin(t * 4))
        put(cup, 0.004, lerp(S.chestY + 0.004, mouth(S) - 0.036, sip) - 0.006 * yuck, lerp(0.135, face(S) + 0.026, sip) + 0.02 * yuck, -0.5 * sip)
        chest(B, 0.04 - 0.08 * sip, 0.03 * shiver); head(B, h, 0.08 - 0.12 * sip + 0.14 * yuck + 0.12 * nod, 0.06 * shiver, 0.16 * yuck); B.root.position.y += 0.004 * yuck
        hold(B, S, 'R', cup, 0.02, 0.014, 0.002, HUG); hold(B, S, 'L', cup, -0.02, 0.014, 0.002, HUG); hangCane(B, S, cane) } },
    // nobody is looking: the cane goes up and her knees remember
    jig: { items: ['cane'], face: h => ({ mood: 'laugh', shut: loop(h.t, 3) > 1.5 ? 1 : 0, blush: 1 }),
      pose(B, S, { cane }, h) { const { t } = h, s = sin(t * PI / STEP), up = abs(s), k = 1 - h.talk, l = max(0, s) * k, r = max(0, -s) * k
        const z = -0.35 - 0.25 * s * k; put(cane, 0.118 - 0.135 * sin(z), S.chestY + 0.05 + 0.135 * cos(z) + 0.012 * up * k, 0.095, 0.12, 0, z); chest(B, -0.06, 0.1 * s * k, 0.06 * s * k); head(B, h, -0.06, 0.1 * s, -0.09 * s); B.root.position.y += 0.011 * up * k; B.root.rotation.z = 0.05 * s * k
        hold(B, S, 'R', cane, 0, -0.135, 0, [-1.6, 0.6, -1.0, 0.2]); arm(B, 'L', 0.35, 0.6, -1.35, -1.0)
        B.thL.rotation.x = -0.75 * l; B.shLn.rotation.x = 0.85 * l; B.thR.rotation.x = -0.75 * r; B.shRn.rotation.x = 0.85 * r } },
  },
  Natsu: {
    // weaves leaves into a ring, holds it up to see if it is round
    crown: { items: ['crown'], face: h => loop(h.t, 9) > 6 ? { mood: 'excited' } : { mood: 'happy', gy: -0.3 },
      pose(B, S, { crown }, h) { const { t } = h, up = between(loop(t, 9), 6, 8.5, 0.6), w = (1 - up) * sin(t * 3.4)
        put(crown, 0, S.chestY + 0.004 + 0.052 * up, 0.145 + 0.02 * up, 0.55 + 0.75 * up, 0.35 * loop(t, 9) + 0.06 * w, 0.05 * w); chest(B, 0.03 - 0.08 * up); head(B, h, 0.2 - 0.18 * up, 0, 0.1 * up)
        crown.updateMatrix(); for (const [k, s] of [['R', 1], ['L', -1]]) { const a = crown.rotation.y; hold(B, S, k, crown, 0.05 * s * cos(a) , 0, 0.05 * s * sin(a), HUG) } } },
    // a blade of grass between her thumbs: one squeak, and then a real tune
    whistle: { items: ['blade', 'notes'], face: h => loop(h.t, 6) < 4.4 ? { mood: 'focus', shut: loop(h.t, 6) > 1.6 ? 1 : 0, blush: 1 } : { mood: 'happy' },
      pose(B, S, { blade, notes }, h) { const { t } = h, k = loop(t, 6), blow = between(k, 0.4, 4.4, 0.4), sway = sin(t * 2.2) * blow
        put(blade, 0, lerp(S.chestY + 0.02, mouth(S) - 0.004, blow), lerp(0.13, face(S) + 0.022, blow), -0.1, 0, 0.1 * sway)
        notes.position.set(0.05, mouth(S) + 0.02, face(S) + 0.02); notes.children.forEach((c, i) => { const u = loop(t * 0.42 + i / 3, 1); c.position.set(0.05 + 0.05 * u + 0.012 * sin(u * 8 + i), 0.13 * u, 0.02); c.rotation.z = 0.25 * sin(u * 7 + i); show(c, sin(PI * u) ** 0.6 * 1.5 * blow) })
        chest(B, -0.03 * blow, 0, 0.03 * sway); head(B, h, 0.06, 0.08 * sway, 0.07 * sway); B.root.rotation.z = 0.015 * sway
        hold(B, S, 'R', blade, 0.01, -0.02, 0.004, [-1.1, 0.35, -1.6, -0.3]); hold(B, S, 'L', blade, -0.01, -0.02, 0.004, [-1.1, 0.35, -1.6, -0.3]) } },
    // up with the sun because Momo was
    yawn: { face: h => h.t > 0.8 && h.t < 3.4 ? { mood: 'laugh', shut: 1 } : h.t < 4 ? { mood: 'sleepy' } : { mood: 'happy', blush: 1 },
      pose(B, S, _, h) { const { t } = h, up = between(t, 0.5, 3.2, 0.8), rub = between(t, 3.9, 5.8, 0.4)
        chest(B, -0.16 * up); head(B, h, -0.2 * up + 0.08 * rub, 0, 0.12 * up - 0.06 * rub); B.root.position.y += 0.008 * up; B.ftL.rotation.x = B.ftR.rotation.x = 0.3 * up
        arm(B, 'R', lerp(-0.3, -2.7, up) - 1.3 * rub, lerp(0.15, 0.5, up) + 0.1 * rub, lerp(-0.5, -0.35, up) - 1.55 * rub, -0.35 * rub); arm(B, 'L', lerp(-0.2, -1.45, up), 0.3 * up + 0.12, lerp(-0.4, -2.0, up), -0.35 * up) } },
    // three hops and a spin for the dress, then a look round
    twirl: { face: h => h.t < 4.4 ? { mood: 'excited' } : { mood: 'laugh', blush: 1 },
      pose(B, S, _, h) { const { t } = h, spin = 4 * PI * smooth((t - 0.5) / 3.6), on = between(t, 0.3, 4, 0.5), shy = between(t, 4.4, 60, 0.4)
        B.root.rotation.y = spin; B.root.position.y += 0.016 * on * abs(sin(t * PI / HOP)); chest(B, -0.05 * on); head(B, h, -0.1 * on + 0.06 * shy, 0.22 * shy * sin(t * 1.8), 0.08)
        for (const [k, s] of [['L', 1], ['R', -1]]) arm(B, k, lerp(-0.2, 0, on) - 0.15 * shy, lerp(0.1, 1.15, on), lerp(-0.3, -0.25, on), -0.15 * on)
        B.thR.rotation.x = 0.7 * on; B.shRn.rotation.x = 0.9 * on } },
  },
  Momo: {
    // the leaf comes up, he creeps a step, and ROAR
    mask: { items: ['mask'], face: h => loop(h.t, 6) > 3 ? { mood: 'laugh', shut: loop(h.t, 6) > 4.6 ? 1 : 0 } : { mood: 'excited' },
      pose(B, S, { mask }, h) { const { t } = h, k = loop(t, 6), on = between(k, 0.4, 4, 0.4), roar = between(k, 1.8, 3.4, 0.3), s = sin(t * 7)
        put(mask, lerp(0.05, 0, on), lerp(S.chestY + 0.02, S.headC.y - 0.014, on), lerp(0.14, face(S) + 0.016, on), lerp(-0.2, 0, on), 0, 0.1 * s * roar * 0.6 + 0.06); chest(B, 0.05 - 0.14 * roar, 0.06 * s * roar); head(B, h, 0, 0.05 * s * roar, 0.05 * s * roar); crouch(B, S, 0.28 * between(k, 0.8, 1.8, 0.3)); B.root.position.y += 0.012 * roar * abs(s)
        mask.scale.setScalar(1.2); hold(B, S, 'R', mask, 0.058, -0.036, -0.012, [-1.3, 0.6, -1.3, 0.1]); hold(B, S, 'L', mask, -0.058, -0.036, -0.012, [-1.3, 0.6, -1.3, 0.1]) } },
    // stone on stone on stone, tongue out, an acorn for the top. It stands, it leans, and he laughs harder than before
    tower: { items: ['tower', 'nextAcorn'], slow: true, face: h => h.t < TOWER.set + 0.3 ? { mood: 'focus', gy: -0.5 } : h.t < TOWER.lean ? { mood: 'excited', gy: -0.3 } : h.t < TOWER.fall + 0.9 ? { mood: 'excited', gy: -0.6 } : { mood: 'laugh', shut: h.t > 9.6 ? 1 : 0, blush: 1 },
      pose(B, S, { tower, nextAcorn }, h) { const { t } = h, place = smooth((t - 2) / (TOWER.set - 2)), set = place > 0.97, glad = between(t, 4, TOWER.lean, 0.35), lean = smooth((t - TOWER.lean) / 0.9), gasp = between(t, TOWER.lean + 0.2, TOWER.fall + 1, 0.25), giggle = smooth((t - TOWER.fall - 1) / 0.5), f = t - TOWER.fall, up = max(glad, 0.55 * gasp)
        for (const [q, s] of [['L', -1], ['R', 1]]) { B['th' + q].rotation.set(-1.75, 0, s * 0.42); B['sh' + q + 'n'].rotation.set(2.15, 0, 0); B['ft' + q].rotation.set(-0.35, 0, 0) }
        const y0 = S.hipY - S.lr[0] - 0.045, down = min(1, max(0, f / 0.42)); B.root.position.y = -y0
        put(tower, 0, y0, 0.2); tower.children.forEach((c, i) => { const w = (lean - 0.5 * between(t, TOWER.lean + 0.3, TOWER.lean + 0.7, 0.2)) * 0.012 * i, k = i ? smooth(down * (1.5 - 0.1 * i)) : 0, out = 0.034 + 0.021 * i, a = [0, 0.5, 2.5, 1.3, 3][i]
          c.position.set(lerp(0.003 * sin(i * 2.7) + w, out * cos(a), k), lerp(PILE[i], i === 4 ? 0.004 : 0, k * k) + 0.02 * sin(PI * k) * (i > 1 ? 1 : 0), lerp(0.002 * cos(i * 3), out * 0.55 * sin(a) + 0.01, k)); c.rotation.set(0, i + 2 * k, -0.16 * lean * i * 0.3 * (1 - k) + (i === 4 ? 1.4 * k : 0)); if (i === 4) c.visible = set })
        put(nextAcorn, lerp(0.075, 0.002, place), y0 + lerp(0.085, 0.0745, place) + 0.03 * sin(PI * place), lerp(0.15, 0.2, place)); if (set) nextAcorn.visible = false
        chest(B, 0.18 - 0.14 * up - 0.08 * giggle, 0, 0.03 * sin(t * 9) * giggle); head(B, h, 0.14 - 0.08 * up - 0.16 * giggle, 0, 0.1 * sin(t * 1.4) * (1 - up) * (1 - giggle)); B.root.position.y += 0.006 * max(glad, giggle) * abs(sin(t * 8))
        if (!set) hold(B, S, 'R', nextAcorn, 0.006, 0.02, -0.004, HUG); else arm(B, 'R', lerp(-0.7, -1.9, up), 0.2 + 0.4 * up, -0.8 + 0.4 * up)
        arm(B, 'L', lerp(-0.7, -1.9, up), 0.2 + 0.4 * up, -0.8 + 0.4 * up) } },
    // a leaf as big as he is, for rain or for no reason
    umbrella: { items: ['umbrella'], face: { mood: 'happy', gy: 0.2 }, walk: true,
      pose(B, S, { umbrella }, h) { const { t, step } = h, s = sin(t * 1.5)
        put(umbrella, 0.03, S.bellyY + 0.012 + 0.003 * step, 0.128, 0, 0.4 * s, -0.05 + 0.05 * s + 0.02 * step); chest(B, -0.05); head(B, h, -0.08, 0.1 * s, 0.05 * s)
        hold(B, S, 'R', umbrella, 0.002, 0.036, 0, HUG); hold(B, S, 'L', umbrella, -0.002, 0.008, 0, HUG) } },
    // it came for the acorn on his cap, and stayed. He does not breathe
    friend: { items: ['squirrel'], face: h => ({ mood: 'excited', gy: 0.5, blush: 1 }),
      pose(B, S, { squirrel }, h) { const { t } = h, look = sin(t * 0.8), nib = max(0, sin(t * 11)) * between(loop(t, 5), 0.5, 3.4, 0.2)
        chest(B, 0); head(B, h, -0.02, 0, 0.03 * look); for (const [k, s] of [['L', 1], ['R', 1]]) arm(B, k, -0.35, 0.75, -0.75, 0.25 + 0.05 * s * sin(t * 5))
        put(squirrel, 0.006, S.headC.y + S.headR.y + 0.082, 0.045, 0.12, 0.5 + 0.35 * look, -0.04 * look); squirrel.children[1].rotation.x = 0.12 * sin(t * 2.6); squirrel.children[2].position.set(0, 0.026 + 0.003 * nib, 0.024); squirrel.children[2].scale.setScalar(0.72) } },
  },
  // The harbour: Gonta, Oharu, Mina, Kenta and the two behind their counters. Then Jiro at the lake
  Gonta: {
    // tea from the flask, a long pour, then both hands round the cup
    flask: { items: ['flask', 'cup', 'trickle'], face: h => loop(h.t, 9) > 4.6 && loop(h.t, 9) < 7 ? { mood: 'happy', shut: 1 } : { mood: 'happy', gy: -0.35 },
      pose(B, S, { flask, cup, trickle }, h) { const { t } = h, k = loop(t, 9), pour = between(k, 0.6, 3.4, 0.5), sip = between(k, 4.5, 7, 0.5)
        put(cup, lerp(-0.034, -0.006, sip), lerp(S.bellyY + 0.018, mouth(S) - 0.034, sip), lerp(0.142, face(S) + 0.03, sip), -0.45 * sip)
        put(flask, lerp(0.085, 0.042, pour), S.bellyY + 0.03 + 0.062 * pour, 0.146, 0, 0, 0.1 + 1.75 * pour)
        put(trickle, -0.024, S.bellyY + 0.07, 0.144); show(trickle, pour > 0.9 ? 1 : 0)
        chest(B, 0.06 - 0.1 * sip); head(B, h, 0.2 - 0.24 * sip, -0.08, 0.04)
        hold(B, S, 'R', flask, 0, -0.016, 0, HUG); hold(B, S, 'L', cup, -0.02, 0.012, 0.002, HUG) } },
    // it knows him by now: down it comes onto his arm for a sprat
    gull: { items: ['gull', 'sprat'], face: h => ({ mood: 'happy', gy: 0.15, gx: 0.4, blush: loop(h.t, 7) > 3 ? 1 : 0 }),
      pose(B, S, { gull, sprat }, h) { const { t } = h, land = smooth(t / 1.3), k = loop(t, 7), peck = between(k, 2, 3, 0.25), flap = max(1 - land, between(k, 4.6, 5.6, 0.3)), w = flap * sin(t * 22)
        arm(B, 'R', -1.15, 0.62, -0.62, 0.3); B.foR.updateWorldMatrix(true, false); B.foR.localToWorld(_c.subVectors(S.hdR, S.elR).multiplyScalar(0.72)); gull.parent.worldToLocal(_c)
        put(gull, _c.x, _c.y + 0.022 + 0.1 * (1 - land), _c.z, 0.35 * peck, -0.75, 0); gull.scale.setScalar(1.15)
        for (const [i, s] of [[1, -1], [2, 1]]) { const g = gull.children[i]; g.position.set(s * lerp(0.016, 0.012, flap), 0.035, -0.004); g.rotation.set(0, lerp(s * 1.35, 0, flap), s * (0.15 + 0.75 * w) * flap - s * 0.12 * (1 - flap)) }
        put(sprat, lerp(0.03, 0.06, peck), S.chestY + 0.045 + 0.02 * peck, 0.15, 0, 0.4, 0.9); show(sprat, 1 - between(k, 2.6, 6.4, 0.2))
        chest(B, -0.02, 0.14); head(B, h, 0.02, 0.4, 0.06); hold(B, S, 'L', sprat, -0.02, -0.004, 0.002, HUG) } },
    // a heavy one. A very heavy one... with laces
    boot: { items: ['fishline', 'boot', 'drops'], face: h => h.t < 2 ? { mood: 'excited', gy: -0.2 } : h.t < 5 ? { mood: 'focus', squint: 1, gy: -0.1 } : { mood: 'laugh', shut: 1 },
      pose(B, S, { fishline, boot, drops }, h) { const { t } = h, up = smooth((t - 0.3) / 1.6), laugh = between(t, 5, 60, 0.4), swing = 0.16 * sin(t * 2.3) * (1 - 0.6 * smooth(t / 6)), y = lerp(S.bellyY, S.headC.y - 0.004, up)
        put(fishline, 0.1, y - 0.128, 0.14, 0, 0, swing * 0.4); put(boot, 0.1 + 0.05 * swing, y - 0.125, 0.142, 0.05, -0.75 + 0.3 * sin(t * 0.9), swing * 1.2)
        drops.position.set(0.1, 0, 0.145); drops.children.forEach((c, i) => { const k = loop(t * 1.3 + i * 0.21, 1), top = y - 0.17; c.position.set(0.012 * sin(i * 5), lerp(top, 0.01, k * k), 0.012 * cos(i * 3)); show(c, t > 1 && t < 9 ? 1.1 : 0) })
        chest(B, -0.06 + 0.02 * laugh * sin(t * 12), 0.08); head(B, h, 0.02 + 0.03 * laugh * sin(t * 12), 0.06, 0.16 * between(t, 2, 5) - 0.08 * laugh)
        hold(B, S, 'R', fishline, 0, 0.128, 0, [-1.7, 0.35, -0.9, -0.2]); arm(B, 'L', 0.4, 0.62, -1.4, -1.0) } },
    // nearly as long as he is wide. It is not finished with him yet
    bigfish: { items: ['bigfish', 'drops'], face: { mood: 'excited', blush: 1 },
      pose(B, S, { bigfish, drops }, h) { const { t } = h, fit = between(loop(t, 5), 2.6, 4, 0.25), w = sin(t * 19) * fit, lift = between(loop(t, 5), 0.2, 2.4, 0.5)
        put(bigfish, 0.012, S.chestY - 0.022 + 0.022 * lift + 0.008 * w, 0.155, 0.05 * w, 0.07 * w, 0.06 + 0.15 * w)
        drops.position.set(0, 0, 0.17); drops.children.forEach((c, i) => { const k = loop(t * 0.9 + i * 0.2, 1); c.position.set(-0.1 + 0.05 * i, lerp(S.chestY - 0.05, 0.01, k * k), 0.004 * i); show(c, 1) })
        chest(B, -0.1 - 0.04 * lift, 0.06 * w, 0.05 * w); head(B, h, -0.04, 0.08 * w, 0.05 + 0.06 * w); crouch(B, S, 0.16)
        hold(B, S, 'R', bigfish, 0.062, -0.036, 0.006, HUG); hold(B, S, 'L', bigfish, -0.075, -0.03, 0.006, HUG) } },
  },
  Oharu: {
    // hands round her mouth, up on her toes, and the whole square knows it is fresh
    hawk: { face: h => between(loop(h.t, 5), 0.6, 2.8, 0.3) > 0.4 ? { mood: 'laugh' } : { mood: 'happy' },
      pose(B, S, _, h) { const { t } = h, k = loop(t, 5), on = between(k, 0.4, 3, 0.4), side = Math.floor(t / 5) % 2 ? 1 : -1, wave = between(k, 3.1, 4.8, 0.35)
        chest(B, -0.1 * on, 0.22 * side * on); head(B, h, -0.08 * on, 0.14 * side * on, 0.05 * wave); B.root.position.y += 0.012 * on; B.ftL.rotation.x = B.ftR.rotation.x = 0.38 * on
        for (const [K, s] of [['R', 1], ['L', -1]]) { arm(B, K, lerp(-0.35, -1.75, on) - 0.9 * wave * (s > 0), lerp(0.3, 0.42, on), lerp(-0.7, -1.75, on) + 0.2 * wave * sin(t * 9) * (s > 0), lerp(0, -0.5, on)) } } },
    // last week's catch, tied on one by one to dry
    dry: { items: ['dryline'], face: h => loop(h.t, 7) > 4.6 ? { mood: 'happy' } : { mood: 'focus', gy: -0.2 },
      pose(B, S, { dryline }, h) { const { t } = h, up = between(loop(t, 7), 4.4, 6.6, 0.6), w = sin(t * 1.9)
        put(dryline, 0, S.chestY + 0.026 + 0.045 * up, 0.15, 0, 0, 0.03 * w); chest(B, 0.04 - 0.08 * up); head(B, h, 0.14 - 0.14 * up, 0.1 * w * (1 - up), 0.06 * up)
        hold(B, S, 'R', dryline, 0.1, 0, 0, HUG); hold(B, S, 'L', dryline, -0.1, 0, 0, HUG) } },
    // it was for sale. It has decided otherwise
    octopus: { items: ['octopus'], face: h => h.t < 6 ? { mood: 'excited', squint: h.t > 2 ? 1 : 0 } : { mood: 'laugh', shut: 1 },
      pose(B, S, { octopus }, h) { const { t } = h, tug = between(t, 1.4, 6, 0.4) * max(0, sin(t * 3.4)), shake = between(t, 1.4, 6) * sin(t * 15)
        arm(B, 'L', -1.25 + 0.05 * shake, 0.55, -0.55, 0.25); B.foL.updateWorldMatrix(true, false); B.foL.localToWorld(_c.subVectors(S.hdL, S.elL).multiplyScalar(0.8)); octopus.parent.worldToLocal(_c)
        put(octopus, _c.x, _c.y + 0.034, _c.z + 0.004, -0.1, 0.5, 0.18 + 0.05 * shake); octopus.children[0].scale.set(1 - 0.08 * tug, 1 + 0.2 * tug, 1 - 0.08 * tug); octopus.children[1].scale.set(1 + 0.1 * tug, 1, 1 + 0.1 * tug); octopus.children[1].rotation.y = 0.12 * sin(t * 2)
        chest(B, -0.1 - 0.08 * tug, -0.12, 0.05 * shake); head(B, h, -0.04, -0.3, 0.1); hold(B, S, 'R', octopus, 0.016, 0.066 + 0.012 * tug, 0.008, [-1.2, 0.1, -1.0, -0.6]) } },
    // one sprat, one very polite cat
    cat: { items: ['sprat'], floor: ['cat'], face: { mood: 'laugh', shut: 1, blush: 1 },
      pose(B, S, { sprat, cat }, h) { const { t } = h, k = loop(t, 6), dangle = 1 - between(k, 3.2, 6, 0.4), reach = between(k, 1.4, 3, 0.4)
        put(cat, 0.15, 0, 0.13, 0, -0.75, 0); cat.scale.setScalar(1.15); cat.children[1].position.set(0, 0.012, -0.022); cat.children[1].rotation.y = 0.3 * sin(t * 2.4); cat.children[0].rotation.x = -0.16 * reach; cat.children[0].position.y = 0.006 * reach
        crouch(B, S, 0.5); chest(B, 0.3, 0.2); head(B, h, 0.12, 0.25, 0.1); put(sprat, 0.092, S.bellyY + 0.004 - 0.022 * reach + 0.004 * sin(t * 5), 0.17, 0, -0.4, PI / 2 + 0.15 * sin(t * 4)); show(sprat, dangle)
        hold(B, S, 'R', sprat, -0.03, 0, 0, HUG); hold(B, S, 'L', B.thL, -0.004, -0.035, 0.04, HUG) } },
  },
  Mina: {
    // arms out, across, up: spelling hello to whoever is out there
    flags: { items: ['flagR', 'flagL'], face: h => loop(h.t, 6) > 4.6 ? { mood: 'laugh', shut: 1 } : { mood: 'happy', gy: 0.15 },
      pose(B, S, { flagR, flagL }, h) { const { t } = h, n = Math.floor(t / 1.5), u = smooth(loop(t, 1.5) / 0.35), at = i => [[1.55, 0.75], [2.45, 1.55], [0.75, 2.45], [2.35, 2.35]][((i % 4) + 4) % 4], a = lerp(at(n - 1)[0], at(n)[0], u), b = lerp(at(n - 1)[1], at(n)[1], u)
        chest(B, -0.04, 0.05 * sin(t)); head(B, h, -0.05, 0.08 * sin(t * 0.9), 0.04)
        for (const [K, s, f, q] of [['R', 1, flagR, a], ['L', -1, flagL, b]]) { const c = max(0, 1.45 - abs(q)), r = 0.098, x = s * (S.shR.x + r * sin(q)), y = S.shY - r * cos(q); put(f, x, y, 0.05 + 0.03 * c, 0.1, s < 0 ? PI : 0, (s < 0 ? 1 : -1) * (PI - q) * (s < 0 ? -1 : 1)); f.scale.setScalar(0.92); hold(B, S, K, f, 0, -0.022, 0, [0, s * q * s, -0.1, 0]) } } },
    // where the green bits are, and where she means to go
    chart: { items: ['chart'], face: h => loop(h.t, 8) > 5.4 ? { mood: 'excited' } : { mood: 'focus', gy: -0.35, gx: 0.25 * sin(h.t * 1.3) },
      pose(B, S, { chart }, h) { const { t } = h, up = between(loop(t, 8), 5.2, 7.6, 0.5), w = 0.04 * sin(t * 2.7)
        put(chart, 0, S.chestY - 0.006 + 0.012 * up, 0.165, 0.42 + w, PI, 0.03 * sin(t * 1.4)); chest(B, 0.06 - 0.08 * up); head(B, h, 0.22 - 0.24 * up, 0.12 * sin(t * 1.3) * (1 - up), 0.05)
        hold(B, S, 'R', chart, -0.094, -0.036, 0.014, HUG); hold(B, S, 'L', chart, 0.094, -0.036, 0.014, HUG) } },
    // over, under, through... and round both her wrists
    tangle: { items: ['tangle'], face: h => h.t < 5 ? { mood: 'focus', gy: -0.4 } : { mood: 'laugh', shut: 1, blush: 1 },
      pose(B, S, { tangle }, h) { const { t } = h, tug = between(t, 0.8, 4.8, 0.4), w = sin(t * 8) * tug
        put(tangle, 0.004 * w, S.chestY - 0.012 + 0.006 * abs(w), 0.135, 0.1, 0.05 * w, 0.12 * w); chest(B, 0.06, 0.07 * w, 0.04 * w); head(B, h, 0.22 - 0.14 * smooth((t - 5) / 0.5), 0.05 * w, 0.14 * smooth((t - 5) / 0.5))
        hold(B, S, 'R', tangle, 0.05, 0, 0.0, [-0.7, 0.45, -1.3, -0.3]); hold(B, S, 'L', tangle, -0.05, 0, 0.0, [-0.7, 0.45, -1.3, -0.3]) } },
    // somebody wrote this a long way away
    bottle: { items: ['bottle', 'message'], face: h => h.t < 4 ? { mood: 'excited', gy: 0.1 } : { mood: 'happy', gy: -0.3, blush: 1 },
      pose(B, S, { bottle, message }, h) { const { t } = h, read = smooth((t - 3.8) / 0.8), shake = between(t, 0.8, 3, 0.3) * sin(t * 14)
        put(bottle, lerp(0.074, 0.098, read), lerp(S.chestY + 0.052, S.bellyY + 0.02, read) + 0.004 * shake, lerp(0.15, 0.1, read), 0.1, 0, lerp(-0.35, -0.16, read) + 0.1 * shake)
        put(message, -0.026, S.chestY + 0.008, 0.155, -0.35, 0.12, 0.05); message.rotation.set(0.3, PI + 0.15, -0.05); show(message, read)
        chest(B, -0.05 + 0.08 * read); head(B, h, -0.08 + 0.26 * read, 0.08 - 0.12 * read, 0.08); hold(B, S, 'R', bottle, 0, 0.034 - 0.05 * (1 - read), 0.012, [-1.2, 0.3, -1.2, -0.2]); if (read > 0.05) hold(B, S, 'L', message, 0.03, -0.022, 0.004, HUG); else arm(B, 'L', -0.9, 0.15, -1.5, -0.35) } },
  },
  Kenta: {
    // it waves first
    crab: { items: ['crab'], face: h => ({ mood: 'excited', gy: -0.2, shut: loop(h.t, 6) > 4.8 ? 1 : 0 }),
      pose(B, S, { crab }, h) { const { t } = h, k = loop(t, 6), wave = between(k, 1, 4, 0.3), bob = 0.004 * abs(sin(t * 4))
        put(crab, 0, S.chestY + 0.012 + bob, 0.148, 0.15, 0.25 * sin(t * 0.9), 0.05 * sin(t * 3)); crab.scale.setScalar(1.1)
        for (const [i, s] of [[1, -1], [2, 1]]) { const c = crab.children[i]; c.position.set(s * 0.021, 0.002, 0.01); c.rotation.z = s * -0.25 + s * 0.45 * wave * sin(t * 7 + (s > 0 ? 0 : PI)) }
        chest(B, 0.04); head(B, h, 0.16, 0, 0.12 * sin(t * 1.7)); hold(B, S, 'R', crab, 0.024, -0.017, 0.004, HUG); hold(B, S, 'L', crab, -0.024, -0.017, 0.004, HUG) } },
    // up the big wave, down the other side
    boat: { items: ['boat'], face: h => ({ mood: 'excited', gy: 0.15, gx: 0.4 * sin(h.t * 1.6) }),
      pose(B, S, { boat }, h) { const { t } = h, a = sin(t * 1.6), y = sin(t * 3.2 + 0.6), k = 1 - 0.8 * h.talk
        put(boat, 0.05 + 0.06 * a * k, S.shY + 0.034 + 0.024 * y * k, 0.135, 0, 0, 0.34 * cos(t * 3.2 + 0.6) * k); boat.scale.setScalar(1.1); chest(B, -0.06, 0.22 * a * k, -0.05 * a * k); head(B, h, -0.1, 0.24 * a, 0.05 * a); B.root.position.y += 0.006 * abs(a) * k
        hold(B, S, 'R', boat, 0, -0.02, 0, [-1.5, 0.3, -0.7, 0]); arm(B, 'L', 0.15, 1.05 + 0.12 * a, -0.25, 0) } },
    // he only wanted to look inside
    pail: { items: ['pail', 'weed', 'splash'], face: h => h.t < 1.5 ? { mood: 'happy', gy: -0.4 } : h.t < 3.4 ? { mood: 'focus', shut: 1, squint: 1 } : { mood: 'laugh', blush: 1 },
      pose(B, S, { pail, weed, splash }, h) { const { t } = h, peek = between(t, 0.3, 1.5, 0.4), hit = beat(t, 1.45, 0.7), shake = between(t, 2.2, 3.6, 0.3) * sin(t * 20), top = crownY(S)
        put(pail, 0, S.bellyY + 0.034, 0.128, 0.16 * peek, 0, 0.04 * shake); pail.scale.setScalar(1.1)
        put(weed, 0.004, top + 0.012, 0.012, 0.14 + 0.02 * shake, 0.05 * shake, 0.1 * shake); show(weed, 1.4 * smooth((t - 1.7) / 0.25))
        splash.position.set(0, S.bellyY + 0.07, 0.14); splash.children.forEach((c, i) => { const k = min(1, max(0, (t - 1.45 - 0.04 * i) / 1)); c.position.set(0.12 * sin(i * 2.2) * k, 0.26 * sin(PI * min(1, k * 1.05)) - 0.12 * k * k, 0.05 * cos(i * 1.3) * k); show(c, k > 0 && k < 1 ? 1.5 : 0) })
        chest(B, 0.12 * peek - 0.16 * hit, 0, 0.04 * shake); head(B, h, 0.3 * peek - 0.16 * hit, 0.16 * shake, 0.06 * smooth((t - 3.4) / 0.5)); B.root.position.y += 0.012 * hit
        hold(B, S, 'R', pail, 0.036, 0.002, 0.004, HUG); hold(B, S, 'L', pail, -0.036, 0.002, 0.004, HUG) } },
    // captain of the whole pier
    pirate: { items: ['sword', 'paperhat'], face: h => loop(h.t, 6) > 3.6 ? { mood: 'laugh' } : { mood: 'excited' },
      pose(B, S, { sword, paperhat }, h) { const { t } = h, k = loop(t, 6), slash = sin(PI * smooth((k - 1) / 0.5)) + sin(PI * smooth((k - 1.8) / 0.5)), up = between(k, 3.2, 6, 0.4), w = 1 - h.talk, z = lerp(-0.85, -0.2, up) + 1.2 * slash * w
        put(sword, 0.125 + 0.01 * up - 0.05 * slash * w, S.chestY + 0.02 + 0.09 * up, 0.13 - 0.03 * up, 0.35 * (1 - up), 0, z); put(paperhat, 0.004, crownY(S) - 0.018, 0.088, -0.1, 0.03, 0.05); paperhat.scale.setScalar(1.12)
        chest(B, -0.08, 0.2 - 0.35 * slash * w, 0); head(B, h, -0.05, -0.1, 0.05); B.thL.rotation.x = -0.42; B.shLn.rotation.x = 0.45; B.root.rotation.y = 0.12
        hold(B, S, 'R', sword, 0, -0.012, 0, [-1.4, 0.6, -0.7, 0.2]); arm(B, 'L', 0.4, 0.62, -1.4, -1.0) } },
  },
  Nagi: {
    // where did the best lure go? He was just holding it
    hooked: { items: ['lure'], face: h => h.t < 4.6 ? { mood: 'focus', gx: 0.5 * sin(h.t * 1.8), gy: 0.2 } : { mood: 'laugh', shut: 1, blush: 1 },
      pose(B, S, { lure }, h) { const { t } = h, look = between(t, 0.4, 4.4, 0.4), found = smooth((t - 4.4) / 0.4), y = S.headC.y + 0.05
        put(lure, 0.066 + 0.004 * sin(t * 3), y, face(S) + 0.024, 0, 0.25, 0.22 * sin(t * 3)); lure.scale.setScalar(1.25)
        chest(B, 0.02, 0.18 * sin(t * 1.8) * look); head(B, h, 0.05 - 0.05 * found, 0.3 * sin(t * 1.8) * look, 0.12 * found)
        if (t < 4.2) { arm(B, 'R', -0.62 + 0.1 * sin(t * 9), 0.05, -1.35, -0.5); arm(B, 'L', -0.5 - 0.1 * sin(t * 9), 0.05, -1.4, -0.5) } else { hold(B, S, 'R', lure, 0.006, -0.012, 0.01, [-2.3, 0.7, -1.2, -0.2]); arm(B, 'L', 0.35, 0.6, -1.35, -1.0) } } },
    // "this long. No... this long"
    whopper: { face: h => ({ mood: loop(h.t, 7) > 4 ? 'laugh' : 'excited', gx: 0.35 * sin(h.t * 0.9) }),
      pose(B, S, _, h) { const { t } = h, k = loop(t, 7), w = lerp(0.12, 1, smooth((k - 0.6) / 0.6) * 0.45 + smooth((k - 2.4) / 0.6) * 0.55) * smooth((7 - k) / 0.5), b = 0.05 * sin(t * 6)
        chest(B, -0.05 - 0.07 * w, 0.06 * sin(t)); head(B, h, -0.02, 0.18 * sin(t * 0.9), 0.05); B.root.position.y += 0.005 * w * abs(sin(t * 3))
        for (const K of ['R', 'L']) arm(B, K, lerp(-0.75, -0.95, w) + b * (K === 'R' ? 1 : -1), lerp(0.05, 1.05, w), lerp(-0.95, -0.35, w), lerp(-0.3, 0.1, w)) } },
  },
  Mio: {
    // so fresh that it still has plans
    slippery: { items: ['mack'], face: h => h.t < 5.4 ? { mood: 'excited', gy: 0.3 } : { mood: 'laugh', shut: 1 },
      pose(B, S, { mack }, h) { const { t } = h, live = smooth((5.4 - t) / 0.3), n = Math.floor(t / 0.9), k = loop(t, 0.9) / 0.9, side = n % 2 ? 1 : -1, x = lerp(-side, side, k) * 0.052 * live, up = 0.06 * sin(PI * k) * live
        put(mack, x, S.chestY + 0.004 + up, 0.165, 0.4 * sin(t * 17) * live, 0.12 * side, lerp(0.12, 0.7 * sin(t * 9), live)); mack.scale.setScalar(1.05)
        chest(B, -0.05 * live, 0.2 * side * (k - 0.5) * live); head(B, h, -0.02 - 2 * up, 0.2 * side * (k - 0.5), 0.07)
        if (live < 0.5) { hold(B, S, 'R', mack, 0.034, -0.014, 0.008, HUG); hold(B, S, 'L', mack, -0.034, -0.014, 0.008, HUG) } else for (const [K, s] of [['R', 1], ['L', -1]]) { const grab = side * s > 0 ? k : 1 - k; arm(B, K, -0.95 - 0.35 * grab, lerp(0.5, 0.1, grab), -1.05, -0.2) } } },
    // she waves, it waves
    lobster: { items: ['lobster'], face: h => ({ mood: 'happy', blush: 1, shut: loop(h.t, 5) > 3.8 ? 1 : 0, gx: 0.3 }),
      pose(B, S, { lobster }, h) { const { t } = h, k = loop(t, 5), hi = between(k, 0.6, 3.4, 0.35), w = sin(t * 7) * hi
        put(lobster, -0.108, S.chestY - 0.004, 0.13, 0, 0.18, 0.04 * w); for (const [i, s] of [[1, -1], [2, 1]]) { const c = lobster.children[i]; c.position.set(s * 0.016, 0.014, 0.004); c.rotation.z = -s * (0.12 + 0.32 * w * s) }
        chest(B, -0.03, -0.08); head(B, h, 0.02, -0.16, 0.1 + 0.03 * w); hold(B, S, 'L', lobster, 0.006, -0.036, -0.008, [-0.9, 0.5, -1.0, 0]); arm(B, 'R', -1.95, 0.62, -0.95, 0.25 * w) } },
  },
  Jiro: {
    // which one today? The red one. It is always the red one
    flies: { items: ['tin', 'fly'], face: h => loop(h.t, 8) > 2.4 && loop(h.t, 8) < 5.6 ? { mood: 'focus', squint: 1, gy: 0.1 } : { mood: 'happy', gy: -0.35 },
      pose(B, S, { tin, fly }, h) { const { t } = h, up = between(loop(t, 8), 1.8, 5.8, 0.7), pick = between(loop(t, 8), 0.4, 1.8, 0.3)
        put(tin, -0.03, S.bellyY + 0.024, 0.13, 0.12, 0.15, 0); put(fly, lerp(0, 0.066, up), lerp(S.bellyY + 0.046 + 0.004 * pick * sin(t * 6), S.headC.y - 0.03, up), lerp(0.136, face(S) + 0.05, up), 0, 0.5 * sin(t * 1.2) * up, 0.2); fly.scale.setScalar(1.25)
        chest(B, 0.05 - 0.05 * up); head(B, h, 0.24 - 0.2 * up, 0.05, -0.1 * up); hold(B, S, 'L', tin, -0.02, -0.009, 0.004, HUG); hold(B, S, 'R', fly, 0.006, -0.012, -0.002, [-1.1, 0.3, -1.4, -0.35]) } },
    // do not move. Do not even breathe
    dragonfly: { keeps: true, items: ['dragonfly'], face: h => ({ mood: h.t < 2 ? 'happy' : 'excited', gy: 0.35, gx: -0.25, blush: 1 }),
      pose(B, S, { dragonfly }, h) { const { t } = h, land = smooth(t / 1.8), hum = max(1 - land, between(loop(t, 8), 6, 7.2, 0.3)), w = sin(t * 60)
        arm(B, 'L', -1.5, 0.12, -0.7, -0.22); B.foL.updateWorldMatrix(true, false); B.foL.localToWorld(_c.subVectors(S.hdL, S.elL).multiplyScalar(1.12)); dragonfly.parent.worldToLocal(_c)
        put(dragonfly, _c.x + 0.05 * (1 - land) * sin(t * 5), _c.y + 0.018 + 0.07 * (1 - land) + 0.012 * hum, _c.z + 0.012, 0.75, 0.75, 0.05); dragonfly.scale.setScalar(1.9)
        for (const [i, s] of [[1, -1], [2, 1]]) { const c = dragonfly.children[i]; c.position.set(s * 0.003, 0.004, 0.006); c.rotation.z = s * (0.14 + 0.6 * w * hum) }
        chest(B, 0.02, -0.06); head(B, h, 0.04, -0.12, 0.1) } },
    // the float is still. So, very soon, is he
    nod: { keeps: true, items: ['zed'], face: h => h.t < 9.4 ? { mood: 'sleepy', shut: 1 } : { mood: 'excited' },
      pose(B, S, { zed }, h) { const { t } = h, wake = smooth((t - 9.3) / 0.25), sleep = smooth(t / 1.6) * (1 - wake), dip = loop(t, 3.1) / 3.1, drop = sleep * (0.24 + 0.24 * dip * dip), start = beat(t, 9.3, 0.8)
        chest(B, 0.1 * sleep - 0.12 * start); head(B, h, drop - 0.16 * start, 0.06, 0.14 * sleep); B.root.position.y += 0.01 * start
        zed.position.set(0.06, S.headC.y + 0.06, 0.06); zed.children.forEach((c, i) => { const k = loop(t * 0.33 + i / 3, 1); c.position.set(0.05 * k + 0.01 * sin(k * 7), 0.13 * k, 0); show(c, sin(PI * k) * sleep * 1.3) }) } },
    // nobody but the fish, and they never tell
    flute: { items: ['flute', 'notes'], slow: true, face: h => ({ mood: 'happy', shut: 1, blush: 1 }),
      pose(B, S, { flute, notes }, h) { const { t } = h, sway = sin(t * 1.3), k = 1 - h.talk
        put(flute, 0.004, mouth(S) - 0.008 - 0.06 * h.talk, face(S) + 0.017, 0.1, 0.2, -0.1 + 0.03 * sway); chest(B, -0.02, 0.06 * sway * k, 0.04 * sway * k); head(B, h, 0.05, 0.1, 0.07 * sway); B.root.rotation.z = 0.018 * sway * k
        notes.position.set(0.12, mouth(S) + 0.03, face(S)); notes.children.forEach((c, i) => { const u = loop(t * 0.3 + i / 3, 1); c.position.set(0.05 * u + 0.014 * sin(u * 8 + i), 0.13 * u, 0.01); c.rotation.z = 0.25 * sin(u * 7 + i); show(c, sin(PI * u) ** 0.6 * 1.5 * k) })
        hold(B, S, 'L', flute, 0.045, -0.008, 0.008, [-1.3, 0.1, -1.5, -0.5]); hold(B, S, 'R', flute, 0.108, -0.008, 0.004, [-1.3, 0.6, -1.4, -0.1]) } },
  },
  // The farm and the mill
  Tetsuo: {
    // a few slow strokes, then he tries the edge against the light
    sharpen: { items: ['sickle', 'whetstone'], face: h => loop(h.t, 7) > 5 ? { mood: 'happy', gy: 0.1 } : { mood: 'focus', gy: -0.35 },
      pose(B, S, { sickle, whetstone }, h) { const { t } = h, look = 1 - rubbing(t), w = (1 - look) * sin(2 * PI * t / RUB)
        put(sickle, lerp(0.034, 0.06, look), lerp(S.bellyY + 0.052, S.chestY + 0.03, look), 0.158, 0.1, 0, lerp(1.35, 0.35, look))
        put(whetstone, lerp(-0.004 + 0.018 * w, -0.045, look), lerp(S.bellyY + 0.05, S.bellyY + 0.034, look), 0.172 - 0.02 * look, 0.2, 0.15, 0.1)
        chest(B, 0.07 - 0.06 * look, 0.03 * w); head(B, h, 0.22 - 0.2 * look, -0.16 * look, 0.05 + 0.06 * look)
        hold(B, S, 'R', sickle, 0, -0.04, 0, HUG); hold(B, S, 'L', whetstone, -0.02, -0.002, 0, HUG) } },
    // lunch from home. Sachi puts the plum in the middle
    onigiri: { items: ['lunch', 'onigiri'], face: h => eating(h.t) > 0.5 ? { mood: 'happy', shut: 1 } : { mood: 'happy', gy: -0.2 },
      pose(B, S, { lunch, onigiri }, h) { const { t } = h, bite = eating(t); sit(B, S, h)
        put(lunch, -0.018, S.hipY + 0.032, 0.118, 0.04); put(onigiri, lerp(0.05, 0.012, bite), lerp(S.chestY + 0.006, mouth(S) - 0.026, bite), lerp(0.128, face(S) + 0.026, bite), -0.15, -0.1, 0.06)
        chest(B, 0.08); head(B, h, 0.08 + 0.05 * bite, 0, 0.03 * sin(t * 6) * bite); hold(B, S, 'R', onigiri, 0.022, -0.016, 0, HUG); hold(B, S, 'L', lunch, -0.036, 0, 0.01, HUG) } },
    // everybody has seen it but him
    frog: { items: ['frog'], face: h => ({ mood: 'happy', gx: 0.5 * sin(h.t * 1.3), gy: 0.35 }),
      pose(B, S, { frog }, h) { const { t } = h, k = loop(t, 4), croak = between(k, 0.8, 2, 0.2), look = sin(t * 1.3)
        head(B, h, -0.06, 0.16 * look, 0.05 * look); chest(B, -0.03, 0.08 * look); put(frog, 0.012, S.headC.y + S.headR.y + 0.078, 0.03, 0.06, 0.3, -0.05 * look); frog.scale.setScalar(1.6)
        frog.children[1].position.set(0, 0.0125, 0.0165); frog.children[1].scale.setScalar(0.55 + 0.75 * croak * (0.8 + 0.2 * sin(t * 24)))
        arm(B, 'R', -0.55, 0.12, -2.05 + 0.08 * sin(t * 5), -0.5); arm(B, 'L', 0.35, 0.6, -1.35, -1.0) } },
    // the crow sat down, so now he cannot move
    crow: { items: ['crow'], face: h => h.t < 3 ? { mood: 'focus', gx: 0.3 } : { mood: 'excited', gx: 0.9, gy: 0.15 },
      pose(B, S, { crow }, h) { const { t } = h, land = smooth((t - 1) / 1.2), k = loop(t, 6), caw = between(k, 3.4, 4.4, 0.15), flap = max(1 - land, 0.6 * caw), w = flap * sin(t * 20), sway = 0.02 * sin(t * 1.6)
        for (const [K, s] of [['R', 1], ['L', -1]]) arm(B, K, 0, 1.46 + s * sway, -0.05, 0.05)
        B.foR.updateWorldMatrix(true, false); B.foR.localToWorld(_c.subVectors(S.hdR, S.elR).multiplyScalar(0.6)); crow.parent.worldToLocal(_c)
        put(crow, _c.x, _c.y + 0.02 + 0.12 * (1 - land), _c.z, -0.12 * caw, -0.6, 0); crow.scale.setScalar(1.2)
        for (const [i, s] of [[1, -1], [2, 1]]) { const g = crow.children[i]; g.position.set(s * lerp(0.016, 0.012, flap), 0.035, -0.004); g.rotation.set(0, lerp(s * 1.35, 0, flap), s * (0.15 + 0.75 * w) * flap - s * 0.12 * (1 - flap)) }
        chest(B, -0.02, 0, sway); head(B, h, 0, 0.22 * land, sway) } },
  },
  Sachi: {
    // every sprout gets a song
    sing: { items: ['seedling', 'notes'], face: h => loop(h.t, 4) < 2.9 ? { mood: 'laugh', shut: 1 } : { mood: 'happy', gy: -0.3 },
      pose(B, S, { seedling, notes }, h) { const { t } = h, s = sin(t * 2.1)
        put(seedling, 0.008 * s, S.chestY - 0.016, 0.142, 0.05, 0.1, 0.07 * s); notes.position.set(0.09, S.headC.y - 0.02, 0.06); notes.children.forEach((c, i) => { const k = loop(t * 0.38 + i / 3, 1); c.position.set(0.02 + 0.05 * k + 0.012 * sin(k * 9 + i), 0.13 * k, 0); show(c, 1.25 * sin(PI * k)) })
        chest(B, 0.02, 0, 0.05 * s); head(B, h, 0.08, 0, 0.12 * s); hold(B, S, 'R', seedling, 0.016, -0.006, 0.006, HUG); hold(B, S, 'L', seedling, -0.016, -0.006, 0.006, HUG) } },
    // over one, under one, pull it snug
    weave: { items: ['reedbasket', 'reed'], face: h => loop(h.t, 6) > 4.6 ? { mood: 'happy' } : { mood: 'focus', gy: -0.4 },
      pose(B, S, { reedbasket, reed }, h) { const { t } = h, k = loop(t, 2), pull = between(k, 0.9, 1.7, 0.3), y = S.hipY + 0.024; sit(B, S, h)
        put(reedbasket, -0.012, y, 0.126, 0.22, 0.6 * Math.floor(t / 2) + 0.6 * smooth((k - 1.6) / 0.4), 0.02); put(reed, 0.02, y + 0.034, 0.16, 0, -0.1, 0.12 + 0.35 * pull); reed.scale.x = 0.75 + 0.3 * pull
        chest(B, 0.12); head(B, h, 0.24, -0.04, 0.05); hold(B, S, 'R', reed, 0.07, -0.004, 0.004, HUG); hold(B, S, 'L', reedbasket.parent, -0.056, y + 0.026, 0.14, HUG) } },
    // it let go rather suddenly
    weed: { items: ['tuft', 'muddrops'], face: h => h.t < 2.4 ? { mood: 'focus', squint: 1, gy: -0.4 } : h.t < 3.6 ? { mood: 'excited', gy: 0.3 } : { mood: 'laugh', shut: 1, blush: 1 },
      pose(B, S, { tuft, muddrops }, h) { const { t } = h, pop = smooth((t - 2.4) / 0.3), tug = (1 - pop) * max(0, sin(t * 4.5)), tip = between(t, 2.4, 4.1, 0.35), laugh = smooth((t - 4) / 0.4) * sin(t * 12), w = tip * sin(t * 11)
        crouch(B, S, 0.55 * (1 - pop) + 0.1 * tip); chest(B, lerp(0.42 - 0.12 * tug, -0.1 - 0.12 * tip + 0.02 * laugh, pop)); head(B, h, lerp(0.05, -0.1 - 0.08 * tip + 0.03 * laugh, pop), 0.08 * pop, 0.08 * pop)
        B.root.rotation.x -= 0.16 * tip; B.root.position.z -= 0.02 * pop; if (tip > 0.05) { B.thR.rotation.x = lerp(B.thR.rotation.x, -0.75, tip); B.shRn.rotation.x = lerp(B.shRn.rotation.x, 0.5, tip) }
        put(tuft, lerp(0, 0.07, pop) + 0.006 * w, lerp(S.hipY - 0.03 + 0.012 * tug, S.headC.y - 0.004, pop), lerp(0.16, 0.12, pop), 0, 0, -0.2 * pop + 0.03 * laugh); tuft.scale.setScalar(1.15)
        muddrops.position.set(0.04, S.shY, 0.14); muddrops.children.forEach((c, i) => { const k = min(1, max(0, (t - 2.4) / 0.9)); c.position.set((i - 1.5) * 0.085 * k, 0.12 * sin(PI * k) - 0.18 * k, 0.03 * k); show(c, k > 0 && k < 1 ? 1.5 : 0) })
        hold(B, S, 'R', tuft, 0.006, 0.018, 0, pop > 0.5 ? [-1.8, 0.5, -0.9, 0] : HUG); if (pop < 0.5) hold(B, S, 'L', tuft, -0.008, 0.032, 0, HUG); else arm(B, 'L', -0.2 + 0.5 * w, lerp(0.7, 1.25, tip), -0.35, 0) } },
    // they have decided whose they are
    ducklings: { floor: ['ducklings'], face: h => ({ mood: 'laugh', shut: loop(h.t, 5) > 2 ? 1 : 0, blush: 1 }),
      pose(B, S, { ducklings }, h) { const { t } = h; crouch(B, S, 0.55); chest(B, 0.3, 0.16); head(B, h, 0.1, 0.2, 0.09)
        ;[[0.115, 0.15, -0.75], [0.185, 0.115, -0.95], [0.245, 0.05, -1.1], [0.29, -0.03, -1.2]].forEach(([x, z, a], i) => { const c = ducklings.children[i], hop = max(0, sin(t * 6 + i * 1.7)) * between(loop(t + i * 0.9, 4), 0.3, 2.2); c.position.set(x, 0.008 * hop, z); c.rotation.set(-0.12 * hop, a + 0.2 * sin(t * 1.4 + i), 0.12 * sin(t * 9 + i) * hop); c.scale.setScalar([1.45, 1.4, 1.4, 1.2][i]) })
        arm(B, 'R', -0.85 + 0.05 * sin(t * 2), 0.18, -0.35, 0); hold(B, S, 'L', B.thL, -0.004, -0.035, 0.04, HUG) } },
  },
  Yui: {
    // it is in no hurry, and neither is she
    snail: { items: ['bigleaf', 'snail'], face: h => ({ mood: 'excited', gy: -0.3, gx: 0.3 * sin(h.t * 0.3) }),
      pose(B, S, { bigleaf, snail }, h) { const { t } = h, x = -0.02 + 0.04 * smooth(t / 20), y = S.chestY - 0.022, r = 0.03 * sin(t * 1.4)
        put(bigleaf, 0, y, 0.145, 0.22, 0, r); put(snail, x, y + 0.006 + r * x, 0.147, 0.22, 0, r); snail.scale.set(1.3 + 0.06 * sin(t * 2), 1.3, 1.3)
        chest(B, 0.05); head(B, h, 0.2, 0, 0.06 * sin(t * 0.8)); hold(B, S, 'R', bigleaf, 0.034, -0.004, 0.006, HUG); hold(B, S, 'L', bigleaf, -0.034, -0.004, 0.006, HUG) } },
    // she can tie the first loop. Papa does the second
    cradle: { items: ['cradle'], face: h => loop(h.t, 7) > 5 ? { mood: 'laugh' } : { mood: 'focus', gy: -0.4 },
      pose(B, S, { cradle }, h) { const { t } = h, up = between(loop(t, 7), 4.8, 6.8, 0.4), w = 0.5 + 0.5 * sin(t * 1.8), k = lerp(0.86 + 0.14 * w, 1.05, up)
        put(cradle, 0, S.chestY + 0.002 + 0.02 * up, 0.145, 0.25, 0, 0.05 * sin(t * 1.3)); cradle.scale.set(k, 1, 1); chest(B, 0.05 - 0.07 * up); head(B, h, 0.2 - 0.18 * up, 0, 0.05)
        hold(B, S, 'R', cradle, 0.058, -0.004, 0, HUG); hold(B, S, 'L', cradle, -0.058, -0.004, 0, HUG) } },
    // Papa's other hat. It fits him
    hat: { items: ['strawhat'], face: { mood: 'laugh', blush: 1 },
      pose(B, S, { strawhat }, h) { const { t } = h, k = loop(t, 5), up = between(k, 1.6, 3.8, 0.3), drop = 1 - up
        head(B, h, -0.02 + 0.06 * drop, 0, 0.05 * sin(t * 2)); chest(B, -0.03); put(strawhat, 0, S.headC.y + lerp(0.052, 0.082, up), -0.004 - 0.012 * up, lerp(0.14, -0.3, up), 0, 0.06 * sin(t * 2)); strawhat.scale.set(1.84, 2.2, 2.08)
        if (up > 0.02 || k < 1.6 && k > 1) for (const [K, s] of [['R', 1], ['L', -1]]) hold(B, S, K, strawhat, s * 0.082, -0.013, 0.03, [-1.6, 0.5, -1.2, -0.2]); else for (const [K, s] of [['R', 1], ['L', -1]]) arm(B, K, -0.4 + 0.25 * sin(t * 7 + s), 0.7, -0.5, 0) } },
    // the paddy has been practising
    choir: { items: ['baton'], floor: ['frogs'], face: h => loop(h.t, 6) > 4.4 ? { mood: 'laugh', shut: 1 } : { mood: 'happy', gy: -0.3 },
      pose(B, S, { baton, frogs }, h) { const { t } = h, a = t * 2 * PI / CHOIR, up = 1 - singing(t)
        ;[[-0.12, 0.15, -3.1], [0.02, 0.215, -2.55], [0.15, 0.16, -2]].forEach(([x, z, r], i) => { const f = frogs.children[i], k = max(0, sin(a - i * 2 * PI / 3)) ** 0.6 * (1 - up); f.position.set(x, 0, z); f.rotation.y = r + 2.45; f.scale.setScalar([1.5, 1.75, 1.4][i]); f.children[1].position.set(0, 0.0125, 0.0165); f.children[1].scale.setScalar(0.5 + 0.95 * k); f.children[0].rotation.x = -0.12 * k })
        put(baton, 0.085 + 0.02 * sin(a), S.chestY + 0.03 + 0.02 * sin(2 * a) + 0.03 * up, 0.12, 0.25, 0, -0.35 + 0.35 * sin(a)); chest(B, 0.05 - 0.09 * up, 0.04); head(B, h, 0.16 - 0.18 * up, 0.12 * sin(a / 3), 0.05 * sin(a))
        hold(B, S, 'R', baton, 0, -0.008, 0, [-1.3, 0.4, -1.0, -0.1]); arm(B, 'L', -0.75 - 0.3 * sin(a) * (1 - up) - 0.5 * up, 0.55, -0.85, 0.1) } },
  },
  Genji: {
    // this morning's flour, this morning's loaf
    loaf: { items: ['loaf', 'loafbit', 'steam'], face: h => eating(h.t) > 0.4 ? { mood: 'happy', shut: 1, blush: 1 } : { mood: 'happy', gy: -0.25 },
      pose(B, S, { loaf, loafbit, steam }, h) { const { t } = h, bite = eating(t), y = S.bellyY + 0.03; sit(B, S, h)
        put(loaf, -0.03, y, 0.142, 0.15, 0.2, 0.08); put(loafbit, lerp(0.058, 0.014, bite), lerp(y + 0.028, mouth(S) - 0.018, bite), lerp(0.15, face(S) + 0.026, bite), 0, 0.3, 0.2)
        steam.position.set(-0.03, y + 0.04, 0.142); steam.children.forEach((c, i) => { const k = loop(t * 0.4 + i * 0.25, 1); c.position.set(0.012 * sin(k * 7 + i * 2) + (i - 1.5) * 0.014, 0.075 * k, 0); show(c, 1.4 * sin(PI * k)) })
        chest(B, 0.02); head(B, h, 0.1 - 0.06 * bite, 0, 0.04); hold(B, S, 'R', loafbit, 0.012, -0.012, 0.004, HUG); hold(B, S, 'L', loaf, -0.034, -0.014, 0.01, HUG) } },
    // tap, tap, tap, and it comes down like snow
    sieve: { items: ['sieve', 'flourfall'], face: h => ({ mood: loop(h.t, 6) > 4.5 ? 'laugh' : 'happy', gy: -0.4 }),
      pose(B, S, { sieve, flourfall }, h) { const { t } = h, w = sin(2 * PI * t / SIFT) * (sifting(t) ? 1 : 0.2), y = S.chestY - 0.008
        put(sieve, 0.007 * w, y, 0.162, 0.12, 0, 0.03 * w); flourfall.position.set(0, 0, 0.165); flourfall.children.forEach((c, i) => { const k = loop(t * 1.1 + i * 0.61, 1); c.position.set(0.034 * sin(i * 2.4), lerp(y - 0.016, S.hipY - 0.01, k), 0.028 * cos(i * 2.4)); show(c, 1.1 * sin(PI * min(1, k * 1.1)) ** 0.4) })
        chest(B, 0.05, 0.02 * w); head(B, h, 0.2, 0, 0.05); hold(B, S, 'R', sieve, 0.056, -0.004, 0.006, HUG); hold(B, S, 'L', sieve, -0.056, -0.004, 0.006, HUG) } },
    // he only gave it a pat
    cloud: { items: ['flourbag', 'poofs', 'dusted'], face: h => h.t < 1.2 ? { mood: 'happy', gy: -0.3 } : h.t < 3.6 ? { mood: 'focus', shut: 1, squint: 1 } : { mood: 'laugh', shut: 1 },
      pose(B, S, { flourbag, poofs, dusted }, h) { const { t } = h, puff = min(1, max(0, (t - 1.1) / 2.2)), hit = beat(t, 1.1, 0.6), ah = beat(t, 2.4, 0.75), choo = beat(t, 3.1, 0.45), laugh = smooth((t - 3.8) / 0.4) * sin(t * 12)
        put(flourbag, 0, S.bellyY + 0.034 - 0.006 * hit, 0.142, 0, 0, 0.03 * laugh); flourbag.scale.set(1.12 + 0.12 * hit, 1.12 - 0.15 * hit, 1.12)
        poofs.position.set(0, S.chestY + 0.01, 0.15); poofs.children.forEach((c, i) => { const a = i * 2.4, r = 0.05 + 0.1 * smooth(puff * 1.6); c.position.set(r * sin(a) * (0.7 + 0.3 * sin(i)), 0.02 + 0.13 * smooth(puff * 1.3) * (0.4 + 0.6 * abs(cos(a))) + 0.03 * puff, 0.02 * cos(a * 2)); show(c, puff > 0 && puff < 1 ? 1.75 * sin(PI * puff ** 0.6) * (0.7 + 0.35 * sin(i * 1.7) ** 2) : 0) })
        head(B, h, 0.1 - 0.2 * hit - 0.22 * ah + 0.4 * choo, 0, 0.04 + 0.03 * laugh); chest(B, 0.04 - 0.14 * hit - 0.08 * ah + 0.16 * choo + 0.02 * laugh); put(dusted, 0, S.headC.y - 0.034, face(S) + 0.016, 0.06); show(dusted, t > 1.25 ? 1 : 0)
        hold(B, S, 'R', flourbag, 0.036, -0.006, 0.012, HUG); hold(B, S, 'L', flourbag, -0.036, -0.006, 0.012, HUG) } },
    // no hands. Suzu is counting
    strong: { items: ['bigsack'], face: h => loop(h.t, 6) > 3.6 ? { mood: 'laugh' } : { mood: 'excited', squint: 1 },
      pose(B, S, { bigsack }, h) { const { t } = h, w = sin(t * 2.3), q = sin(t * 5.1)
        crouch(B, S, 0.42 + 0.06 * w, 0.03 * q); chest(B, -0.05, 0, 0.05 * w); head(B, h, 0, 0, -0.04 * w); put(bigsack, 0.012 * w, crownY(S) - 0.03, -0.004, 0, 0.1 * w, -0.08 * w)
        for (const [K, s] of [['R', 1], ['L', -1]]) arm(B, K, -0.1, 1.3 + 0.16 * s * w, -0.25 + 0.1 * q, 0.15); B.root.position.x = 0.006 * w } },
  },
  Suzu: {
    // the wind has a mood, and the sails tell her what it is
    listen: { face: h => loop(h.t, 7) < 4.8 ? { mood: 'happy', shut: 1 } : { mood: 'excited', gy: 0.4 },
      pose(B, S, _, h) { const { t } = h, on = 1 - between(loop(t, 7), 4.7, 6.8, 0.35), s = sin(t * 1.2)
        chest(B, 0.03, 0.12 * on, 0.05 * on); head(B, h, -0.02, -0.2 * on, -0.16 * on + 0.04 * s); arm(B, 'R', lerp(-0.9, -1.35, on), lerp(0.55, 0.95, on), lerp(-1.4, -1.75, on), lerp(0.2, -0.55, on))
        arm(B, 'L', lerp(-1.9, 0.3, on), lerp(0.35, 0.5, on), lerp(-0.8, -1.3, on) + 0.04 * s, lerp(0, -0.9, on)) } },
    // borrowed wind
    kite: { items: ['kite', 'kitetail', 'line', 'reel'], face: { mood: 'laugh', gy: 0.6, gx: 0.3 },
      pose(B, S, { kite, kitetail, line, reel }, h) { const { t } = h, s = sin(t * 1.1), q = sin(t * 2.7), x = 0.25 + 0.05 * s, y = S.headC.y + S.headR.y + 0.27 + 0.025 * q, z = 0.02, a = -0.35 - 0.25 * s, hx = 0.03, hy = S.chestY + 0.012, hz = 0.125
        put(kite, x, y, z, 0.1, -0.15, a); kite.scale.setScalar(1.15); put(reel, hx, hy, hz, 0, 0, 0.15 + 0.1 * q)
        kitetail.position.set(x + 0.085 * sin(a), y - 0.085 * cos(a), z); kitetail.children.forEach((c, i) => { const k = i + 1; c.position.set(-0.012 * k + 0.012 * sin(t * 5 - k * 1.2), -0.027 * k, 0.004 * k); c.rotation.z = 0.5 * sin(t * 5 - k); c.scale.setScalar(1.05) })
        const dx = x - hx, dy = y - 0.01 - hy, dz = z - hz, len = Math.hypot(dx, dy, dz); line.position.set(hx + dx / 2, hy + dy / 2, hz + dz / 2); line.quaternion.setFromUnitVectors(UP, _c.set(dx / len, dy / len, dz / len)); line.scale.set(1, len, 1)
        chest(B, -0.12, 0.14); head(B, h, -0.22, 0.26, 0.08); hold(B, S, 'R', reel, 0.02, -0.002, 0, HUG); hold(B, S, 'L', reel, -0.02, -0.002, 0, HUG) } },
    // round with the sails, once too often
    dizzy: { items: ['stars'], face: h => h.t < 3 ? { mood: 'laugh' } : h.t < 6.5 ? { mood: 'focus', squint: 1, blush: 1 } : { mood: 'laugh', shut: 1, blush: 1 },
      pose(B, S, { stars }, h) { const { t } = h, spin = smooth(t / 3), woozy = between(t, 2.8, 6.5, 0.5), w = sin(t * 3.1) * woozy, q = sin(t * 2.2 + 1) * woozy
        B.root.rotation.y = spin * 4 * PI; B.root.rotation.z = 0.12 * w; B.root.position.x = 0.018 * w; for (const [K, s] of [['R', 1], ['L', -1]]) arm(B, K, 0.05, lerp(1.45, 0.75 + 0.2 * s * w, woozy), -0.15, 0.1)
        chest(B, 0.04 * q, 0, -0.1 * w); head(B, h, 0.08 * q, 0, 0.2 * q); crouch(B, S, 0.12 * woozy, 0.12 * w)
        stars.position.set(0, S.headC.y + S.headR.y + 0.055, 0); stars.children.forEach((c, i) => { const a = t * 2.6 + i * PI / 2; c.position.set(0.135 * cos(a), 0.012 * sin(a * 2), 0.11 * sin(a)); c.rotation.y = 0; show(c, 1.8 * woozy) }) } },
    // it lives in the mill. It says boo
    ghost: { items: ['ghostsack'], face: { mood: 'laugh' },
      pose(B, S, { ghostsack }, h) { const { t } = h, k = loop(t, 5), boo = between(k, 1.2, 3.4, 0.2), w = sin(t * 3)
        put(ghostsack, 0, S.headC.y + 0.04, 0.008, 0.02 - 0.05 * boo, 0.08 * w, 0.06 * w); ghostsack.scale.set(0.15, 0.152, 0.168)
        chest(B, 0.05 - 0.1 * boo, 0, 0.04 * w); head(B, h, 0, 0.08 * w, 0.06 * w); B.root.position.y += 0.014 * abs(sin(t * 7)) * boo
        for (const [K, s] of [['R', 1], ['L', -1]]) arm(B, K, lerp(-1.1, -1.55, boo) + 0.08 * w * s, lerp(0.35, 0.75, boo), lerp(-0.7, -0.95, boo), lerp(-0.1, 0.2, boo)) } },
  },
  // The bee farm and the general store
  Mitsuki: {
    // two slow puffs, and nobody at home minds
    smoker: { items: ['smoker', 'puffs'], face: h => ({ mood: loop(h.t, 5) > 3.4 ? 'happy' : 'focus', gy: -0.25, gx: 0.3 }),
      pose(B, S, { smoker, puffs }, h) { const { t } = h, sq = beat(t, 0.5 + 5 * Math.floor(t / 5), 0.8) + beat(t, 1.7 + 5 * Math.floor(t / 5), 0.8), y = S.chestY - 0.012
        put(smoker, 0.012, y, 0.158, 0.12, 0.5, -0.12); smoker.scale.setScalar(1.12); puffs.position.set(0.045, y + 0.075, 0.18)
        puffs.children.forEach((c, i) => { const k = loop(t * 0.4 + i / 6, 1); c.position.set(0.15 * k + 0.012 * sin(k * 8 + i), 0.13 * k, 0.04 * k); show(c, (0.7 + 2.1 * k) * min(1, 6 * k) * (1 - k * k)) })
        chest(B, 0.05); head(B, h, 0.1, 0.1, 0.06); hold(B, S, 'R', smoker, 0.02, -0.014, 0.012, HUG); hold(B, S, 'L', smoker, -0.012, -0.004, -0.045 + 0.006 * sq, HUG) } },
    // one drop, to be sure
    honeydrop: { items: ['honeypot', 'dipper', 'thread'], face: h => loop(h.t, 7) > 4.2 ? { mood: 'laugh', shut: 1, blush: 1 } : { mood: 'happy', gy: -0.25 },
      pose(B, S, { honeypot, dipper, thread }, h) { const { t } = h, k = loop(t, 7), up = between(k, 0.6, 3.4, 0.6), sip = between(k, 4, 6.4, 0.45), y = S.bellyY + 0.03
        put(honeypot, -0.022, y, 0.148, 0.05, 0.1, 0); const dx = lerp(lerp(-0.018, 0.012, up), 0.016, sip), dy = lerp(lerp(y + 0.034, y + 0.105, up), mouth(S) - 0.036, sip), dz = lerp(0.15, face(S) + 0.012, sip)
        put(dipper, dx, dy, dz, lerp(-0.1, 0.35, sip), 0, lerp(-0.35, -1.15, max(up, sip))); const len = max(0.001, dy - 0.012 - y - 0.024)
        thread.position.set(dx, dy - 0.012, dz); thread.scale.set(1, len, 1); thread.visible = up > 0.1 && sip < 0.1
        chest(B, 0.03); head(B, h, 0.12 - 0.08 * sip, -0.05, 0.06 + 0.05 * sip); hold(B, S, 'R', dipper, 0, 0.066, 0, HUG); hold(B, S, 'L', honeypot, -0.034, -0.008, 0.006, HUG) } },
    // hold very still. It is only looking for a flower
    nosebee: { face: h => h.t < 5.5 ? { mood: 'focus', gx: 0, gy: -0.7, cross: 1 } : { mood: 'laugh', shut: 1, blush: 1 },
      pose(B, S, _, h) { const { t } = h, on = smooth((t - 0.2) / 1.1), off = smooth((t - 5.6) / 1.6), a = 1 - on + off
        if (t < 7.4) h.bee?.(0, B.head, 0.16 * a * sin(t * 2.2), S.headC.y - B.head.userData.rest.y - 0.026 + 0.09 * a + 0.03 * a * sin(t * 5), face(S) + 0.016 + 0.03 * a, PI + 0.6 * a * sin(t * 2))
        const still = on * (1 - off); chest(B, -0.05 * still); head(B, h, -0.07 * still, 0, 0.015 * sin(t * 13) * still)
        for (const K of ['R', 'L']) arm(B, K, -0.75 * still - 0.15, 0.5 + 0.35 * still, -1.15 * still - 0.25, 0.15 + 0.4 * still) } },
    // she has never told anybody that they do this
    beeheart: { face: h => ({ mood: 'laugh', gy: 0.6, blush: 1 }),
      pose(B, S, _, h) { const { t } = h, form = smooth((t - 0.6) / 2.4), y = S.headC.y + S.headR.y + 0.25
        for (let i = 0; i < 14; i++) { const a = 2 * PI * (i / 14 + t * 0.045), u = 0.0072 * 16 * sin(a) ** 3, v = 0.0072 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)), w = t * 1.7 + i * 2.4
          h.bee?.(i, B.root, lerp(0.26 * sin(w), u, form), y + lerp(-0.12 + 0.1 * sin(w * 1.3), v, form) + 0.004 * sin(t * 9 + i), lerp(0.16 * cos(w), 0.02, form), lerp(w, cos(a) > 0 === sin(a) > 0 ? 1.3 : -1.3, form)) }
        chest(B, -0.08); head(B, h, -0.26, 0, 0.05 * sin(t * 1.1)); for (const [K, s] of [['R', 1], ['L', -1]]) arm(B, K, -1.0 - 0.06 * sin(t * 1.3), 0.45, -1.35, -0.45 + 0.04 * s * sin(t * 1.3)) } },
  },
  Koharu: {
    // left, left, wiggle. That means: flowers by the gate
    beedance: { face: h => ({ mood: 'laugh', shut: loop(h.t, 3) > 2 ? 1 : 0 }),
      pose(B, S, _, h) { const { t } = h, w = sin(t * 9), g = sin(t * 1.6), f = abs(sin(t * 14))
        crouch(B, S, 0.3 + 0.05 * abs(w), 0.12 * w); chest(B, 0.18, 0.2 * g, 0.12 * w); head(B, h, -0.16, 0, -0.1 * w); B.root.position.x = 0.016 * w; B.root.rotation.y = 0.4 * g
        for (const [K, s] of [['R', 1], ['L', -1]]) arm(B, K, 0.55, 0.95 + 0.28 * f, -0.75, -0.35 + 0.1 * s * w)
        for (const s of [-1, 1]) h.bee?.((s + 1) / 2, B.root, s * 0.165 + 0.02 * w, S.headC.y + 0.045 + 0.02 * sin(t * 3 + s), 0.05, 0.5 * g - s * 0.3 + 0.35 * w) } },
    // an acorn, a button and somebody's best feather
    finds: { items: ['finds'], face: h => loop(h.t, 6) > 3.8 ? { mood: 'laugh', blush: 1 } : { mood: 'excited', gy: -0.45 },
      pose(B, S, { finds }, h) { const { t } = h, k = loop(t, 6), up = between(k, 3.6, 5.6, 0.4), y = S.chestY - 0.006 + 0.03 * up, z = 0.142
        put(finds, 0, y, z, 0.2, 0, 0); const [acorn, button, feather] = finds.children; put(acorn, -0.017, 0.006, 0.006, 0.4, 0, -0.5); put(button, 0.009, 0.001, 0.014, 0.5, 0, 0.1); put(feather, 0.019, 0.01, -0.006, -0.35, 0, -0.45 + 0.1 * sin(t * 2.4)); finds.scale.setScalar(1.75)
        chest(B, 0.05 - 0.07 * up); head(B, h, 0.22 - 0.22 * up, 0, 0.08 * sin(t * 0.9)); hold(B, S, 'R', finds, 0.017, -0.011, -0.004, HUG); hold(B, S, 'L', finds, -0.017, -0.011, -0.004, HUG) } },
    // the petal was on that hand a moment ago
    sticky: { items: ['stuck'], face: h => loop(h.t, 5) > 3.4 ? { mood: 'laugh', shut: 1, blush: 1 } : { mood: 'surprise', gx: 0.35 * sin(h.t * 2), gy: -0.3 },
      pose(B, S, { stuck }, h) { const { t } = h, k = loop(t, 5), shake = between(k, 0.8, 2.6, 0.25) * sin(t * 24), side = Math.floor(t / 5) % 2 ? -1 : 1
        const [p1, p2, p3, smear] = stuck.children; chest(B, 0.02, 0.05 * side); head(B, h, 0.06, 0.12 * side, 0.07 * side)
        arm(B, 'R', -0.95 + 0.07 * shake * (side > 0 ? 1 : 0.2), 0.62, -1.15, -0.1); arm(B, 'L', -0.95 + 0.07 * shake * (side < 0 ? 1 : 0.2), 0.62, -1.15, -0.1)
        put(smear, 0.012, mouth(S) - 0.012, face(S) + 0.012, 0.12); smear.scale.setScalar(1.7); put(p1, 0.004, S.headC.y - 0.006, face(S) + 0.022, 0.2, 0, 0.3); p1.scale.setScalar(1.8)
        for (const [p, K] of [[p2, 'R'], [p3, 'L']]) { _c.copy(S['hd' + K]).sub(S['el' + K]); B['fo' + K].localToWorld(_c); stuck.worldToLocal(_c); p.position.copy(_c); p.position.z += 0.034; p.position.y += 0.012; p.rotation.set(0.1, 0, 0.6 + 0.2 * shake); p.scale.setScalar(1.9) } } },
    // she has been practising the buzzing as well
    beesuit: { items: ['feelers', 'leafwings'], face: { mood: 'laugh' },
      pose(B, S, { feelers, leafwings }, h) { const { t } = h, f = sin(t * 16), g = sin(t * 1.8), hop = abs(sin(t * 5))
        put(feelers, 0, S.headC.y + 0.03, 0.018, 0.06, 0, 0.05 * g + 0.03 * f); feelers.scale.setScalar(1.3); put(leafwings, 0, S.chestY + 0.03, -0.075, 0, 0, 0); leafwings.scale.setScalar(2.1); leafwings.children.forEach((c, i) => c.rotation.set(0, (i ? 1 : -1) * (0.15 + 0.3 * f), 0))
        B.root.position.y += 0.02 * hop; B.root.rotation.z = -0.1 * g; chest(B, 0.1, 0.12 * g); head(B, h, -0.1, 0, 0.1 * g); crouch(B, S, 0.12 * (1 - hop), 0.18 * sin(t * 5))
        for (const [K, s] of [['R', 1], ['L', -1]]) arm(B, K, 0.2, 1.25 + 0.16 * s * g + 0.06 * f, -0.2, 0.1)
        for (let i = 0; i < 2; i++) { const a = t * 1.5 + i * PI; h.bee?.(i, B.root, 0.21 * cos(a), S.headC.y + 0.06 + 0.03 * sin(t * 2 + i), 0.12 * sin(a), -a) } } },
  },
  Masaru: {
    // click, click, carry the one
    soroban: { items: ['soroban'], face: h => loop(h.t, 6) > 4.4 ? { mood: 'happy' } : { mood: 'focus', gy: -0.4 },
      pose(B, S, { soroban }, h) { const { t } = h, n = Math.floor(t / BEAD), look = 1 - counting(t), y = S.bellyY + 0.052, x = -0.045 + 0.0165 * (n % 7)
        put(soroban, 0, y, 0.166, -0.75, 0, 0.04); soroban.children.slice(1).forEach((b, i) => { const c = i % 7, r = Math.floor(i / 7), up = (n * 7 + c * 3 + r) % 3 > 0 && c <= n % 7; b.position.set((c - 3) * 0.0165, r === 2 ? 0.0165 + 0.006 * (up ? 0 : 1) : -0.024 + r * 0.0088 + (up ? 0.013 : 0), 0) })
        chest(B, 0.07); head(B, h, 0.2 - 0.18 * look, 0.03, 0.06 * look); hold(B, S, 'L', soroban, -0.062, -0.006, 0.002, HUG); hold(B, S, 'R', soroban, lerp(x, 0.05, look), 0.002, 0.026 + 0.006 * abs(sin(t * 8)), HUG) } },
    // somebody has to check them
    sweets: { items: ['sweetjar', 'sweet'], face: h => { const k = loop(h.t, 7); return k < 2.2 ? { mood: 'happy', gx: 0.9 * sin(h.t * 3), gy: 0 } : k < 3.6 ? { mood: 'focus', gy: -0.3 } : { mood: 'laugh', shut: 1, blush: 1 } },
      pose(B, S, { sweetjar, sweet }, h) { const { t } = h, k = loop(t, 7), look = between(k, 0.3, 2.2, 0.3) * sin(t * 3), up = smooth((k - 2.6) / 0.8) * (1 - smooth((k - 6.2) / 0.6)), y = S.bellyY + 0.026
        put(sweetjar, -0.034, y, 0.142, 0.04, 0, 0.04); sweetjar.scale.setScalar(1.1); put(sweet, lerp(-0.02, 0.012, up), lerp(y + 0.05, mouth(S) - 0.04, up), lerp(0.145, face(S) + 0.012, up), 0, 0.2, 0.3); sweet.visible = k > 2 && k < 4
        chest(B, 0.03); head(B, h, 0.05, 0.3 * look, 0.05 * up); hold(B, S, 'L', sweetjar, -0.036, -0.012, 0.006, HUG); hold(B, S, 'R', sweet, 0.012, -0.006, 0.002, HUG) } },
    // the big one goes at the bottom. He knows that
    tins: { items: ['tins'], face: h => ({ mood: loop(h.t, 5) > 4 ? 'laugh' : 'surprise', gy: 0.45, gx: 0.5 * sin(h.t * 2.4) }),
      pose(B, S, { tins }, h) { const { t } = h, w = sin(t * 2.4), q = sin(t * 3.7), y = S.bellyY + 0.04; let top = 0, x = 0.01 * w; put(tins, 0.022, y, 0.142, 0, 0, 0); tins.scale.setScalar(0.88)
        const high = [0.04, 0.044, 0.034, 0.04, 0.03]; tins.children.forEach((c, i) => { x += (0.004 + 0.0065 * i) * w + 0.003 * q * i; c.position.set(x, top, 0); c.rotation.set(0, i * 0.7, -0.035 * i * w); top += high[i] })
        crouch(B, S, 0.12 + 0.04 * w, 0.1 * w); chest(B, -0.08, 0, -0.07 * w); head(B, h, -0.12, 0.1, 0.1 * w); B.root.position.x = 0.012 * w
        hold(B, S, 'R', tins.children[0], 0.036, 0.006, 0.012, HUG); hold(B, S, 'L', tins.children[0], -0.036, 0.006, 0.012, HUG) } },
    // he was the champion of the square once, and he has not forgotten
    spintop: { items: ['top', 'whirl'], face: h => loop(h.t, 6) > 3.6 ? { mood: 'laugh', blush: 1 } : { mood: 'excited', gy: -0.1, gx: 0.3 },
      pose(B, S, { top, whirl }, h) { const { t } = h, w = sin(t * 2.2), x = 0.085 + 0.008 * w, y = S.chestY + 0.052, z = 0.142
        put(top, x, y, z, 0.05 * sin(t * 5), 0, 0.09 * cos(t * 5)); top.rotation.y = t * 21; top.scale.setScalar(1.2); whirl.position.set(x, y + 0.006, z); whirl.children.forEach((c, i) => { c.rotation.y = t * 9 + i * 2.1; c.position.y = 0.008 * i - 0.004 })
        chest(B, 0.0, 0.08, 0.04 * w); head(B, h, 0.02, 0.24, 0.07); hold(B, S, 'R', whirl, 0, -0.052, -0.006, [-1.0, 0.45, -1.3, 0]); arm(B, 'L', 0.35, 0.62, -1.35, -0.9) } },
  },
}
for (const who in villagePoses) villagePoses[who].free = {}
export const villageItems = { ...I, ramen2: I.ramen }
