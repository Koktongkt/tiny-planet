// See-through trees for the follow camera. Trees are not camera blockers (only houses are, common.jsx OCC): a crown
// in the way would push the camera up into a top-down view, which in the forest is all the time. Instead the tree
// body and ink hull dither out wherever they sit close to the line from the camera to her, so the camera keeps its
// normal angle and she stays in view. A leaf module (no imports), so the tree kit can use it from any chunk.
// Shadows are untouched: the shadow pass uses the default depth material, so the canopy still dapples the ground.
export const camFade = {
  uFadeF: { value: [0, 0, 0] }, // focus: her chest, world space
  uFadeK: { value: 0 }, // 0 off (orbit, zone shots, indoors), 1 on
}
// Radii in world units. Cylinder round the camera→her segment, ending just short of her so a trunk behind her
// stays solid; a sphere round the camera clears leaves right at the lens.
export const FADE = { core: 0.55, edge: 0.85, lens: 0.8, focusUp: 0.35 }

export function setCamFade(focus, on) {
  const f = camFade.uFadeF.value; f[0] = focus.x; f[1] = focus.y; f[2] = focus.z
  camFade.uFadeK.value = on ? 1 : 0
}

// vertex: after the shader's own `transformed` is final (wind applied)
export const FADE_VERT_HEAD = 'varying vec3 vFadeW;\n'
export const FADE_VERT = `
  {
    vec4 fw = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      fw = instanceMatrix * fw;
    #endif
    vFadeW = (modelMatrix * fw).xyz;
  }`
export const FADE_FRAG_HEAD = 'varying vec3 vFadeW; uniform vec3 uFadeF; uniform float uFadeK;\n'
// discards on a 4x4 ordered dither so the hole has a soft, painterly edge rather than a hard cut
export const FADE_FRAG = `
  if (uFadeK > 0.) {
    vec3 fab = uFadeF - cameraPosition, fap = vFadeW - cameraPosition;
    float fl2 = max(dot(fab, fab), 1e-4), ft = dot(fap, fab) / fl2;
    float fd = length(fap - fab * clamp(ft, 0., 1.));
    // the soft edge narrows toward the lens, where a world-space band would smear across the screen
    float fband = ${(FADE.edge - FADE.core).toFixed(3)} * clamp(ft * 1.6, .1, 1.);
    float fa = (1. - smoothstep(${FADE.edge.toFixed(3)} - fband, ${FADE.edge.toFixed(3)}, fd)) * (1. - smoothstep(.8, .96, ft)) * step(0., ft);
    fa = max(fa, 1. - smoothstep(${(FADE.lens - 0.06).toFixed(3)}, ${FADE.lens.toFixed(3)}, length(fap)));
    const float FB[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.); // Bayer 4x4
    ivec2 fq = ivec2(mod(gl_FragCoord.xy, 4.));
    if (fa * uFadeK > (FB[fq.y * 4 + fq.x] + .5) / 16.) discard;
  }`

// Add the fade to a shader in an onBeforeCompile (toon, basic or the kit's outline ShaderMaterial).
export function injectCamFade(sh) {
  sh.uniforms.uFadeF = camFade.uFadeF; sh.uniforms.uFadeK = camFade.uFadeK
  const v = sh.vertexShader
  sh.vertexShader = FADE_VERT_HEAD + (v.includes('#include <project_vertex>') ? v.replace('#include <project_vertex>', FADE_VERT + '\n#include <project_vertex>') : v.replace(/gl_Position\s*=/, FADE_VERT + '\n gl_Position ='))
  const f = sh.fragmentShader
  sh.fragmentShader = FADE_FRAG_HEAD + (f.includes('#include <clipping_planes_fragment>') ? f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FADE_FRAG) : f.replace(/void main\(\)\s*\{/, 'void main() {' + FADE_FRAG))
}
// A copy of a shared material with the fade, for one big prop that stands among the trees (the apothecary and its
// rooted camphors). Keeps the source's own shader hooks; never patch the shared kit materials themselves.
const FADED = new WeakMap()
export function withCamFade(mat) {
  if (FADED.has(mat)) return FADED.get(mat)
  const m = mat.clone(), obc = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind(mat)
  m.onBeforeCompile = function (sh, r) { if (obc) obc.call(this, sh, r); injectCamFade(sh) }
  m.customProgramCacheKey = () => key() + '|camfade'
  FADED.set(mat, m); return m
}
