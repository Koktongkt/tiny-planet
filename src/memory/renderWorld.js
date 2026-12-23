import { HalfFloatType, NoToneMapping, Vector2, WebGLRenderTarget } from 'three'
import {
  BlendFunction, BloomEffect, BrightnessContrastEffect, EffectPass,
  HueSaturationEffect, NoiseEffect, RenderPass, VignetteEffect,
} from 'postprocessing'

// All five effects are colour-only and combine into one EffectPass. Keep the
// depth attachment for the scene, skip the unused depth resolve and composite
// directly to the screen. A future depth-reading or convolution effect needs
// a different pipeline. The light continues to own its single shadow map.
/** The bloom blur averages every pixel into every other, so one NaN or infinite pixel would blank the whole screen.
 *  Drop such pixels where they enter the bloom. (The comparison is false for NaN; isnan() may be optimised away.) */
export function guardBloom(bloom) {
  const material = bloom.luminancePass.fullscreenMaterial, read = 'vec4 texel=texture2D(inputBuffer,vUv);'
  if (!material.fragmentShader.includes(read)) throw new Error('bloom guard: the luminance shader has changed')
  material.fragmentShader = material.fragmentShader.replace(read, read + 'if(!(dot(abs(texel),vec4(1.))<6e4))texel=vec4(0.);')
  return bloom
}

function createGrade(camera, bloomOn, noiseOn) {
  const bloom = bloomOn && new BloomEffect({
    blendFunction: BlendFunction.ADD, intensity: .9,
    luminanceThreshold: .93, luminanceSmoothing: .2, mipmapBlur: true,
  })
  if (bloom) guardBloom(bloom)
  const noise = noiseOn && new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT })
  if (noise) noise.blendMode.opacity.value = .12
  const hue = new HueSaturationEffect({ saturation: 0 })
  const contrast = new BrightnessContrastEffect({ brightness: 0, contrast: 0 })
  const vignette = new VignetteEffect({ offset: .3, darkness: .55 })
  const effects = [bloom, noise, hue, contrast, vignette].filter(Boolean)
  const pass = new EffectPass(camera, ...effects)
  pass.renderToScreen = true
  return { pass, bloom, noise, hue, contrast, vignette }
}

// Preserve the world composer's render order and shader warm-up target. The
// two touch variants are built on first use and owned by this renderer alone.
// The full stack needs just one variant, including during changes of daylight.
export function createWorldPost(gl, scene, camera, fx) {
  const size = gl.getDrawingBufferSize(new Vector2())
  const alpha = gl.getContext().getContextAttributes().alpha
  const inputBuffer = new WebGLRenderTarget(size.x, size.y, {
    type: HalfFloatType, samples: Math.min(fx.multisampling, gl.capabilities.maxSamples),
    depthBuffer: true, resolveDepthBuffer: false,
  })
  inputBuffer.texture.name = 'World.Colour'
  const world = new RenderPass(scene, camera)
  const variants = new Map()
  function variant(bloomOn) {
    let grade = variants.get(bloomOn)
    if (!grade) {
      grade = createGrade(camera, bloomOn, fx.noise)
      grade.pass.setSize(inputBuffer.width, inputBuffer.height)
      grade.pass.initialize(gl, alpha, HalfFloatType)
      variants.set(bloomOn, grade)
    } else {
      grade.pass.setSize(inputBuffer.width, inputBuffer.height)
    }
    return grade
  }

  world.setSize(size.x, size.y)
  world.initialize(gl, alpha, HalfFloatType)
  let current = variant(fx.bloom), disposed = false
  const toneMapping = gl.toneMapping, autoClear = gl.autoClear
  gl.toneMapping = NoToneMapping
  gl.autoClear = false

  function grade(indoors, market, night) {
    const bloomOn = fx.noise || night
    if (bloomOn !== !!current.bloom) {
      // setSize frees the old backing stores. Preserve the shader objects
      // without retaining the luminance and blur pyramid throughout the day.
      if (current.bloom) current.pass.setSize(1, 1)
      current = variant(bloomOn)
    }
    current.hue.saturation = .1 * indoors
    current.contrast.contrast = .07 * indoors
    current.contrast.brightness = -.02 * indoors
    if (current.noise) current.noise.blendMode.opacity.value = .12 * (1 - indoors) * (1 - market)
    if (current.bloom) current.bloom.intensity = .9 * (night ? 1 : 1 - market)
    current.vignette.darkness = .55 - .2 * indoors
  }

  // Match the original compositor's sizing on layout changes. Following
  // every adaptive canvas DPR change also resizes the scene texture and
  // loses the existing supersampling on fine outlines.
  function resize() {
    gl.getDrawingBufferSize(size)
    if (size.x !== inputBuffer.width || size.y !== inputBuffer.height) {
      inputBuffer.setSize(size.x, size.y)
      world.setSize(size.x, size.y)
      current.pass.setSize(size.x, size.y)
    }
  }

  function render(dt, clear = true) {
    const previous = gl.autoClear
    gl.autoClear = clear
    try {
      world.render(gl, inputBuffer, null, dt, false)
      current.pass.render(gl, inputBuffer, null, dt, false)
    } finally {
      gl.autoClear = previous
      // A failed draw must not redirect the next frame into a bloom target.
      if (gl.getRenderTarget()) gl.setRenderTarget(null)
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    for (const grade of variants.values()) grade.pass.dispose()
    variants.clear()
    world.dispose()
    inputBuffer.dispose()
    gl.toneMapping = toneMapping
    gl.autoClear = autoClear
  }
  return { inputBuffer, resize, render, grade, dispose }
}
