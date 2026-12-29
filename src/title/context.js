// The first getContext call fixes the canvas attributes. Use the same settings
// for the worker's early request and the local React Three Fiber renderer.
export const gardenContext = {
  alpha: true, antialias: true, powerPreference: 'high-performance',
  depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false
}
