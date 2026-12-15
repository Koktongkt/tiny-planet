import React, { useMemo, useRef, useLayoutEffect } from 'react'
import * as T from 'three'
import { Character, spec } from '../../GhibliPerson.jsx'
import { makeFace } from '../../art/chibi/castFace.jsx'
import { NATSU } from './ChibiNatsu.jsx'
import { batch, oval, loft, sweep } from '../../art/chibi/wardrobe.js'

const dark = '#281c19',
  brown = '#382520',
  rose = '#ed776f',
  cream = '#f6dfbe',
  blue = '#83b6e9',
  olive = '#706728'
const tube = (points, r) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), 28, r, 7, false)
const ring = (r, y, w) => new T.TorusGeometry(r, w, 6, 60).rotateX(Math.PI / 2).translate(0, y, 0)
const profile = (rows) =>
  new T.LatheGeometry(
    rows
      .slice()
      .reverse()
      .map(([r, y]) => new T.Vector2(r, y)),
    60,
  )
const lock = (rows) => loft(rows.map((r) => r.map((v) => v * 0.001)))
function cap() {
  const pts = [],
    ix = []
  for (let j = 0; j <= 32; j++)
    for (let i = 0; i <= 80; i++) {
      const a = (i * Math.PI) / 40,
        edge = 0.82 + 1.69 * T.MathUtils.smoothstep(Math.abs(Math.sin((a - 0.035) / 2)), 0.14, 0.93),
        p = 0.001 + (edge * j) / 32
      pts.push(
        0.071 * Math.sin(p) * Math.sin(a),
        0.005 + 0.077 * Math.cos(p),
        -0.006 + 0.069 * Math.sin(p) * Math.cos(a),
      )
      const k = j * 81 + i
      if (i < 80 && j < 32) ix.push(k, k + 81, k + 1, k + 1, k + 81, k + 82)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}
function aikoHair() {
  const h = [
    [cap(), brown],
    [oval(0, -0.018, -0.039, 0.053, 0.04, 0.034), brown],
  ]
  // Hair rises at the part and sweeps down behind the temples.
  for (const d of [-1, 1]) {
    const x = d < 0 ? -1 : 1
    h.push(
      [
        sweep(
          d < 0
            ? [
                [17, 53, 34, 2],
                [9, 58, 36, 13],
                [-13, 56, 37, 16],
                [-32, 42, 38, 14],
                [-46, 23, 33, 11],
                [-57, 13, 20, 7],
                [-61, 12, 6, 0],
              ]
            : [
                [15, 52, 34, 3],
                [27, 54, 34, 12],
                [40, 44, 33, 14],
                [49, 26, 29, 12],
                [58, 14, 17, 8],
                [62, 11, 4, 0],
              ],
        ),
        d < 0 ? '#3b2923' : brown,
      ],
      [
        lock([
          [x * 42, 52, 18, 7, 8],
          [x * 58, 24, 16, 11, 15],
          [x * 55, 1, 16, 7, 10],
          [x * 54, -10, 18, 0, 0],
        ]),
        brown,
      ],
    )
    for (let j = 0; j < 3; j++) {
      const path = []
      for (let i = 0; i <= 22; i++) {
        const u = i / 22,
          a = 0.31 * (1 - u) + d * (0.05 + u * 2.94),
          p = 0.28 + 0.24 * j + u * 1.65
        path.push([
          0.071 * Math.sin(p) * Math.sin(a),
          0.005 + 0.077 * Math.cos(p),
          -0.006 + 0.069 * Math.sin(p) * Math.cos(a),
        ])
      }
      h.push([tube(path, 0.0006), '#241a17', false])
    }
  }
  h.push(
    [
      sweep([
        [43, -21, -48, 6],
        [49, -40, -61, 18],
        [54, -58, -66, 26],
        [51, -76, -62, 23],
        [54, -91, -58, 15],
        [68, -99, -61, 7],
        [80, -90, -67, 0],
      ]),
      brown,
    ],
    [
      sweep([
        [45, -30, -56, 8],
        [62, -47, -60, 15],
        [72, -62, -55, 16],
        [69, -77, -51, 13],
        [74, -86, -52, 7],
        [86, -80, -57, 0],
      ]),
      '#432e26',
    ],
    [
      sweep([
        [40, -32, -62, 7],
        [38, -49, -71, 14],
        [34, -66, -73, 17],
        [28, -82, -71, 13],
        [25, -92, -73, 7],
        [14, -95, -81, 0],
      ]),
      '#30201d',
    ],
    [
      sweep([
        [48, -35, -68, 6],
        [56, -52, -78, 12],
        [57, -68, -83, 16],
        [46, -84, -86, 13],
        [47, -102, -82, 8],
        [60, -108, -77, 0],
      ]),
      '#402921',
    ],
    [
      sweep([
        [47, -38, -72, 5],
        [64, -52, -81, 12],
        [73, -68, -78, 13],
        [70, -81, -84, 11],
        [76, -91, -91, 6],
        [87, -84, -97, 0],
      ]),
      '#483029',
    ],
    [
      sweep([
        [46, -44, -52, 5],
        [51, -61, -43, 13],
        [44, -78, -38, 12],
        [40, -91, -40, 8],
        [44, -101, -43, 5],
        [55, -104, -47, 0],
      ]),
      '#3e2822',
    ],
  )
  for (const d of [-1, 1]) h.push([oval(0.051 + 0.015 * d, -0.032, -0.084, 0.017, 0.014, 0.011, 0.44 * d), rose])
  h.push([oval(0.051, -0.032, -0.092, 0.008, 0.008, 0.01), '#ff9583'])
  return h
}
function jiroHair() {
  const h = [
    [oval(0, 0.004, -0.016, 0.065, 0.038, 0.054), dark],
    [oval(0, -0.016, -0.037, 0.058, 0.039, 0.036), dark],
  ]
  for (const d of [-1, 1]) {
    h.push([
      lock([
        [43 * d, 48, 5, 12, 20],
        [58 * d, 17, 9, 10, 20],
        [56 * d, -3, 17, 7, 11],
        [51 * d, -18, 26, 0, 0],
      ]),
      dark,
    ])
    for (let i = 0; i < 3; i++)
      h.push([
        lock([
          [46 * d, 12, -14 * i, 10, 10],
          [58 * d, 6 - i * 8, -14 * i, 9, 12],
          [d * (69 - i * 5), -2 - i * 12, -16 * i, 0, 0],
        ]),
        dark,
      ])
    // Drooping moustache lobes, with the centre tucked beneath the nose.
    h.push([oval(d * 0.011, -0.031, 0.055, 0.015, 0.0058, 0.005, -d * 0.35), dark])
  }
  for (const [x, end, y] of [
    [-33, -50, 13],
    [-13, -33, 11],
    [13, -10, 13],
    [32, 47, 7],
  ]) {
    h.push([
      lock([
        [x * 0.6, 49, 26, 8, 10],
        [x, 32, 43 - x * x * 0.006, 17, 15],
        [(x + end) / 2, y + 15, 53 - end * end * 0.006, 10, 9],
        [end * 0.8 + x * 0.2, y + 9, 55 - end * end * 0.006, 5, 5],
        [end, y + 5, 54 - end * end * 0.006, 0, 0],
      ]),
      dark,
    ])
  }
  h.push([oval(0, -0.025, 0.058, 0.009, 0.0065, 0.01), '#f5b37b'])
  // The dome, ribbon and woven rings share the same circular cross-section.
  const radius = 0.06,
    height = 0.055,
    sphereRadius = (radius ** 2 + height ** 2) / (2 * height),
    offset = sphereRadius - height,
    base = 0.034,
    brim = 0.087,
    tilt = -0.396
  // Tuck the tops of the locks under the sloping brim in hat-local space.
  for (const [g] of h) {
    g.translate(0, -0.034, 0.012).rotateX(-tilt)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i))
      const ceiling = 0.014 - 0.026 * T.MathUtils.smoothstep(r, radius - 0.012, radius)
      if (p.getY(i) > ceiling) p.setY(i, ceiling)
    }
    g.computeVertexNormals()
    g.rotateX(tilt).translate(0, 0.034, -0.012)
  }
  const dome = Array.from({ length: 25 }, (_, i) => {
    const angle = (i / 24) * Math.acos(offset / sphereRadius)
    return [sphereRadius * Math.sin(angle), base - offset + sphereRadius * Math.cos(angle)]
  })
  const band = Array.from({ length: 7 }, (_, i) => {
    const rise = 0.014 * (1 - i / 6)
    return [Math.sqrt(sphereRadius ** 2 - (rise + offset) ** 2) + 0.001, base + rise]
  })
  const hat = [
    [
      profile([
        ...dome,
        [brim - 0.001, 0.026],
        [brim, 0.023],
        [brim - 0.002, 0.021],
        [radius - 0.002, 0.028],
        [0, 0.029],
      ]),
      '#e9a54b',
    ],
    [profile(band), '#1d4951'],
    [ring(brim - 0.001, 0.024, 0.0017), '#bd7630', false],
  ]
  for (const r of [0.015, 0.028, 0.039, 0.069, 0.079]) {
    const y =
      r < radius ? base - offset + Math.sqrt(sphereRadius ** 2 - r ** 2) : base - ((r - radius) * 0.008) / (brim - 0.001 - radius)
    hat.push([ring(r, y, 0.0004), '#cf873c', false])
  }
  for (const [g, c, l] of hat) h.push([g.translate(0, -0.035, 0).rotateX(tilt).translate(0, 0.034, -0.012), c, l])
  return h
}
function model(j) {
  const skin = j ? '#f7bc87' : '#f9c9a2'
  const body = {
    ...NATSU.body,
    head: j ? 1.36 : 1.19,
    headS: [j ? 0.914 : 0.956, j ? 1.065 : 1, 1],
    cheek: j
      ? [0, -0.0335, 0.013, 0.059, 0.037, 0.04, 0.016, 0.003]
      : [0, -0.027, 0.015, 0.047, 0.031, 0.035, 0.016],
    lumps: [],
    headUp: j ? 0.001 : 0.008,
    neckRadiusScale: j ? 0.98 : 0.7,
    leg: j ? 1.02 : 1.39,
    torso: j ? 1.18 : 1.38,
    shDrop: j ? 0.026 : 0.01,
    arm: j ? 1.16 : 1.52,
    armA: j ? 0.4 : 0.29,
    shX: j ? 1.21 : 1.1,
    shoulder: j ? 1.23 : 1,
    girth: j ? 1.68 : 0.99,
    bellyZ: j ? 1.03 : 0.88,
    chestW: j ? 1.08 : 1.04,
    armR: j ? [1.53, 1.78, 1.82] : [1.24, 1.35, 1.5],
    legR: j ? 1.49 : 0.9,
    legX: j ? 1.42 : 0.93,
    legRs: j ? [1.17, 1.31, 1.52] : undefined,
    hand: j ? 1.35 : 1.13,
    foot: j ? 1.55 : 1.18,
    bootH: 1.3,
    bootW: j ? 1.65 : 1.33,
    ink: 0.0024,
    headInkScale: 0.77,
  }
  const Face = makeFace({
    kind: j ? 'jiro' : 'shizuka',
    shape: body,
    fy0: j ? -0.074 : -0.068,
    eyeS: j ? 1.005 : 1.12,
    blush: j ? 0.68 : 0.47,
    blushAt: { dy: -0.002 },
    featOff: {
      eyeDx: j ? 0.0005 : 0.0025,
      eyeDy: j ? 0.0065 : 0.0045,
      browDy: j ? 0.006 : 0.0065,
      brow: { color: dark, span: 1.24 },
      nose: 0.004,
      mouth: j ? 0.0055 : 0.0065,
      mouthW: j ? 1.96 : 1.25,
      mouthH: 1.95,
      glint: 0.62,
      linerGap: j ? 0.12 : undefined,
      linerScale: j ? 0.77 : undefined,
      eyeInset: j ? 0.04 : undefined,
      irisWidth: j ? 0.81 : undefined,
      irisHeight: j ? 0.92 : undefined,
      linerWing: !j,
      softDoubleLid: !j,
      outerWhite: j ? undefined : 1.15,
      lowerLid: j ? undefined : 0.07,
      linerDown: j ? -0.085 : -0.025,
    },
  })
  function Hair({ set }) {
    const g = useMemo(() => {
      const parts = j ? jiroHair() : aikoHair()
      for (const d of [-1, 1]) {
        const x = j ? 0.059 : 0.058
        parts.push(
          [oval(d * x, -0.019, j ? 0.004 : 0.012, 0.01, 0.014, 0.009), skin],
          [oval(d * (x + 0.004), -0.019, j ? 0.011 : 0.019, 0.004, 0.008, 0.003), '#e09163', false],
        )
      }
      return batch(parts)
    }, [])
    return (
      <group ref={set('hair')} userData={{surfaceRole:'hair'}}>
        <primitive object={g} />
      </group>
    )
  }
  return {
    name: j ? 'angler' : 'mother',
    age: 'adult',
    body,
    hair: { style: 'chibi', c: brown },
    walk: { ...NATSU.walk, idle: 'still', fore: -0.12 },
    outfit: {
      type: 'shirt',
      hemY: j ? spec(body).bellyY - 0.029 : undefined,
      polo: j,
      cardigan: !j,
      top: j ? cream : blue,
      bottom: j ? olive : cream,
      skin,
      shoe: j ? '#493021' : '#6c4125',
      shoeY: 0.034,
      sleeve: 'none',
      long: !j,
      bare: !j,
      legHem: 0.18,
    },
    ext: { Face, Hair },
  }
}
const models = [model(false), model(true)]
function tackle() {
  const wood = '#82441d',
    metal = '#81786b'
  const parts = [
    [new T.CylinderGeometry(0.002, 0.006, 0.36, 14).translate(0, 0.18, 0), wood],
    [new T.CylinderGeometry(0.009, 0.009, 0.12, 16).translate(0, -0.025, 0), '#553521'],
    [new T.CylinderGeometry(0.02, 0.02, 0.013, 24).rotateZ(Math.PI / 2).translate(0.012, -0.04, 0.023), metal],
    [oval(0.02, -0.04, 0.023, 0.004, 0.007, 0.007), '#e3c18e'],
  ]
  for (const y of [-0.05, 0.029, 0.12, 0.23, 0.32, 0.357])
    parts.push([ring(y < 0.04 ? 0.009 : 0.005 - y * 0.008, y, 0.0016), metal])
  parts.push([
    tube(
      [
        [0, 0.357, 0.002],
        [0, 0.23, 0.01],
        [0, 0.12, 0.013],
        [0, -0.04, 0.024],
      ],
      0.00065,
    ),
    dark,
    false,
  ])
  return parts
}
function parasol() {
  const wood = '#995223',
    cloth = '#ffebcb',
    parts = [
      [
        tube(
          [
            [-0.019, -0.015, 0],
            [-0.018, -0.03, 0],
            [-0.007, -0.033, 0],
            [0, -0.025, 0],
            [0, 0, 0],
            [0, 0.14, 0],
            [0, 0.385, 0],
          ],
          0.004,
        ),
        wood,
      ],
    ]
  const pts = [],
    ix = []
  for (let i = 0; i <= 96; i++) {
    const a = (i * Math.PI) / 48,
      path = []
    for (let k = 0; k <= 16; k++) {
      const t = k / 16,
        r = 0.125 * Math.sin(t * 1.45),
        y = 0.377 - 0.094 * (1 - Math.cos(t * 1.45)) + 0.01 * t ** 5 * Math.sin((Math.PI * (i % 12)) / 12)
      const xyz = [r * Math.cos(a), y, r * Math.sin(a)],
        p = pts.length / 3
      pts.push(...xyz)
      path.push(xyz)
      if (i && k) ix.push(p - 18, p, p - 17, p - 18, p - 1, p)
      if (k === 16 && i % 12 === 0) parts.push([oval(...xyz, 0.003, 0.004, 0.003), wood])
    }
    if (i % 12 === 0) parts.push([tube(path, 0.0008), '#d3ad80', false])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  const lining = g.clone().translate(0, -0.001, 0)
  lining.setIndex(ix.slice().reverse())
  lining.computeVertexNormals()
  parts.push([g, cloth, false], [lining, '#e7c399', false])
  return parts
}
function Gear({ angler }) {
  const obj = useMemo(() => batch(angler ? tackle() : parasol()), [angler])
  return (
    <group name="lakeside-gear" rotation={[angler ? 1.82 : 1.4, 0, angler ? -0.15 : 0.27]}>
      <primitive object={obj} />
    </group>
  )
}
function withGear(c, j) {
  const side = j ? 'R' : 'L'
  return {
    ...c,
    ext: {
      ...c.ext,
      ['Hand' + side]: () => <Gear angler={j} />,
      life(B) {
        B['up' + side].rotation.set(-0.42, 0, j ? 0.09 : -0.13)
        B['fo' + side].rotation.set(-1.04, 0, 0)
      },
    },
  }
}
const equippedModels = models.map((c, i) => withGear(c, !!i))
function dress(root, c, j) {
  const S = spec(c.body),
    made = []
  function add(bone, parts, absolute = false) {
    const b = root.getObjectByName(bone),
      g = batch(parts)
    if (absolute) g.position.y = -b.userData.rest.y
    b.add(g)
    made.push(g)
  }
  const y = S.neckY,
    t = S.bellyY
  if (!j) {
    const skirt = loft(
      [
        [0, t + 0.012, 0, 0.059, 0.043],
        [0, t, 0, 0.067, 0.057],
        [0, 0.078, 0, 0.091, 0.077],
        [0, 0.061, 0, 0.092, 0.078],
        [0, 0.06, 0, 0.09, 0.076],
      ],
      0.039,
    )
    // Follow the valleys of the pleated mesh so the seams never float above the skirt.
    const pleats = []
    const v = skirt.attributes.position
    for (let i = 3; i < 96; i += 6) {
      const points = []
      const end = i === 3 || i === 93 || i === 45 || i === 51 ? 9 : 18
      for (let row = 6; row <= end; row++) {
        const k = row * 96 + i
        points.push([v.getX(k) * 1.002, v.getY(k), v.getZ(k) * 1.002])
      }
      pleats.push([tube(points, 0.00065), '#dab78d', false])
    }
    add(
      'hips',
      [
        [skirt, cream],
        ...pleats,
        [
          loft([
            [0, t + 0.023, 0.005, 0.061, 0.051],
            [0, t + 0.013, 0, 0.069, 0.058],
            [0, t + 0.001, 0, 0.071, 0.063],
            [0, t - 0.001, 0.005, 0.062, 0.05],
          ]),
          blue,
        ],
        [ring(0.07, t + 0.011, 0.0011).scale(1, 1, 0.84), '#5481ae', false],
        [ring(0.07, t + 0.001, 0.0011).scale(1, 1, 0.89), '#5481ae', false],
        [
          tube(
            [
              [0, t + 0.024, 0.055],
              [0, t + 0.012, 0.06],
              [0, t, 0.064],
            ],
            0.0012,
          ),
          '#5481ae',
          false,
        ],
        [oval(0, t + 0.008, 0.062, 0.003, 0.003, 0.002), '#4d7398', false],
      ],
      true,
    )
  } else {
    add(
      'hips',
      [
        [
          loft([
            [0, t + 0.024, 0.014, 0.101, 0.07],
            [0, t + 0.008, 0.013, 0.108, 0.076],
            [0, t - 0.006, 0.014, 0.109, 0.077],
            [0, t - 0.026, 0.011, 0.111, 0.077],
            [0, t - 0.03, 0.011, 0.105, 0.071],
          ]),
          cream,
        ],
      ],
      true,
    )
  }
  for (const k of ['L', 'R']) {
    const a = S.armA * (k === 'L' ? -1 : 1)
    if (j) {
      if (c.ext.fittedSleeve) add('up' + k, c.ext.fittedSleeve(S, k))
      else add('up' + k, [
        [
          loft([
            [0, 0.026, 0, 0, 0],
            [0, 0.012, 0, 0.025, 0.026],
            [0, -0.027, 0, 0.033, 0.033],
            [0, -0.047, 0, 0.034, 0.034],
            [0, -0.05, 0, 0.029, 0.03],
          ]).rotateZ(a),
          cream,
        ],
        [new T.CylinderGeometry(0.035, 0.035, 0.014, 32).translate(0, -0.048, 0).rotateZ(a), '#ffe5bd'],
      ])
      const p = S['an' + k].clone().sub(S['kn' + k])
      add('sh' + k + 'n', [
        [new T.CylinderGeometry(0.047, 0.046, 0.02, 32).translate(p.x, p.y + 0.012, p.z), '#817534'],
      ])
    } else {
      add('fo' + k, [
        [
          loft([
            [0, 0.016, 0, 0.016, 0.017],
            [0, -0.02, 0, 0.025, 0.026],
            [0, -0.042, 0, 0.026, 0.027],
            [0, -0.055, 0, 0.019, 0.02],
          ]).rotateZ(a),
          blue,
        ],
        [new T.CylinderGeometry(0.021, 0.021, 0.015, 28).translate(0, -0.057, 0).rotateZ(a), '#72a4d8'],
      ])
    }
  }
  return () =>
    made.forEach((g) => {
      g.removeFromParent()
      g.children.forEach((m) => m.geometry.dispose())
    })
}
export default function Lakeside({ angler = false, equipped = false, st, res = 60, scale = 0.9 }) {
  const root = useRef(),
    c = (equipped ? equippedModels : models)[+angler]
  useLayoutEffect(() => dress(root.current, c, angler), [c, angler])
  return (
    <group ref={root}>
      <Character cfg={c} st={st} res={res} scale={scale} />
    </group>
  )
}

// Allow the proportion studio to reuse the original garment builders.
export { models, dress, tackle }
