// How her indoor plants droop when thirsty and lift when watered: every leaf and flower turns about the foot of the plant, in the
// vertex shader, so the pot and soil stay put and nothing sinks through the rim. One material pair per plant.
import * as THREE from 'three'
import { MAT, OUTLINE } from '../props/kit.js'

// uBend: x how far the leaves hang (radians), y how strongly the ripple shakes them, z the soil's height, w the ripple's phase
// hinge (painted by the plant recipes): the way each leaf or flower leans, and how freely it moves
const BEND = `
  { vec3 b = transformed - vec3(0., uBend.z, 0.); float along = dot(b.xz, hinge.xy);
    float a = (uBend.x + uBend.y * sin(uBend.w - length(b) * 14.)) * hinge.z, c = cos(a), s = sin(a);
    transformed = vec3(b.x, uBend.z + b.y * c - along * s, b.z); transformed.xz += hinge.xy * (along * c + b.y * s - along); }`
export function leafMats(soil) {
  const uBend = { value: new THREE.Vector4(0, 0, soil, 0) }
  const fill = MAT.clone()
  fill.onBeforeCompile = sh => { sh.uniforms.uBend = uBend; sh.vertexShader = 'uniform vec4 uBend; attribute vec3 hinge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + BEND) }
  fill.customProgramCacheKey = () => 'cottage-leaves'
  const ink = OUTLINE.clone(); ink.uniforms.uBend = uBend
  ink.vertexShader = 'uniform vec4 uBend; attribute vec3 hinge;\n' + ink.vertexShader.replace('// @season-scale', BEND)
  return { uBend: uBend.value, fill, ink, dispose() { fill.dispose(); ink.dispose() } }
}
export const THIRSTY = 0.36
/** happy 0..1 and seconds since the water reached the soil -> uBend x, y, w */
export function setBend(u, happy, age) {
  const live = age > 0 && age < 3.2
  u.x = THIRSTY * (1 - happy) - (live ? 0.1 * Math.sin(Math.min(1, age / 1.5) * Math.PI) : 0) // they reach up a little past where they settle
  u.y = live ? 0.13 * Math.min(1, age * 5) * Math.exp(-age * 1.5) : 0
  u.w = live ? age * 9 : 0
}
