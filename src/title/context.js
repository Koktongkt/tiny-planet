// The first getContext call fixes the canvas attributes. Use the same settings
// for the worker's early request and the local React Three Fiber renderer.
// An installed app can suspend or re-composite the iframe while the garden
// floats between draws. Retain only the title's current frame in that mode.
export const gardenContext = standalone => ({
  alpha: true, antialias: true, powerPreference: 'high-performance',
  depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: standalone
})
