// The moments of the square and road villagers: 27 poses KT picked from pictures on 29 December 2026
// (docs/characters/village-moments.md), each with its motion. npc/moments.js chooses them, moment.js plays them.
//
// Positions are in rig space (y up, facing +z) and come from the body's own measures, so a pose fits the villager it is
// drawn for. Heads and chests add to the breathing and the glances underneath; hands always reach for the item.
import { arm, crouch, hold, HUG, lerp, put } from './poseLayer.js'
import * as I from './villageItems.js'
import { smooth } from '../../animation/hobby.js'
import { CARVE, CLICK, FLUTTER, POUR, SLURP, SNORE, TOSS, WHISK, beat, between, blowing, dealing, eating, growling, loop, pouring, sipping, tossing, turning, whisking } from '../../animation/moments.js'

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
}
for (const who in villagePoses) villagePoses[who].free = {}
export const villageItems = { ...I, ramen2: I.ramen }
