import { hulls } from '../../src/animals/profiles.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Color, ShaderMaterial } from 'three'
import { animalOutline, petOutline, styleAnimalHull } from '../../src/animals/ink.js'

function make(width, colour) {
  return new ShaderMaterial({
    uniforms: { uT: { value: width }, uCol: { value: new Color(colour) } },
    vertexShader: 'mv.xyz += n*uT*sil;',
  })
}

test('pets share adaptive human ink but keep separate head and body weights', () => {
  for (const [role, gain, pixels] of [['body', 1, '0.92'], ['head', .8, '0.74']]) {
    const material = petOutline(make, role)
    const u = material.uniforms
    material.onBeforeRender({ getSize: v => v.set(390, 844) })
    assert.deepEqual(u.uInkStudy.value.toArray(), [.25, 1, 844])
    assert.equal(u.uInkGain.value, gain)
    assert.ok(material.vertexShader.includes('target = mix(' + pixels))
    assert.ok(material.vertexShader.includes('min(2.35, floorScale)'))
    assert.equal(u.uCol.value.getHexString(), '4a3a35')
    assert.ok(material.vertexShader.includes('weight*sil*'))
  }
})

test('animal styles preserve private fades and scale down for small wildlife', () => {
  for (const [kind, { width, colour }] of Object.entries(hulls)) {
    const material = animalOutline(kind, make)
    assert.equal(material.uniforms.uCol.value.getHexString(), colour.slice(1))
    assert.equal(material.uniforms.uT.value, width)
    if (kind === 'dragonfly') assert.equal(material.uniforms.uInkStudy, undefined)
    else {
      for (const height of [844, 390]) {
        material.onBeforeRender({getSize: v => v.set(640, height)})
        assert.deepEqual(material.uniforms.uInkStudy.value.toArray(), [.25,1,height])
      }
    }
  }
  const duck = animalOutline('duck', make)
  const chick = duck.clone()
  chick.uniforms.fade = { value: .4 }
  assert.equal(styleAnimalHull(chick, 'duckling', 'head'), chick)
  chick.onBeforeRender({getSize: v => v.set(360, 720)})
  assert.equal(chick.uniforms.uInkStudy.value.z, 720)
  assert.equal(chick.uniforms.uInkGain.value, .8)
  assert.equal(duck.uniforms.uInkGain.value, 1)
  assert.equal(chick.vertexShader.match(/uniform vec3 uInkStudy/g).length, 1)
  assert.equal(chick.uniforms.fade.value, .4)
  assert.ok(chick.uniforms.uT.value < duck.uniforms.uT.value)
  assert.ok(hulls.songbird.width < hulls.smallMammal.width)
  assert.throws(() => animalOutline('unknown', make), /Missing animal outline/)
})
