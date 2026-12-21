import { Vector2, Vector3 } from 'three'
import { approvedInk, configureInk, lineSteps } from '../art/chibi/outlineStudy.js'

import { hulls } from './profiles.js'

// The same rigid, view-space hull is used by the home kit and wildlife.
// Only the vertex stage is replaced so private fragment fades survive.
export const animalVertex = `uniform float uT; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal);
  float sil = .5 + .85*length(n.xy); mv.xyz += n*uT*sil*(0.6 + 0.4*clamp(-mv.z*.35,0.,2.)); gl_Position = projectionMatrix*mv; }`

const viewport = new Vector2()
function syncHeight(renderer) {
  this.uniforms.uInkStudy.value.z = renderer.getSize(viewport).y
}

function profile(species) {
  if (!Object.hasOwn(hulls, species)) throw new Error('Missing animal outline for ' + species)
  return hulls[species]
}

export function animalOutline(species, make, role = 'body') {
  const { width, colour } = profile(species)
  return styleAnimalHull(make(width, colour), species, role)
}

// Also call after cloning a lake material. Three drops the render callback.
export function styleAnimalHull(material, species, role = 'body') {
  const { width, colour } = profile(species)
  material.uniforms.uT.value = width
  material.uniforms.uCol.value.set(colour)
  if (species === 'dragonfly') return material
  material.vertexShader = animalVertex
  const { strength, adaptive } = approvedInk
  configureInk(material, role, { value: new Vector3(lineSteps[strength], Number(adaptive), 640) })
  material.onBeforeRender = syncHeight
  return material
}

export function petOutline(make, role = 'body') {
  return animalOutline('pet', make, role)
}
