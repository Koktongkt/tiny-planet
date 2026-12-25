// The river's, the pool's and the lake's banks, drawn by the ground's own material: pebbles and silt between the meadow and
// the water along most of them, turf thinning into damp earth on the stretches between, and a wet line at the water. No
// extra geometry or draw call. groundGeo.js supplies `bankAt`: x, the signed distance to the waterline (1 where the ground
// draws no bank); y, how pebbly it is, 0 to 1, or below 0 how far the bank has turned into the sea coast's. On the coast
// itself x is 1 and y is how sandy it is.
import * as THREE from 'three'

const C = (h) => ({ value: new THREE.Color(h) })
const uniforms = { uEarth: C('#a08a5e'), uSilt: C('#cdb98f'), uWet: C('#6b5b41'), uStoneLo: C('#a29c90'), uStoneHi: C('#d9d2c3'), uTan: C('#bfa27c'), uMossy: C('#9ba671'), uBeach: C('#dfc58f') }

const HEAD = `varying vec2 vBank; varying vec3 vBankPos, vBankUp; uniform vec3 uEarth, uSilt, uWet, uStoneLo, uStoneHi, uTan, uMossy, uBeach;
  float bankHash1(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  vec3 bankHash(vec3 p) { return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
  float bankNoise(vec3 p) {
    vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec2 o = vec2(0., 1.);
    return mix(mix(mix(bankHash1(i), bankHash1(i + o.yxx), f.x), mix(bankHash1(i + o.xyx), bankHash1(i + o.yyx), f.x), f.y),
      mix(mix(bankHash1(i + o.xxy), bankHash1(i + o.yxy), f.x), mix(bankHash1(i + o.xyy), bankHash1(i + o.yyy), f.x), f.y), f.z);
  }
  // Rounded stones, one to a cell of a flat grid. A stone strays at most .15 out of its cell, so the four cells round a
  // point hold every stone that can reach it. rgb: the colour; a: how much of the point it covers; shade: the ground just
  // round a stone. share: how many cells hold one.
  vec4 stones(vec2 p, float px, vec3 up, float share, float mossy, out float shade) {
    vec2 base = floor(p - .5), at = vec2(0.), home = base; float best = 9.;
    for (int k = 0; k < 4; k++) {
      vec2 cell = base + vec2(k & 1, k >> 1); vec3 h = bankHash(vec3(cell, 3.));
      float grown = smoothstep(0., .14, share - h.x); if (grown <= 0.) continue; // where stones thin out they shrink away, never cut
      vec3 turn = fract(h.yzx * 37.7); float a = turn.x * 6.28, size = (.29 + .2 * h.y) * grown; vec2 r = p - cell - .5 - (vec2(h.z, turn.y) - .5) * (.72 - .4 * h.y);
      vec3 q = vec3(r, -dot(r, up.xy) / up.z); // measured along the ground, so a stone keeps its shape on a slope
      float d = length(q) * (1. + .3 * turn.z * abs(sin(atan(r.y, r.x) + a))) / size;
      if (d < best) { best = d; at = r / size; home = cell; }
    }
    vec3 id = bankHash(vec3(home, 21.)); px /= .36; shade = 1. - smoothstep(1., 1.45, best);
    vec3 tone = mix(uStoneLo, uStoneHi, floor(id.x * 4.) / 3.); tone = mix(tone, uTan, step(.8, id.y)); tone = mix(tone, uMossy, step(1. - .5 * mossy, id.z));
    float lit = dot(at, vec2(-.6, .8)); // lit in steps, as the rest of the world
    tone *= .84 + .14 * smoothstep(-.6, -.35, lit) + .14 * smoothstep(.2, .4, lit) * (1. - smoothstep(.6, .8, best));
    return vec4(tone * mix(1., .66, smoothstep(.8, .97, best)), 1. - smoothstep(1. - px, 1. + px, best));
  }
`
const EDGE = `#include <color_fragment>
  float bankPx = length(fwidth(vBankPos)) * .85, bankW = fwidth(vBank.x); // outside the branches: a derivative inside one is undefined at its edge
  if (vBank.x < .42 && vBank.x > -.5 && vBank.y > -.999) {
    vec3 P = vBankPos, meadow = diffuseColor.rgb;
    float w = vBank.x, pebbly = max(0., vBank.y), px = bankW, shade;
    float broad = bankNoise(P * 3.3) - .5, mid = bankNoise(P * 13.) - .5, fine = bankNoise(P * 47.) - .5;
    // how far up the bank the turf stops, and how raggedly
    float reach = mix(.026, .118, pebbly) + broad * mix(.035, .11, pebbly) + mid * mix(.03, .045, pebbly);
    float e = w + fine * mix(.018, .034, pebbly);
    vec3 grass = mix(meadow * vec3(.80, .82, .74), meadow, smoothstep(reach, reach + .16, w + mid * .05)); // damp, darker turf low down
    vec3 bare = mix(uEarth, uSilt, pebbly * .85) * (1. + .16 * fine + .12 * mid);
    bare = mix(bare, uWet, mix(.8, .4, pebbly) * (1. - smoothstep(.012, .05 + .02 * mid, w)));
    bare *= mix(1., .86, smoothstep(reach - .02, reach, e)); // the turf's own small shadow
    vec3 col = mix(bare, grass, smoothstep(reach - .004 - px, reach + .009 + px, e));
    float fleck = smoothstep(.17, .24, fine + .5 * mid) * smoothstep(.005, .03, w) * (1. - smoothstep(reach, reach + .01, w));
    col = mix(col, grass * .92, fleck * mix(.85, .5, pebbly)); // stray tufts below the turf's edge
    if (pebbly > .02 && w < .3) {
      // the grid lies on whichever face of a cube the bank looks out of; the stones thin out where two faces meet
      vec3 A = abs(normalize(P)), N = normalize(vBankUp); bool x = A.x > A.y && A.x > A.z, y = !x && A.y > A.z;
      vec2 g = x ? P.yz : y ? P.zx : P.xy; vec3 up3 = x ? N.yzx : y ? N.zxy : N; up3.z = sign(up3.z) * max(abs(up3.z), .35);
      float face = max(A.x, max(A.y, A.z)), seam = smoothstep(.004, .012, 2. * face + min(A.x, min(A.y, A.z)) - A.x - A.y - A.z);
      float up = w - reach + .5 * fine * .1, wet = mix(.7, 1., smoothstep(.0, .035, w + .01 * mid)), lay = pebbly * seam;
      // fine gravel, then pebbles, then a few larger stones, each thinning out towards the turf
      vec4 s = stones(g * 50., bankPx * 50., up3, lay * .85 * (1. - smoothstep(-.02, .008, up)), 0., shade);
      col = mix(col * (1. - .12 * shade), s.rgb * .96 * wet, s.a);
      s = stones(g * 25. + 7., bankPx * 25., up3, lay * (.86 + .5 * mid) * (1. - smoothstep(-.03, .035, up)), .3 * smoothstep(-.05, .0, up), shade);
      col = mix(col * (1. - .28 * shade), s.rgb * wet, s.a);
      s = stones(g * 13.5 + 3., bankPx * 13.5, up3, lay * (.2 + .5 * broad) * (1. - smoothstep(-.02, .05, up)), .5, shade);
      col = mix(col * (1. - .3 * shade), s.rgb * wet, s.a);
    }
    col = mix(col * .62, col, smoothstep(.0, .011 + px, w + .006 * mid)); // the wet line at the water
    diffuseColor.rgb = mix(col, meadow, smoothstep(.3, .7, -vBank.y + .6 * mid * step(vBank.y, -.001)));
  } else if (vBank.x > .9 && vBank.y > .05) { // the coast's sand, with an uneven edge and a few tufts of grass
    float mid = bankNoise(vBankPos * 15.) - .5, fine = bankNoise(vBankPos * 55.) - .5;
    float sandy = vBank.y + .5 * (bankNoise(vBankPos * 4.3) - .5) + .22 * mid + .12 * fine, soft = .02 + 2. * bankPx;
    vec3 sand = uBeach * (1. + .10 * fine + .09 * mid) * mix(.86, 1., smoothstep(.5, .62, sandy));
    diffuseColor.rgb = mix(diffuseColor.rgb, sand, smoothstep(.5 - soft, .5 + soft, sandy) * (1. - smoothstep(.27, .33, fine + .5 * mid) * step(sandy, .64)));
  }`

export function bankEdge(material) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'attribute vec2 bankAt; varying vec2 vBank; varying vec3 vBankPos, vBankUp;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBank = bankAt; vBankPos = position; vBankUp = normal;')
    shader.fragmentShader = HEAD + shader.fragmentShader.replace('#include <color_fragment>', EDGE)
  }
  material.customProgramCacheKey = () => key + '|bank'
  return material
}
