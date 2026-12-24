// Where the meadow's turf ends on a bank, drawn by the ground's own material: uneven rounded tongues of grass over bare
// earth, a thin dark hem, and a waterline inked by hand (it swells, thins and lifts off). No extra geometry or draw
// call. groundGeo.js supplies `bankAt`, the signed distance to the waterline (1 where there is no turf bank).
import * as THREE from 'three'

const C = (h) => ({ value: new THREE.Color(h) })
const uniforms = { uEarth: C('#b98a58'), uEarthLo: C('#7e5a3c'), uHem: C('#5c7a38'), uBankInk: C('#4a3228') }

const HEAD = `varying float vBankAt; varying vec3 vBankPos; uniform vec3 uEarth, uEarthLo, uHem, uBankInk;
  vec3 bankHash(vec3 p) { return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
  float tongues(vec3 p) { // distance to the nearest of a scatter of points: round lobes that meet in cusps
    vec3 c = floor(p), f = p - c; float d = 9.;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(x, y, z), r = o + bankHash(c + o) - f; d = min(d, dot(r, r)); }
    return sqrt(d);
  }
`
const EDGE = `#include <color_fragment>
  float bankPx = fwidth(vBankAt) * .75 + 1e-4;
  if (vBankAt < .16 && vBankAt > -.5) {
    vec3 u = normalize(vBankPos);
    float back = smoothstep(.35, .8, .5 + .5 * sin(u.x * 31. + 2. * sin(u.z * 19.) + u.y * 23.)); // stretches where the turf stays back
    float edge = mix(.02, .046, back) + (tongues(vBankPos * 4.2) - .45) * .075;
    float ink = .014 + .012 * sin(u.x * 67. + u.z * 41. + 2. * sin(u.y * 33.));
    vec3 earth = mix(uEarthLo, uEarth, smoothstep(0., .035, vBankAt));
    earth *= mix(1., .74, smoothstep(edge - .02, edge - .004, vBankAt)); // the turf's own small shadow
    earth = mix(uBankInk, earth, smoothstep(ink - bankPx, ink + bankPx, vBankAt));
    vec3 turf = mix(uHem, diffuseColor.rgb, smoothstep(edge + .004, edge + .009 + bankPx, vBankAt));
    diffuseColor.rgb = mix(earth, turf, smoothstep(edge - bankPx, edge + bankPx, vBankAt));
  }`

export function bankEdge(material) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'attribute float bankAt; varying float vBankAt; varying vec3 vBankPos;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBankAt = bankAt; vBankPos = position;')
    shader.fragmentShader = HEAD + shader.fragmentShader.replace('#include <color_fragment>', EDGE)
  }
  material.customProgramCacheKey = () => key + '|bank'
  return material
}
