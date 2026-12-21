export const approvedInk = Object.freeze({ strength: 'B', adaptive: true })
// Extra width applies to existing ink hulls only. The face painter, trim and
// strand geometry keep the Pass 4 settings. Values are relative to the body.
export const lineSteps = { original: 0, A: 0.15, B: 0.25, C: 0.40 }
const headProfile = [0.8, 0.74]
export const lineProfiles = {
  body: [1, 0.92],
  hair: [1.2, 0.85],
  cloth: [1.2, 0.76],
  prop: [0.8, 0.55],
}

// The second component is a target in CSS pixels for a grazing edge.
// Retain the original distance response and crease attenuation. Cap the
// compensation so tiny, distant silhouettes cannot fill with dark ink.
export function configureInk(material, kind, controls) {
  const [gain, pixels] = kind === 'head' ? headProfile : lineProfiles[kind]
  const head = material.uniforms.uHeadInk
    ? 'smoothstep(uHeadInk.x, uHeadInk.y, position.y)'
    : '0.'
  const hook = 'mv.xyz += n*uT'
  if (!material.vertexShader.includes(hook)) throw new Error('Missing chibi hull expansion')
  material.uniforms.uInkStudy = controls
  material.uniforms.uInkGain = { value: gain }
  material.vertexShader = 'uniform vec3 uInkStudy; uniform float uInkGain;\n' + material.vertexShader.replace(hook, `
    float headRegion = ${head};
    float edge = smoothstep(.55, .94, length(n.xy));
    float gain = mix(uInkGain, ${headProfile[0]}, headRegion);
    float weight = 1. + uInkStudy.x * gain * edge;
    float distanceScale = .6 + .4 * clamp(-mv.z*.35, 0., 2.);
    float clipW = max(.001, (projectionMatrix * mv).w);
    float ppUnit = .5 * uInkStudy.z * projectionMatrix[1][1] / clipW;
    float target = mix(${pixels.toFixed(2)}, ${headProfile[1]}, headRegion);
    float floorScale = target / max(.001, ppUnit * uT * sil * distanceScale);
    weight += edge * uInkStudy.y * max(0., min(2.35, floorScale) - weight);
    mv.xyz += n*uT*weight`)
}
