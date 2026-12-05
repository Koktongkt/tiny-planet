// Outdoor set: her round cottage, puffy trees, flowering bushes, fences + gate, stepping stones, rocks and sprouts.
// Same chibi language and units as items/home.js + items/house.js (room units: she is ~0.39 tall, front = +z, y = 0 at
// the base). Outdoors they are placed at HOME_S (1.25), her true size. Every item is a reusable catalog prop: tweak it
// with opts / pal (roof colour, window layout, crown size...) and drop it anywhere (<Prop id="puffTree" opts={...} />),
// or compose many into one baked mesh with compose() + k.use() (see home/Exterior.jsx).
// Review them in the prop studio: /propstudio.html?id=cottage (or puffTree, flowerBush, fence, gate ...).
import * as THREE from 'three'
import { defineProp } from '../kit.js'
import './house.js' // doorLeaf / doorFrame / steps / lanternPost / bush: the cottage reuses her real front door

const PI = Math.PI, D2R = PI / 180
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1)
// a placement matrix: position + yaw (+ uniform scale)
export const mat = (x, y, z, yaw = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone().setFromAxisAngle(_y, yaw), ONE.clone().multiplyScalar(s))
// round-wall placement (same angles as the interior: phi 0 = back (-z), 90 = right (+x), 180 = front door (+z)):
// a frame on the wall's outer face at height y, facing out
const onWall = (phi, r, y) => mat(Math.sin(phi * D2R) * r, y, -Math.cos(phi * D2R) * r, PI - phi * D2R)
// a cheap little flower (5 petals + eye), facing up
function flower(k, pos, r, petal, eye = 'eye') {
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.ball([r * 0.5, r * 0.2, r * 0.32], [pos[0] + Math.sin(a) * r * 0.55, pos[1], pos[2] + Math.cos(a) * r * 0.55], petal, { rot: [0, a, 0], out: false, lo: true }) }
  k.ball([r * 0.34, r * 0.24, r * 0.34], [pos[0], pos[1] + r * 0.1, pos[2]], eye, { out: false, lo: true })
}

// a puffy three-leaf clover stuck flat on a wall (facing +z): three plump heart leaflets round a centre and a
// little curled stem, like the reference's wall sprigs. s scales it; lean (+1 / -1) tips it toward one side.
function clover(k, s = 1, lean = 1) {
  const r = 0.024 * s, z = 0.006
  ;[[90, 'clover2'], [210, 'clover'], [330, 'clover']].forEach(([deg, c]) => {
    const a = (deg + lean * 12) * D2R, dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx
    for (const sd of [-1, 1]) k.ball([r, r * 0.85, r * 0.42], [(dx * 1.25 + px * sd * 0.55) * r, (dy * 1.25 + py * sd * 0.55) * r, z + r * 0.12], c, { rot: [0, 0, a + sd * 0.5], hi: 0.3 }) // the heart's two lobes
    k.ball([r * 0.55, r * 0.4, r * 0.3], [dx * 0.55 * r, dy * 0.55 * r, z + r * 0.05], c, { rot: [0, 0, a], out: false }) // its point, toward the centre
  })
  k.ball(r * 0.3, [0, 0, z + r * 0.16], 'cloverStem', { out: false })
  k.stick([0.0055 * s, 0.05 * s], [lean * 0.006 * s, -0.026 * s, z], 'cloverStem', { rot: [0, 0, lean * 0.3], out: false })
  k.ball([0.006 * s, 0.006 * s, 0.004], [lean * 0.014 * s, -0.05 * s, z], 'cloverStem', { out: false })
}

const hash = (n) => { const x = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x) } // 0..1, stable per n

// ---------- rooftop nest + its visiting songbird ----------
defineProp('roofBird', { name: 'Little roof robin', size: [0.13, 0.17, 0.18], tags: ['outdoor', 'bird'],
  pal: { plumage: '#779ca9', head: '#91b2b9', wing: '#5d899a', wingLight: '#759cab', tail: '#527987', belly: '#f8e7c8',
    bib: '#ec9666', cheek: '#fff0d8', ink: '#473528', shine: '#fffaf0', beak: '#e7b76b', foot: '#bf8856' },
  opts: { shadow: false, flight: false } }, (k,o) => {
  k.ball([0.049,0.054,0.055],[0,0.058,-0.005],'plumage',{hi:0.16})
  k.ball([0.039,0.038,0.028],[0,0.046,0.030],'belly',{out:false,hi:0.05})
  k.ball([0.031,0.034,0.020],[0,0.077,0.041],'bib',{out:false,hi:0.07})
  k.ball([0.041,0.039,0.041],[0,0.111,0.014],'head',{hi:0.11})
  for(const side of [-1,1]){
    k.ball([0.022,0.019,0.012],[side*0.024,0.103,0.043],'cheek',{out:false,lo:true,rot:[0,side*0.4,side*0.12]})
    k.ball([0.009,0.010,0.006],[side*0.024,0.117,0.048],'ink',{out:false,lo:true,rot:[0,side*0.35,0]})
    k.ball([0.0027,0.0031,0.0014],[side*0.024-0.002,0.120,0.0537],'shine',{out:false,lo:true})
    if (!o.flight) {
      k.ball([0.016,0.033,0.042],[side*0.041,0.061,-0.012],'wing',{rot:[-0.33,side*0.11,side*0.13],hi:0.10})
      for(let i=0;i<2;i++)k.ball([0.008,0.010,0.026],[side*(0.051-i*0.002),0.058-i*0.011,-0.022-i*0.006],'wingLight',{lo:true,out:false,rot:[-0.30,0,side*0.1]})
    }
    k.box([0.006,0.018,0.006],[side*0.019,0.011,0.018],'foot',{r:0.002,seg:1,out:false})
    for(const toe of [-1,0,1])k.box([0.004,0.004,0.012],[side*0.019+toe*0.003,0.0036,0.025],'foot',{r:0.0015,seg:1,out:false,rot:[0,toe*0.31,0]})
  }
  k.cone([0.011,0.019],[0,0.102,0.061],'beak',{n:12,rot:[PI/2,0,0],out:false})
  for(let i=-1;i<=1;i++)k.ball([0.012,0.011,0.039],[i*0.014,0.071,-0.065],'tail',{lo:true,rot:[0.32,i*0.19,0],out:i===0})
  k.ball([0.012,0.014,0.02],[-0.006,0.143,0.005],'head',{lo:true,rot:[-0.40,0,0.14],out:false})
})
// The flight wing is built around its shoulder pivot, +x extends outwards.
defineProp('roofBirdWing', { name: 'Songbird flight wing', size: [0.09,0.03,0.075], tags: ['outdoor','bird'],
  pal: { wing: '#5d899a', wingLight: '#759cab' }, opts: { shadow: false, side: 1 } }, (k,o) => {
  const s=o.side
  k.ball([0.043,0.009,0.027],[s*0.033,0,-0.007],'wing',{lo:true,rot:[0,s*0.30,0]})
  for(let i=0;i<3;i++) k.ball([0.025,0.0045,0.009],[s*(0.047-i*0.011),0,-0.024-i*0.005],'wingLight',{lo:true,out:false,rot:[0,s*0.35,0]})
})

defineProp('roofNest', { name: 'Woven rooftop nest', size: [0.32,0.24,0.30], tags: ['outdoor', 'garden', 'bird'],
  pal: { bark: '#a5764d', barkDark: '#94613d', twig: '#c69a65', twigLight: '#e0b77f',
    lining: '#b48b59', straw: '#eed1a1', leaf: '#8dab5a', egg: '#c3dbd9', speck: '#85b0b2' },
  opts: { bird: false, eggs: true, shadow: false } }, (k,o) => {
  const profile = [[0,0.002],[0.045,0.004],[0.094,0.012],[0.122,0.031],[0.142,0.052],[0.149,0.071],[0.143,0.079],[0.131,0.079],[0.117,0.064],[0.09,0.039],[0.052,0.027],[0,0.027]]
  const bowl=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),36)
  const p=bowl.attributes.position
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x);p.setX(i,x*(1+0.025*Math.sin(a*3)));p.setY(i,p.getY(i)+0.0035*(r/0.149)**2*Math.sin(a*3+0.4));p.setZ(i,z*0.93)}
  bowl.computeVertexNormals();k.add(bowl,[0,0,0],'barkDark',{hi:0.10})
  const twig=(pts,r,c,steps=15)=>k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),steps,r,5,false),[0,0,0],c,{out:false,hi:0.12})
  for(let ring=0;ring<5;ring++){
    const base=[0.110,0.128,0.140,0.152,0.153][ring], y=0.019+ring*0.013
    for(let j=0;j<5;j++){
      const a0=j*2*PI/5+ring*0.75, span=1.25+hash(j+ring*7)*0.46, pts=[]
      for(let n=0;n<=9;n++){const a=a0+n*span/9, rr=base+0.004*Math.sin(a*5+ring)+0.002*Math.cos(a*8+j)
        pts.push([Math.cos(a)*rr,y+0.004*Math.sin(a*4+ring*1.2)+0.002*Math.cos(a*7),Math.sin(a)*rr*0.93])}
      twig(pts,0.0050+(j%2)*0.001, ['bark','twig','twigLight'][((ring+j)%3)])
    }
  }
  for(let i=0;i<9;i++){
    const a=i*2*PI/9+0.24, pts=[]
    for(let j=0;j<6;j++){const t=j/5, angle=a+0.52*t, r=0.148+0.011*Math.sin(t*PI);pts.push([Math.cos(angle)*r,0.083-0.037*t,Math.sin(angle)*r*0.93])}
    twig(pts,0.0045,i%2?'twigLight':'bark',9)
  }
  for(let row=0;row<3;row++)for(let j=0;j<5;j++){
    const a0=j*2*PI/5+row*0.79, pts=[], span=1.55
    for(let n=0;n<=9;n++){
      const a=a0+span*n/9,r=[0.105,0.128,0.144][row]+0.003*Math.sin(a*5+row)
      pts.push([Math.cos(a)*r,[0.053,0.072,0.086][row]+0.004*Math.sin(a*4+row),Math.sin(a)*r*0.93])
    }
    twig(pts,0.0043+(row===2?0.001:0),['bark','twig','twigLight'][(row+j)%3],13)
  }
  k.ball([0.082,0.009,0.073],[0,0.031,0],'lining',{out:false,lo:true})
  for(let i=0;i<12;i++){
    const a=i*2.39996, r=0.065+hash(i)*0.025
    twig([[Math.cos(a)*r,0.036,Math.sin(a)*r], [Math.cos(a+0.25)*(r+0.013),0.044,Math.sin(a+0.25)*(r+0.013)], [Math.cos(a+0.40)*(r+0.02),0.041,Math.sin(a+0.40)*(r+0.02)]],0.0023,'straw',6)
  }
  for(const [a,l] of [[0.32,0.019],[1.6,0.014],[2.11,0.023],[3.6,0.017],[4.45,0.022]]){
    const r=0.153
    twig([[Math.cos(a-0.28)*r,0.056,Math.sin(a-0.28)*r*0.93],[Math.cos(a)*r,0.071,Math.sin(a)*r*0.93],[Math.cos(a+0.12)*(r+l),0.064,Math.sin(a+0.12)*(r+l)*0.93]],0.0036,'twig',8)
  }
  for(const a of [1.1,4.0]) k.ball([0.017,0.0038,0.008],[Math.cos(a)*0.142,0.078,Math.sin(a)*0.135],'leaf',{lo:true,out:false,rot:[0,-a,0.1]})
  if(o.eggs) for(const [x,z,tilt] of [[-0.042,-0.035,-0.28],[-0.007,-0.054,0.22]]){
    k.ball([0.020,0.027,0.021],[x,0.055,z],'egg',{lo:true,out:false,rot:[0,0,tilt]})
    for(let j=0;j<4;j++){const a=0.4+j*1.7;k.ball(0.0016,[x+Math.cos(a)*0.016,0.060+hash(j+3)*0.01,z+Math.sin(a)*0.019],'speck',{lo:true,out:false})}
  }
  if(o.bird)k.use('roofBird',mat(0.021,0.041,0.019,0.28),{shadow:false})
})

// ---------- the cottage ----------
// A squat round plaster house under a three-tier tiled roof with a woven bird nest on top, after the reference: her real front
// door (doorLeaf/doorFrame, the same as inside), arched glowing windows with clover sprigs, a round bath porthole and
// a chimney where the stove flue leaves the room (phi -50). Window angles follow the interior (sunny window -112ish,
// kitchen window -13, porthole 47), so the outside and inside agree.
//   opts: uneven (0..1, hand-made wobble of the roof tiles), seed, frame (door arch colour), r, h (wall radius + height), roofR (roof size, independent of the walls), belly (how much the walls bulge), windows: [{ phi, clover }], porthole (phi | null), chimney: { phi, r } | null,
//         tiers (1-3), knob (nest), bird (studio preview), door
defineProp('cottage', { name: 'Round cottage', size: [1.26, 1.16, 1.26], tags: ['outdoor', 'building'],
  pal: { wall: '#fbe6c6', roof: '#f08a4b', roof2: '#f59c5c', roof3: '#ec8243', roofDark: '#b85a2c', trim: '#e8873f', pane: '#ffd873', bar: '#d9773a', clover: '#9ccf45', clover2: '#b4de5e', cloverStem: '#86bb3c', chimney: '#7c4b39', chimneyCap: '#5d382b', knob: '#f6ddd4', porthole: '#cfe7ee' },
  opts: { r: 0.48, roofR: 0.44, h: 0.62, belly: 0.14, windows: [{ phi: -125, clover: true }, { phi: 125, clover: true }, { phi: -13 }], porthole: 47, chimney: { phi: -50, r: 0.3 }, tiers: 3, knob: true, bird: false, door: true, uneven: 0.6, seed: 3 } }, (k, o) => {
  const RW = o.r, HW = o.h
  // walls: a soft drum, a touch wider at the foot
  // walls: a plump, soft drum (a marshmallow): bulging out round the middle, a touch wider at the foot, very round edges
  const TAPER = -0.03, BELLY = o.belly
  k.pill([RW, HW], [0, HW / 2, 0], 'wall', { bevel: 0.2, taper: TAPER, belly: BELLY, hi: 0.06, shade: 0.12 })
  const rAt = (y) => { const t = Math.min(1, Math.max(0, y / HW)); return RW * (1 + TAPER * (t - 0.5) * 2) * (1 + BELLY * Math.sin(PI * t)) } // the drum's radius at height y
  let rDoor = 0; for (let y = 0; y <= 0.5; y += 0.01) rDoor = Math.max(rDoor, rAt(y)) // the door stands clear of the bulge
  // front door: the interior's own door + surround, set into a deep frame that buries itself in the curved wall
  if (o.door) {
    k.use('doorFrame', mat(0, 0, rDoor - 0.05), { d: 0.2, f: 0.05, shadow: false, pal: { frame: o.frame || '#e3843f', inner: '#a95a2a' } }) // deep, so it sinks into the round wall at its edges
    k.use('doorLeaf', mat(0, 0, rDoor + 0.004), { shadow: false })
  }
  // arched windows: orange frame, glowing panes behind a cross bar, a sill; a clover sprig above
  for (const w of o.windows || []) {
    const y = 0.21, ww = 0.17, hr = 0.09
    k.within(onWall(w.phi, rAt(y + 0.08) - 0.004, y), () => {
      k.arch(ww, hr, 0.01, [0, 0, 0.004], 'pane', { glow: true, bevel: 0 })
      k.archFrame(ww, hr, 0.026, 0.04, [0, 0, 0.012], 'trim')
      k.box([0.014, hr + ww / 2, 0.012], [0, (hr + ww / 2) / 2, 0.014], 'bar', { r: 0.004, out: false, seg: 2 })
      k.box([ww, 0.014, 0.012], [0, hr * 0.9, 0.014], 'bar', { r: 0.004, out: false, seg: 2 })
      k.box([ww + 0.075, 0.024, 0.06], [0, -0.03, 0.026], 'trim', { r: 0.01, seg: 2 })
    })
    if (w.clover) k.within(onWall(w.phi + (w.phi < 0 ? -10 : 10), rAt(0.49) - 0.008, 0.49), () => clover(k, 1.7, w.phi < 0 ? 1 : -1))
  }
  // the bath porthole: a round window with a thick ring
  if (o.porthole != null) k.within(onWall(o.porthole, rAt(0.34), 0.34), () => {
    k.pill([0.045, 0.012], [0, 0, 0.004], 'porthole', { glow: true, rot: [PI / 2, 0, 0], bevel: 0 })
    k.ring(0.05, 0.016, [0, 0, 0.01], 'trim')
  })
  // roof: a cone core under three tiers of chunky rounded tiles, each tier overhanging the one below
  // the roof is drawn for a 0.52 wall and roofR 0.44; it sits on the wall top and scales with roofR (rk) as a whole,
  // so the same roof works from her house down to a dog house
  const rk = o.roofR / 0.44, dy = HW - 0.52, Y = (y) => HW + (y - 0.52) * rk
  const tiers = [[0.63, 0.48, 0.44, 0.64, 26], [0.48, 0.6, 0.3, 0.76, 19], [0.34, 0.72, 0.15, 0.87, 13]].slice(0, o.tiers)
    .map(([re, ye, rt, yt, n]) => [re * rk, Y(ye), rt * rk, Y(yt), Math.max(9, Math.round(n * Math.pow(rk, 0.3)))])
  const coreH = tiers[tiers.length - 1][3] - tiers[0][1] + 0.1 * rk
  // Truncate the hidden cone tip so it cannot poke through the nest lining.
  const coreR = tiers[0][0] * 0.94
  if (o.knob) {
    const cut = 0.06 * rk, h = coreH - cut
    k.add(new THREE.CylinderGeometry(coreR * cut / coreH, coreR, h, 20), [0, tiers[0][1] + h / 2, 0], 'roofDark')
  } else k.cone([coreR, coreH], [0, tiers[0][1] + coreH / 2, 0], 'roofDark', { n: 20 })
  tiers.forEach(([re, ye, rt, yt, n], ti) => {
    const L = Math.hypot(re - rt, yt - ye), th = Math.atan2(re - rt, yt - ye), rm = (re + rt) / 2, ym = (ye + yt) / 2, t = 0.05 * Math.max(0.6, rk)
    const tau = (rt / re - 1) / (rt / re + 1), w = 2 * PI * rm / n * 0.98 // a hair narrower than the gap: the tiles read one by one
    for (let i = 0; i < n; i++) {
      // hand-made unevenness (o.uneven, 0 = machine-neat): each tile a little longer or shorter (a ragged eave), wider
      // or narrower, lifted a touch off the slope and swung a few degrees in its own plane. Seeded, so it never changes.
      const j = (q) => (hash(ti * 97 + i * 13 + q * 7 + o.seed) - 0.5) * 2 * o.uneven, dl = L * 1.08 * 0.14 * j(1), lift = 0.06 * j(2)
      const a = (i + ti * 0.5 + 0.22 * j(3)) / n * PI * 2, thi = th + lift, rr = rm + t / 2 * Math.cos(thi) + Math.sin(thi) * dl / 2
      k.box([w * (1 + 0.1 * j(4)), L * 1.08 + dl, t], [Math.sin(a) * rr, ym + t / 2 * Math.sin(thi) - Math.cos(thi) * dl / 2, Math.cos(a) * rr], i % 3 === 1 ? 'roof2' : i % 3 === 2 ? 'roof3' : 'roof', { rot: [-thi, a, 0.08 * j(5)], order: 'YXZ', r: t * 0.48, taper: tau, seg: 2, hi: 0.1, shade: 0.3 })
    }
  })
  const top = tiers[tiers.length - 1][3]
  k.pill([tiers[tiers.length - 1][2] + 0.02 * rk, 0.07 * rk], [0, top + 0.01 * rk, 0], 'roof', { bevel: 0.45 })
  if (o.knob) k.use('roofNest', mat(0, top + 0.041 * rk, 0, 0, rk), { bird: o.bird, shadow: false })
  // chimney: a round brick stack up through the roof with a pointed hat
  if (o.chimney) { const c = o.chimney, x = Math.sin(c.phi * D2R) * c.r, z = -Math.cos(c.phi * D2R) * c.r
    k.pill([0.052, 0.44], [x, 0.76 + dy, z], 'chimney', { bevel: 0.1 })
    k.pill([0.062, 0.04], [x, 0.96 + dy, z], 'chimney', { bevel: 0.4 })
    k.cone([0.078, 0.085], [x, 1.03 + dy, z], 'chimneyCap', { n: 12 })
    k.ball(0.014, [x, 1.08 + dy, z], 'chimneyCap', { out: false })
  }
})
// where the cottage's smoke leaves (room units, house-local) for the given opts
export const chimneyTop = (c = { phi: -50, r: 0.3 }, h = 0.62) => [Math.sin(c.phi * D2R) * c.r, 1.0 + h - 0.52, -Math.cos(c.phi * D2R) * c.r]

// ---------- puffy tree ----------
// A broccoli tree: a stout tapered trunk with root flares and two forks, under a crown of soft round puffs.
//   opts: h (trunk), crown (puff cluster radius), lean, seed (varies puff sizes / turn)
defineProp('puffTree', { name: 'Puffy tree', size: [0.7, 1.05, 0.7], tags: ['outdoor', 'plant', 'tree'],
  pal: { bark: '#cf8a54', bark2: '#b87545', leaf: '#a2cc4a', leaf2: '#8fbd3f', leaf3: '#b6d963' }, opts: { h: 0.44, crown: 0.32, seed: 1 } }, (k, o) => {
  const H = o.h, C = o.crown, r = (i) => 0.88 + 0.24 * ((Math.sin(i * 12.9898 + o.seed * 78.233) * 43758.5453) % 1 + 1) % 1
  k.pill([0.07, H], [0, H / 2, 0], 'bark', { bevel: 0.12, taper: -0.35, hi: 0.04 })
  for (let i = 0; i < 3; i++) { const a = i * 2.2 + o.seed; k.pill([0.032, 0.08], [Math.sin(a) * 0.07, 0.03, Math.cos(a) * 0.07], 'bark2', { bevel: 0.5, rot: [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9] }) }
  for (const s of [-1, 1]) k.stick([0.026, 0.2], [s * 0.07, H - 0.02, 0.01], 'bark', { rot: [0, 0, -s * 0.75] })
  const cy = H + C * 0.7, puffs = [[0, cy + C * 0.25, 0, 0.78, 'leaf']]
  if(o.rounded){
    k.ball(C*.94,[0,cy+C*.34,0],'leaf',{hi:.13,shade:.18})
    for(let i=0;i<5;i++){
      const a=i/5*2*PI+o.seed
      k.ball(C*(.60+.04*(i%2)),[Math.sin(a)*C*.61,cy+C*(.10+.22*(i%2)),Math.cos(a)*C*.61],i%2?'leaf3':'leaf2',{hi:.14,shade:.19})
    }
    k.ball(C*.66,[-.11*C,cy+C*.94,.09*C],'leaf3',{hi:.12,shade:.15})
    return
  }
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + o.seed; puffs.push([Math.sin(a) * C * 0.78, cy - C * 0.05, Math.cos(a) * C * 0.78, 0.46, i % 2 ? 'leaf2' : 'leaf']) }
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + 0.6 + o.seed; puffs.push([Math.sin(a) * C * 0.5, cy + C * 0.62, Math.cos(a) * C * 0.5, 0.42, i % 2 ? 'leaf3' : 'leaf']) }
  puffs.push([0, cy + C * 0.98, 0, 0.36, 'leaf3'])
  puffs.forEach(([x, y, z, s, c], i) => k.ball(C * s * r(i), [x, y, z], c, { hi: 0.25, shade: 0.22 }))
})

// ---------- flowering bush ----------
// The plain bush (items/house.js) with little five-petal flowers dotted over it. opts: flowers (count), s (size)
defineProp('flowerBush', { name: 'Flowering bush', size: [0.26, 0.17, 0.22], tags: ['outdoor', 'plant'],
  pal: { a: '#86b545', b: '#9cc952', c: '#76a33b', f1: '#f7b5c8', f2: '#ffe07a', f3: '#fffaf0', eye: '#f2b33c' }, opts: { flowers: 4, s: 1 } }, (k, o) => {
  const s = o.s
  for (const [x, y, z, r, c] of [[0, 0.06, 0, 0.085, 'a'], [0.085, 0.045, 0.02, 0.066, 'b'], [-0.085, 0.045, 0.02, 0.066, 'c'], [0.02, 0.11, -0.02, 0.062, 'b'], [-0.04, 0.08, 0.05, 0.05, 'a']]) k.ball(r * s, [x * s, y * s, z * s], c, { hi: 0.22 })
  const spots = [[-0.03, 0.15, 0.03], [0.07, 0.1, 0.05], [-0.09, 0.08, 0.05], [0.03, 0.14, -0.05], [0.1, 0.07, -0.02], [-0.06, 0.12, -0.04]]
  for (let i = 0; i < Math.min(o.flowers, spots.length); i++) { const [x, y, z] = spots[i]; flower(k, [x * s, y * s, z * s], 0.032, ['f1', 'f2', 'f3'][i % 3]) }
})

// ---------- fence + gate ----------
// A run of chunky wooden fence along +x, centred on the origin: posts with soft caps, two rails.
//   opts: len, h, posts (end posts: 'both' | 'start' | 'end' | 'none'), every (spacing of the middle posts)
defineProp('fence', { name: 'Fence run', size: [0.6, 0.2, 0.06], tags: ['outdoor', 'fence'],
  pal: { post: '#e9a062', cap: '#dd8f52', rail: '#f2b274' }, opts: { len: 0.6, h: 0.2, posts: 'both', every: 0.3, shadow: false } }, (k, o) => {
  const L = o.len, h = o.h, xs = []
  const n = Math.max(1, Math.round(L / o.every)); for (let i = 0; i <= n; i++) xs.push(-L / 2 + L * i / n)
  if (o.posts === 'none' || o.posts === 'end') xs.shift(); if (o.posts === 'none' || o.posts === 'start') xs.pop()
  for (const x of xs) { k.box([0.05, h, 0.05], [x, h / 2, 0], 'post', { r: 0.014, seg: 1, hi: 0.05 }); k.box([0.062, 0.026, 0.062], [x, h + 0.004, 0], 'cap', { r: 0.012, seg: 1 }) }
  for (const y of [h * 0.38, h * 0.78]) k.box([L, 0.028, 0.02], [0, y, 0.004], 'rail', { r: 0.009, seg: 1 })
  k.shadow(L + 0.04, 0.09)
})
// A little plank gate between two posts, hinged on the left and standing a bit open. opts: w, h, open (radians)
defineProp('gate', { name: 'Garden gate', size: [0.36, 0.24, 0.06], tags: ['outdoor', 'fence'],
  pal: { post: '#e9a062', cap: '#dd8f52', plank: '#f2b274', line: '#cf8a50', knob: '#f6c645' }, opts: { w: 0.3, h: 0.2, open: 0.55, part: 'all', shadow: false } }, (k, o) => {
  const w = o.w, h = o.h
  if (o.part !== 'leaf') for (const s of [-1, 1]) { k.box([0.056, h + 0.04, 0.056], [s * (w / 2 + 0.03), (h + 0.04) / 2, 0], 'post', { r: 0.015, seg: 2 }); k.box([0.068, 0.026, 0.068], [s * (w / 2 + 0.03), h + 0.05, 0], 'cap', { r: 0.012, seg: 1 }) }
  if (o.part !== 'posts') k.within(mat(o.part === 'leaf' ? 0 : -w / 2, 0.02, 0, -o.open), () => { // the leaf, turned about its hinge
    k.arch(w - 0.01, h - 0.07, 0.022, [w / 2, 0, 0], 'plank', { bevel: 0.006 })
    for (let i = 1; i < 4; i++) k.box([0.006, h - 0.04, 0.006], [w * i / 4, (h - 0.04) / 2 + 0.005, 0.013], 'line', { r: 0.002, out: false, hi: 0, seg: 1 })
    for (const y of [h * 0.25, h * 0.6]) k.ball([0.012, 0.012, 0.008], [w - 0.03, y, 0.016], 'knob', { out: false, lo: true })
  })
  if (o.part !== 'leaf') k.shadow(w + 0.1, 0.09)
})

// ---------- garden ----------
// A hand-made harvest guardian, in the cottage's terracotta, cream and weathered blue.
// All stitches, straw and hat folds are geometry in the same baked yard mesh.
defineProp('scarecrow', { name: 'Garden scarecrow', size: [0.39, 0.47, 0.23], tags: ['outdoor', 'garden'],
  pal: { wood: '#ac794c', woodDark: '#875b3d', straw: '#edc36d', strawLight: '#f8da96', hat: '#e2b66d',
    brim: '#f0cd87', ribbon: '#c97549', shirt: '#d98250', cuff: '#eaa676', denim: '#7295ad',
    denimLight: '#a0b7c5', denimDark: '#577b91', patch: '#f8dfb0', thread: '#ba865e',
    face: '#f4d7a4', cheek: '#e6a18b', nose: '#d48e54', ink: '#704b36', button: '#b77949',
    petal: '#fff2d7', eye: '#e9a94a', leaf: '#9cc65a' }, opts: { shadow: false } }, k => {
  // Small low-segment rods for embroidery and loose straw; no extra outline draw calls.
  const line = (a,b,r,col,tip=r) => {
    const va=new THREE.Vector3(...a), vb=new THREE.Vector3(...b), delta=vb.clone().sub(va)
    const geo=new THREE.CylinderGeometry(tip,r,delta.length(),5,1)
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()))
    k.add(geo,va.add(vb).multiplyScalar(0.5).toArray(),col,{out:false,hi:0.05})
  }
  const stitch = (x,y,z,a,b,r=0.0016,col='thread') => line([x-a,y-b,z],[x+a,y+b,z],r,col)
  const patch = (x,y,z,w,h,turn,col,yaw=0) => k.within(mat(x,y,z,yaw).multiply(new THREE.Matrix4().makeRotationZ(turn)),()=>{
    k.box([w,h,0.004],[0,0,0],col,{r:0.002,seg:1,out:false,hi:0})
    for(const side of [-1,1]) for(let i=0;i<3;i++){
      stitch(side*w*0.38,(i-1)*h*0.27,0.003,0.003,0)
      stitch((i-1)*w*0.27,side*h*0.38,0.003,0,0.003)
    }
  })
  // Warm stake with subtle grain and knots, uneven straw spilling from the hem.
  k.box([0.034,0.39,0.033],[0,0.195,0],'wood',{r:0.008,seg:2})
  for(const [x,y,l] of [[-0.009,0.064,0.07],[0.007,0.102,0.047],[0.003,0.038,0.033]])
    line([x,y-l/2,0.0175],[x+0.002,y+l/2,0.0175],0.0015,'woodDark')
  k.box([0.31,0.025,0.032],[0,0.235,0],'wood',{r:0.006,seg:1})
  k.box([0.155,0.114,0.084],[0,0.228,0.012],'shirt',{r:0.033,seg:2,belly:0.05,taper:0.12})
  // Two unevenly sloping sleeves, rolled cuffs and tied straw bundles (not fingers).
  for(const side of [-1,1]) {
    const turn=side===-1?0.19:-0.10
    k.within(mat(side*0.115,0.236,0.01).multiply(new THREE.Matrix4().makeRotationZ(turn)),()=>{
      k.box([0.13,0.068,0.073],[0,0,0],'shirt',{r:0.027,seg:2,belly:0.10})
      k.box([0.024,0.062,0.078],[side*0.059,0,0],'cuff',{r:0.009,seg:1,out:false})
      for(let i=0;i<5;i++){
        const y=(i-2)*0.009, z=(i%2?0.007:-0.006), l=0.024+(i%3)*0.008
        line([side*0.061,y,z],[side*(0.061+l),y+(i-2)*0.004,z+(i%3-1)*0.009],0.005,i%2?'strawLight':'straw',0.0017)
      }
      for(let i=0;i<3;i++) stitch(side*0.052,(i-1)*0.014,0.04,0.0035,0,0.0016,'thread')
    })
  }
  // Faded blue apron-overalls, front and rear, with a sewn chest pocket and two brass buttons.
  k.box([0.156,0.082,0.091],[0,0.175,0.012],'denim',{r:0.025,seg:2,belly:0.05})
  k.box([0.155,0.014,0.096],[0,0.207,0.012],'denimDark',{r:0.007,seg:1,out:false})
  k.box([0.102,0.079,0.015],[0,0.225,0.054],'denim',{r:0.013,seg:2,out:false})
  for(const side of [-1,1]){
    k.box([0.019,0.084,0.013],[side*0.049,0.244,0.049],'denim',{r:0.006,seg:1,rot:[0,0,side*0.15],out:false})
    k.ball([0.0075,0.0075,0.003],[side*0.046,0.251,0.06],'button',{lo:true,out:false})
    k.box([0.018,0.086,0.012],[side*0.042,0.236,-0.032],'denim',{r:0.005,seg:1,rot:[0,0,side*-0.41],out:false})
    for(let i=0;i<3;i++) stitch(side*0.062,0.166+i*0.015,0.064,0,0.003,0.0014,'denimLight')
  }
  k.box([0.045,0.038,0.006],[0.004,0.216,0.065],'denimDark',{r:0.005,seg:1,out:false})
  for(let i=0;i<3;i++) stitch(-0.01+i*0.014,0.23,0.069,0.003,0,0.0014,'denimLight')
  patch(-0.04,0.165,0.065,0.032,0.033,0.19,'patch')
  patch(0.037,0.175,-0.041,0.034,0.029,-0.15,'patch',PI)
  for(let i=0;i<4;i++) line([-0.034+i*0.022,0.143,0.014],[-0.041+i*0.026,0.12-(i%2)*0.009,0.017],0.004,'straw',0.0015)
  // Soft little neckerchief tucked beneath the head.
  k.ball([0.049,0.017,0.046],[0,0.272,0.012],'patch',{lo:true,out:false})
  k.ball([0.015,0.012,0.013],[0.018,0.263,0.05],'ribbon',{lo:true,out:false})
  k.box([0.021,0.035,0.009],[0.028,0.245,0.058],'ribbon',{r:0.006,seg:1,rot:[0,0,0.27],out:false})
  // Tilt the whole face/hat slightly for a friendly, handmade silhouette.
  k.within(mat(0,0.33,0.013).multiply(new THREE.Matrix4().makeRotationZ(-0.085)),()=>{
    k.ball([0.068,0.063,0.057],[0,0,0],'face',{hi:0.09})
    for(const side of [-1,1]){
      for(let i=0;i<4;i++) line([side*(0.049+i*0.003),0.032-i*0.009,-0.011],[side*(0.077+i*0.002),0.012-i*0.014,-0.008+(i%2)*0.012],0.0055,i%2?'strawLight':'straw',0.0015)
      const x=side*0.023
      k.ball([0.010,0.010,0.0045],[x,0.006,0.054],'ink',{lo:true,out:false})
      // Real sewn button centres and lightly blushed cheeks.
      stitch(x,0.006,0.058,0.003,0.003,0.0012,'patch');stitch(x,0.006,0.058,-0.003,0.003,0.0012,'patch')
      k.ball([0.012,0.005,0.003],[side*0.039,-0.014,0.0465],'cheek',{lo:true,out:false,hi:0.03})
    }
    k.ball([0.009,0.007,0.008],[0,-0.006,0.056],'nose',{lo:true,out:false})
    // Curved stitch smile laid directly over the rounded sack face.
    const smile=Array.from({length:9},(_,i)=>{const x=(i-4)*0.004;const y=-0.029+0.007*(x/0.016)**2;return [x,y,0.057*Math.sqrt(Math.max(0,1-(x/0.068)**2-(y/0.063)**2))+0.0018]})
    for(let i=1;i<smile.length;i++) line(smile[i-1],smile[i],0.00165,'ink')
    for(let i=1;i<8;i+=2){const [x,y,z]=smile[i];stitch(x,y,z+0.0009,0.0008,0.003,0.0011,'ink')}
    // Sculpt a floppy straw brim with a rolled lip and irregular bends (closed radial profile).
    const brim=new THREE.LatheGeometry([[0,0],[0.065,-0.005],[0.097,-0.008],[0.121,-0.005],[0.124,0.001],[0.12,0.008],[0.099,0.007],[0.067,0.005],[0,0.005]].map(([x,y])=>new THREE.Vector2(x,y)),32)
    const pos=brim.attributes.position
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x),t=Math.max(0,(r-0.062)/0.062);pos.setY(i,pos.getY(i)+t*t*(0.013*Math.sin(a*2+0.9)+0.007*Math.cos(a*3)));pos.setZ(i,z*0.76)}
    brim.computeVertexNormals();k.add(brim,[0,0.052,0],'brim',{hi:0.12})
    k.pill([0.061,0.066],[0.005,0.083,0],'hat',{bevel:0.42,taper:-0.065,seg:28,scale:[0.061,0.066,0.055]})
    k.pill([0.062,0.014],[0.005,0.063,0],'ribbon',{bevel:0.25,seg:24,scale:[0.062,0.014,0.056],out:false})
    // A little daisy tucked into the hatband, plus a folded ribbon tail.
    const bloom=[-0.045,0.069,0.046]
    for(let i=0;i<5;i++){const a=i/5*2*PI;k.ball([0.006,0.010,0.003],[bloom[0]+Math.sin(a)*0.009,bloom[1]+Math.cos(a)*0.009,bloom[2]],'petal',{lo:true,out:false,rot:[0,0,-a]})}
    k.ball([0.006,0.006,0.004],[bloom[0],bloom[1],bloom[2]+0.004],'eye',{lo:true,out:false})
    k.ball([0.006,0.012,0.003],[-0.058,0.054,0.039],'leaf',{lo:true,out:false,rot:[0,0,-0.5]})
  })
  k.shadow(0.14,0.12)
})

// A chubby watering can (spout toward +x), for the crop beds. opts: tilt (radians, pouring)
defineProp('wateringCan', { name: 'Watering can', size: [0.2, 0.14, 0.11], tags: ['outdoor', 'garden'], pal: { can: '#8fc3e8', band: '#6fa6d0', rose: '#f2b274', handle: '#6fa6d0' }, opts: { tilt: 0 } }, (k, o) => {
  k.within(mat(0, 0, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(-o.tilt)), () => {
    k.pill([0.048, 0.085], [0, 0.043, 0], 'can', { bevel: 0.3, belly: 0.08, hi: 0.3 })
    k.pill([0.05, 0.012], [0, 0.07, 0], 'band', { bevel: 0.5, out: false })
    k.stick([0.011, 0.11], [0.075, 0.07, 0], 'can', { rot: [0, 0, -0.95] })
    k.pill([0.019, 0.016], [0.118, 0.103, 0], 'rose', { bevel: 0.5, rot: [0, 0, -0.95] })
    k.ring(0.035, 0.009, [-0.012, 0.098, 0], 'handle', { scale: [0.035, 0.03, 0.035] })
  })
})

// ---------- Pip's dog house + bowl ----------
// A classic kennel gone chibi, in the home's colours but its own shape: a chunky warm-wood plank body on a little
// base, a soft sage-green pitched roof with a scalloped edge and an orange ridge cap (a daisy growing on top), a cream
// arched doorway with a cushion spilling out, a bone name plaque with a paw print on the gable and paw prints on
// the sides. opts: bowl (his food bowl beside it), bone (a chew bone on the grass)
const paw = (k, x, y, z, s, c) => { k.ball([s, s * 0.8, s * 0.4], [x, y, z], c, { out: false, lo: true }); for (const [dx, dy] of [[-1.1, 1.1], [-0.38, 1.6], [0.38, 1.6], [1.1, 1.1]]) k.ball([s * 0.36, s * 0.42, s * 0.3], [x + dx * s, y + dy * s, z], c, { out: false, lo: true }) }
const bone = (k, pos, len, r, c, o = {}) => { k.stick([r * 0.6, len], pos, c, { rot: [0, 0, PI / 2], ...o }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.ball(r, [pos[0] + sx * len / 2, pos[1] + (o.flat ? 0 : sz * r * 0.7), pos[2] + (o.flat ? sz * r * 0.7 : 0)], c, { lo: true, ...o }) }
const gableGeo = (w, h, d) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.lineTo(-w / 2, 0)
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g }
defineProp('dogHouse', { name: "Pip's dog house", size: [0.62, 0.46, 0.46], tags: ['outdoor', 'pet'],
  pal: { base: '#c98552', wood: '#f2b274', plank: '#dc9658', roof: '#9cc65a', roof2: '#88b74c', roof3: '#b2d672', f1: '#f7b5c8', f2: '#ffe07a', eye: '#f2b33c', clover: '#86b545', clover2: '#9cc952', cloverStem: '#6f9e3a', scallop: '#7fae45', ridge: '#e3843f', hole: '#4a2f24', trim: '#fff4e2', cushion: '#f29a46', cushion2: '#f7b56a', plaque: '#fff4e2', pawInk: '#c98552', sidePaw: '#e3843f', bone: '#fff4e2', mat: '#fbf1e0', matEdge: '#e6b98a' },
  opts: { bowl: true, bowlSide: 1, bowlZ: 0.12, bone: true, shadow: false } }, (k, o) => {
  const W = 0.3, D = 0.28, B = 0.03, H = 0.2, top = B + H, GH = 0.14, ang = Math.atan2(GH, W / 2) // body, gable rise, roof pitch
  k.box([W + 0.06, B, D + 0.06], [0, B / 2, 0], 'base', { r: 0.014, seg: 2 }) // the little base it stands on
  // A real hollow kennel rather than a solid box with a painted doorway.
  const wall = 0.025, ow = 0.20, oh = 0.10
  for (const side of [-1, 1]) k.box([wall, H, D], [side * (W - wall) / 2, B + H / 2, 0], 'wood', { r: 0.009, hi: 0.08 })
  k.box([W, H, wall], [0, B + H / 2, -(D - wall) / 2], 'wood', { r: 0.009, hi: 0.08 })
  // Outline of the front wall with an open-bottom arched notch.
  const front = new THREE.Shape(), r = ow / 2
  front.moveTo(-W / 2, 0); front.lineTo(-r, 0); front.lineTo(-r, oh)
  front.absarc(0, oh, r, PI, 0, true); front.lineTo(r, 0); front.lineTo(W / 2, 0)
  front.lineTo(W / 2, H + 0.012); front.lineTo(-W / 2, H + 0.012); front.closePath()
  const face = new THREE.ExtrudeGeometry(front, { depth: wall, bevelEnabled: false, curveSegments: 12 })
  k.add(face, [0, B, D / 2 - wall], 'wood', { hi: 0.08 })
  k.add(gableGeo(W - 0.02, GH, D - 0.02), [0, top - 0.002, 0], 'wood', { hi: 0.05 })
  for (const sd of [-1, 1]) for (let i = -2; i <= 2; i++) { // plank lines on the front and back, and on the sides
    if (sd < 0 || Math.abs(i * W / 5.5) > ow / 2) k.box([0.005, H - 0.03, 0.006], [i * W / 5.5, B + H / 2, sd * (D / 2 + 0.003)], 'plank', { r: 0.002, out: false, hi: 0, seg: 1 })
    if (Math.abs(i) < 2) k.box([0.006, H - 0.03, 0.005], [sd * (W / 2 + 0.003), B + H / 2, i * D / 4], 'plank', { r: 0.002, out: false, hi: 0, seg: 1 }) }
  // the roof: two puffy sage slabs meeting at an orange ridge, a scalloped edge of little puffs along both eaves
  const L = Math.hypot(W / 2, GH) + 0.075, t = 0.04
  for (const sd of [-1, 1]) {
    const cx = sd * (Math.cos(ang) * (L / 2 - 0.05)) + sd * Math.sin(ang) * t / 2, cy = top + GH - Math.sin(ang) * (L / 2 - 0.05) + Math.cos(ang) * t / 2
    k.puff([L, t, D + 0.1], [cx, cy, 0], sd < 0 ? 'roof' : 'roof2', { rot: [0, 0, -sd * ang], bulge: 0.35, hi: 0.2 })
    // on the slab (its own frame: u runs down the slope, z along the ridge, y off the roof): staggered rows of little
    // rounded shingles, cream barge boards on the gable ends, and a few flowers + a clover tuft growing in the moss
    k.within(new THREE.Matrix4().makeTranslation(cx, cy, 0).multiply(new THREE.Matrix4().makeRotationZ(-sd * ang)), () => {
      const at = (u, y, z) => [sd * u, y, z], DZ = D + 0.1, n = 6, tw = DZ / n
      for (let r = 0; r < 3; r++) for (let i = 0; i < n + (r % 2); i++) {
        const z = -DZ / 2 + tw * (i + (r % 2 ? 0 : 0.5)); if (Math.abs(z) > DZ / 2 - 0.012) continue
        k.box([0.08, 0.012, tw * 0.94], at(-L / 2 + 0.07 + r * 0.075, t / 2 + 0.002 + r * 0.0015, z), (i + r) % 3 === 0 ? 'roof3' : (i + r) % 3 === 1 ? 'roof' : 'roof2', { rot: [0, 0, sd * 0.1], r: 0.0058, seg: 2, hi: 0.25, shade: 0.1 })
      }
      for (const sz of [-1, 1]) k.box([L + 0.01, 0.026, 0.016], at(0, -t / 2 - 0.006, sz * (DZ / 2 - 0.004)), 'trim', { r: 0.007, seg: 2, hi: 0.1 })
      if (sd < 0) { flower(k, at(0.0, t / 2 + 0.016, -0.08), 0.026, 'f1', 'eye'); flower(k, at(0.07, t / 2 + 0.018, 0.1), 0.022, 'f2', 'eye'); flower(k, at(-0.05, t / 2 + 0.014, 0.12), 0.02, 'f1', 'eye')
        k.within(new THREE.Matrix4().makeTranslation(...at(0.05, t / 2 + 0.006, -0.12)).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)), () => clover(k, 0.6, 1)) }
      else { flower(k, at(0.04, t / 2 + 0.018, -0.1), 0.024, 'f2', 'eye'); k.within(new THREE.Matrix4().makeTranslation(...at(-0.02, t / 2 + 0.006, 0.09)).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)), () => clover(k, 0.55, -1)) }
    })
    const ex = sd * (Math.cos(ang) * (L - 0.05) + Math.sin(ang) * t * 0.3), ey = top + GH - Math.sin(ang) * (L - 0.05) - 0.006
    for (let i = 0; i < 7; i++) k.ball([0.022, 0.018, 0.028], [ex, ey, -(D + 0.08) / 2 + (D + 0.08) * i / 6], 'scallop', { lo: true, hi: 0.15 })
  }
  k.stick([0.022, D + 0.13], [0, top + GH + t * 0.75, 0], 'ridge', { rot: [PI / 2, 0, 0], hi: 0.25 })
  for (const sz of [-1, 1]) k.ball(0.028, [0, top + GH + t * 0.75, sz * (D + 0.13) / 2], 'ridge', { lo: true })
  k.daisy([0.05, top + GH + t * 0.75 + 0.03, 0.04], 0.045, 'trim', 'cushion')
  k.stick([0.003, 0.03], [0.05, top + GH + t * 0.75 + 0.012, 0.04], 'scallop', { out: false })
  // doorway: a dark arch in a fat cream frame, a cushion spilling over the sill, a doormat
  const fz = D / 2 + 0.002
  k.archFrame(ow, oh, 0.018, 0.025, [0, B, fz + 0.004], 'trim')
  k.puff([0.22, 0.024, 0.25], [0, B + 0.012, 0.01], 'cushion', { bulge: 0.25, hi: 0.25 })
  k.box([0.14, 0.008, 0.07], [0, 0.004, fz + 0.085], 'matEdge', { r: 0.02, out: false, hi: 0, seg: 2 }); k.box([0.118, 0.01, 0.054], [0, 0.005, fz + 0.085], 'mat', { r: 0.016, out: false, hi: 0, seg: 2 })
  // the name plaque on the gable, paw prints on the sides
  bone(k, [0, top + 0.045, fz - 0.002], 0.065, 0.014, 'plaque'); paw(k, 0, top + 0.04, fz + 0.01, 0.006, 'pawInk')
  for (const sd of [-1, 1]) k.within(mat(sd * (W / 2 + 0.004), B + H * 0.5, 0, sd * PI / 2), () => paw(k, 0, -0.01, 0, 0.016, 'sidePaw'))
  if (o.bone) bone(k, [-0.12 * o.bowlSide, 0.012, 0.3], 0.06, 0.013, 'bone', { flat: true, rot: [0, 0.6, PI / 2] })
  const bx = o.bowlX ?? 0.3 * o.bowlSide // bowlSide: 1 = on the door's right, -1 = its left; bowlX / bowlZ place it exactly
  if (o.bowl) k.use('dogBowl', mat(bx, 0, o.bowlZ, -0.4 * o.bowlSide), { shadow: false, food: o.food ?? 1 })
  k.shadow(0.5, 0.44, [0, 0.003, 0.02]); if (o.bowl) k.shadow(0.16, 0.16, [bx, 0.003, o.bowlZ])
})
// his food bowl: a classic flared feeding bowl, hollow: a wide heavy base, sloped orange sides and a rolled rim, a
// cream glaze inside, kibble heaped in the dip and a paw print on the side. opts: food (0..1, how full)
const lathe = (pts, seg = 32) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); g.computeVertexNormals(); return g }
defineProp('dogBowl', { name: "Pip's food bowl", size: [0.15, 0.06, 0.15], tags: ['outdoor', 'pet'],
  pal: { bowl: '#f29a46', foot: '#e07f3c', glaze: '#fff4e2', kibble: '#a8693f', kibble2: '#c98552', pawInk: '#fff4e2' }, opts: { food: 1 } }, (k, o) => {
  // outside: foot ring, sides sloping in to the rim, the rim rolled over (one lathe, outlined)
  k.add(lathe([[0, 0], [0.07, 0], [0.074, 0.004], [0.072, 0.012], [0.064, 0.03], [0.057, 0.043], [0.056, 0.05], [0.051, 0.054], [0.046, 0.051]]), [0, 0, 0], 'bowl', { hi: 0.3, shade: 0.25 })
  k.ring(0.0705, 0.006, [0, 0.008, 0], 'foot', { rot: [PI / 2, 0, 0], out: false })
  // inside: the glazed hollow, down to a floor well below the rim (no outline: it is seen through the rim)
  k.add(lathe([[0.046, 0.051], [0.043, 0.04], [0.036, 0.022], [0.026, 0.016], [0, 0.015]]), [0, 0, 0], 'glaze', { out: false, hi: 0.2, shade: 0 })
  paw(k, 0, 0.022, 0.067, 0.0075, 'pawInk')
  if (o.food > 0) { const n = Math.round(16 * o.food); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.03 * Math.sqrt((i + 0.5) / n)
    k.ball([0.0085, 0.0065, 0.0085], [Math.sin(a) * r, 0.026 + 0.024 * o.food * (1 - r / 0.036) + (i % 3) * 0.002, Math.cos(a) * r], i % 2 ? 'kibble' : 'kibble2', { lo: true, out: false, rot: [0.3 * (i % 3), a, 0] }) } }
})

// ---------- ground bits ----------
defineProp('stepStone', { name: 'Stepping stone', size: [0.2, 0.02, 0.17], tags: ['outdoor', 'path'], pal: { stone: '#e5cdc4' }, opts: { r: 0.1, shadow: false } }, (k, o) => {
  k.pill([o.r, 0.022], [0, 0.004, 0], 'stone', { bevel: 0.45, scale: [o.r, 0.022, o.r * 0.84], hi: 0.12 })
})
defineProp('rocks', { name: 'Rocks', size: [0.2, 0.08, 0.14], tags: ['outdoor'], pal: { a: '#d7c3bd', b: '#c8b2ab' } }, (k) => {
  k.ball([0.07, 0.045, 0.055], [0, 0.02, 0], 'a', { hi: 0.2 }); k.ball([0.035, 0.025, 0.03], [0.08, 0.01, 0.03], 'b', { hi: 0.2, lo: true })
})
defineProp('sprout', { name: 'Grass sprout', size: [0.08, 0.06, 0.08], tags: ['outdoor', 'plant'], pal: { a: '#8dc04a', b: '#a6d35e' }, opts: { shadow: false } }, (k) => {
  for (const [a, e, l, c] of [[0, 1.15, 0.06, 'a'], [2.2, 0.8, 0.05, 'b'], [-2.1, 0.85, 0.05, 'a']]) k.ball([l * 0.22, l * 0.5, l * 0.1], [Math.sin(a) * Math.cos(e) * l * 0.45, Math.sin(e) * l * 0.48, Math.cos(a) * Math.cos(e) * l * 0.45], c, { rot: [PI / 2 - e, a, 0], order: 'YXZ', lo: true })
})
