// Shared chibi hair helpers (one cel mesh + one ink hull, aW springs). Lazy.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { visualGeometry } from '../../memory/visual.js'
import { CEL_U, mkOutline } from '../../GhibliPerson.jsx'

export const HOFF = `attribute vec2 aW; uniform vec3 uOff[4];
  vec3 hoff(){ vec3 o = aW.x < .5 ? uOff[0] : aW.x < 1.5 ? uOff[1] : aW.x < 2.5 ? uOff[2] : uOff[3]; return o*aW.y; }
`

export function tagAW(g, f) {
  const p = g.attributes.position, a = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { const r = f(p.getX(i), p.getY(i), p.getZ(i)); a[i * 2] = r[0]; a[i * 2 + 1] = r[1] }
  g.setAttribute('aW', new THREE.BufferAttribute(a, 2)); return g
}

export function part(geo, [x, y, z], [sx, sy, sz], [rx, ry, rz] = [0, 0, 0], skin = 0) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', geo.attributes.position.clone()); g.setIndex(geo.index.clone())
  g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); g.computeVertexNormals()
  g.setAttribute('aSkin', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(skin), 1)); return g
}

export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function mergeHair(parts) {
  const g = mergeGeometries(parts); g.computeBoundingSphere(); return visualGeometry(g)
}

export function makeHairInk(uOff) {
  const m = mkOutline(false); m.uniforms.uOff = { value: uOff }
  m.vertexShader = HOFF + m.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += hoff();')
  return m
}

/** aSkin: 0 hair, 1 skin, 0.5..0.9 darker skin, 2 darker skin for a deep hollow (Fuku's ears).
 *  shade: optional hair shadow tint (default warm brown, for dark hair; white hair wants a light cool grey) */
export function makeHairMat(skin, hair, band, uOff, shade = [0.68, 0.55, 0.5], sculptedHighlights = false, dashes = 0) { // dashes (opt-in, Natsu): break the highlight band into this many short soft dashes round the head
  return new THREE.ShaderMaterial({
    uniforms: { uOff: { value: uOff }, uSun: CEL_U.uSun, uLight: CEL_U.uLight, uAmb: CEL_U.uAmb, uRim: CEL_U.uRim,
      uHair: { value: new THREE.Color(hair) }, uBand: { value: new THREE.Color(band) }, uSkin: { value: new THREE.Color(skin) }, uHShade: { value: new THREE.Vector3(...shade) } },
    vertexShader: HOFF + `attribute float aSkin; varying vec3 vN, vV, vO; varying float vSkin;
      void main(){ vO = position; vSkin = aSkin; vec4 mv = modelViewMatrix*vec4(position + hoff(),1.); vN = normalize(normalMatrix*normal); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uSun, uLight, uAmb, uRim, uHair, uBand, uSkin, uHShade; varying vec3 vN, vV, vO; varying float vSkin;
      void main(){ vec3 N = normalize(vN), V = normalize(vV), L = normalize((viewMatrix*vec4(uSun,0.)).xyz);
        float ndl = dot(N, L), lit = smoothstep(-.04, .12, ndl), sk = step(.5, vSkin);
        vec3 base = mix(uHair, uSkin, sk) * (1. - .2*step(1.5, vSkin)), shade = base*mix(uHShade, vec3(.86,.68,.66), sk);
        vec3 c = mix(shade, base, lit)*uLight + base*uAmb;
        vec3 d = normalize(vO - vec3(0., .004, -.004)); float az = atan(d.x, d.z);
        float band = ${sculptedHighlights ? 'clamp(-vSkin, 0., 1.)' : '1. - smoothstep(.02, .11, abs(d.y - .6 - .02*sin(az*7.) - .012*cos(az*13.)))'};
        ${dashes ? `band *= smoothstep(-.15, .45, sin(az*${dashes.toFixed(1)} + 1.3*sin(az*3.)));` : ''}
        c = mix(c, uBand*uLight*(.75 + .25*lit), band*(1. - sk)*(.3 + .32*lit)*smoothstep(-.2, .5, dot(N, V)));
        c *= 1. - (1. - sk)*.3*smoothstep(.1, .38, vSkin);
        c *= 1. - sk*.24*(1. - step(.9, vSkin)); // aSkin 0.5..0.9: a darker skin tone (the inside of an ear); 1 = plain skin
        c *= mix(vec3(1.), mix(vec3(1.03, .88, .82), vec3(.98, .74, .66), clamp((vSkin - .92)/.05, 0., 1.)), sk*step(.92, vSkin)*(1. - step(.98, vSkin))); // aSkin 0.92..0.97: rosier skin, from a light flush (a knob nose) to the inside of an ear
        c = mix(c, vec3(.17,.1,.08), (1. - sk)*smoothstep(.455, .488, vSkin));
        float fr = 1. - max(dot(N, V), 0.); c += uRim*smoothstep(.62, .92, fr)*(.2 + .5*lit)*.22;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })
}

// ---------- the sculpted hair helmet (her locked builder, shared). One shell: a fringe built from locks, temple frames
// and side locks, the bob hanging straight below the equator and curling out at the sides/back (flare). The fringe tips
// tuck onto the forehead (headSDF). She passes her locked values (ChibiHer.jsx); Hana passes her own (ChibiHana.jsx).
// Returns a geometry with aSkin (lock grooves + the ink line along the fringe tips).
//   locks [[a0, a1, tipY, rise, bulge, slope]], baseY(t) edge where no lock reaches, RH / HC shell ellipsoid, tuck,
//   fl / flBack: the curled lobe at the sides / back.
//   Optional (defaults = hers): front 0.026 (extra thickness over the forehead), lip 0.0033 (radius of the rolled tip edge,
//   which also sets the width of its ink line), tipPow (null = round scallop tips; a number gives pointed tips, y ~ |u|^tipPow),
//   tipBand (0 = off; n: across the front and sides the shell's rows stay level down to height `level` and only the last n
//   rows reach on down to each column's own edge, so tips and side locks do not shear the whole shell into creases), grooves (false: no painted grooves between locks),
//   hug [th0, th1, gap, az0, az1] (null = off): the fringe lies on the forehead instead of standing off it. From polar angle
//   th0 down to th1 (the same for every column, so neighbouring locks never fold into flaps) the shell eases onto the head
//   surface plus gap, over azimuths |a| < az0 (fully inside az1). No ledge where the tips tuck in, so no second layer.
//   hang (0.42 = her bob: below the equator the hair hangs straight down; 1 = it follows the shell round under the
//   skull to the nape), pole (1.05 = the crown vertex stands a little proud; 1 = level with the shell).
export function helmetGeo({ headSDF, locks: LOCKS, baseY, RH, HC, tuck: TUCK, fl: FL, flBack: FL_BACK, NT = 18, NL = 5, front: FRONT = 0.026, lip = 0.0033, tipPow = null, tipBand = 0, level = 0.018, grooves = true, grooveAll = false, hug = null, hang = 0.42, pole = 1.05 }) { // grooveAll (opt-in, Natsu): lock grooves behind the ears too (the back hem's clumps)
  const ss = sm
  function edge(a) {
    let y = baseY(Math.abs(a), a), bulge = 0, groove = 1
    for (const [a0, a1, tip, rise, bu, sl = 0] of LOCKS) { if (a < a0 || a > a1) continue
      const u = (a - a0) / (a1 - a0) * 2 - 1, c = Math.sqrt(Math.max(0, 1 - u * u)), ly = tip + rise * (tipPow == null ? 1 - c : Math.abs(u) ** tipPow) + sl * u
      bulge = Math.max(bulge, bu * Math.sqrt(c)) // pass 4: the fullest lock at this azimuth, so the shell has no ridge where locks hand over
      if (ly < y) { y = ly; groove = ss(0.62, 0.98, Math.abs(u)) } }
    return [y, bulge, groove]
  }
  // azimuth samples: dense across the face (crisp lock tips and the steep side-lock edges), sparse behind
  const AZ = (() => { const out = []; let a = -Math.PI; while (a < Math.PI - 1e-6) { out.push(a); a += Math.abs(a) < 1.45 ? 0.038 : 0.095 } return out })() // pass 11: denser behind (the flared bob's silhouette)
  function flare(t, th, thE) { // a round bulge (circular profile) over the lower band, so the lobe curls instead of making a wing
    const w = ss(1.4, 1.75, t) * (FL + (FL_BACK - FL) * ss(1.9, 2.9, t)), a = 1.62, c = a + 0.52 * (thE - a), h = 0.6 * (thE - a), u = (th - c) / h
    return th <= a ? 0 : w * Math.sqrt(Math.max(0, 1 - u * u))
  }

  const pos = [], idx = [], gro = [], rho = lip, cols = [], NA = AZ.length
  for (let i = 0; i < NA; i++) { const a = AZ[i], t = Math.abs(a), sa = Math.sin(a), ca = Math.cos(a)
    const [yE, bulge, groove] = edge(a), thE = Math.acos(Math.min(0.97, Math.max(-0.97, (yE - HC[1]) / RH[1]))), col = [], cg = []
    const thL = Math.acos(Math.min(0.97, Math.max(-0.97, (level - HC[1]) / RH[1])))
    const thS = tipBand ? thE + (Math.min(thE, thL) - thE) * ss(1.65, 1.42, t) : thE, NB = tipBand ? Math.min(tipBand, NT - 2) : 0
    const P = (th) => { let st = Math.sin(th); const ct = Math.cos(th), w = ss(0.55, 1.3, th), front = ss(1.2, 0.2, t) * ss(0.55, 1.3, th) /* pass 4: by polar angle, so neighbouring locks meet without a ridge up to the crown */
      if (th > Math.PI / 2) st = 1 - hang * (1 - st) // below the equator the hair hangs straight down instead of hugging the jaw
      const r = 1 + FRONT * front + bulge * w, rh = r + flare(t, th, thE), Q = [HC[0] + RH[0] * st * sa * rh, HC[1] + RH[1] * ct * r, HC[2] + RH[2] * st * ca * rh]
      // pass 4: the fringe tips come down onto the forehead (no see-through gap under the bangs, so no stray ink lines)
      const tq = TUCK * ss(thE - 0.2, thE, th) * ss(1.06, 0.72, t) /* only the tip curls in (a wider band makes flaps where locks hand over) */
      const hw = hug ? ss(hug[0], hug[1], th) * ss(hug[3], hug[4], t) : 0, tk = Math.max(tq, hw); if (tk <= 0) return Q
      const d = [Q[0] - HC[0], Q[1] - HC[1], Q[2] - HC[2]], L = Math.hypot(...d); d.forEach((v, i) => { d[i] = v / L })
      if (headSDF(HC[0] + d[0] * L, HC[1] + d[1] * L, HC[2] + d[2] * L) < 0) return Q
      let lo = 0, hi = L; for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (headSDF(HC[0] + d[0] * m, HC[1] + d[1] * m, HC[2] + d[2] * m) < 0) lo = m; else hi = m }
      const gap = hug ? hug[2] + (0.0016 - hug[2]) * ss(thE - 0.2, thE, th) : 0.0016
      const s2 = hug ? Math.max(hi + gap, L) * (1 - tk) + (hi + gap) * tk : hi + 0.0016 // (hers: any tucked point snaps onto the skin)
      return [HC[0] + d[0] * s2, HC[1] + d[1] * s2, HC[2] + d[2] * s2] }
    for (let j = 1; j <= NT; j++) { const f = j / NT, fa = Math.min(1, j / (NT - NB)), th = j <= NT - NB ? thS * (0.4 * fa + 0.6 * Math.sin(fa * Math.PI / 2)) : thS + (thE - thS) * (j - NT + NB) / NB
      col.push(P(th)); /* pass 11: rows bunch toward the hem (the curl) */ cg.push(grooves ? groove * ss(0.3, 0.95, f) * (grooveAll || t < 1.45 ? 1 : 0) : 0) }
    // rounded lip: half a turn from the outer edge to the inside (the tips curl in)
    const E = P(thE), E2 = P(thE - 0.02), n = [E[0] - HC[0], E[1] - HC[1], E[2] - HC[2]], nl = Math.hypot(...n), dn = [E[0] - E2[0], E[1] - E2[1], E[2] - E2[2]], dl = Math.hypot(...dn)
    for (let k = 0; k < 3; k++) { n[k] /= nl; dn[k] /= dl }
    // the lip's lower half carries an ink value (aSkin 0.47..0.49 -> painted ink line along the fringe tips, as in the concept)
    const lipInk = t < 1.45 ? 1 : 0
    for (let k = 1; k <= NL; k++) { const f = Math.PI * k / NL; col.push([0, 1, 2].map(q => E[q] - n[q] * rho + n[q] * rho * Math.cos(f) + dn[q] * rho * Math.sin(f))); cg.push(lipInk ? (k === 1 ? 1.07 : 1.09) : 0) }
    col.push([0, 1, 2].map(q => E[q] - n[q] * rho * 2.4 - dn[q] * 0.006)); cg.push(lipInk ? 1.09 : 0)
    cols.push(col); gro.push(cg) }
  const R = cols[0].length; pos.push(HC[0], HC[1] + RH[1] * pole, HC[2]) // pole
  const g0 = [0]; for (let i = 0; i < NA; i++) for (let j = 0; j < R; j++) { pos.push(...cols[i][j]); g0.push(gro[i][j]) }
  const at = (i, j) => 1 + (i % NA) * R + j
  for (let i = 0; i < NA; i++) { idx.push(0, at(i, 0), at(i + 1, 0)) // pole fan (winding: outward)
    for (let j = 0; j < R - 1; j++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j)) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  // aSkin carries the lock grooves for the hair (0..0.45, < 0.5 = hair); the ears use 1 = skin
  g.setAttribute('aSkin', new THREE.Float32BufferAttribute(g0.map(v => v * 0.45), 1)); return g
}
