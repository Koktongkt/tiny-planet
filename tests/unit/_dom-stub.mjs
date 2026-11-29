// Minimal `document` for node tests that import src/props/* (its canvas textures are drawn at import time).
if (typeof globalThis.document === 'undefined') {
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true } })
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }), documentElement: { classList: { contains: () => false } } }
}
