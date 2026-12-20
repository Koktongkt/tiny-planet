import { memory } from '../../memory/index.js'
import { configureInk } from './outlineStudy.js'
// One surface treatment for the studio cast. Inputs are linear colour and object-space units.
// Keep the approved eye opening, lash path, iris size, expression and feature coordinates.
export function finishEyes(off = {}, amount) {
  const mix = (x, y) => x + amount * (y - x)
  return {
    ...off,
    glint: mix(off.glint ?? 1, 0.68),
    hl2: 0,
    linerScale: mix(off.linerScale ?? 1, 0.88),
    blushColor: '#f58c7b',
    surface: amount,
  }
}

const lighting = `
  float finish = SURFACE;
  #ifdef BODY
    // Wrap the terminator without erasing the jaw or contact shadows.
    lit = mix(lit, smoothstep(-.32,.19,ndl), finish*(.42+.45*sk));
    occ *= 1. - finish*(.16+.16*sk);
    shade = mix(shade, base * vec3(.94,.69,.62), sk*.46*finish);
  #else
    lit = mix(lit, smoothstep(-.25,.2,ndl), .56*finish);
  #endif
  // Use the cloth dye to tint shadow, especially on dark navy pleats.
  shade = mix(shade, base*tint + vec3(.008,.003,.008), finish*(1.-sk)*.7);
`

const sheen = `
  c -= uRim*rim*.15*finish;
  #ifdef HEAD_PARTS
    // Caps, ears and scarves share the hair batch. Isolate the dark locks
    // within these six head palettes so hats and skin stay matte.
    float lockMask = 1. - smoothstep(.085,.18,max(base.r,max(base.g,base.b)));
    float fibre = n3(vO*vec3(530.,64.,530.));
    float band = 1. - smoothstep(.002,.015,abs(vO.y-.032 + .20*vO.x*vO.x/.07 + (fibre-.5)*.007));
    c += finish*lockMask*uLight*max(dot(N,V),0.)*(.28+.72*lit)
       * (vec3(.037,.023,.014)*band + base*(fibre-.34)*.32);
  #elif defined(HELD_ITEM)
    float reflection = pow(max(0.,dot(N,normalize(L+V))),18.);
    c += finish*uLight*reflection*(base*.07+vec3(.028,.019,.009));
  #else
    // Keep broad cloth folds and existing seams. Soften the rim on skin.
    c *= 1. + finish*(1.-sk)*.038*(smoothstep(-.25,.8,up)-.5);
  #endif
`

export function applySurface(root, amount, scale, inkControls) {
  if (!amount) return () => {}
  const originals = new Map(), copies = new Map(), privateInk = []
  const owner = Symbol('character finish')
  function visit(node, role) {
    role = node.userData.surfaceRole || role
    const source = node.material
    // World props can also declare uT and uCol, with their own camera compensation.
    const ink = source?.uniforms?.uT && source.uniforms.uCol && (!inkControls || source.vertexShader.includes('mv.xyz += n*uT'))
    if (ink || (source?.uniforms?.uShadeTint && source.uniforms.uColor)) {
      const kind = node.isSkinnedMesh ? 'body' : role
      const key = source.uuid + kind
      if (!copies.has(key)) {
        if (ink) {
          const mat = source.clone()
          if (inkControls) configureInk(mat, kind, inkControls)
          const width = { body: 0.00265, hair: 0.00188, cloth: 0.00178, prop: 0.00146 }[kind]
          mat.uniforms.uT.value += amount * (width / scale - mat.uniforms.uT.value)
          mat.uniforms.uCol.value.lerp(mat.uniforms.uCol.value.clone().set('#452c26'), amount)
          privateInk.push(mat)
          copies.set(key, mat)
        } else {
          // Only the same source, role and finish can reuse a cel variant.
          // Per-character adaptive ink and pose uniforms stay private.
          const finish = amount.toFixed(2)
          copies.set(key, memory.resources.acquire(owner, 'surface:' + key + ':' + finish, () => {
            const mat = source.clone()
            mat.uniforms = source.uniforms
            mat.defines = { ...source.defines, SURFACE: finish }
            if (kind === 'hair') mat.defines.HEAD_PARTS = 1
            if (kind === 'prop') mat.defines.HELD_ITEM = 1
            mat.fragmentShader = source.fragmentShader
              .replace('// chibi-lighting', lighting)
              .replace('// chibi-sheen', sheen)
            return mat
          }))
        }
      }
      originals.set(node, source)
      node.material = copies.get(key)
    }
    for (const child of node.children) visit(child, role)
  }
  visit(root, 'cloth')
  return () => {
    originals.forEach((mat, mesh) => {
      mesh.material = mat
    })
    privateInk.forEach(mat => mat.dispose())
    memory.resources.releaseOwner(owner)
  }
}
