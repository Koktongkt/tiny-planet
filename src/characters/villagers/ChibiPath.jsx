import React, { useRef, useMemo, useLayoutEffect } from 'react'
import * as T from 'three'
import { Character, spec } from '../../GhibliPerson.jsx'
import { NATSU } from './ChibiNatsu.jsx'
import { makeFace } from '../../art/chibi/castFace.jsx'
import { batch, oval, loft, sweep } from '../../art/chibi/wardrobe.js'

const oat = '#f9e5cb',
  skin = '#f9c395',
  ink = '#2e211d',
  chestnut = '#503020',
  silver = '#ead5bb',
  green = '#7e8441',
  red = '#c74630',
  gold = '#ffb82c',
  cap = '#828d39'
const blob = (...args) => oval(...args.map((x, i) => (i < 6 ? x / 1000 : x)))
const shape = (rows, fold) =>
  loft(
    rows.map((row) => row.map((x) => x / 1000)),
    fold,
  )
const line = (pts, r) =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v).multiplyScalar(0.001))),
    24,
    r * 0.001,
    6,
    false,
  )
function capParts() {
  const parts = [],
    rows = [
      [0, 85, -7, 0, 0],
      [0, 82, -7, 21, 22],
      [0, 70, -7, 46, 46],
      [0, 51, -7, 62, 62],
      [0, 30, -7, 68, 68],
      [0, 16, -7, 68, 69],
      [0, 14, -7, 65, 66],
      [0, 14, -7, 0, 0],
    ]
  parts.push([shape(rows), cap], [blob(0, 85, -7, 9, 4, 9), '#707d31'])
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3
    parts.push([
      line(
        rows.slice(0, 6).map(([, y, z, w, h]) => [(w + 0.1) * Math.sin(a), y, z + (h + 0.1) * Math.cos(a)]),
        0.6,
      ),
      '#526025',
      false,
    ])
  }
  const visor = blob(0, 0, 0, 61, 3.1, 33),
    p = visor.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 0.061,
      z = p.getZ(i) / 0.033
    p.setY(i, p.getY(i) + 0.023 - 0.013 * x * x + 0.001 * z)
  }
  visor.translate(0, 0, 0.055).computeVertexNormals()
  parts.push([visor, '#74802c'], [blob(0, 17, -76, 23, 11, 3), chestnut], [blob(0, 12, -79, 23, 4, 2), cap])
  for (const [g] of parts) g.translate(0, -0.034, 0).rotateX(-0.245).translate(0, 0.041, 0)
  return parts
}
function boys(kid) {
  const hair = kid ? chestnut : ink,
    parts = [
      [blob(0, kid ? 6 : 23, -10, 61, kid ? 36 : 53, 58), hair],
      [blob(0, -12, -30, 54, 41, 39), hair],
    ]
  for (const s of [-1, 1]) {
    parts.push(
      [blob(s * 57, -21, 11, 11, 14, 9), skin],
      [blob(s * 60, -21, 18, 5, 8, 3), '#e28d62', false],
      [
        shape([
          [s * 46, 43, 6, 10, 18],
          [s * 55, 16, 13, 10, 19],
          [s * 54, -6, 18, 8, 13],
          [s * 48, -21, 26, 0, 0],
        ]),
        hair,
      ],
    )
    for (let i = 0; i < 4; i++) {
      const z = -i * 13
      parts.push([
        sweep([
          [44 * s, 20, z, 8],
          [53 * s, 10 - i * 5, z, 10],
          [(56 - i * 2) * s, -1 - i * 7, z, 8],
          [(kid ? 71 - i * 4 + (i % 2) * 3 : 59 - i * 4) * s, -8 - i * 10 + (kid ? 3 * s : 0), z - 7, 0],
        ]),
        hair,
      ])
    }
    if (kid)
      parts.push([
        sweep([
          [50 * s, 21, 1, 10],
          [62 * s, 12, 2, 9],
          [74 * s, 9, -4, 0],
        ]),
        hair,
      ])
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 12,
      z = -60 + i * i * 1.9
    parts.push([
      sweep([
        [x, 10, z + 13, 5],
        [x + 3, -11, z, 11],
        [x, -33 + i * i, z + 5, 10],
        [x - 6, -54 + i * i + (i % 2) * 4, z + (kid ? 17 : 24), 0],
      ]),
      hair,
    ])
  }
  for (const [x, end, y] of [
    [-31, -52, kid ? 6 : 1],
    [-12, -40, kid ? 16 : 11],
    [9, -24, kid ? 16 : 12],
    [27, 1, kid ? 21 : 16],
    [32, 47, kid ? 9 : 2],
  ]) {
    if (kid) {
      // Sweep the ends out from under the band, then curl back towards the forehead.
      parts.push([sweep([
        [x * 0.7, 42, 32, 7],
        [x, 35, 45 - x*x*0.007, 12],
        [0.54*x + 0.46*end, y+7, 54 - end*end*0.006, 7],
        [0.24*x + 0.76*end, y+2, 57 - end*end*0.007, 3],
        [end, y, 56 - end*end*0.007, 0],
      ]), hair])
      continue
    }
    const a = 55
    parts.push([
      shape([
        [x * 0.55, a, 23, 7, 9],
        [x, a * 0.77, 40 - x * x * 0.007, 17, 14],
        [(x + end) / 2, y + 9, 54 - end * end * 0.006, 11, 10],
        [end, y, 60 - end * end * 0.007, 0, 0],
      ]),
      hair,
    ])
  }
  if (kid) {
    // Trim hair under the angled band, retaining the free tufts below it.
    for (const [g, color] of parts) {
      if (color !== hair) continue
      g.translate(0, -0.041, 0).rotateX(0.245)
      const v = g.attributes.position
      for (let i = 0; i < v.count; i++) {
        const r = Math.hypot(v.getX(i), v.getZ(i) + 0.007)
        const limit = -0.025 + 0.062 * (1 - T.MathUtils.smoothstep(r, 0.052, 0.066)) + 0.012 * T.MathUtils.smoothstep(v.getZ(i), 0.025, 0.05)
        v.setY(i, Math.min(v.getY(i), limit))
      }
      g.computeVertexNormals()
      g.rotateX(-0.245).translate(0, 0.041, 0)
    }
    parts.push(...capParts())
    parts.push([blob(0, -24, 55, 11.7, 5, 3), '#eea65e'])
    for (const x of [-5, 5])
      parts.push([
        line(
          [
            [x, -20, 57.6],
            [x, -24, 58],
            [x, -28, 57.5],
          ],
          0.5,
        ),
        '#b77438',
        false,
      ])
  } else {
    for (const path of [
      [
        [24, 53, 8, 15],
        [-2, 63, 13, 15],
        [-32, 61, 16, 10],
        [-59, 66, 19, 0],
      ],
      [
        [15, 52, 1, 11],
        [34, 62, 4, 7],
        [31, 76, 7, 0],
      ],
      [
        [29, 51, 1, 10],
        [47, 55, 4, 7],
        [61, 50, 7, 0],
      ],
      [
        [-18, 55, 8, 10],
        [-45, 44, 12, 12],
        [-64, 23, 15, 0],
      ],
      [
        [28, 54, 8, 10],
        [50, 40, 11, 12],
        [66, 23, 12, 0],
      ],
    ])
      parts.push([sweep(path), hair])
    for (const [g] of parts) g.scale(1.13, 1, 1)
    // Lift the crown and swept fringe while keeping the ears and nape in place.
    for (const [g, color] of parts) {
      if (color !== hair) continue
      const v = g.attributes.position
      for (let i = 0; i < v.count; i++) {
        const y = v.getY(i)
        const fringe = T.MathUtils.smoothstep(v.getZ(i), 0.014, 0.042)
        const lift = T.MathUtils.smoothstep(y, -0.018, 0.024)
        v.setY(i, y + lift * (0.008 + fringe * 0.005))
      }
      g.computeVertexNormals()
    }
  }
  return parts
}
function hood() {
  // Rings run from the face opening to the back of the scarf.
  const v = [],
    ix = [],
    lip = []
  for (let j = 0; j <= 32; j++)
    for (let i = 0; i <= 80; i++) {
      const a = (i * Math.PI) / 40,
        x = Math.sin(a),
        y = Math.cos(a),
        p = 1.02 + (2.12 * j) / 32
      const r = Math.sin(p),
        f = Math.exp(-j / 4)
      // Gather fabric below the cheeks, with a folded edge sweeping across the nape.
      const gather = Math.sin(j * Math.PI / 32) * Math.max(0, -y) ** 2
      const jaw = Math.exp(-(((y + 0.55) / 0.34) ** 2)) * Math.exp(-j / 5)
      const fold = gather * (2.7 * Math.sin(12 * p + 6 * y) + 0.6 * Math.sin(8 * a))
      const chin = Math.max(0, -y) ** 4 * Math.exp(-j / 5)
      const ease = Math.exp(-(((y + 0.63) / 0.37) ** 2)) * Math.exp(-(((j - 6) / 6) ** 2))
      const point = [
        (72 + fold + 2 * jaw + 9 * ease) * r * x * (1 - 0.11 * f),
        (73 + fold + 6 * ease) * r * y +
          2 -
          5 * Math.max(-y, 0) ** 6 * r -
          7 * Math.max(-y, 0) ** 5 * Math.sin((j / 32) * Math.PI) ** 3,
        -6 + 4 * ease + 13 * jaw + 7 * chin + 7 * Math.max(0, y) ** 3 * f + (76 + fold) * Math.cos(p) + f * (2 - 16 * x * x + 6 * y * y - 8 * y),
      ]
      if (!j) lip.push(point)
      const n = v.length / 3
      v.push(...point.map((k) => k * 0.001))
      if (i && j) ix.push(n - 82, n - 81, n, n - 82, n, n - 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  const lining = g.clone().scale(0.992, 0.992, 0.992)
  lining.setIndex(ix.slice().reverse())
  lining.computeVertexNormals()
  const parts = [
    [lining, '#9a3828', false],
    [g, red],
    [line(lip, 1.6), '#912f1e', false],
    [blob(0, 27, -12, 54, 40, 55), silver],
    [blob(0, -26, 60, 5, 4, 4), '#f0af77'],
    [blob(0, -62, 54, 9, 8, 9), red],
  ]
  for (const d of [-1, 1]) {
    parts.push(
      [
        sweep([
          [0, 40, 39, 3],
          [d * 23, 40, 32, 10],
          [d * 39, 29, 27, 9],
          [d * 47, 11, 26, 7],
          [d * 49, -18, 26, 0.7],
        ]),
        silver,
      ],
      [blob(d * 15, -75, 52, 9, 17, 6, d * 0.58), red],
      [
        sweep([
          [d * 4, -61, 50, 6],
          [d * 36, -55, 34, 6],
          [d * 52, -49, -12, 5],
          [d * 8, -60, -49, 7],
        ]),
        red,
      ],
    )
    for (let i = 0; i < 3; i++)
      parts.push([
        line(
          [
            [d * 2, 35, 42.6],
            [d * (14 + i * 5), 46 - i * 3, 39 - i],
            [d * (31 + i * 6), 39 - i * 6, 33 - i * 3],
          ],
          0.72,
        ),
        '#bca68f',
        false,
      ])
  }
  return parts
}
function model(id) {
  const r = id === 'ren',
    u = id === 'ume',
    s = id === 'sota'
  const body = {
    ...NATSU.body,
    head: r ? 1.17 : u ? 1.33 : 1.45,
    headS: [r ? 1.035 : u ? 0.934 : 0.98, r ? 1.15 : 1, 1],
    cheek: r
      ? [0, -0.0355, 0.014, 0.053, 0.036, 0.035, 0.016]
      : u
        ? [0, -0.032, 0.020, 0.053, 0.0325, 0.039, 0.017]
        : [0, -0.029, 0.014, 0.052, 0.032, 0.036, 0.017],
    lumps: u ? [[-0.048, 0.029, 0.035, 0.017, 0.024, 0.012]] : [],
    headUp: r ? 0.005 : u ? -0.002 : 0.002,
    neckRadiusScale: r ? 0.7 : 0.84,
    leg: r ? 1.8 : u ? 1.13 : 0.98,
    torso: r ? 1.46 : u ? 1.21 : 1.13,
    handMask: r ? 1.4 : 1.2,
    arm: r ? 1.62 : u ? 1.4 : 1.21,
    armA: r ? 0.205 : u ? 0.38 : 0.46,
    shDrop: r ? 0.016 : 0.012,
    shoulder: r ? 0.98 : u ? 1.06 : 1.12,
    shX: r ? 1.09 : 1.13,
    girth: r ? 0.89 : u ? 1.12 : 1.33,
    bellyZ: r ? 0.9 : s ? 1.055 : 0.96,
    armR: r ? [1.04, 1.14, 1.21] : u ? [1.35, 1.5, 1.52] : [1.3, 1.45, 1.49],
    hand: r ? 1.06 : 1.18,
    handL: r ? 1.29 : 1.02,
    foot: r ? 1.15 : 1.27,
    bootW: 1.44,
    bootH: 1.31,
    legX: r ? 0.89 : u ? 1.06 : 1.21,
    legR: r ? 1.03 : u ? 1.02 : 1.34,
    legRs: r ? [0.96, 1.1, 1.42] : s ? [1.05, 0.96, 1.06] : undefined,
    ink: 0.0024,
    headInkScale: 0.8,
  }
  const Face = makeFace({
    kind: id,
    shape: body,
    fy0: -0.07,
    eyeS: r ? 1.225 : u ? 1.07 : 1.145,
    blush: r ? 0.42 : u ? 0.75 : 0.84,
    blushAt: { dy: -0.002 },
    wire: r ? { ear: [0.063, -0.017, 0.006], wire: '#39221c', ink: '#211410', r: 0.0225, tilt: 0.29, offsetX: 0.0055, rim: [0.00116, 0.00075] } : null,
    featOff: {
      eyeHeight: r ? 1.08 : 1,
      eyeDx: r ? 0.0055 : u ? 0.0016 : 0.001,
      eyeDy: r ? 0.001 : u ? -0.009 : 0.001,
      browDy: r ? 0.004 : u ? -0.003 : 0.004,
      brow: { extra: r ? 0.0032 : 0, color: u ? '#d4bda6' : ink, width: r ? 0.005 : u ? 0.003 : 0.0045, edge: u ? '#a67e61' : undefined },
      glint: 0.6,
      linerGap: r ? 0.09 : s ? 0.08 : 0,
      linerScale: u ? 1.05 : 0.76,
      closedLid: u ? 0.54 : 0.45,
      irisHeight: 0.9,
      nose: r ? 0.012 : 0.003,
      mouth: r ? 0.0175 : u ? 0.005 : 0.004,
      mouthW: r ? 1.51 : u ? 1.49 : 1.75,
      mouthH: s ? 2.06 : 1,
    },
  })
  function Hair({ set }) {
    const g = useMemo(() => batch(u ? hood() : boys(s)), [])
    return (
      <group ref={set('hair')} userData={{surfaceRole:'hair'}}>
        <primitive object={g} />
      </group>
    )
  }
  return {
    name: r ? 'tall teen' : u ? 'old lady' : 'cap boy',
    age: r ? 'teen' : u ? 'elder' : 'kid',
    body,
    walk: { ...NATSU.walk, idle: 'still', fore: -0.08 },
    hair: { style: 'chibi', c: r ? ink : u ? silver : chestnut },
    outfit: {
      type: 'shirt',
      buttonShirt: r,
      separateSleeves: !u,
      crewNeck: !r,
      skin,
      top: r ? oat : u ? green : gold,
      bottom: r ? '#253451' : u ? green : '#955327',
      shoe: r ? '#fff0d7' : u ? '#653c23' : '#d94925',
      hemY: spec(body).bellyY - (r ? 0.024 : s ? 0.022 : 0),
      shoeY: 0.036,
      long: u,
      bare: !r,
      legHem: s ? 0.094 : 0.17,
      sleeve: 'none',
    },
    ext: { Face, Hair },
  }
}
const cast = { ren: model('ren'), ume: model('ume'), sota: model('sota') }
function dress(root, c, id) {
  const S = spec(c.body),
    made = [],
    r = id === 'ren',
    u = id === 'ume',
    t = S.bellyY,
    top = c.outfit.top
  function add(name, parts, absolute = false) {
    const b = root.getObjectByName(name),
      g = batch(parts)
    if (absolute) g.position.y = -b.userData.rest.y
    b.add(g)
    made.push(g)
  }
  if (r)
    add('chest', [
      [
        line(
          [
            [-48, 36, -35],
            [-25, 36, -48],
            [0, 36, -51],
            [25, 36, -48],
            [48, 36, -35],
          ],
          0.9,
        ),
        '#c19b76',
        false,
      ],
    ])
  if (u) {
    const folds = []
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * Math.PI) / 6
      folds.push([
        line(
          [
            [74 * Math.sin(a), t * 1000, 65 * Math.cos(a)],
            [82 * Math.sin(a), t * 1000 - 22, 71 * Math.cos(a)],
            [91 * Math.sin(a), t * 1000 - 55, 78 * Math.cos(a)],
          ],
          0.8,
        ),
        '#61692f',
        false,
      ])
    }
    add(
      'hips',
      [
        ...folds,
        [
          loft(
            [
              [0, t + 0.024, 0, 0.059, 0.05],
              [0, t + 0.001, 0, 0.075, 0.064],
              [0, t - 0.023, 0, 0.084, 0.072],
              [0, t - 0.067, 0, 0.095, 0.08],
              [0, 0.064, 0, 0.099, 0.084],
              [0, 0.046, 0, 0.097, 0.082],
              [0, 0.044, 0, 0.092, 0.079],
            ],
            0.031,
          ),
          green,
        ],
        [
          loft([
            [0, t + 0.012, 0.005, 0.073, 0.06],
            [0, t + 0.004, 0.005, 0.078, 0.065],
            [0, t - 0.001, 0.005, 0.077, 0.065],
          ]),
          '#6e7537',
        ],
      ],
      true,
    )
  }
  for (const k of ['L', 'R']) {
    const sign = k === 'L' ? -1 : 1,
      a = sign * S.armA
    if (c.ext.fittedSleeve) add((u ? 'fo' : 'up') + k, c.ext.fittedSleeve(S, k))
    else if (u) {
      add('fo' + k, [
        [
          shape([
            [0, 19, 0, 17, 18],
            [0, -19, 0, 27, 26],
            [0, -42, 0, 24, 24],
            [0, -50, 0, 18, 19],
          ]).rotateZ(a),
          green,
        ],
        [new T.CylinderGeometry(0.02, 0.019, 0.012, 28).translate(0, -0.05, 0).rotateZ(a), '#72793e'],
      ])
    } else {
      add('up' + k, [
        [
          shape([
            [0, 19, 0, 5, 6],
            [0, 10, 0, 17, 19],
            [0, -22, 0, 25, 24],
            [0, r ? -58 : -53, 0, 29, 28],
            [0, r ? -60 : -55, 0, 14, 14],
          ]).rotateZ(a + (r ? sign * 0.18 : 0)),
          top,
        ],
      ])
    }
    if (!u && !r)
      add('th' + k, [
        [
          shape([
            [0, 35, 0, 34, 34],
            [0, 14, 0, 41, 46],
            [0, -30, 0, 41, 45],
            [0, -41, 0, 40, 44],
            [0, -42, 0, 31, 35],
          ]),
          c.outfit.bottom,
        ],
      ])
    if (!u) {
      const p = S['an' + k].clone().sub(S['kn' + k])
      if (r)
        add('sh' + k + 'n', [
          [
            loft([
              // Round off at the knee so shin rotation cannot swing a flat rim above the thigh.
              [0, 0.027, 0, 0.002, 0.002],
              [0, 0.022, 0, 0.015, 0.015],
              [0, 0.014, 0, 0.023, 0.023],
              [0, 0.007, 0, 0.027, 0.027],
              [0, 0, 0, 0.028, 0.028],
              [p.x, p.y + 0.006, p.z, 0.028, 0.027],
              [p.x, p.y - 0.002, p.z, 0.025, 0.026],
            ]),
            c.outfit.bottom,
          ],
        ])
      const shoe = [
        [
          shape([
            [0, -26, 8, r ? 29 : 32, r ? 33 : 36],
            [0, -32, 8, r ? 29 : 32, r ? 33 : 36],
            [0, -35, 8, r ? 26 : 29, r ? 31 : 34],
            [0, -35, 8, 0, 0],
          ]),
          '#f6e0c4',
        ],
      ]
      if (r)
        for (let i = 0; i < 3; i++) shoe.push([blob(0, -3 - i * 1.9, 19 + i * 5, 12, 1.4, 1.6), '#c7a886', false])
      add('ft' + k, shoe)
    }
  }
  return () =>
    made.forEach((g) => {
      g.removeFromParent()
      g.children.forEach((m) => m.geometry.dispose())
    })
}
export default function PathVillager({ id, st, res = 56, scale = 1, equipped = false }) {
  const root = useRef(),
    c = equipped ? carrying[id] : cast[id]
  useLayoutEffect(() => dress(root.current, c, id), [c, id])
  return (
    <group ref={root}>
      <Character cfg={c} st={st} res={res} scale={scale} />
    </group>
  )
}
function breadBasket() {
  const parts = [
    [
      shape([
        [0, 22, 0, 65, 46],
        [0, 16, 0, 65, 46],
        [0, -33, 0, 54, 39],
        [0, -40, 0, 48, 35],
        [0, -40, 0, 0, 0],
      ]),
      '#b26c2c',
    ],
    [blob(-19, 18, 0, 36, 19, 33), '#fff2da'],
    [blob(22, 28, 0, 21, 46, 24, -0.68), '#df8634'],
    [blob(-3, 0, 45, 33, 23, 4, -0.12), '#ffebcd'],
  ]
  for (let i = 0; i <= 7; i++)
    parts.push([
      new T.TorusGeometry(0.054 + i * 0.0016, i === 7 ? 0.005 : 0.0011, 6, 40)
        .rotateX(Math.PI / 2)
        .scale(1, 1, 0.72)
        .translate(0, -0.034 + i * 0.008, 0),
      i === 7 ? '#8e4d1c' : '#79421c',
      false,
    ])
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    parts.push([
      line(
        [
          [54 * Math.sin(a), -34, 39 * Math.cos(a)],
          [60 * Math.sin(a), -10, 43 * Math.cos(a)],
          [65 * Math.sin(a), 17, 46 * Math.cos(a)],
        ],
        1,
      ),
      '#d99442',
      false,
    ])
  }
  for (let i = 0; i < 3; i++)
    parts.push([blob(20 + 8 * i, 30 + 10 * i, 22 - i * 2, 13, 2, 3, -0.35), '#ffbc66', false])
  return parts
}
export function pathProp(id) {
  const u = id === 'ume', r = id === 'ren'
  return batch(
        r
          ? breadBasket()
          : u
            ? [
                [
                  line(
                    [
                      [0, -191, 0],
                      [0, -70, 0],
                      [0, 4, 0],
                    ],
                    5,
                  ),
                  '#88451c',
                ],
                [
                  line(
                    [
                      [-19, -4, 0],
                      [-8, 4, 0],
                      [7, 5, 0],
                      [15, 1, 0],
                      [17, -6, 0],
                    ],
                    6,
                  ),
                  '#aa632b',
                ],
              ]
            : [
                [blob(0, 0, 0, 45, 45, 45), '#347dd1'],
                [blob(-16, 21, 36, 8, 4, 3, 0.75), '#abd7fa', false],
              ],
      )
}
function Held({ id }) {
  const u = id === 'ume', r = id === 'ren'
  const g = useMemo(() => pathProp(id), [id])
  return (
    <group name="path-gear" rotation={[u ? 0.95 : 1.36, 0, r ? 0.59 : 0, 'ZXY']}>
      <primitive object={g} position={r ? [-0.053, 0.007, 0.009] : u ? [0, 0, 0] : [-0.022, 0.027, -0.008]} />
    </group>
  )
}
function carry(id) {
  const c = cast[id],
    r = id === 'ren',
    u = id === 'ume',
    side = u ? 'L' : 'R'
  return {
    ...c,
    body: r ? { ...c.body, armA: 0.27, armStrict: 'surface', handStrict: 1.38, armK: [0.014, 0.002] } : c.body,
    ext: {
      ...c.ext,
      ['Hand' + side]: () => <Held id={id} />,
      life(B) {
        for (const k of r ? ['L', 'R'] : [side]) {
          B['up' + k].rotation.set(u ? -0.26 : -0.32, 0, 0)
          B['fo' + k].rotation.set(u ? -0.69 : -1.04, 0, r ? (k === 'R' ? -0.59 : 0.59) : 0)
        }
      },
    },
  }
}
const carrying = { ren: carry('ren'), ume: carry('ume'), sota: carry('sota') }

// Allow the proportion studio to reuse the original garment builders.
export { cast, dress }
