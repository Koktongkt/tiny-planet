import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { EffectPass, HueSaturationEffect, BloomEffect } from 'postprocessing'
import { retireComposition } from '../../src/fx.js'
import { ownHarbourModels } from '../../src/world/harbourResources.js'
import { harbourFlock } from '../../src/world/harbourGulls.js'
import { harbourMoments } from '../../src/world/harbourMoments.js'
import { fishingBoat } from '../../src/world/fishingFleet.js'
import { coastalTint } from '../../src/world/coastLight.js'
import { harbourCloth } from '../../src/world/harbourCloth.js'
import { makeProp, MAT, OUTLINE, SHADOW } from '../../src/props/kit.js'

function observe(resource) {
  let n = 0
  resource.addEventListener('dispose', () => n++)
  return () => n
}

test('dawn/dusk swaps retire only the detached wrapper, never grade effects or bloom targets', async () => {
  const camera = new PerspectiveCamera(), grade = new HueSaturationEffect(), bloom = new BloomEffect()
  const targetReleased = observe(bloom.renderTarget)
  const composer = { passes: [new EffectPass(camera, grade)] }
  const gradeDispose = grade.dispose
  let disposed = 0
  grade.dispose = () => disposed++
  for (let i = 0; i < 6; i++) {
    const old = composer.passes[0]
    const shaderReleased = observe(old.fullscreenMaterial)
    const cleanup = retireComposition(composer)
    assert.ok(grade.hasEventListener('change', old.listener))
    if (i % 2 === 0) cleanup()
    const active = i % 2 ? new EffectPass(camera, grade) : new EffectPass(camera, bloom, grade)
    composer.passes = [active]
    if (i % 2) cleanup()
    await Promise.resolve()
    assert.equal(shaderReleased(), 1)
    assert.equal(grade.hasEventListener('change', old.listener), false)
    assert.equal(bloom.hasEventListener('change', old.listener), false)
    assert.ok(grade.hasEventListener('change', active.listener))
    assert.equal(disposed, 0)
    assert.equal(targetReleased(), 0)
  }
  const active = composer.passes[0]
  retireComposition(composer)()
  await Promise.resolve()
  assert.ok(grade.hasEventListener('change', active.listener))
  grade.dispose = gradeDispose
  active.dispose()
  bloom.dispose()
})

test('harbour cleanup returns only mount-owned resources and keeps the reusable templates', () => {
  const moments = harbourMoments(), flock = harbourFlock(), hull = fishingBoat(true)
  coastalTint(hull)
  const cached = makeProp('market-day-catch', { quayside: true })
  const original = cached.children.map(m => m.geometry)
  const cloth = []
  harbourCloth(cached, 'fish', [], cloth)
  assert.ok(cloth.length > 0)
  const released = [...moments.particles, ...flock.rippleMaterials, hull.children[0].material, ...cloth].map(observe)
  const kept = [MAT, OUTLINE, SHADOW, ...original].map(observe)
  flock.root.traverse(node => { if (node.isMesh) kept.push(observe(node.geometry)) })
  const hullReleased = observe(hull.children[0].geometry)
  const cleanup = ownHarbourModels([hull, moments.root], [
    ...cloth, ...moments.particles, ...flock.rippleMaterials, hull.children[0].material
  ])
  // Simulate orbit mode temporarily replacing the hull geometry.
  hull.children[0].geometry = original[0]
  cleanup()
  cleanup()
  assert.equal(hullReleased(), 1)
  assert.ok(released.every(count => count() === 1))
  assert.ok(kept.every(count => count() === 0))
})
