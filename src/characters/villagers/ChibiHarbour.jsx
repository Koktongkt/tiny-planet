import React, { useMemo, useLayoutEffect, useRef } from 'react'
import * as T from 'three'
import { Character, spec } from '../../GhibliPerson.jsx'
import { makeFace } from '../../art/chibi/castFace.jsx'
import { NATSU } from './ChibiNatsu.jsx'

import {batch,oval,loft} from '../../art/chibi/wardrobe.js'
const navy = '#263957',
  ivory = '#fff1d9',
  hair = '#32221c',
  skin = '#fac39a',
  red = '#b63623'
// One surface from the part to the hem. The front recedes behind the
// face below the fringe, while the back keeps a continuous tangent.
function minaHairShell() {
  // height, half width, centre depth at temples, front depth, back depth
  const rings = [
    [81, 0, -6, -6, -6],
    [79, 17, -6, 11, -24],
    [73, 33, -7, 26, -43],
    [62, 48, -7, 41, -59],
    [47, 59, -7, 50, -71],
    [29, 66, -8, 55, -78],
    [11, 68, -10, 44, -82],
    [-10, 68, -14, 8, -84],
    [-37, 68, -18, -3, -86],
    [-67, 70, -24, -12, -92],
    [-95, 76, -29, -20, -99],
    [-119, 79, -34, -25, -102],
    [-139, 75, -36, -27, -99],
    [-155, 62, -40, -31, -91],
    [-166, 43, -47, -38, -82],
    [-171, 23, -54, -48, -73],
    [-172, 0, -61, -61, -61],
  ]
  const curves = rings[0].map((_, i) => new T.SplineCurve(rings.map((r, j) => new T.Vector2(j, r[i]))))
  const vertices = [],
    triangles = [],
    N = 128
  for (let j = 0; j <= 64; j++) {
    const [y, w, c, front, back] = curves.map((curve) => curve.getPoint(j / 64).y)
    for (let i = 0; i < N; i++) {
      const a = (i * 2 * Math.PI) / N,
        cos = Math.cos(a),
        sin = Math.sin(a)
      const wave =
        Math.cos(16 * a + 0.55 * Math.sin(y * 0.03)) * T.MathUtils.smoothstep(50 - y, 0, 160) * Math.min(1, w / 35)
      const x = (w + wave * 1.2) * sin
      const z = c + Math.abs(cos) * (cos > 0 ? front - c : back - c) + wave * 2 * cos
      const p = vertices.length / 3,
        q = p + ((i + 1) % N) - i
      vertices.push(x * 0.001, (y + wave * 0.9) * 0.001, z * 0.001)
      if (j) triangles.push(p, q, p - N, q, q - N, p - N)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  return g
}
// Build the brim from the same temple arc as the lower band. The upper
// and lower surfaces meet around a rolled edge, with no full disc inside.
function newsboy(h, drop) {
  const start=h.length
  const crown=loft([
    [0,89,-4,0,0],[0,87,-4,18,18],[0,80,-4,36,37],
    [0,67,-4,53,54],[0,51,-4,65,65],[0,36,-4,71,72],
    [0,25,-4,71,73],[0,19,-4,68,71],[0,16,-4,65,69],[0,16,-4,0,0],
  ].map(row=>row.map(v=>v*.001)))
  h.push([crown,'#304669'])
  const band=new T.CylinderGeometry(.069,.068,.007,56,1,true).scale(1,1,1.054).translate(0,.019,-.004)
  h.push([band,'#1e3354',false])
  const vertices=[],indices=[]
  const rim=[[0,0],[.45,.0014],[.91,.001],[1,-.0002],[1,-.0027],[.94,-.004],[.5,-.004],[0,-.003]]
  const N=56, M=rim.length
  for(let i=0;i<=N;i++){
    const t=i/N*2-1, a=t*1.16, span=1-t*t
    for(let j=0;j<M;j++){
      const [v,dy]=rim[j]
      vertices.push(.066*Math.sin(a)+.010*t*span*v,
        .018+.015*span+dy-.001*v-drop*v*v*span,
        -.004+.068*Math.cos(a)+(.006+.027*span)*v)
      const p=i*M+j,q=i*M+(j+1)%M
      if(i) indices.push(p-M,q-M,p,p,q-M,q)
    }
  }
  const peak=new T.BufferGeometry()
  peak.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  peak.setIndex(indices)
  peak.computeVertexNormals()
  h.push([peak,'#213758'])
  // Trace the actual crown rings so seams run continuously over the dome.
  const pos=crown.attributes.position
  for(const col of [4,12,20,28]){
    const points=[]
    for(let j=0;j<=18;j++){
      const p=new T.Vector3().fromBufferAttribute(pos,j*32+col)
      points.push(p.set(p.x*1.004,p.y+.00015,(p.z+.004)*1.004-.004))
    }
    h.push([new T.TubeGeometry(new T.CatmullRomCurve3(points),20,.00042,5,false),'#253958',false])
  }
  for(const d of [-1,1]){
    const bow=oval(d*.004,.093,-.004,.0021,.0065,.0021,-d*.81)
    h.push([bow,navy])
  }
  for(const [g] of h.slice(start)) g.translate(0,-.045,0).rotateX(-.095).translate(0,.045,0)
}
function head(kid, drop=0) {
  const h = [],
    lock = (rows, c = hair) => h.push([loft(rows.map((r) => r.map((x) => x / 1000))), c])
  if (kid) h.push([oval(0, 0.023, -0.01, 0.056, 0.034, 0.055), hair])
  else h.push([minaHairShell(), hair])
  for (const s of [-1, 1]) {
    h.push(
      [oval((kid ? 0.057 : 0.062) * s, -0.019, 0.002, 0.009, 0.013, 0.009), skin],
      [oval((kid ? 0.061 : 0.066) * s, -0.019, 0.008, 0.004, 0.007, 0.003), '#e89972', false],
    )
    lock([
      [(kid ? 45 : 47) * s, 36, 12, 11, 27],
      [(kid ? 52 : 55) * s, 14, 16, 11, 24],
      [(kid ? 51 : 54) * s, -10, 23, 7, 12],
      [(kid ? 47 : 51) * s, kid ? -21 : -41, 32, 5, 7],
      [s * 44, kid ? -24 : -67, 38, 0, 0],
    ])
  }
  if (kid) {
    if(drop) newsboy(h,drop)
    else {
      // Curved peak drops toward the temples and rolls over the top edge.
      const capStart = h.length
      const peak = oval(0, 0, 0, 0.064, 0.005, 0.041)
      const pos = peak.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) / 0.064,
          z = pos.getZ(i) / 0.041
        pos.setY(i, pos.getY(i) + 0.032 - 0.016 * x * x - 0.006 * z)
      }
      peak.translate(0, 0, 0.056).computeVertexNormals()
      lock(
        [
          [0, 89, -6, 0, 0],
          [0, 86, -6, 25, 25],
          [0, 74, -5, 50, 50],
          [0, 51, -4, 69, 67],
          [0, 32, -3, 72, 73],
          [0, 22, -2, 67, 69],
          [0, 18, -2, 61, 65],
          [0, 18, -2, 0, 0],
        ],
        '#304365',
      )
      h.push([peak, '#1b2f51'], [oval(0, 0.022, -0.004, 0.068, 0.007, 0.069), '#192943'])
      for (const side of [-1, 1]) {
        const seam = new T.CatmullRomCurve3(
          [
            [0, 89, -5],
            [17, 84, 18],
            [34, 67, 39],
            [44, 48, 51],
            [48, 30, 50],
          ].map(([x, y, z]) => new T.Vector3(x * side, y, z).multiplyScalar(0.001)),
        )
        h.push([new T.TubeGeometry(seam, 24, 0.00052, 6, false), '#182843', false])
        lock(
          [
            [side * 11, 99, 0, 0, 0],
            [side * 5, 96, 0, 2, 2],
            [side * 1, 88, 0, 2, 2],
          ],
          navy,
        )
      }
      // Tilt the whole cap around its centre, including its seams and top knot.
      for (const [g] of h.slice(capStart)) g.translate(0, -0.045, 0).rotateX(-0.17).translate(0, 0.045, 0)
    }
    for (const side of [-1, 1]) {
      lock(
        [
          [side * 48, 28, 9, 10, 13],
          [side * 57, 17, 9, 12, 13],
          [side * 66, 10, 9, 8, 9],
          [side * 78, 9, 9, 0, 0],
        ],
        '#3c281e',
      )
      for (let j = 0; j < 4; j++) {
        const x = side,
          z = 12 - j * 17
        lock(
          [
            [42 * x, 28, z, 9, 10],
            [54 * x, 11 - j * 4, z, 11, 13],
            [60 * x, 3 - j * 7, z, 9, 10],
            [x * (j === 0 ? 71 : 68 - j * 2), -9 - j * 10, z - 3, 0, 0],
          ],
          j % 2 ? hair : '#402b21',
        )
      }
    }
    // Follow the nape with a curved underlayer, then sweep short overlapping tufts across it.
    lock([
      [0, 24, -30, 45, 28],
      [0, 1, -35, 59, 37],
      [0, -29, -31, 51, 31],
      [0, -44, -27, 34, 18],
      [0, -49, -23, 0, 0],
    ])
    for (const [x, tip, y, w] of [
      [-48, -64, -25, 11],
      [-39, -53, -36, 14],
      [-25, -34, -44, 16],
      [-14, -22, -49, 13],
      [1, -7, -53, 16],
      [11, 6, -50, 12],
      [21, 29, -46, 15],
      [35, 47, -39, 15],
      [47, 63, -24, 11],
    ]) {
      const z = -69 + x * x * 0.011
      lock(
        [
          [x * 0.86, 21, z + 18, w * 0.7, 6],
          [x, 0, z + 5, w, 10],
          [x + 2, -16, z + 5, w * 0.94, 10],
          [(x + tip) * 0.5, y + 6, z + 16, w * 0.58, 7],
          [tip, y, z + 22, 0, 0],
        ],
        x % 2 ? hair : '#39271e',
      )
    }
  } else {
    for (const d of [-1, 1]) {
      lock(
        [
          [58 * d, 24, -18, 6, 8],
          [65 * d, -37, -14, 6, 9],
          [82 * d, -82, -20, 5, 8],
          [89 * d, -120, -31, 4, 6],
          [85 * d, -145, -36, 2.6, 4],
          [72 * d, -154, -34, 0, 0],
        ],
        '#402a22',
      )
    }
  }
  const bangs = kid
    ? [
        [-38, 12, -54, 1],
        [-23, 14, -44, 7],
        [-7, 12, -30, 11],
        [10, 15, -11, 2],
        [24, 11, 7, 9],
        [35, 12, 46, 4],
      ]
    : [
        [-28, 17, -55, -6],
        [-10, 16, -41, 9],
        [12, 15, -15, 1],
        [27, 10, 9, 6],
        [40, 12, 55, 1],
      ]
  for (const [x, w, end, dy] of bangs) {
    const z = 60 - x * x * 0.006
    lock(
      [
        [x * 0.54, kid ? 34 : 70, 18, w * 0.56, 7],
        [x, kid ? 28 : 44, z - 16, w, 15],
        [(x * 2 + end) / 3, dy + 15, z - 6, w * 0.92, 10],
        [(x + end) * 0.5, dy + 6, z - 4, w * 0.68, 7],
        [(x + end * 3) / 4, dy + 2, z - 5, w * 0.34, 4],
        [end, dy, 58 - end * end * 0.006, 0, 0],
      ],
      x === 12 || x === 10 ? '#3c2922' : hair,
    )
  }
  // Tuck only the roots behind the band. Preserve the low nape and side flicks.
  if (drop) for (const [g,c] of h) {
    if (![hair,'#402b21','#39271e','#3c281e'].includes(c)) continue
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i)+.004
      const r=Math.hypot(x/.064,z/.067)
      if(r>1){
        const f=T.MathUtils.lerp(1,1/r,T.MathUtils.smoothstep(y-.095*z,.001,.014))
        p.setXYZ(i,x*f,y,z*f-.004)
      }
    }
    g.computeVertexNormals()
  }
  const group = batch(h)
  if (!kid) {
    // Modulate only the continuous shell, following the flutes down its back.
    const { color } = group.children[0].geometry.attributes
    const base = new T.Color(hair),
      shade = new T.Color('#211718'),
      light = new T.Color('#453027')
    const tone = new T.Color()
    const shell = h[0][0]
    // The shell is the first indexed part of the hair batch.
    for (let j = 0; j < shell.attributes.position.count; j++) {
      const a = ((j % 128) * 2 * Math.PI) / 128
      const y = shell.attributes.position.getY(j) * 1000
      const w = Math.cos(16 * a + 0.55 * Math.sin(y * 0.03))
      const amount = T.MathUtils.smoothstep(65 - y, 0, 95) * T.MathUtils.smoothstep(y, -173, -160)
      tone
        .copy(base)
        .lerp(shade, amount * Math.pow((1 - w) * 0.5, 7) * 0.73)
        .lerp(light, amount * Math.pow((1 + w) * 0.5, 2) * 0.38)
      color.setXYZ(j, tone.r, tone.g, tone.b)
    }
  }
  return group
}
function config(kid, drop=0) {
  const body = {
    ...NATSU.body,
    head: kid ? 1.33 : 1.08,
    leg: kid ? 1.1 : 1.46,
    torso: kid ? 1.19 : 1.37,
    arm: kid ? 1.37 : 1.55,
    neckRadiusScale: 0.67,
    bootH: 1.27,
    bootW: 1.4,
    armR: kid ? [1.23, 1.37, 1.45] : [1.27, 1.42, 1.58],
    shDrop: 0.009,
    armA: 0.32,
    girth: kid ? 1.1 : 0.97,
    legRs: kid ? [0.93, 1.03, 1.06] : undefined,
    legR: kid ? 1.17 : 0.84,
    headUp: kid ? 0.004 : 0.003,
    ink: 0.0022,
    headInkScale: kid ? 0.82 : 1.03,
    headBlend: kid ? .003 : .0015,
    cheek: kid
      ? [0, -0.03, 0.014, 0.044, 0.025, 0.036, 0.016, 0.005]
      : [0, -0.0295, 0.016, 0.049, 0.0335, 0.035, 0.016],
    lumps: kid ? [[-0.042, 0.022, 0.031, 0.014, 0.026, 0.009]] : [],
    headS: [kid ? 0.935 : 0.95, 1, 1],
  }
  const Face = makeFace({
    kind: kid ? 'kenta' : 'suzu',
    shape: body,
    fy0: -0.068,
    eyeS: kid ? 1.07 : 1.03,
    blush: kid ? 1 : 0.52,
    blushAt: { dy: -0.003 },
    featOff: {
      eyeDx: kid ? 0.0008 : 0.001,
      eyeDy: -0.0003,
      browDy: -0.003,
      nose: 0.004,
      mouth: kid ? 0.006 : 0.0085,
      mouthW: kid ? 1.12 : 1.23,
      glint: 0.53,
      linerGap: 0.001,
      linerWing: !kid,
      softDoubleLid: !kid,
      lowerLid: kid ? 0 : 0.19,
      linerDown: kid ? 0.07 : -0.055,
      brow: { color: hair, width: kid ? 0.0055 : 0.003 },
    },
  })
  function Hair({ set }) {
    const obj = useMemo(() => head(kid,drop), [])
    return (
      <group ref={set('hair')} userData={{surfaceRole:'hair'}}>
        <primitive object={obj} />
      </group>
    )
  }
  return {
    name: kid ? 'dock boy' : 'sailor girl',
    age: kid ? 'kid' : 'teen',
    body,
    walk: { ...NATSU.walk, idle: 'still', fore: -0.1 },
    hair: { style: 'chibi', c: hair },
    outfit: {
      type: 'shirt',
      henley: kid,
      top: ivory,
      bottom: navy,
      skin,
      shoe: kid ? ivory : '#54321e',
      shoeY: 0.033,
      bare: true,
      legHem: kid ? 0.059 : 0.19,
      sleeve: 'none',
      long: !kid,
    },
    ext: { Face, Hair },
  }
}
const models = [config(false), config(true)]
function clothes(root, c, kid) {
  const S = spec(c.body),
    groups = []
  function add(name, entries, absolute = false) {
    const b = root.getObjectByName(name),
      g = batch(entries)
    if (absolute) g.position.y = -b.userData.rest.y
    b.add(g)
    groups.push(g)
    return g
  }
  const y = S.neckY,
    t = S.bellyY
  if (!kid) {
    const dress = add(
      'hips',
      [
        [
          loft(
            [
              [0, t + 0.026, 0.004, 0.061, 0.051],
              [0, t, 0.004, 0.07, 0.057],
              [0, S.knY + 0.053, 0.004, 0.085, 0.068],
              [0, S.knY + 0.046, 0.004, 0.086, 0.067],
            ],
            0.078,
          ),
          navy,
        ],
      ],
      true,
    )
    const e = []
    const skirt = dress.children[0].geometry
    const attr = skirt.attributes
    const tint = new T.Color('#172c4a')
    for (let i = 0; i < attr.position.count; i++) {
      const a = Math.atan2(attr.position.getX(i), (attr.position.getZ(i) - 0.004) * 1.24)
      if (Math.cos(16 * a) < -0.76) attr.color.setXYZ(i, tint.r, tint.g, tint.b)
    }
    for (const s of [-1, 1]) {
      e.push(
        [oval(0.024 * s, y - 0.016, 0.028, 0.038, 0.011, 0.013, 0.56 * s), navy],
        [oval(0.024 * s, y - 0.018, 0.041, 0.033, 0.0015, 0.001, 0.56 * s), ivory, false],
        [oval(0.009 * s, y - 0.056, 0.052, 0.008, 0.026, 0.006, 0.31 * s), red],
      )
    }
    e.push([oval(0, y - 0.033, 0.049, 0.012, 0.011, 0.009), red])
    add('chest', e, true)
  }
  for (const k of ['L', 'R']) {
    if (c.ext.fittedSleeve) add('fo' + k, c.ext.fittedSleeve(S, k))
    else if (!kid) {
      const angle = (k === 'L' ? -1 : 1) * S.armA
      add('fo' + k, [
        [
          loft([
            [0, 0.012, 0, 0.016, 0.016],
            [0, -0.014, 0, 0.024, 0.025],
            [0, -0.036, 0, 0.026, 0.026],
            [0, -0.054, 0, 0.017, 0.017],
          ]).rotateZ(angle),
          ivory,
        ],
      ])
    }
    if (kid) {
      const a = (k === 'L' ? -1 : 1) * S.armA
      const sleeve = loft([
        [0, 0.019, 0, 0.001, 0.001],
        [0, 0.009, 0, 0.018, 0.019],
        [0, -0.022, 0, 0.025, 0.026],
        [0, -0.06, 0, 0.027, 0.027],
        [0, -0.061, 0, 0.023, 0.023],
      ]).rotateZ(a)
      add('up' + k, [
        [sleeve, ivory],
        [new T.CylinderGeometry(0.0274, 0.0274, 0.003, 32).translate(0, -0.055, 0).rotateZ(a), '#d9ba91', false],
      ])
    }
    add('ft' + k, [
      [oval(0, -0.012, 0.012, 0.024, 0.014, 0.024), kid ? ivory : '#653b24'],
      ...[0.013, 0.021].map((z) => [oval(0, -0.0005, z, 0.016, 0.002, 0.002), kid ? '#d1b18c' : '#412719', false]),
    ])
    const p = S['an' + k].clone().sub(S['kn' + k])
    if (kid) {
      // Split at the knee so the straight trouser leg can bend with the rig.
      const kn = S['kn' + k].clone().sub(S['hp' + k])
      add('th' + k, [
        [
          new T.CylinderGeometry(0.03, 0.029, 32e-3 - kn.y, 32).translate(
            kn.x * 0.6,
            kn.y / 2 + 0.009,
            kn.z * 0.5,
          ),
          navy,
        ],
      ])
    }
    add('sh' + k + 'n', [
      ...(kid
        ? [[new T.CylinderGeometry(0.029, 0.029, 0.042, 32).translate(p.x * 0.5, -0.007, p.z * 0.5), navy]]
        : []),
      [
        new T.CylinderGeometry(kid ? 0.032 : 0.02, kid ? 0.032 : 0.02, kid ? 0.018 : 0.034, 32).translate(
          p.x,
          p.y + (kid ? 0.025 : 0.011),
          p.z,
        ),
        kid ? '#42577a' : ivory,
        kid,
      ],
    ])
    if (!kid && !c.ext.fittedSleeve)
      add(
        'fo' + k,
        [
          [new T.CylinderGeometry(0.023, 0.023, 0.022, 24), navy],
          [new T.CylinderGeometry(0.0234, 0.0234, 0.002, 24), ivory, false],
        ].map(([g, c, l]) => [
          g.rotateZ((k === 'L' ? -1 : 1) * S.armA).translate(
            ...S['wr' + k]
              .clone()
              .sub(S['el' + k])
              .toArray(),
          ),
          c,
          l,
        ]),
      )
  }
  return () =>
    groups.forEach((g) => {
      g.removeFromParent()
      g.children.forEach((m) => m.geometry.dispose())
    })
}
const dockBoy = {
  ...models[1],
  ext: {
    ...models[1].ext,
    HandL: () => <group name="dockCoil" rotation={[1.32,0,.19]}><group position={[.007,-.064,.011]}><HarbourProp kid /></group></group>,
    life(B) {
      B.upL.rotation.set(-.26,0,-.12)
      B.foL.rotation.set(-.77,0,.12)
    },
  },
}
const caps = [.005,.010].map(drop => {
  const base=config(true,drop)
  return [base,{...dockBoy,ext:{...dockBoy.ext,Hair:base.ext.Hair}}]
})
export function Harbour({ kid = false, st, equipped = false, res = 60 }) {
  const ref = useRef(),
    c = kid && st.batch?.refine ? caps[st.batch.cap][+equipped] :
      kid && equipped ? dockBoy : models[+kid]
  useLayoutEffect(() => clothes(ref.current, c, kid), [c, kid])
  return (
    <group ref={ref}>
      <Character cfg={c} st={st} scale={0.9} res={res} />
    </group>
  )
}

// Separate batches for future hand attachments.
export function harbourProp(kid) {
  const parts = []
  if (kid) {
    for (let i = -1; i <= 1; i++) {
      const path = new T.CatmullRomCurve3(
        Array.from({ length: 36 }, (_, j) => {
          const a = (2 * Math.PI * j) / 36
          return new T.Vector3(
            0.044 * Math.sin(a) + 0.009 * i,
            0.064 * Math.cos(a) + 0.013 * i,
            0.009 * Math.sin(2 * a) + 0.007 * i,
          )
        }),
        true,
      )
      for (let strand = 0; strand < 3; strand++) {
        const points = Array.from({ length: 360 }, (_, j) => {
          const t = j / 360,
            angle = 2 * Math.PI * (22 * t + strand / 3)
          const p = path.getPoint(t),
            v = path.getTangent(t)
          return p
            .add(new T.Vector3(-v.y, v.x, 0).multiplyScalar(0.003 * Math.cos(angle)))
            .addScaledVector(new T.Vector3(0, 0, 1), 0.003 * Math.sin(angle))
        })
        parts.push([
          new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 360, 0.0036, 6, true),
          ['#b36b35', '#9a5527', '#c88a45'][strand],
          false,
        ])
      }
    }
  } else {
    const brass = '#cc8534',
      rim = '#f2ba57'
    for (const [y, r, depth, c] of [
      [0, 0.016, 0.14, brass],
      [-0.048, 0.022, 0.062, '#b67529'],
      [-0.078, 0.025, 0.009, rim],
      [-0.018, 0.023, 0.006, rim],
      [0.021, 0.018, 0.006, rim],
      [0.069, 0.019, 0.007, rim],
      [-0.083, 0.021, 0.002, '#1b3241'],
    ]) {
      parts.push([new T.CylinderGeometry(r, r, depth, 32).translate(0, y, 0), c])
    }
    parts.push([oval(-0.007, -0.085, 0.003, 0.006, 0.001, 0.003), '#cdeafa', false])
  }
  return batch(parts)
}
export function HarbourProp({ kid }) {
  const item = useMemo(() => harbourProp(kid), [kid])
  return <primitive object={item} rotation={[-0.36, 0.3, -0.36]} />
}

// Allow the proportion studio to reuse the original garment builders.
export { models, clothes }
