import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ShaderLib, MeshToonMaterial, UniformsUtils } from 'three'
import { camFade, setCamFade, injectCamFade, withCamFade, FADE } from '../../src/world/cameraFade.js'
import { treeMaterial, treeOutline } from '../../src/art/trees/kit.js'

const shader = (lib) => ({ uniforms: UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader })

test('tree bodies dither near the camera line and keep their wind', () => {
  const sh = shader(ShaderLib.toon)
  treeMaterial('treeCamphor').onBeforeCompile(sh)
  const v = sh.vertexShader; assert.ok(v.indexOf('vFadeW = (modelMatrix') > v.indexOf('transformed.x +=') && v.indexOf('vFadeW = (modelMatrix') < v.indexOf('#include <project_vertex>'), 'after the wind, before projection')
  assert.ok(sh.vertexShader.includes('leafMask'), 'crown wind still applied')
  assert.ok(sh.fragmentShader.indexOf('discard') > sh.fragmentShader.indexOf('#include <clipping_planes_fragment>'))
  assert.equal(sh.uniforms.uFadeF, camFade.uFadeF, 'one shared focus uniform')
})

test('tree ink hulls fade with their body', () => {
  const m = treeOutline('treeCamphor'), sh = { uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader }
  m.onBeforeCompile(sh)
  const v = sh.vertexShader; assert.ok(v.indexOf('vFadeW = (modelMatrix') > v.indexOf('transformed.x +=') && v.indexOf('vFadeW = (modelMatrix') < v.indexOf('gl_Position ='))
  assert.ok(sh.fragmentShader.includes('discard'))
  assert.equal(sh.uniforms.uFadeK, camFade.uFadeK)
})

test('a faded copy keeps the source hooks and leaves the shared material alone', () => {
  const src = new MeshToonMaterial(); let ran = 0
  src.onBeforeCompile = () => { ran++ }
  const m = withCamFade(src), sh = shader(ShaderLib.toon)
  assert.notEqual(m, src); assert.equal(withCamFade(src), m, 'cached per source')
  m.onBeforeCompile(sh)
  assert.equal(ran, 1); assert.ok(sh.fragmentShader.includes('discard'))
  assert.ok(m.customProgramCacheKey().endsWith('|camfade'))
  const plain = shader(ShaderLib.toon); src.onBeforeCompile(plain); assert.ok(!plain.fragmentShader.includes('discard'))
})

test('the fade follows her and switches off away from the follow view', () => {
  setCamFade({ x: 1, y: 2, z: 3 }, true)
  assert.deepEqual(camFade.uFadeF.value, [1, 2, 3]); assert.equal(camFade.uFadeK.value, 1)
  setCamFade({ x: 0, y: 0, z: 0 }, false); assert.equal(camFade.uFadeK.value, 0)
  assert.ok(FADE.core < FADE.edge && FADE.lens > 0)
  const sh = { uniforms: {}, vertexShader: 'void main(){ vec3 transformed = position; gl_Position = vec4(transformed, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' }
  injectCamFade(sh)
  assert.ok(sh.vertexShader.indexOf('vFadeW') < sh.vertexShader.indexOf('gl_Position'))
})
