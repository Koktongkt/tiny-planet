import { CAST_SCALE } from '../../art/chibi/castScale.js'
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Character, spec, coreSDF } from '../../GhibliPerson.jsx'
import { makeFace, makeHeadSDF } from '../../art/chibi/castFace.jsx'
import { helmetGeo, sm } from '../../art/chibi/castHair.js'
import { NATSU, batch } from './ChibiNatsu.jsx'
import { TETSUO, sweptLock, clothPatch } from './ChibiFarmers.jsx'
import { drape, millPose, millWaist, millHem } from './millPose.js'
import { Tools } from '../../art/chibi/MillProps.jsx'
import { visualGeometry } from '../../memory/visual.js'
const { sin: sin, cos: cos, PI: PI } = Math,
  turn = 2 * PI,
  cream = '#ffedcf',
  skin = '#fac299',
  leaf = '#99ae36',
  berry = '#c44330',
  gold = '#e6a33d',
  walnut = '#774123',
  chestnut = '#9f5527',
  waistcoat = '#454250',
  cap = '#626478',
  leather = '#b86b32',
  girl = {
    ...NATSU.body,
    head: 1.275,
    ink: 0.0019,
    headInkScale: 0.75,
    headUp: 0.006,
    headS: [0.922, 1.04, 1],
    armA: 0.58,
    arm: 1.085,
    armR: [0.93, 0.93, 0.94],
    hand: 0.64,
    legX: 0.94,
    legR: 1.01,
    legRs: [0.6, 0.69, 0.94],
    kneeBlend: 0.0015,
    leg: 1.18,
    torso: 1.085,
    foot: 1.12,
    girth: 0.97,
    shX: 1.2,
    chestW: 1.08,
    armStrict: true,
    handStrict: 1.38,
    cheek: [0, -0.023, 0.013, 0.046, 0.031, 0.039, 0.015, 0.008],
    lumps: [[-0.041, 0.019, 0.029, 0.015, 0.029, 0.016]],
    midface: [
      [-0.021, 0.054, 0.006, 0.0045, 0.007, 0.0015],
      [-0.027, 0.041, 0.023, 0.006, 0.015, 0.002],
      [-0.037, 0.034, 0.03, 0.015, 0.022, 0.005],
    ],
  },
  dad = {
    ...TETSUO.body,
    head: 1.32,
    headS: [0.95, 1.015, 1],
    cheek: [0, -0.022, 0.007, 0.05, 0.033, 0.036, 0.01],
    shDrop: 0.009,
    headUp: 0.002,
    leg: 1.13,
    torso: 1.25,
    armA: 0.354,
    arm: 1.205,
    armStrict: !1,
    girth: 1.26,
    chestW: 1.23,
    shX: 1.31,
    armR: [1.28, 1.31, 1.28],
    hand: 1.03,
    handL: 1.16,
    legX: 1.35,
    legR: 1.12,
    foot: 1.24,
    bootH: 1.36,
    headInkScale: 0.5,
  },
  iris = {
    edge: '#382117',
    top: '#452310',
    mid: '#7e421d',
    glow: '#be7536',
    pupil: '#2c170f',
  },
  suzuFace = makeFace({
    kind: 'suzu',
    shape: girl,
    fy0: -0.064,
    fy1: 0.031,
    eyeS: 1.27,
    blush: 0.64,
    blushAt: { dx: -0.002, dy: 0.004, dr: 0.97 },
    featOff: {
      iris: iris,
      blushColor: '#fa9468',
      eyeDx: -0.0004,
      eyeDy: 0.0069,
      browDy: 0.0105,
      eyeHeight: 1.04,
      irisWidth: 0.69,
      irisHeight: 0.8,
      brow: { color: '#633115' },
      linerWing: true,
      softDoubleLid: true,
      glint: 0.57,
      glintY: 0.44,
      nose: -0.0043,
      mouth: 0.0016,
      mouthW: 1.45,
      mouthH: 2.02,
    },
  }),
  GenjiBase = makeFace({
    kind: 'genji',
    shape: dad,
    fy0: -0.065,
    fy1: 0.026,
    eyeS: 0.96,
    blush: 0.64,
    blushAt: { dx: -0.001, dy: 0.008, dr: 0.91 },
    featOff: {
      iris: iris,
      eyeDx: -0.0028,
      eyeDy: 0.0077,
      browDy: 0.0032,
      eyeHeight: 0.93,
      irisWidth: 0.65,
      irisHeight: 0.83,
      glint: 0.62,
      mouth: 0.0003,
      mouthW: 1.72,
      mouthH: 1.69,
    },
  }),
  point3 = (t, e, n) => new THREE.Vector3(t * 0.001, e * 0.001, n * 0.001)
function oval(t, e, n, i, r, o, s = 0) {
  return new THREE.SphereGeometry(1, 16, 10)
    .scale(i / 1e3, r / 1e3, o / 1e3)
    .rotateZ(s)
    .translate(t / 1e3, e / 1e3, n / 1e3)
}
function cord(t, e) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(t.map((n) => point3(...n))),
    Math.max(10, t.length * 2),
    e / 1e3,
    6,
    !1,
  )
}
function curl(t, e, n) {
  return sweptLock(
    t.map((i) => point3(...i).toArray()),
    e / 1e3,
    n / 1e3,
    (i) => sin(PI * i) ** 0.64 * (1.39 - 0.81 * i),
  )
}
function panel(t, e = 40, n = 12) {
  let i = [],
    r = []
  for (let s = 0; s <= n; s++)
    for (let a = 0; a <= e; a++) {
      i.push(...t(a / e, s / n).toArray())
      let l = s * (e + 1) + a
      a < e && s < n && r.push(l, l + 1, l + e + 1, l + 1, l + e + 2, l + e + 1)
    }
  let o = new THREE.BufferGeometry()
  return (o.setAttribute('position', new THREE.Float32BufferAttribute(i, 3)), o.setIndex(r), o.computeVertexNormals(), o)
}
function bow(t, e, n, i, r, o = 1) {
  for (let s of [-1, 1]) {
    let a = oval(s * 10, 2, 0, 11, 10, 5, s * 0.23),
      l = a.attributes.position
    for (let h = 0; h < l.count; h++) l.setY(h, l.getY(h) * (0.35 + Math.abs(l.getX(h)) * 39))
    ;(a.computeVertexNormals(), t.push([a.scale(o, o, o).translate(e / 1e3, n / 1e3, i / 1e3), r]))
  }
  t.push([oval(e, n, i, 4.6 * o, 5.5 * o, 6 * o), r])
}
function plaits(t) {
  t.push([
    curl(
      [
        [8, 64, -4],
        [1, 78, -6],
        [-21, 79, -4],
        [-41, 65, 0],
      ],
      3.3,
      3,
    ),
    chestnut,
  ])
  for (let e of [-1, 1]) {
    for (let n = 0; n < 9; n++) {
      let i = (turn * n) / 9,
        r = n % 2 ? 1 : -1
      t.push([
        oval(e * (61 + 15 * sin(i)), -39 + 18 * cos(i), -25 - 12 * sin(i) + r * 1.8, 8.6, 9.3, 8.4, -e * (i + 0.42 * r)),
        n % 2 ? '#894821' : chestnut,
      ])
    }
    ;(bow(t, 68 * e, -18, -12, leaf, 1.06),
      bow(t, 68 * e, -18, -38, leaf, 0.94),
      t.push([oval(68 * e, -19, -25, 7, 7, 15), '#81912d']))
    for (let n of [-1, 1]) t.push([oval(68 * e + n * 12, -27, -13, 5, 10, 3, n * 0.84), leaf])
  }
  for (let e = 0; e < 4; e++) {
    let n = new THREE.BoxGeometry(0.008, 0.012, 0.003).translate(0, 0.007, 0).rotateZ(PI * (0.25 + e / 2))
    t.push([n.rotateX(-0.46).rotateY(0.72).translate(0.048, 0.031, 0.049), '#ffda68'])
  }
  t.push([oval(50, 32, 51, 4, 4, 4), gold])
}
function newsboy(t) {
  let e = (r, o, s = 0) => {
      let a = r * turn,
        l = (o * PI) / 2,
        h = (1 - 0.034 * sin(PI * o) - 0.006 * cos(8 * a)) * cos(l)
      return point3(
        (69 + s) * sin(a) * h,
        11 + (cos(a) > 0 ? 20 : 16) * cos(a) * h + (55 + s) * sin(l),
        -6 + (cos(a) > 0 ? 72 + s : 73 + s) * cos(a) * h,
      )
    },
    n = oval(0, 35, 46, 54, 5, 33).rotateX(0.075)
  t.push(
    [panel(e, 80, 24), cap],
    [oval(0, 12, -5, 67, 4, 68).rotateX(-0.31), '#484859'],
    [n, cap],
    [oval(0, 66, -6, 3, 1, 3), '#444052'],
  )
  let i = n.attributes.position
  for (let r = 0; r < i.count; r++) i.setY(r, i.getY(r) + 0.007 - 0.035 * (i.getX(r) / 0.061) ** 2)
  n.computeVertexNormals()
  for (let r = 0; r < 8; r++)
    t.push([
      cord(
        Array.from({ length: 16 }, (o, s) =>
          e(r / 8, s / 15, 0.3)
            .multiplyScalar(1e3)
            .toArray(),
        ),
        0.53,
      ),
      '#434050',
      !1,
    ])
  for (let r of [-1, 1]) {
    for (let o = 0; o < 3; o++) {
      let s = 19 - o * 11
      t.push([
        curl(
          [
            [r * 44, s + 10, 27],
            [r * 57, s, 25],
            [r * 65, s - 6, 14],
            [r * 72, s - 1, 11],
          ],
          8,
          8,
        ),
        walnut,
      ])
    }
    // The sideburn ends just above the cheek whiskers.
    t.push([
      curl(
        [
          [r * 51, 17, 31],
          [r * 49, 1, 35],
          [r * 48, -15, 34],
          [r * 46, -27, 30],
        ],
        5.4,
        5,
      ),
      walnut,
    ])
  }
  // Two rows tuck under the cap and sweep in towards the nape.
  for (const upper of [false, true]) {
    const count = upper ? 7 : 8
    for (let j = 0; j < count; j++) {
      const center = ((j - (count - 1) / 2) * 2.54) / count
      t.push([
        panel(
          (u, v) => {
            const edge = 2 * u - 1
            const a = center - (edge * 1.64) / count + 0.15 * sin(center) * v
            const bottom = (upper ? -28 : -48) + 9 * (1 - cos(a)) + 5 * (1 - Math.sqrt(1 - edge * edge))
            const y = bottom + v * ((upper ? 2 + 9 * (1 - cos(a)) : -11) - bottom)
            const rad = Math.sqrt(Math.max(0, 1 - (y / 64) ** 2))
            const roll = sin(PI * v) * Math.sqrt(1 - edge * edge)
            const radius = (upper ? 68 : 66) * rad + roll * 3.2
            return point3(radius * sin(a), y, -7 - radius * cos(a))
          },
          14,
          10,
        ),
        walnut,
      ])
    }
  }
  t.push([
    curl(
      [
        [18, 37, 46],
        [7, 31, 59],
        [-7, 22, 62],
        [-23, 26, 60],
      ],
      7,
      6,
    ),
    walnut,
  ])
}
function beard(t) {
  ;(t.push([
    panel((e, n) => {
      let i = (e - 0.5) * PI,
        r = Math.abs(sin(i))
      return point3(
        50 * sin(i),
        -67 + 29 * r ** 2.3 + n * (10 + 8 * r) + 1.4 * cos(12 * i),
        2 + (41 + 10 * n + 5 * sin(PI * n)) * cos(i),
      )
    }, 56),
    walnut,
  ]),
    t.push([oval(0, -55, 23, 34, 11, 22), walnut]))
  for (let e of [-1, 1]) {
    for (let n = 0; n < 7; n++) {
      let i = (n + 0.45) * 0.216
      t.push([oval(e * 41 * sin(i), -58 + 23 * sin(i) ** 2.2, 4 + 39 * cos(i), 11, 11, 12, e * (i * 0.28 - 0.12)), walnut])
    }
    t.push(
      [oval(e * 10, -29, 60, 12, 4.2, 6, e * 0.05), '#65371d'],
      [oval(e * 5, -30, 61, 6, 4.1, 5, e * 0.14), '#65371d'],
      [oval(e * 14, -28.4, 60, 4, 3.4, 5, e * 0.12), '#65371d'],
      [
        curl(
          [
            [e * 27, -58, 32],
            [e * 30, -48, 41],
            [e * 29, -40, 44],
            [e * 27, -35, 45],
          ],
          7,
          7,
        ),
        walnut,
      ],
    )
  }
  t.push([oval(0, -21, 64, 8, 5.0, 8), '#f5ac78', false])
}
function makeHair(t) {
  let e = t ? chestnut : walnut,
    n = [],
    i = helmetGeo({
      headSDF: makeHeadSDF(t ? girl : dad),
      RH: t ? [0.07, 0.068, 0.07] : [0.066, 0.057, 0.064],
      HC: [0, 0.003, -0.006],
      baseY: (o) => 0.043 - (t ? 0.048 : 0.037) * sm(0.6, 1.36, o) - (t ? 0.044 : 0.045) * sm(1.47, 2.45, o),
      locks: t
        ? [
            [-1.48, -0.88, -0.023, 0.02, 0.006],
            [-1.08, -0.23, 0.032, 0.02, 0.006],
            [-0.5, -0.04, 0.028, 0.013, 0.009],
            [-0.35, 0.31, 0.027, 0.016, 0.006],
            [0.2, 1.15, 0.028, 0.023, 0.006],
            [1.02, 1.48, -0.022, 0.02, 0.004],
          ]
        : [
            [-1.41, -0.88, -0.016, 0.014, 0.007],
            [0.9, 1.48, -0.016, 0.014, 0.008],
          ],
      hang: 0.94,
      tuck: 0.87,
      fl: 0.02,
      flBack: 0.02,
      lip: 0.0013,
      pole: 1,
      grooves: !0,
      NT: 20,
    })
  if (!t) {
    const pos = i.attributes.position
    // Keep the crown inside the cap even where the back seam slopes down.
    for (let k = 0; k < pos.count; k++) {
      const y = pos.getY(k),
        z = pos.getZ(k)
      const trim = sm(-0.005, 0.025, y) * sm(0, 0.04, -z)
      pos.setXYZ(k, pos.getX(k) * (1 - 0.12 * trim), y - 0.009 * trim, z + 0.012 * trim)
    }
    i.computeVertexNormals()
  }
  n.push([i, e])
  for (let o of [-1, 1]) {
    let s = o * (t ? 51 : 54)
    n.push([oval(s, -25, 4, t ? 12 : 10, t ? 13 : 11, 10), skin], [oval(s + o * 4, -25, 12, 4, 6, 3), '#db885d', !1])
  }
  for (let o of [-1, 1])
    for (let s = 0; t && s < 3; s++) {
      let a = 18 - s * 15,
        l = Array.from({ length: 16 }, (h, f) => {
          let d = f / 15,
            p = 0.02 + 1.04 * d,
            g = a - 19 * sin(PI * d * 0.8),
            _ = 1 - 0.94 * (1 - Math.sqrt(Math.max(0.04, 1 - ((g - 3) / (t ? 68 : 63)) ** 2)))
          return [o * (t ? 71 : 68) * _ * sin(p), g, -6 - (t ? 71.5 : 68) * _ * cos(p)]
        })
      n.push([cord(l, 0.58), t ? '#834320' : '#60341e', !1])
    }
  ;(t
    ? (n.push(
        [
          curl(
            [
              [-3, 65, 25],
              [-12, 48, 51],
              [-4, 26, 65],
              [9, 6, 61],
            ],
            10,
            5,
          ),
          e,
        ],
        [
          curl(
            [
              [0, 63, 27],
              [28, 46, 48],
              [48, 18, 42],
              [69, 6, 21],
            ],
            12,
            6,
          ),
          e,
        ],
      ),
      n.push([
        curl(
          [
            [-15, 57, 41],
            [-20, 40, 54],
            [-19, 23, 63],
            [-7, 11, 63],
          ],
          5,
          4,
        ),
        e,
      ]),
      plaits(n))
    : (newsboy(n), beard(n)),
    i.deleteAttribute('aSkin'))
  let r = sewn(n, 0.0011)
  return function ({ set: s }) {
    return React.createElement('group', { ref: s('hair') }, React.createElement(Piece, { model: r }))
  }
}
function Piece({ model: t }) {
  let e = useMemo(() => {
    let n = t.clone()
    return ((n.userData.live = !0), n)
  }, [t])
  return React.createElement('primitive', { object: e })
}
function sewn(t, e = 0.002) {
  let n = batch(t),
    i = n.children[1]
  return (i && e !== null && ((i.material = i.material.clone()), (i.material.uniforms.uT.value = e)), n)
}
function bodice(t, e) {
  let n = [],
    i = millWaist(t, e) * 1e3,
    r = t.shY * 1e3 + 11,
    o = (s, a, l, h, f, d, p, g, _ = 0, y = 3) => {
      let v = clothPatch(
        t,
        [
          [s, f],
          [a, f],
          [l, d],
          [h, d],
        ].map((m) => m.map((M) => M / 1e3)),
        _ / 1e3,
        p,
        y / 1e3,
      )
      n.push([v, g, !1])
    }
  for (let s of [-1, 1])
    if (e)
      (o(s * 27 - 6, s * 27 + 6, s * 32 + 6, s * 32 - 6, i - 6, r, 1, cream),
        o(s * 32 - 6, s * 32 + 6, -s * 32 + 6, -s * 32 - 6, i - 6, r, -1, cream, 0, 4 + s),
        n.push([
          oval(17 * s, 0, 0, 20, 6, 22, -s * 0.16)
            .rotateX(0.52)
            .translate(0, (r - 4) / 1e3, 0.023),
          cream,
        ]))
    else {
      ;(o(s * 19 - 23, s * 19 + 23, s * 19 + 23, s * 19 - 23, i - 8, r + 4, 1, '#ffe0b6', 0, 2),
        o(...(s === 1 ? [16, 68, 63, 33] : [-68, -16, -33, -63]), i - 7, r, 1, waistcoat, 3, 4))
      let l = s > 0 ? [12, 33, 40, 2] : [-33, -12, -2, -40]
      o(...l, r - 12, r + 7, 1, '#f9d5a0', 9, 6)
    }
  ;(n.push([oval(0, r - 2, -24, e ? 34 : 43, 6, 22), cream]),
    e || n.push([new THREE.TorusGeometry(0.033, 0.009, 8, 36).rotateX(PI / 2).translate(0, r / 1e3 + 0.002, 0), cream]))
  for (let s of e ? [0] : [0, -31])
    for (let a of [14, 38]) {
      let l = i + (e ? a : a * 1.1),
        h = 85
      for (; h > 0 && coreSDF(t, s / 1e3, l / 1e3, h / 1e3) > 0;) h--
      n.push([oval(s, l, h + (e ? 1 : 3), 3.5, 3.5, 3.8), e ? '#eac64c' : s ? '#29212a' : '#965e39', !1])
    }
  return sewn(n, e ? 0.002 : 0.0026)
}
function apron(t, e) {
  let n = [],
    i = millWaist(t, e) * 1e3,
    r = millHem(t, e) * 1e3,
    o = (f, d, p = 0) => {
      let g = Math.max(0, d),
        _ = sin(f),
        y = cos(f),
        v = i - (i - r) * d + g * g * (e ? 2 * cos(10 * f) : 13 * _ * _),
        m = sm(0, 0.48, g),
        M = (e ? 4.5 : 1.5) * cos((e ? 10 : 8) * f) * g,
        w = e ? 66 + 54 * g ** 1.2 : 78 + 12 * m + 5 * g,
        E = e ? 54 + 34 * g ** 1.28 : 58 + 10 * m + 4 * g,
        C = Math.hypot(w * _, E * y),
        b = (w * _) / C,
        P = (E * y) / C,
        R = 6 + 2 * m,
        D = C + M
      if (g < 0.35) {
        let T = 0,
          I = 115
        for (let z = 0; z < 10; z++) {
          let V = (T + I) * 0.5
          coreSDF(t, (b * V) / 1e3, v / 1e3, (R + P * V) / 1e3) < 0 ? (T = V) : (I = V)
        }
        let k = I + 1.2
        D = THREE.MathUtils.lerp(k, Math.max(k, D), sm(0.035, 0.35, g))
      }
      return point3(b * (D + p), v, R + P * (D + p))
    },
    s = (f, d, p = 0, g = 0) =>
      panel((_, y) => o((_ - 0.5) * f, g + (1 - y) * (typeof d == 'function' ? d(_) : d - g), p), 72)
  if ((e && n.push([s(turn, 1), leaf]), e)) {
    let f = (d) => 0.82 - 0.11 * (2 * d - 1) ** 4 + 0.047 * Math.sqrt(Math.abs(sin(PI * 9 * d)))
    n.push([s(1.91, f, 3), cream])
    for (let d of [-1, 1])
      for (let p = 0; p < 5; p++) {
        let g = o(0.94 * d, 0.14 + p * 0.127, 3).multiplyScalar(1e3)
        n.push([oval(...g.toArray(), 7, 10, 7), cream, !1])
      }
    bow(n, 0, i - 9, -51, cream, 1.75)
    for (let d of [-1, 1])
      n.push([
        cord(
          [
            [0, i - 9, -55],
            [d * 10, i - 29, -63],
            [d * 20, i - 65, -72],
          ],
          6,
        ),
        cream,
      ])
  } else {
    ;(n.push([s(2.83, 1.015, 3), leather]),
      bow(n, 54, i - 8, 54, '#d78841', 1.12),
      n.push([oval(63, i - 28, 59, 6, 24, 4, 0.31), '#d78841']))
    for (let f = 1; f <= 48; f++) {
      let d = -0.93 + 0.26 * sin(f * 13) * cos(f * 7),
        p = 0.55 + 0.38 * sin(f * 15) * sin(f),
        g = o(d, p, 3.2).multiplyScalar(1e3),
        _ = 0.6 + 1.5 * sin(f) ** 4
      n.push([new THREE.IcosahedronGeometry(_ * 0.001, 0).translate(g.x / 1e3, g.y / 1e3, g.z / 1e3), '#eac197', !1])
    }
  }
  for (let f of [0, 0.109])
    n.push([
      cord(
        Array.from({ length: 73 }, (d, p) =>
          o((turn * p) / 72, f, 4.1)
            .multiplyScalar(1e3)
            .toArray(),
        ),
        0.75,
      ),
      e ? '#d99d54' : '#82491e',
      !1,
    ])
  if ((n.push([s(turn, 0.115, 4, -0.026), e ? cream : '#a85a27']), !e)) {
    let f = (d) =>
      n.push([
        cord(
          Array.from({ length: 65 }, (p, g) =>
            d(g / 64)
              .multiplyScalar(1e3)
              .toArray(),
          ),
          1.9,
        ),
        '#3b2621',
        !1,
      ])
    f((d) => o((d - 0.5) * 2.83, 1.015, 3))
    for (let d of [-1, 1]) f((p) => o(d * 1.415, 0.115 + 0.9 * p, 3))
  }
  if (
    (e &&
      n.push([
        cord(
          Array.from({ length: 85 }, (f, d) =>
            o((turn * d) / 84, 1, 0.25)
              .multiplyScalar(1e3)
              .toArray(),
          ),
          1.05,
        ),
        e ? '#647424' : '#38303a',
        !1,
      ]),
    e)
  )
    for (let f = 0; f < 10; f++)
      n.push([
        cord(
          Array.from({ length: 9 }, (d, p) =>
            o(((f + 0.5) * turn) / 10, 0.18 + (0.82 * p) / 8, 0)
              .multiplyScalar(1e3)
              .toArray(),
          ),
          0.52,
        ),
        '#819733',
        !1,
      ])
  function a(f, d, p = 0.9) {
    n.push([
      cord(
        Array.from({ length: 37 }, (g, _) =>
          f(_ / 36)
            .multiplyScalar(1e3)
            .toArray(),
        ),
        p,
      ),
      d,
      !1,
    ])
  }
  let l = e ? '#d79748' : '#79401d'
  if (e) {
    a((f) => o((f - 0.5) * 1.55, 0.73 - 0.06 * (2 * f - 1) ** 4, 4), l)
    for (let f of [-1, 1]) a((d) => o(f * 0.775, 0.11 + d * 0.56, 4), l)
  }
  let h = (f, d, p = 5) => o((f - 0.5) * 0.66, 0.31 + d * (0.32 - 0.08 * (2 * f - 1) ** 4), p)
  n.push([panel((f, d) => h(f, 1 - d), 30, 8), e ? '#ffe9c9' : '#ae6029', !1])
  for (let f of [0, 1]) (a((d) => h(d, f, 5.5), l), a((d) => h(f, d, 5.5), l))
  if (e) a((f) => h(f, 0.13, 5.6), l)
  else {
    let f = (d, p) => o(d / 95, 0.47 - p / (i - r), 7)
    for (let d of [-1, 1]) {
      ;(a((p) => f(d * (4 + 3 * p), -3 - 10 * p), '#ffcf78', 2),
        a((p) => f(d * 15 * (2 * p - 1), 15 * (2 * p - 1)), '#ffda83', 2.8))
      for (let p of [-13, -9, -5, 5, 9, 13])
        a((g) => f(d * (p + g * 4 - 2), p - g * 4 + 2).add(point3(0, 0, 2.65)), '#9e5520', 0.69)
    }
    a((d) => f(14 * d - 7, -13), '#ffda83', 1.7)
  }
  return sewn(n, e ? 0.002 : 0.0026)
}
function sleeve(t) {
  let e = t
      ? [
          [0, -45],
          [22, -45],
          [21, -40],
          [26, -33],
          [28, -19],
          [25, -5],
          [17, 6],
          [0, 12],
        ]
      : [
          [0, -65],
          [26, -65],
          [29, -58],
          [28, -51],
          [26, -49],
          [28, -35],
          [27, -9],
          [21, 5],
          [0, 13],
        ],
    n = t
      ? [
          [21, -46],
          [23, -46],
          [23, -39],
          [21, -38],
        ]
      : [
          [26, -66],
          [30, -64],
          [30, -52],
          [27, -49],
        ],
    i = (r) =>
      new THREE.LatheGeometry(
        r.map(([o, s]) => new THREE.Vector2(o / 1e3, s / 1e3)),
        24,
      )
  return sewn(
    [
      [i(e), t ? leaf : '#f6d2a6'],
      [i(n), t ? '#788c25' : cream],
    ],
    t ? 0.002 : 0.0026,
  )
}
function shoes(t, e) {
  let n = t
    ? [
        [oval(0, -30, 11, 28, 5, 42), '#893927'],
        [oval(0, -18, 18, 28, 17, 34), berry],
        [oval(0, -13, -6, 24, 17, 24), berry],
        [oval(0, -6, 14, 20, 12, 18), skin, !1],
        [
          cord(
            [
              [-25, -12, 18],
              [-17, 4, 23],
              [0, 8, 24],
              [17, 4, 23],
              [25, -12, 18],
            ],
            3.6,
          ),
          '#aa311f',
        ],
        [oval(e * 23, -3, 23, 4, 5, 5), '#ffc366'],
      ]
    : [
        [oval(0, -30, 12, 33, 5, 47), '#522e20'],
        [oval(0, -17, 15, 34, 19, 44), '#864523'],
        [oval(0, -2, -2, 30, 26, 30), '#804122'],
      ]
  if (!t) {
    let i = new THREE.LatheGeometry(
      [
        [29, 15],
        [32, 15],
        [34, 17],
        [35, 31],
        [34, 35],
        [29, 35],
      ].map(([r, o]) => new THREE.Vector2(r / 1e3, o / 1e3)),
      24,
    )
    n.push([i, '#8a6e55'])
  }
  if (!t) for (let i = 0; i < 3; i++) n.push([oval(0, 5 - i * 5, 24 + i * 5, 13, 1.6, 3, 0.14), '#cb8945', !1])
  return sewn(n, t ? 0.002 : 0.0026)
}
function palm(t, e) {
  let n = [[oval(0, -5, 2, 14, 14, 10), skin]]
  for (let r of [-1.5, -0.5, 0.5, 1.5]) n.push([oval(r * 6.8, -14 + Math.abs(r) * 2, 2, 4.4, 13, 6, r * 0.09), skin])
  n.push([oval(-e * 12, -1, 7, 5, 12, 6, -e * 0.7), skin])
  let i = sewn(n, t ? 0.0014 : 0.0026)
  return ((i.rotation.z = e * (t ? 0.39 : 0.21)), i.scale.setScalar(t ? 0.8 : 1.24), i)
}
function wearCloth(t, e, n) {
  let i = t.getObjectByName('hips').parent.parent,
    r = (a) => i.skeleton.bones.findIndex((l) => l.name === a),
    o = r('chest'),
    s = r('hips')
  return e.children.map(({ geometry: a, material: l }) => {
    let h = a.attributes.position
    if (!a.hasAttribute('skinIndex')) {
      const BoneIndex = i.skeleton.bones.length <= 256 ? Uint8Array : Uint16Array
      let d = new THREE.BufferAttribute(new BoneIndex(h.count * 4), 4),
        p = new THREE.BufferAttribute(new Float32Array(h.count * 4), 4)
      for (let g = 0; g < h.count; g++) {
        let _ = sm(n.hipY, n.bellyY + 0.014, h.getY(g))
        ;(d.setXYZW(g, o, s, 0, 0), p.setXYZW(g, _, 1 - _, 0, 0))
      }
      ;(a.setAttribute('skinIndex', d), a.setAttribute('skinWeight', p))
    }
    // The seated pose recomputes per-triangle normals on a private copy.
    let f = new THREE.SkinnedMesh(visualGeometry(a.index ? a.toNonIndexed() : a.clone()), l)
    return (f.bind(i.skeleton, i.bindMatrix), i.parent.add(f), f)
  })
}

function GenjiFace(props) {
  const mark = React.useRef()
  useFrame(() => {
    mark.current.visible = !!props.st.millFlour
  })
  return (
    <>
      <GenjiBase {...props} />
      <mesh ref={mark} position={[0.002, -0.019, 0.069]} scale={[0.006, 0.003, 0.002]}>
        <sphereGeometry args={[1, 9, 6]} />
        <meshBasicMaterial color="#fff8df" />
      </mesh>
    </>
  )
}
function miller(child) {
  const body = child ? girl : dad,
    S = spec(body),
    hair = makeHair(child),
    arms = sleeve(child),
    coat = bodice(S, child),
    cloth = apron(S, child)
  const hands = [palm(child, -1), palm(child, 1)],
    feet = [shoes(child, -1), shoes(child, 1)]
  const cfg = {
    name: child ? 'Suzu' : 'Genji',
    age: child ? 'kid' : 'adult',
    body,
    hair: { style: 'chibi', c: child ? chestnut : walnut },
    walk: { ...NATSU.walk, idle: undefined, rate: child ? 10.8 : 7.6, bounce: child ? 0.011 : 0.006 },
    outfit: {
      type: child ? 'dress' : 'shirt',
      top: child ? leaf : waistcoat,
      bottom: child ? leaf : '#59443a',
      skin: skin,
      shoe: child ? berry : '#834327',
      shoeY: child ? 0.018 : 0.05,
      bare: child,
      legHem: 0.154,
      hemY: child ? 0.164 : S.bellyY + 0.014,
      sleeve: 'short',
      cuffs: null,
    },
    ext: {
      act: millPose(child, S),
      Face: child ? suzuFace : GenjiFace,
      Hair: hair,
      Sleeve: () => <Piece model={arms} />,
      HandR: ({ st }) => (
        <>
          {!st.batch?.second && <Piece model={hands[1]} />}
          <Tools st={st} child={child} held />
        </>
      ),
      HandL: ({ st }) => st.batch?.second ? null : <Piece model={hands[0]} />,
      Coat: () => (
        <group position-y={-(S.bellyY + S.chestY) / 2}>
          <Piece model={coat} />
        </group>
      ),
    },
  }
  return function MillVillager({ st, scale = child ? CAST_SCALE.suzu : CAST_SCALE.genji, res = 76 }) {
    const root = React.useRef(),
      motion = React.useRef()
    useFrame((_, dt) => motion.current?.(st, dt))
    React.useLayoutEffect(() => {
      const clothes = wearCloth(root.current, cloth, S)
      motion.current = drape(clothes, S, child, root.current, cloth.children)
      const copies = feet.map((foot, i) => {
        const g = foot.clone()
        root.current.getObjectByName(i ? 'ftR' : 'ftL').add(g)
        return g
      })
      return () => {
        for (const g of clothes) g.geometry.dispose()
        ;[...copies, ...clothes].forEach((g) => g.removeFromParent())
      }
    }, [])
    return (
      <group ref={root}>
        <Character cfg={cfg} st={st} scale={scale} res={res} />
        <Tools st={st} child={child} />
      </group>
    )
  }
}
export const Suzu = miller(true),
  Genji = miller(false)
export default function Family({ child, ...props }) {
  return child ? <Suzu {...props} /> : <Genji {...props} />
}
