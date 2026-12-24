import test from 'node:test'
import assert from 'node:assert/strict'
import { ACESFilmicToneMapping, HalfFloatType, NoToneMapping, PerspectiveCamera, Scene } from 'three'
import {
  BlendFunction, BloomEffect, BrightnessContrastEffect, EffectComposer, EffectPass,
  HueSaturationEffect, NoiseEffect, RenderPass, VignetteEffect,
} from 'postprocessing'
import { fxPasses } from '../../src/fx.js'
import { createWorldPost, guardBloom } from '../../src/memory/renderWorld.js'

// Observe actual postprocessing passes up to the WebGL calls. Shader source,
// inputs, draw order, target sizes and clear state must match the old wrapper.
function harness() {
  const context = {
    getContextAttributes: () => ({ alpha: true }), MAX_SAMPLES: 4,
    getParameter: key => key === 4 ? 4 : null, createRenderbuffer: () => ({}),
    bindRenderbuffer() {}, renderbufferStorageMultisample() {}, deleteRenderbuffer() {},
  }
  const records = [], targets = new Set(), materials = new Set()
  let target = null
  const gl = {
    width: 487, height: 1055, autoClear: true, toneMapping: ACESFilmicToneMapping,
    capabilities: { maxSamples: 4 }, shadowMap: { autoUpdate: true },
    getContext: () => context, getClearAlpha: () => 0, clear() {},
    getDrawingBufferSize(v) { return v.set(this.width, this.height) },
    getSize(v) { return this.getDrawingBufferSize(v) },
    setRenderTarget(t) { target = t },
    getRenderTarget: () => target,
    render(s) {
      const m = s.children[0]?.material
      if (target) targets.add(target)
      if (m) materials.add(m)
      const inputs = Object.entries(m?.uniforms || {}).map(([key, { value }]) => [
        key, value?.isTexture ? [value.image.width, value.image.height, value.type] : value,
      ])
      records.push([gl.autoClear, target && [target.width, target.height, target.samples, target.texture.type],
        m?.fragmentShader, m?.vertexShader, { ...m?.defines }, inputs])
    },
  }
  return { gl, records, targets, materials }
}

function previous(gl, scene, camera, fx) {
  const composer = new EffectComposer(gl, { multisampling: fx.multisampling, frameBufferType: HalfFloatType })
  composer.addPass(new RenderPass(scene, camera))
  const effects = []
  if (fx.bloom) effects.push(guardBloom(new BloomEffect({ blendFunction: BlendFunction.ADD,
    intensity: .9, luminanceThreshold: .93, luminanceSmoothing: .2, mipmapBlur: true })))
  if (fx.noise) {
    const noise = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT })
    noise.blendMode.opacity.value = .12
    effects.push(noise)
  }
  effects.push(new HueSaturationEffect({ saturation: 0 }),
    new BrightnessContrastEffect({ brightness: 0, contrast: 0 }),
    new VignetteEffect({ offset: .3, darkness: .55 }))
  composer.addPass(new EffectPass(camera, ...effects))
  gl.autoClear = true
  composer.render(1 / 60)
  composer.dispose()
}

test('day, night, full touch and desktop keep the same shader inputs, passes and sample counts', () => {
  for (const options of [{ touch: true }, { touch: true, night: true }, { touch: true, fx: 'full' }, { touch: false }]) {
    const fx = fxPasses(options), scene = new Scene(), camera = new PerspectiveCamera()
    const old = harness(), next = harness()
    previous(old.gl, scene, camera, fx)
    const post = createWorldPost(next.gl, scene, camera, fx)
    post.render(1 / 60)
    assert.deepEqual(next.records, old.records)
    assert.equal(post.inputBuffer.samples, fx.multisampling)
    assert.ok(post.inputBuffer.depthBuffer)
    assert.equal(post.inputBuffer.resolveDepthBuffer, false)
    assert.equal(next.gl.getRenderTarget(), null)
    assert.equal(next.gl.toneMapping, NoToneMapping)
    post.dispose()
  }
})

test('touch reuses shaders over dawn, dusk and rotation while releasing the inactive bloom buffers', () => {
  const { gl, targets, materials, records } = harness()
  const post = createWorldPost(gl, new Scene(), new PerspectiveCamera(), fxPasses({ touch: true }))
  post.render(0, false)
  assert.ok(records.every(([autoClear]) => !autoClear))
  assert.equal(targets.size, 1)
  let size
  for (let i = 0; i < 12; i++) {
    post.grade(.5, 0, true)
    post.render(.1)
    size ??= materials.size
    assert.equal(materials.size, size)
    assert.equal(targets.size, 17) // world + luminance + 8 downsample + 7 upsample
    assert.equal([...targets].at(-1).width, Math.round(gl.width / 2))
    post.grade(0, 0, false)
    post.render(.1)
    for (const t of targets) if (t !== post.inputBuffer) assert.equal(t.width * t.height, 1)
    ;[gl.width, gl.height] = [gl.height, gl.width]
    post.resize()
    post.render(.1)
    assert.equal(post.inputBuffer.width, gl.width)
    assert.equal(post.inputBuffer.height, gl.height)
  }
  let releases = 0
  post.inputBuffer.addEventListener('dispose', () => releases++)
  post.dispose()
  post.dispose()
  assert.equal(releases, 1)
  assert.equal(gl.toneMapping, ACESFilmicToneMapping)
  assert.equal(gl.autoClear, true)
})

test('adaptive canvas resolution keeps the previous scene sampling until a layout resize', () => {
  const { gl } = harness()
  const post = createWorldPost(gl, new Scene(), new PerspectiveCamera(), fxPasses({ touch: true }))
  const initial = [gl.width, gl.height]
  gl.width = 390
  gl.height = 844
  post.grade(0, 0, true)
  post.render(.1)
  assert.deepEqual([post.inputBuffer.width, post.inputBuffer.height], initial)
  post.resize()
  assert.deepEqual([post.inputBuffer.width, post.inputBuffer.height], [390, 844])
  post.dispose()
})

test('room and market grading preserve the full-stack effect values without rebuilding the shaders', () => {
  const { gl, materials, records } = harness()
  const post = createWorldPost(gl, new Scene(), new PerspectiveCamera(), fxPasses({ touch: false }))
  let size
  for (const [home, market, night] of [[0, 0, false], [1, 0, true], [.25, .75, false], [0, 1, true]]) {
    post.grade(home, market, night)
    post.render(.1)
    size ??= materials.size
    assert.equal(materials.size, size)
    const u = Object.fromEntries(records.at(-1).at(-1))
    assert.equal(u.e0Intensity, .9 * (night ? 1 : 1 - market))
    assert.equal(u.e1BlendOpacity, .12 * (1 - home) * (1 - market))
    assert.equal(u.e2Saturation, .1 * home)
    assert.equal(u.e3Contrast, .07 * home)
    assert.equal(u.e3Brightness, -.02 * home)
    assert.equal(u.e4Darkness, .55 - .2 * home)
  }
  post.dispose()
})

test('a lost frame leaves the canvas bound for the next draw', () => {
  const { gl } = harness()
  const post = createWorldPost(gl, new Scene(), new PerspectiveCamera(), fxPasses({ touch: false }))
  gl.render = () => { throw Error('interrupted') }
  assert.throws(() => post.render(.1), /interrupted/)
  assert.equal(gl.getRenderTarget(), null)
  assert.equal(gl.autoClear, false)
  post.dispose()
})
