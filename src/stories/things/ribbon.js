// One of Suzu's ribbons: a thin cane with a ribbon knotted at the top, flying in the shared wind. Four draw calls.
import * as THREE from 'three'
import { RAMP, compose, mkOutline } from '../../props/kit.js'
import { wind } from '../../world.js'

export const COLOURS = { red: '#d9574c', blue: '#5b8fc4', yellow: '#f0bf4a' }
export const CANE = .82
const LONG = .44, WIDE = .068
const WAVE = `float along = clamp(transformed.x / ${LONG.toFixed(2)}, 0., 1.);
  transformed.y += (sin(uTime * 4.6 - along * 6.4) * .034 - .05 * along) * along;
  transformed.z += sin(uTime * 3.1 - along * 5.2 + 1.) * .05 * along;`
let shared
function parts() {
  if (shared) return shared
  const strip = new THREE.BoxGeometry(LONG, WIDE, .007, 14, 1, 1).translate(LONG / 2, 0, 0), p = strip.attributes.position
  // a swallow tail: the end is cut in at the middle by drawing its corners out
  for (let i = 0; i < p.count; i++) if (p.getX(i) > LONG - .001) p.setX(i, LONG + Math.abs(p.getY(i)) * .9)
  const n = p.count
  strip.setAttribute('leafMask', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1))
  const cane = compose(k => { k.stick([.0085, CANE], [0, CANE / 2, 0], 'cane'); for (const y of [.2, .42, .62]) k.pill([.011, .012], [0, y, 0], 'joint', { out: false, seg: 10 }) }, { cane: '#c8a961', joint: '#a98a45' })
  return shared = { strip, cane, ink: mkOutline(.006, undefined, { wind: WAVE, time: wind.time }), cloth: {} }
}
function cloth(colour) {
  const s = parts()
  return s.cloth[colour] ??= Object.assign(new THREE.MeshToonMaterial({ color: COLOURS[colour] || COLOURS.red, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: .18 }), {
    onBeforeCompile: sh => { sh.uniforms.uTime = wind.time; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WAVE) },
    customProgramCacheKey: () => 'story-ribbon' })
}
/** `flag` is the flying part, so the one on the Peak can turn round and round */
export function makeRibbon(colour) {
  const s = parts(), root = new THREE.Group(), flag = new THREE.Group()
  root.add(s.cane.clone(), flag); flag.position.y = CANE - .05
  flag.add(new THREE.Mesh(s.strip, cloth(colour)), new THREE.Mesh(s.strip, s.ink))
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), cloth(colour)); flag.add(knot)
  return { root, flag, dispose() { knot.geometry.dispose() } }
}
