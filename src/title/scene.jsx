import { gardenContext } from './context.js';
import { wings } from "./wings.js";
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import React from 'react';
import { createRoot, extend, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { T } from '../common.jsx';
import { ChibiHer } from '../characters/player/ChibiHer.jsx';
import { Quadruped, newPet, POSE0 } from '../pets/Quadruped.jsx';
import { DOG_CFG } from '../pets/dogConfig.js';
import { buildYard } from './yard.js';
import { watercolor } from './wash.js';
import { garden } from './garden.js';
import { CAT_CFG } from '../pets/catConfig.js';
import { trees } from './yard.js';
import { animateTitle } from './animateTitle.js';
const flat = true,
  cat = newPet(),
  grove = trees(),
  world = new THREE.Group(),
  visitor = new THREE.Group();
T.sun.set(-.52, .86, .68).normalize();
const yard = buildYard(),
  pet = newPet(),
  st = {
    clock: 0,
    laugh: 0,
    hand: 0,
    pat: 0,
    stretch: 0,
    seed: 0,
    phase: 0,
    t: 1,
    move: 0,
    wave: 0,
    look: 0,
    act: null,
    titlePose: true,
    actW: 0,
    actT: 1,
    force: true
  };
yard.add(...grove);
const fly = wings(yard);
const base = new THREE.Group();
base.scale.set(.83, .91, .98);
base.position.x = .25;
function add(g, c, x, y, z, a, b, d) {
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    color: c
  }));
  m.position.set(x, y, z);
  m.scale.set(a, b, d);
  base.add(m);
}
// The bake below transforms private copies. Reuse the two source shapes
// for every rock and shrub, and keep the seeded placement order intact.
const rock = new THREE.DodecahedronGeometry(1, 1);
const shrub = new THREE.IcosahedronGeometry(1, 1);
let seed = 15;
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
add(new THREE.LatheGeometry([[0, -1.38], [.45, -1.33], [1, -1.12], [1.45, -.88], [1.85, -.54], [2.1, -.31], [2.18, -.17], [2.15, -.06], [2.04, 0], [0, 0]].map(v => new THREE.Vector2(...v)), 90), '#98c94e', -.3, 0, .25, 1, 1, .86);
for (let [n, r, y, size] of [[11, .63, -1.01, .34], [16, 1.19, -.86, .42], [24, 1.69, -.55, .385], [32, 1.98, -.31, .23]]) {
  for (let i = 0; i < n; i++) {
    let a = (i + rand() * .39) * Math.PI * 2 / n,
      sz = size * (.72 + rand() * .49);
    add(rock, ['#807987', '#696373', '#aaa193', '#86838a', '#756f79'][i % 5], -.3 + r * Math.sin(a), Math.min(y + .08 * rand(), -sz * 1.16 - .07), .25 + r * .86 * Math.cos(a), sz * 1.17, sz * .9, sz);
    base.children.at(-1).rotation.set(rand(), rand(), rand());
  }
}
for (let i = 0; i < 123; i++) {
  let a = i * 2.39996,
    r = 2.09 + .07 * rand(),
    b = .059 + rand() * .102;
  add(shrub, ['#749d38', '#90b53c', '#69a340', '#a0c94f'][i % 4], -.3 + r * Math.sin(a), -.114 - rand() * .215 + .043 * Math.sin(a * 9), .25 + r * .86 * Math.cos(a), b * 1.12, b, b);
}
garden(yard, rand, flat);
const pieces = base.children.map(mesh => {
  mesh.updateMatrix();
  // Cloning a polyhedron constructs another polyhedron before copying it.
  // Only positions and normals are used by this vertex-coloured batch.
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const geo = new THREE.BufferGeometry();
  for (const key of ['position', 'normal']) geo.setAttribute(key, src.attributes[key].clone());
  geo.applyMatrix4(mesh.matrix);
  const colors = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) mesh.material.color.toArray(colors, i);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
});
base.clear();
base.add(new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshToonMaterial({
  vertexColors: true
})));
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 128;
let ctx = shadowCanvas.getContext('2d'),
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
grad.addColorStop(0, '#fff');
grad.addColorStop(.57, '#ffffff82');
grad.addColorStop(1, '#ffffff00');
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
const soft = new THREE.CanvasTexture(shadowCanvas);
for (const [x, z, r] of [[-.14, 1.21, .31], [.209, 1.2, .28], [-1, .1, .61], [1, .12, .63], [0, .35, .94]]) {
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 1.46), new THREE.MeshBasicMaterial({
    color: '#522c21',
    map: soft,
    transparent: true,
    depthWrite: false,
    opacity: .38
  }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(x, .011, z);
  yard.add(disc);
}
const smoke = Array.from({
  length: 4
}, (_, i) => {
  let m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), new THREE.MeshBasicMaterial({
    color: '#fffcf3',
    transparent: true,
    depthWrite: false
  }));
  yard.add(m);
  return m;
});
// Only the title has occasional visitors. Keep its initially empty group
// in the scene so the first visit can use exactly the same path and rig.
function GardenCat() {
  React.useLayoutEffect(() => { performance.mark('tp:garden-cat-mounted') }, [])
  return <Quadruped cfg={CAT_CFG} st={cat} />
}
function TitleScene({ host }) {
  const [hasCat, setHasCat] = React.useState(false)
  const {
    camera,
    advance,
    scene,
    gl
  } = useThree();
  React.useEffect(() => animateTitle({
    host, world,
    inviteCat: () => setHasCat(true),
    visitor,
    cat,
    grove,
    camera,
    advance,
    scene,
    gl,
    st,
    pet,
    yard,
    smoke,
    fly,
    POSE0,
    T,
    watercolor
  }), []);
  return <><hemisphereLight args={['#fff9eb', '#ffe7dc', 1.96]} /><directionalLight position={[-4, 5, 4]} intensity={1.12} color="#fff0d1" />
 <primitive object={world}><primitive object={base} /><primitive object={yard} /><group position={[-.151, .018, 1.12]} scale={1.43} rotation-y={.08}><ChibiHer st={st} /></group><group position={[.205, .015, 1.215]} rotation-y={-1.1} scale={1.36}><Quadruped cfg={DOG_CFG} st={pet} /></group><primitive object={visitor}>{hasCat && <GardenCat />}</primitive></primitive></>;
}
export async function mount(canvas, host) {
  const { HemisphereLight, DirectionalLight, Group, Mesh, TorusGeometry, BoxGeometry } = THREE
  extend({ HemisphereLight, DirectionalLight, Group, Mesh, TorusGeometry, BoxGeometry })
  const root = createRoot(canvas)
  const size = () => ({ width: innerWidth, height: innerHeight, top: 0, left: 0 })
  await root.configure({
    orthographic: flat, shadows: !flat, dpr: 1, frameloop: 'never', size: size(),
    gl: { ...gardenContext(host.standalone), toneMapping: 0 },
    camera: { near: .01, far: 40, fov: 34 }
  })
  const state = root.render(<TitleScene host={host} />)
  addEventListener('resize', () => {
    if (innerWidth && innerHeight) state.getState().setSize(innerWidth, innerHeight)
  })
}
