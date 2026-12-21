import { Vector2, Vector3 } from 'three'
import { approvedInk, configureInk, lineSteps } from '../art/chibi/outlineStudy.js'

import { hulls } from './profiles.js'

export function animalOutline(species, make) {
  const { width, colour } = hulls[species] || {}
  if (typeof width !== 'number') throw new Error('Missing animal outline for ' + species)
  return make(width, colour)
}

// The lake rigs already own clones with independent fade and expression state.
export function styleAnimalHull(material, species) {
  return animalOutline(species, (width, colour) => {
    material.uniforms.uT.value = width
    material.uniforms.uCol.value.set(colour)
    return material
  })
}

const viewport = new Vector2()
function syncHeight(renderer) {
  this.uniforms.uInkStudy.value.z = renderer.getSize(viewport).y
}

// Call once when constructing a shared hull. Material.clone drops callbacks.
export function petOutline(make, role = 'body') {
  const material = animalOutline('pet', make)
  const { strength, adaptive } = approvedInk
  configureInk(material, role, { value: new Vector3(lineSteps[strength], Number(adaptive), 640) })
  material.onBeforeRender = syncHeight
  return material
}
