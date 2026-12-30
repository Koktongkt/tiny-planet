// Shared chibi face for villagers: the pass-8 analytic eye recipe (same shapes as her), a 4-cell
// brow/nose/mouth atlas, and optional glasses as one merged mesh. Lazy chunk only.
import * as THREE from 'three'
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CEL_U, cel } from '../../GhibliPerson.jsx'
import { approach } from './lifeCore.js'
import { EXCITED_ACTS } from './life.js'
import { T, q } from '../../common.jsx'
import { HR, CHEEK, MIDFACE, MID_FADE, makeHeadSDF, headSDF } from './headShape.js'
export { HR, CHEEK, MIDFACE, MID_FADE, makeHeadSDF, headSDF }

const FX = 0.052, FY0_DEF = -0.047, FY1_DEF = 0.019 // decal region; a face can reach higher (makeFace fy1) for marks up the forehead, or lower (fy0) for a mouth under a mustache
export const FACES = ['happy', 'blink', 'sleepy', 'excited', 'focus', 'laugh']
const CELL = { happy: 0, blink: 0, focus: 1, sleepy: 2, excited: 3, yawn: 3, tired: 1, hungry: 2, laugh: 3 } // laugh: the excited cell with the eyes squeezed into ^ (L.arc)
const FT = 1, FDY = 0.0022 * FT, FDX = 0.0032 * FT, FS = 1 - 0.09 * FT
const F10 = 1, E10X = -0.0009 * F10, E10Y = -0.0048 * F10
export const EYE = { x: 0.0278 - FDX + E10X, y: -0.0153 + FDY + E10Y, rx: 0.0116 * FS, ry: 0.0127 * FS }
const BLUSH = { x: 0.0383 - FDX - 0.0012 * F10, y: -0.0319 + FDY + 0.0004 * FT - 0.0022 * F10, r: 0.0105 }
const IRIS = { top: '#1e1410', mid: '#2a1a12', edge: '#1a110d', glow: '#6b4430' }
const TOUCH = typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches
const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(5)},${c.g.toFixed(5)},${c.b.toFixed(5)})` }
const f5 = (x) => x.toFixed(6)

function drawFaces(W, kind, FY1 = FY1_DEF, FY0 = FY0_DEF, off = {}) {
  // off (Fuku): mouth / nose extra drop, eyeDx (eyes and brows further apart), brow { color, edge, width } (her own brows)
  const mDy = off.mouth ?? 0, mW = off.mouthW ?? 1, mH = off.mouthH ?? 1, nDy = off.nose ?? 0, eDx = off.eyeDx ?? 0, bw = off.brow
  // (Kiko): browDy raises the brows, button paints a soft peach button nose with a darker underside instead of the dot
  const bDy = off.browDy ?? 0, button = !!off.button
  const H = Math.round(W * (FY1 - FY0) / (2 * FX)), c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2
  const g = c.getContext('2d'), s = W / (2 * FX)
  const el = (x, y, rx, ry, a0 = 0, a1 = Math.PI * 2, ccw = false) => g.ellipse(x, y, rx, ry, 0, a0, a1, ccw)
  const fuku = kind === 'fuku', ishi = kind === 'ishi' // ishi: 3D brows, nose and mustache (hair mesh); paint lines only
  const hana = kind === 'hana' // her sheet: soft rosy-brown brows (her happy face is the closed smile; the open mouth is for excited moments, KT)
  const gonta = kind === 'gonta' // his sheet: thicker, longer dark-brown brows; nose (3D) and a wider smile set lower
  const BROW = bw?.color ?? (fuku ? '#6a6660' : gonta ? '#3e2617' : hana ? '#a85b59' : '#1a1614')
  ;['happy', 'focus', 'sleepy', 'excited'].forEach((name, k) => {
    const ox = (k % 2) * W, oy = Math.floor(k / 2) * H, X = (x) => ox + (x / FX * 0.5 + 0.5) * W, Y = (y) => oy + (1 - (y - FY0) / (FY1 - FY0)) * H
    g.save(); g.beginPath(); g.rect(ox, oy, W, H); g.clip(); g.lineCap = g.lineJoin = 'round'
    const by = (name === 'excited' ? 0.0076 : name === 'sleepy' ? 0.0058 : name === 'focus' ? 0.0063 : 0.0066) + 0.0004 * FT + (fuku ? 0.0002 : 0) + bDy
    const arc = fuku ? (name === 'focus' ? 0.0024 : 0.0032) : (name === 'focus' ? 0.0020 : 0.0030)
    if (ishi) { // soft forehead lines above the brows and crinkles at the outer eye corners
      // two faint lines high on the forehead (sheet: ~0.2 H from the top), bending gently upward at the ends
      g.strokeStyle = 'rgba(184,124,98,0.30)'; g.lineWidth = 0.0009 * s
      for (const [y, w, b] of [[0.0280, 0.0175, 0.0016], [0.0244, 0.0150, 0.0013]]) { // a gentle upward bend: the ends lift a little
        g.beginPath(); g.moveTo(X(-w), Y(y + b)); g.quadraticCurveTo(X(0), Y(y - b), X(w), Y(y + b)); g.stroke() }
      g.strokeStyle = 'rgba(150,96,78,0.6)'
      for (const sd of [-1, 1]) { const ex = sd * (EYE.x + EYE.rx * 1.08), ey = EYE.y + 0.0004
        g.beginPath(); g.moveTo(X(ex), Y(ey + 0.0006)); g.lineTo(X(ex + sd * 0.0046), Y(ey + 0.0030)); g.stroke()
        g.beginPath(); g.moveTo(X(ex), Y(ey - 0.0016)); g.lineTo(X(ex + sd * 0.0044), Y(ey - 0.0010)); g.stroke() }
      // (no mouth: it hides under his mustache; the laugh is in the body, the eyes and the mustache bounce, KT)
      g.restore(); return
    }
    const brow = () => { for (const sd of [-1, 1]) { g.beginPath(); const bx = 0.0029 * FT; g.moveTo(X(sd * (0.0192 - bx + eDx - (bw?.extra ?? 0))), Y(by - 0.0012 + (name === 'focus' ? -0.0004 : 0))); g.quadraticCurveTo(X(sd * (0.0261 - bx + eDx)), Y(by + arc), X(sd * (0.0328 - bx + eDx + (bw?.extra ?? 0))), Y(by - 0.0010)); g.stroke() } }
    if (bw?.straight) {
      g.fillStyle=BROW
      for (const side of [-1,1]) {
        const x=X(side*(EYE.x+eDx)), y=Y(by)
        g.beginPath()
        g.roundRect(x-.012*s,y-.0035*s,.024*s,.007*s,.0025*s)
        g.fill()
      }
    } else if (kind === 'hoshino') {
      const y = by + 0.0022
      g.fillStyle = bw?.color ?? '#342921'
      for (const side of [-1, 1]) {
        const x = u => X(side * (u + eDx + (u-.024)*(bw?.stretch??0)))
        g.beginPath()
        g.moveTo(x(0.0145), Y(y))
        g.bezierCurveTo(x(0.0147), Y(y + arc + 0.002), x(0.024), Y(y + arc + 0.004 + (bw?.lift??0)), x(0.030), Y(y + arc))
        g.quadraticCurveTo(x(0.034), Y(y + 0.001), x(0.035), Y(y - 0.003))
        g.quadraticCurveTo(x(0.024), Y(y + 0.0006), x(0.016), Y(y - 0.0007))
        g.closePath(); g.fill()
      }
    } else if (off.arch || kind === 'yui' || kind === 'suzu' || kind === 'natsu' || (kind === 'sachi' || kind === 'shizuka')) {
      // A softly rounded inner brow rises into a shallow arch and tapers to a fine tail.
      g.fillStyle = BROW
      for (const side of [-1, 1]) {
        const x = offset => X(side * (EYE.x + eDx + offset*(bw?.span ?? 1)))
        const inner = by - (name === 'focus' ? .0015 : .0009)
        g.beginPath()
        g.moveTo(x(-.0090), Y(inner))
        g.bezierCurveTo(x(-.0084), Y(by + arc), x(-.0010), Y(by + arc + .0019), x(.0025), Y(by + arc + .0011))
        g.quadraticCurveTo(x(.0070), Y(by + arc * .62), x(.0100), Y(by - .0016))
        g.quadraticCurveTo(x(.0010), Y(by + arc * .65), x(-.0068), Y(inner - .0012))
        g.quadraticCurveTo(x(-.0093), Y(inner - .0018), x(-.0090), Y(inner))
        g.closePath()
        g.fill()
      }
    } else if (kind === 'tetsuo' || kind === 'genji') {
      g.fillStyle = '#493123'
      for (const side of [-1,1]) {
        const x = t => X(side * (EYE.x + eDx + 1.23 * t))
        g.beginPath()
        if(off.field){
          g.fillStyle='#38241b'
          g.moveTo(x(-.011),Y(by-.002))
          g.bezierCurveTo(x(-.011),Y(by+arc+.007),x(.010),Y(by+arc+.010),x(.013),Y(by-.003))
          g.quadraticCurveTo(x(.006),Y(by+.0006),x(-.009),Y(by-.003))
          g.closePath()
          g.fill()
          continue
        }
        if(kind==='genji'){
          g.moveTo(x(-.009),Y(by-.002))
          g.bezierCurveTo(x(-.011),Y(by+.006),x(.005),Y(by+.010),x(.011),Y(by-.003))
          g.quadraticCurveTo(x(.002),Y(by+.0015),x(-.008),Y(by-.003))
          g.closePath()
          g.fill()
          continue
        }
        g.moveTo(x(-.010),Y(by-.0022))
        g.bezierCurveTo(x(-.011),Y(by+.002),x(-.004),Y(by+arc+.0045),x(.001),Y(by+arc+.0036))
        g.quadraticCurveTo(x(.008),Y(by+arc+.002),x(.012),Y(by-.0022))
        g.quadraticCurveTo(x(.006),Y(by+.0008),x(.001),Y(by+.0007))
        g.quadraticCurveTo(x(-.007),Y(by-.0032),x(-.010),Y(by-.0022))
        g.closePath(); g.fill()
      }
    } else if (kind === 'masaru') {
      // Lift the inner arch and taper the tail above the wider spectacle rim.
      g.fillStyle = BROW
      for (const side of [-1, 1]) {
        const x = u => X(side * u)
        const peak = by + arc
        g.beginPath()
        g.moveTo(x(.013), Y(by))
        g.bezierCurveTo(x(.016), Y(peak + .004), x(.027), Y(peak + .0045), x(.036), Y(by - .002))
        g.quadraticCurveTo(x(.038), Y(by - .0056), x(.034), Y(by - .0038))
        g.bezierCurveTo(x(.027), Y(by - .0004), x(.021), Y(by + .0006), x(.013), Y(by))
        g.closePath()
        g.fill()
      }
    } else if(kind==='kenta'){
      g.fillStyle=BROW
      for(const d of [-1,1]){g.beginPath();g.moveTo(X(d*.011),Y(by-.004));g.quadraticCurveTo(X(d*.025),Y(by+.012),X(d*.039),Y(by+.001));g.quadraticCurveTo(X(d*.027),Y(by+.004),X(d*.014),Y(by-.006));g.fill()}
    } else if (gonta || kind==='jiro') { g.strokeStyle = BROW; g.lineWidth = 0.0064 * s
      for (const sd of [-1, 1]) { const y0 = by - 0.0016 + (name === 'focus' ? -0.0004 : 0) // a thick arch, the inner end blunt and the outer end tapering
        g.beginPath(); g.moveTo(X(sd * 0.0148), Y(y0 - 0.0004)); g.quadraticCurveTo(X(sd * 0.0240), Y(y0 + arc + 0.0012), X(sd * 0.0336), Y(y0 - 0.0010)); g.stroke() }
    } else {
      if (bw?.edge) { g.strokeStyle = bw.edge; g.lineWidth = (bw.width + 0.0012) * s; brow() } // thin darker rim round a soft brow
      g.strokeStyle = BROW; g.lineWidth = (bw?.width ?? (fuku ? 0.0032 : hana ? 0.0040 : 0.0056)) * s; brow()
    }
    if (fuku) { // soft grey-brown smile lines at the eye corners
      g.strokeStyle = 'rgba(120,100,90,0.62)'; g.lineWidth = 0.0011 * s
      for (const sd of [-1, 1]) {
        const ex = sd * (EYE.x + eDx + EYE.rx * 1.04), ey = EYE.y + 0.0002
        g.beginPath(); g.moveTo(X(ex), Y(ey + 0.0010)); g.lineTo(X(ex + sd * 0.0052), Y(ey + 0.0042)); g.stroke()
        g.beginPath(); g.moveTo(X(ex), Y(ey - 0.0014)); g.lineTo(X(ex + sd * 0.0046), Y(ey + 0.0004)); g.stroke()
      }
    }
    if (kind === 'hoshino') {
      const nx = X(0), ny = Y(-0.0265 - nDy)
      g.save(); g.translate(nx, ny); g.scale(0.0054*s, 0.0035*s)
      const shade = g.createLinearGradient(0, -1, 0, 1)
      shade.addColorStop(0, 'rgba(255,224,191,.65)')
      shade.addColorStop(0.5, 'rgba(241,178,145,.32)')
      shade.addColorStop(1, 'rgba(205,132,108,.55)')
      g.fillStyle = shade; g.beginPath(); el(0, 0, 1, 1); g.fill(); g.restore()
    } else if (!gonta && kind !== 'sota' && kind !== 'daikichi' && kind !== 'tetsuo' && kind !== 'genji' && kind !== 'jiro') { // gonta: a 3D knob nose (his hair mesh); daikichi: a 3D nose
      if (kind==='nagi') {
        g.fillStyle='#e9793b'
        g.beginPath()
        el(X(0),Y(-.024+FDY-nDy),.0032*s,.0024*s)
        g.fill()
      } else if (kind === 'masaru') {
        g.fillStyle='#68351b'
        g.beginPath()
        el(X(0),Y(-.0237-nDy),.0018*s,.00135*s)
        g.fill()
      } else if (button) { const nx = X(0), ny = Y(-0.0238 + FDY + 0.0005 * FT - 0.0026 * F10 - nDy)
        g.fillStyle = 'rgba(240,160,132,.45)'; g.beginPath(); el(nx, ny, 0.0033 * s, 0.0021 * s); g.fill()
        g.strokeStyle = 'rgba(214,126,102,.55)'; g.lineWidth = 0.0007 * s; g.beginPath(); el(nx + 0.0003 * s, ny - 0.0002 * s, 0.0029 * s, 0.0018 * s, 0.25 * Math.PI, 0.90 * Math.PI); g.stroke()
      } else { g.fillStyle = 'rgba(232,148,128,.9)'; g.beginPath(); el(X(0), Y(-0.0238 + FDY + 0.0005 * FT - 0.0026 * F10 - nDy), 0.0017 * s, 0.0011 * s); g.fill() }
    }
    if (kind === 'yui') {
      g.fillStyle = '#b77350'
      for (const [x, y, r] of [[-19,-28,1],[-14,-26,.85],[-10,-29,.8],[-5,-25,.75],[3,-26,.8],[9,-24,.85],[14,-28,.9],[20,-26,1]]) {
        g.beginPath()
        el(X(x/1000), Y(y/1000), r*s/1000, r*s/1000)
        g.fill()
      }
    }
    const my = -0.0351 + FDY + 0.0008 * FT - 0.0014 * F10 - mDy + (gonta ? -0.0065 : 0)
    if(kind==='ume'){
      g.lineCap='round'
      for(const d of [-1,1]){
        g.strokeStyle='#b76b45';g.lineWidth=.00085*s
        g.beginPath();g.moveTo(X(d*.013),Y(my+.005));g.quadraticCurveTo(X(d*.021),Y(my+.001),X(d*.02),Y(my-.008));g.stroke()
      }
      g.strokeStyle='rgba(171,103,65,.45)';g.lineWidth=.00055*s
      for(const y of [.021,.025,-.049]){const w=y>0?.022:.008;g.beginPath();g.moveTo(X(-w),Y(y));g.quadraticCurveTo(X(0),Y(y-.002),X(w),Y(y));g.stroke()}
    }
    if(kind==='kenta' && name==='happy'){
      g.beginPath();g.moveTo(X(-.016),Y(my+.004));g.quadraticCurveTo(X(0),Y(my),X(.016),Y(my+.004));g.bezierCurveTo(X(.016),Y(my-.011),X(-.016),Y(my-.011),X(-.016),Y(my+.004));g.fillStyle='#fff9ec';g.fill();g.strokeStyle='#572b1b';g.lineWidth=.001*s;g.stroke()
    } else
    if(kind==='genji'){ /* His smile is hidden by the moustache. */ }
    else if (name === 'excited' || ((off.openSmile || kind === 'jiro' || kind === 'daikichi' || kind === 'momo' || kind === 'natsu') && name === 'happy')) { const mouth = () => { g.beginPath(); g.moveTo(X(-0.0088 * mW), Y(my + 0.0032)); g.quadraticCurveTo(X(0), Y(my + 0.0042), X(0.0088 * mW), Y(my + 0.0032)); g.bezierCurveTo(X(0.0084 * mW), Y(my + 0.0032 - 0.0114 * mH), X(-0.0084 * mW), Y(my + 0.0032 - 0.0114 * mH), X(-0.0088 * mW), Y(my + 0.0032)); g.closePath() } // mH: depth scale (open-mouth height)
      mouth(); g.fillStyle = '#a3403a'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ef8076'; g.beginPath(); el(X(0), Y(my + 0.0032 - 0.0098 * mH), 0.0062 * s, 0.0036 * s * mH); g.fill(); g.restore()
      if(kind==='sota'){ g.save(); mouth(); g.clip(); g.fillStyle='#fff8e2'; g.beginPath(); el(X(0),Y(my+.004),.012*s,.0046*s);g.fill();g.restore() }
      if (off.openSmile) {
        g.save(); mouth(); g.clip()
        g.fillStyle='#fc8972';g.beginPath()
        el(X(0),Y(my+.0032-.009*mH),.008*s*mW,.0046*s*mH)
        g.fill();g.restore()
      }
      mouth(); g.strokeStyle = '#7a2a24'; g.lineWidth = 0.0011 * s; g.stroke()
      if (kind === 'hoshino') { g.strokeStyle = 'rgba(150,88,65,0.42)'; g.lineWidth = 0.0007 * s
        for (const sd of [-1, 1]) { const cx = sd * (0.0088 * mW + 0.0021), y = my + 0.0026; g.beginPath(); g.moveTo(X(cx), Y(y)); g.quadraticCurveTo(X(cx + sd * 0.0024), Y(y - 0.0009), X(cx + sd * 0.0027), Y(y - 0.0035)); g.stroke() } } }
    else { g.strokeStyle = fuku ? '#c45a48' : '#b05040'; g.lineWidth = (fuku ? 0.0020 : 0.0018) * s; g.beginPath()
      if (name === 'sleepy') { g.moveTo(X(-0.0042), Y(my - 0.0012)); g.quadraticCurveTo(X(0), Y(my + 0.0026), X(0.0042), Y(my - 0.0012)) }
      else if (name === 'focus') { g.moveTo(X(-0.0054), Y(my + 0.0004)); g.quadraticCurveTo(X(0), Y(my - 0.0018), X(0.0054), Y(my + 0.0004)) }
      else if (fuku) { g.moveTo(X(-0.0080*mW), Y(my + 0.0014)); g.quadraticCurveTo(X(0), Y(my - 0.0034), X(0.0080*mW), Y(my + 0.0014)) }
      else if (off.field || (kind === 'sachi' || kind === 'shizuka')) {
        g.strokeStyle = off.field?'#653520':'#9e5c43'; g.lineWidth = .0010*s
        g.moveTo(X(-.0074*mW),Y(my+.0014))
        g.bezierCurveTo(X(-.005*mW),Y(my-.0028),X(.005*mW),Y(my-.0028),X(.0074*mW),Y(my+.0014))
      }
      else if (kind === 'masaru') {
        g.strokeStyle='#623019'
        g.lineWidth=.00165*s
        g.moveTo(X(-.0074*mW), Y(my+.0015))
        g.bezierCurveTo(X(-.0048*mW),Y(my-.0035),X(.0048*mW),Y(my-.0035),X(.0074*mW),Y(my+.0015))
      }
      else if (kind === 'ren' || kind === 'nagi') {
        g.moveTo(X(-.0074*mW), Y(my+.0028))
        g.bezierCurveTo(X(-.0048*mW), Y(my-.0037), X(.0048*mW), Y(my-.0037), X(.0074*mW), Y(my+.0028))
      }
      else if (kind === 'yui' || kind === 'suzu') {
        g.lineWidth=.00145*s
        g.moveTo(X(-.0074*mW),Y(my+.0022))
        g.bezierCurveTo(X(-.0064*mW),Y(my-.0038),X(.0058*mW),Y(my-.0046),X(.0074*mW),Y(my+.0024))
      }
      else if (gonta) { g.strokeStyle = '#c0663f'; g.moveTo(X(-0.0124), Y(my + 0.0016)); g.quadraticCurveTo(X(0), Y(my - 0.0040), X(0.0124), Y(my + 0.0016)) }
      else { g.moveTo(X(-0.0074 * mW), Y(my + 0.0012)); g.quadraticCurveTo(X(0), Y(my - 0.0030), X(0.0074 * mW), Y(my + 0.0012)) }
      g.stroke()
      if (kind === 'hoshino' && name !== 'sleepy') { // gentle cheek lines curving down beside the mouth corners (golden sheet)
        const corner = name === 'happy' ? 0.0074 * mW + 0.0020 : 0.0054 + 0.0027, y = my + 0.0015 // just outside the mouth corner, whatever its width; the line spans y+0.0006..y-0.0036, so the mouth sits at its middle
        g.strokeStyle = 'rgba(150,88,65,0.42)'; g.lineWidth = 0.0007 * s
        for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(X(sd * corner), Y(y + 0.0006)); g.quadraticCurveTo(X(sd * (corner + 0.0026)), Y(y - 0.0006), X(sd * (corner + 0.0028)), Y(y - 0.0036)); g.stroke() }
      }
      if (fuku && name === 'happy') {
        g.strokeStyle = 'rgba(140,90,80,0.45)'; g.lineWidth = 0.00095 * s
        for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(X(sd * 0.0078), Y(my + 0.0006)); g.quadraticCurveTo(X(sd * 0.0104), Y(my - 0.0004), X(sd * 0.0096), Y(my - 0.0026)); g.stroke() }
      } }
    g.restore()
  })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; return t
}

// BL: blush placement, DY: every feature this much lower (head frame), EDX: eyes further apart (Fuku), EDY: eyes higher (Kiko),
// HL2: a small second catchlight low in the iris (0 = off), LD (featOff.linerDown): carry the outer liner further down the
// outside of the eye (0 = the template), GL (featOff.glint): size of the white highlight dot (1 = the template),
// LG (featOff.linerGap): draw the liner as a separate thick stroke with round ends, lifted off the eye by this many eye
// heights (0 = the template, a stroke centred on the eye edge)
const faceFS = (FY1 = FY1_DEF, FY0 = FY0_DEF, BL = BLUSH, DY = 0, EDX = 0, EDY = 0, HL2 = 0, LD = 0, GL = 1, LG = 0, iris = IRIS, eyeHeight = 1, linerWing = false, glintY = .36, blushColor = '#f4928c', softDoubleLid = false, miller = false, irisWidth = .78, irisHeight = .97, lowerLid, outerWhite, eyeInset = 0, linerScale = 1, closedLid = .45, surface = 0, relaxedLid = false, solidEye = false) =>
 `uniform sampler2D map; uniform float uBrow, uCellA, uCellB, uMix, uOpen, uSquint, uBlush, uBig, uLash, uArc; uniform vec2 uGaze; uniform vec3 uLight, uAmb; varying vec2 vUv;
  vec4 cellTex(float k, vec2 u){ vec2 cl = vec2(mod(k, 2.), floor(k*.5)); return texture2D(map, vec2((cl.x + u.x)*.5, (1. - cl.y + u.y)*.5)); }
  float cov(float d){ return clamp(.5 - d/max(fwidth(d), 1e-7), 0., 1.); }
  float cap(float t){ t = 1. - clamp(t, 0., 1.); return sqrt(1. - t*t); } // a round stroke end
  float eSD(vec2 d, vec2 R){ vec2 q = d/R; float k = max(length(q), 1e-5); return (k - 1.)/max(length(q/(R*k)), 1e-5); }
  void over(inout vec4 c, vec3 col, float a){ c.rgb = col*a + c.rgb*(1. - a); c.a = a + c.a*(1. - a); }
  void eye(inout vec4 c, vec2 p, float sd){
    vec2 E = vec2(sd*${f5(EYE.x + EDX)}, ${f5(EYE.y + EDY)}), R = vec2(${f5(EYE.rx)}, ${f5(EYE.ry*eyeHeight)})*uBig;
    float o = uOpen, k = smoothstep(.1, .3, o), ry = R.y*max(o, .03);
    vec2 Es = vec2(E.x, E.y - R.y + ry), Rs = vec2(R.x, ry), d = p - Es;
    ${eyeInset ? `// Inset the opening around the iris without moving or resizing the iris itself.
    Rs *= ${f5(1-eyeInset)};
    d.x += sd*R.x*${f5(eyeInset*.88)};` : ''}
    vec4 e = vec4(0.);
    if (k > 0.) {
      ${solidEye ? `// A single rounded coffee-brown shape, retaining gaze and blink.
      vec2 local = d - uGaze*R*vec2(.2,.12);
      vec2 radius = vec2(R.x,ry*(1.-.32*uSquint));
      vec2 q = local/radius;
      float mask = cov(length(vec2(q.x, max(abs(q.y)-.45,0.)/.55))-1.);
      over(e, mix(${lin('#7b4020')}, ${lin('#502915')}, smoothstep(-1.,1.,q.y)), mask);
      over(e, ${lin('#fffaf1')}, mask*cov(length(local-radius*vec2(.17,.55))-R.x*.31));` : `
      ${linerWing ? `vec2 lid = vec2(sd*d.x/Rs.x, d.y/Rs.y);
      float outer = smoothstep(.18,1.22,lid.x);
      float rise = ${softDoubleLid ? '.10' : '.235'}*outer;
      float depth = 1.-${softDoubleLid ? '.05' : '.16'}*outer;
      ${lowerLid ? `// Preserve the upper arc and width while dropping the outer corner.
      float lower = ${f5(lowerLid)}*outer;
      rise -= lower;
      depth += lower;
      ` : ''}
      vec2 contour = vec2(lid.x/(lid.x>0. ? ${outerWhite ? f5(outerWhite) : softDoubleLid ? '1.06' : '1.13'} : 1.04), (lid.y-rise)/depth);
      float dS = (length(contour)-1.)*min(Rs.x,Rs.y);` : miller ? 'float dS = eSD(vec2(sd*d.x>0. ? d.x*.79 : d.x,d.y),Rs);' : 'float dS = eSD(d, Rs);'}
      float yb = E.y - R.y + R.y*uSquint, aS = cov(dS)*cov(yb - p.y);
      over(e, ${lin('#fffaf4')}, aS);
      vec2 I0 = vec2(E.x - sd*R.x*${miller ? ".135" : ".22"} + uGaze.x*R.x*.2, E.y - R.y*.02 + uGaze.y*R.y*.12), IR = R*vec2(${f5(irisWidth)}, ${f5(irisHeight)}), IR2 = IR*vec2(.9, .92);
      over(e, ${lin(iris.edge)}, aS*cov(eSD(p - I0, IR)));
      float aI = aS*cov(eSD(p - I0, IR2)), gy = clamp((I0.y + IR.y - p.y)/(2.*IR.y)/.55, 0., 1.);
      over(e, mix(${lin(iris.top)}, ${lin(iris.mid)}, gy), aI);
      ${iris.pupil ? `over(e, ${lin(iris.pupil)}, aI*cov(eSD(p-I0-vec2(0.,.11*IR.y),IR*vec2(.67,.76))));` : ''}
      vec2 G = I0 - vec2(0., .7*IR.y); float rr = length(p - G)/(.66*IR.x);
      float ga = rr < .45 ? mix(.85, .5, rr/.45) : mix(.5, 0., clamp((rr - .45)/.55, 0., 1.));
      ${surface ? `ga = mix(ga, 1. - smoothstep(.05,1.1,rr), ${f5(surface)});
      over(e, ${lin('#885435')}, ${f5(.28*surface)}*gy*gy*aI);` : ''}
      over(e, ${lin(iris.glow)}, ga*aI*cov(eSD(p - G, vec2(.66*IR.x, .4*IR.y))));
      over(e, vec3(1.), aS*cov(length(p - I0 - vec2(.3*IR.x, ${f5(glintY)}*IR.y)) - R.x*${f5(.34 * GL)}));
${HL2 ? `      over(e, vec3(1.), ${f5(HL2)}*aI*cov(length(p - I0 - vec2(-.34*IR.x, -.46*IR.y)) - R.x*.14));\n` : ''}      over(e, ${lin('#3a221a')}, .28*cov(abs(dS) - .00025)*cov(yb - p.y));
      vec2 q = ${linerWing ? '-contour' : 'vec2(-sd*d.x/Rs.x, -d.y/Rs.y)'}; float th = atan(q.y, q.x); if (th > -.35) th -= 6.2831853;
      float u = (th + .35)/(-3.14159265 - .1), W = R.y*${f5(linerScale * (miller ? .285 : LG ? .26 : softDoubleLid ? .22 : .2))};
      float w = ${miller ? `W*smoothstep(0., .09, u)*(1. - smoothstep(.87, 1., u))` : LG ? `W*cap(u/.34)*cap((${f5(1 + LD)} - u)/${f5(.42 + LD * .6)})` : `W*smoothstep(0., .16, u)*(1. - smoothstep(${f5(.6 + LD * .6)}, ${f5(1 + LD)}, u))`}*(.78 + .32*smoothstep(.25, .62, u));
      if (u > 0. && u < ${f5(1 + LD)}) over(e, ${lin('#1e1410')}, ${LG ? `cov(dS - ${f5(LG)}*R.y - w)*cov(${f5(LG)}*R.y - dS)` : 'cov(dS - .35*w)*cov(-.65*w - dS)'});
      ${linerWing ? `// Continue the upper lid into a tapered, slightly upturned outer corner.
      vec2 wing = lid;
      float along = clamp((wing.x - .66)/0.6900, 0., 1.);
      float join = sqrt(max(0., 1. - contour.x*contour.x))*depth+rise;
      float trace = mix(join, 0.7250 + .07*along, smoothstep(.68,.90,wing.x));
      float halfWidth = .11*(1. - smoothstep(.26,1.,along));
      over(e, ${lin('#291b17')}, cov(abs(wing.y-trace)-halfWidth)*cov(.66-wing.x)*cov(wing.x-1.3500));` : ''}
      ${softDoubleLid && linerWing ? `// A fine fold over the outer third of the upper lid follows the blink.
      // A separate, lower lash leaves the outer rim below the upper wing.
      float lashT=clamp((lid.x-.94)/.29,0.,1.);
      float lashY=.43+.065*lashT+.045*lashT*lashT;
      float lashWidth=.074*(1.-lashT);
      over(e, ${lin('#291b17')}, cov(abs(lid.y-lashY)-lashWidth)*cov(.94-lid.x)*cov(lid.x-1.23));
      float foldT=clamp((lid.x-.16)/.78,0.,1.);
      float foldY=sqrt(max(0.,1.-contour.x*contour.x))*depth+rise+.23;
      float foldWeight=sin(3.14159*foldT);
      over(e, ${lin('#86543d')}, .80*foldWeight*cov(abs(lid.y-foldY)-.031*foldWeight));` : ''}
      ${relaxedLid ? `// A shallow upper arc clips the iris as the eyelid closes.
      float nx=d.x/Rs.x, edge=d.y-Rs.y*(.56-.18*nx*nx);
      e *= cov(edge);
      over(e, ${lin('#382016')}, cov(abs(edge)-.0014)*cov(abs(d.x)-Rs.x*1.02));` : ''}
      `}
      e *= k;
    }
    if (k < 1.) {
      float yy = E.y - R.y*mix(.1, .2, uLash) + uArc*.42*R.y, lw = R.x*mix(.98, .92, uLash)*mix(1., .9, uArc), xn = (p.x - E.x)/lw, f = max(1. - xn*xn, 0.)*mix(1., -1.25, uArc); // uArc: a squeezed-shut happy ^ (laughing)
      float A = yy - .23*R.y*f, Bq = yy - ${f5(closedLid)}*R.y*f, a = cov(p.y - max(A, Bq))*cov(min(A, Bq) - p.y)*cov(abs(p.x - E.x) - lw); // the band between the two curves (either way up)
      vec4 l = vec4(0.); over(l, ${lin('#1e1410')}, a); e += l*(1. - k);
    }
    c = e + c*(1. - e.a);
  }
  void main(){ vec2 u = clamp(vUv + vec2(0., ${f5(DY / (FY1 - FY0))}), .004, .996), p = vec2((u.x*2. - 1.)*${f5(FX)}, ${f5(FY0)} + u.y*${f5(FY1 - FY0)});
    vec4 c = vec4(0.);
    for (int i = 0; i < 2; i++) { float sd = i == 0 ? -1. : 1.; vec2 B = p - vec2(sd*${f5(BL.x)}, ${f5(BL.y)}); float rr = length(B)/${f5(BL.r)};
      float a = (rr < .62 ? mix(.9, .8, rr/.62) : mix(.8, 0., clamp((rr - .62)/.38, 0., 1.)))*cov(eSD(B, vec2(${f5(BL.r)}, ${f5(BL.r * 0.86)})));
      ${surface ? `a = mix(a, .82*(1.-smoothstep(.04,1.17,length(B/vec2(${f5(BL.r)},${f5(BL.r*.88)})))), ${f5(surface)});` : ''}
      over(c, ${lin(blushColor)}, clamp(a*uBlush, 0., .97)); }
    ${solidEye ? `if(p.y>.0005) u.y-=uBrow*(p.x>0.?1.:.32)/${f5(FY1-FY0)};` : ''}
    vec4 t = mix(cellTex(uCellA, u), cellTex(uCellB, u), uMix); over(c, t.a > 0. ? t.rgb : vec3(0.), t.a);
    eye(c, p, -1.); eye(c, p, 1.);
    if (c.a < .01) discard;
    gl_FragColor = vec4(c.rgb/c.a*(uLight*.92 + uAmb), c.a);
    #include <colorspace_fragment>
  }`

// the head shape itself (makeHeadSDF, smin, ell, ocol) lives in headShape.js, plain JS so tools can load it in node


export const makeFaceGeo = (headSDF, FY1 = FY1_DEF, FY0 = FY0_DEF) => { const NX = 30, NY = Math.round(22 * (FY1 - FY0) / (FY1_DEF - FY0_DEF)), pos = [], uv = [], ok = [], idx = []
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX, v = j / NY, x = (u * 2 - 1) * FX, y = FY0 + v * (FY1 - FY0)
    let z = 0.09, hit = false; for (; z > -0.01; z -= 0.0008) if (headSDF(x, y, z) < 0) { hit = true; break }
    if (hit) { let a = z, b = z + 0.0008; for (let n = 0; n < 16; n++) { const m = (a + b) / 2; if (headSDF(x, y, m) < 0) a = m; else b = m } z = b + 0.0009 }
    pos.push(x, y, z); uv.push(u, v); ok.push(hit && z > 0.004) }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1
    if (ok[a] && ok[b] && ok[c] && ok[d]) idx.push(a, b, d, a, d, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g }
export const faceGeo = makeFaceGeo(headSDF)

// Stubble: a thin shell over the jaw (found by casting rays out from the head's vertical axis, so it wraps round to the
// sideburns where the front-projected face decal cannot reach) painted in the shader: a soft beard-shadow band below a
// jagged top edge, with darker speckles thickening towards the jaw. top: [y under the lower lip, y beside the goatee
// patch, y at the sideburn] in the head frame.
const STUB_AX = 0.005
function stubbleGeo(headSDF) { // rays fan out (azimuth a, elevation e) from a point inside the lower face, so the shell also covers the jaw's underside down to the outline
  const NA = 96, NE = 44, A = 1.72, E0 = -1.45, E1 = 0.35, C = [0, -0.030, STUB_AX], pos = [], ok = [], idx = []
  for (let j = 0; j <= NE; j++) for (let i = 0; i <= NA; i++) {
    const a = -A + 2 * A * i / NA, e = E0 + (E1 - E0) * j / NE, dx = Math.sin(a) * Math.cos(e), dy = Math.sin(e), dz = Math.cos(a) * Math.cos(e)
    const at = (r) => headSDF(C[0] + dx * r, C[1] + dy * r, C[2] + dz * r)
    let r = 0.1, hit = false; for (; r > 0.004; r -= 0.0006) if (at(r) < 0) { hit = true; break }
    if (hit) { let lo = r, hi = r + 0.0006; for (let n = 0; n < 14; n++) { const m = (lo + hi) / 2; if (at(m) < 0) lo = m; else hi = m } r = hi + 0.0010 }
    pos.push(C[0] + dx * r, C[1] + dy * r, C[2] + dz * r); ok.push(hit)
  }
  for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1
    if (ok[a] && ok[b] && ok[c] && ok[d]) idx.push(a, b, d, a, d, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g
}
const stubbleMat = ({ top: [y0, y1, y2], color = '#b38b5c', dark = '#7a5434', flat = false }) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  uniforms: { uLight: CEL_U.uLight, uAmb: CEL_U.uAmb },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 uLight, uAmb; varying vec3 vP;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    void main(){
      float s = atan(vP.x, vP.z - ${f5(STUB_AX)}), a = abs(s), u = s*.052;
      float yTop = mix(mix(${f5(y0)}, ${f5(y1)}, smoothstep(.15, .34, a)), ${f5(y2)}, smoothstep(.62, 1.42, a));
      float k = floor(u/.0026), t = 1. - abs(fract(u/.0026) - .5)*2.; // jagged edge: little spikes pointing up
      float spike = pow(t, 2.2)*(.0022 + .0026*hash(vec2(k, 3.))) - .0006*hash(vec2(k, 9.));
      float edge = yTop + spike - vP.y, band = smoothstep(0., .0004, edge)*(1. - smoothstep(1.50, 1.60, a));
      if (band < .01) discard;
      vec2 g = vec2(u, vP.y)/vec2(.0017, .0021), id = floor(g), f = fract(g) - .5, o = vec2(hash(id + 7.), hash(id + 13.)) - .5;
      float dotA = 1. - smoothstep(.16, .30, length((f - o*.4)*vec2(1., .62))); // short upright flecks
      float dens = mix(.10, .55, smoothstep(.008, .020, edge)); // sparse flecks, thicker low on the jaw
      float sp = dotA*step(hash(id), dens), rim = 1. - smoothstep(.0004, .0022, edge); // the spikes read darker, like the sheet's strokes
      vec3 c = mix(${lin(color)}, ${lin(dark)}, max(sp*.85, rim*.6));
      ${flat ? 'c = ' + lin(color) + '; float al = band*.86; // flat: one even colour, no flecks or darker tips' : 'float al = band*max(.70, max(sp*.9, rim*.85));'}
      gl_FragColor = vec4(c*(uLight*.92 + uAmb), al);
      #include <colorspace_fragment>
    }` })

function glassesGeo() {
  const parts = []
  const rim = new THREE.TorusGeometry(0.0128, 0.0011, 8, 18)
  for (const sd of [-1, 1]) { const g = rim.clone(); g.rotateY(sd * 0.2); g.translate(sd * EYE.x, EYE.y + 0.0008, 0.0545); parts.push(g) }
  const bridge = new THREE.BoxGeometry(0.011, 0.00115, 0.00115); bridge.translate(0, EYE.y + 0.0022, 0.0555); parts.push(bridge)
  for (const sd of [-1, 1]) { const t = new THREE.BoxGeometry(0.028, 0.00105, 0.00105); t.rotateY(sd * -1.15); t.translate(sd * 0.040, EYE.y + 0.0016, 0.040); parts.push(t) }
  const g = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)); g.computeVertexNormals(); return g
}
let GLASSES = null
const glasses = () => GLASSES || (GLASSES = glassesGeo())

// Thin round wire spectacles (Hoshino's sheet): lenses ~1.35x the eye, a warm gold wire inked by a dark
// rim just behind it, a small arched bridge and arms running back to the ears. One vertex-coloured mesh.
const tint = (g, hex) => { const c = new THREE.Color(hex), src = g.index ? g.toNonIndexed() : g, a = new Float32Array(src.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b } src.setAttribute('color', new THREE.BufferAttribute(a, 3)); return src }
function bar(a, b, r, hex) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 6, 1)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()))
  const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return tint(g, hex)
}
export function wireGlassesGeo({ r = 0.0152, offsetX = 0, wire = '#b5843e', ink = '#4a2e1c', ear = [0.0555, -0.017, 0.006], tilt = 0.32, halfRim = false, sdf = null, rim = [0.00125, 0.00072] } = {}) {
  const parts = [], cx = EYE.x + offsetX, cy = EYE.y + 0.0006, z = 0.0548
  for (const sd of [-1, 1]) {
    for (const [tube, hex, dz] of [[rim[0], ink, -0.0004], [rim[1], wire, 0.0003]]) {
      const g = new THREE.TorusGeometry(r, tube, 6, 32, halfRim ? Math.PI : Math.PI * 2); if (halfRim) g.rotateZ(Math.PI); g.rotateY(sd * tilt); g.translate(sd * cx, cy, z + dz); parts.push(tint(g, hex))
    }
    // arm: from the outer rim edge straight back to the ear
    const ox = sd * (cx + r * Math.cos(tilt)), oz = z - r * Math.sin(tilt)
    const A = [ox, cy + (halfRim ? 0 : 0.0035), oz], B = [sd * ear[0], ear[1] + 0.009, ear[2]]
    if (!sdf) parts.push(bar(A, B, 0.00085, ink))
    else { // follow the cheek: each point pushed out sideways until it clears the head, so the arm never dips in and out of the face
      const N = 10, pts = []
      for (let i = 0; i <= N; i++) { const u = i / N, p = A.map((a, k) => a + (B[k] - a) * u)
        for (let n = 0; n < 40 && sdf(p[0], p[1], p[2]) < 0.0016; n++) p[0] += sd * 0.0004
        pts.push(p) }
      for (let i = 0; i < N; i++) parts.push(bar(pts[i], pts[i + 1], 0.00085, ink)) }
  }
  // arched bridge between the inner rim edges, sitting a little high on the nose
  const ix = cx - r * Math.cos(tilt), iz = z + r * Math.sin(tilt) + 0.0004, N = 6, pts = []
  for (let i = 0; i <= N; i++) { const u = i / N, x = -ix + 2 * ix * u; pts.push([x, cy + (halfRim ? 0 : 0.0030) + 0.0026 * Math.sin(Math.PI * u), iz + 0.0010 * Math.sin(Math.PI * u)]) }
  for (let i = 0; i < N; i++) { parts.push(bar(pts[i], pts[i + 1], 0.00100, ink)); parts.push(bar([pts[i][0], pts[i][1], pts[i][2] + 0.0004], [pts[i + 1][0], pts[i + 1][1], pts[i + 1][2] + 0.0004], 0.00060, wire)) }
  const g = mergeGeometries(parts.map(p => { for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'color'].includes(k)) p.deleteAttribute(k); return p }))
  g.computeVertexNormals(); return g
}
const wireMat = () => { const m = cel('#ffffff').clone(); m.uniforms = { ...m.uniforms, ...CEL_U, uColor: { value: new THREE.Color(1, 1, 1) } }; m.vertexColors = true; return m }

const faceMat = (kind, fy1, fy0, bl, dy, off, atlas) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  uniforms: { map: { value: atlas }, uBrow: {value:0}, uCellA: { value: 0 }, uCellB: { value: 0 }, uMix: { value: 1 }, uOpen: { value: kind==='ume' ? 0 : 1 }, uSquint: { value: 0 },
    uBlush: { value: 1 }, uBig: { value: 1 }, uLash: { value: 0 }, uArc: { value: kind==='ume' ? 1 : 0 }, uGaze: { value: new THREE.Vector2() }, uLight: CEL_U.uLight, uAmb: CEL_U.uAmb },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: faceFS(fy1, fy0, bl, dy, off?.eyeDx ?? 0, off?.eyeDy ?? 0, off?.hl2 ?? 0, off?.linerDown ?? 0, off?.glint ?? 1, off?.linerGap ?? 0,
    off?.iris ?? ((kind === 'sachi' || kind === 'shizuka') ? {edge:'#352014',top:'#352116',mid:'#654428',glow:'#926737',pupil:'#302015'} : IRIS),
    off?.eyeHeight ?? ((kind === 'sachi' || kind === 'shizuka') ? 1.08 : 1), off?.linerWing, off?.glintY, off?.blushColor, off?.softDoubleLid, kind==='genji',off?.irisWidth,off?.irisHeight,off?.lowerLid,off?.outerWhite,off?.eyeInset,off?.linerScale,off?.closedLid,off?.surface,off?.relaxedLid,off?.solidEye) })

/** Face component factory. kind: 'fuku' | 'hoshino' | 'ishi'. shape: { headS, cheek } when the head differs from the template. glasses: hex or falsy.
 *  wire: options for wireGlassesGeo (Hoshino's thin wire spectacles, replaces the plain rims). defaultSquint: 0..1 added to the life squint (crinkled lids). */
/** Fuku's options: blushAt { dx, dy, dr } (moves / grows the blush), featDy (moves brows, eyes, nose, mouth and blush down by this
 *  much, head frame), featOff { mouth, mouthW (width scale), mouthH (open-mouth depth scale), nose, eyeDx, brow: { color, edge, width }, browDy, eyeDy, hl2, button } (see drawFaces), glassesGeo (her own frames;
 *  it must apply the same featDy). All default to the template. */
export function makeFace({ kind, glasses: glassC, wire = null, defaultSquint = 0, restOpen = 1, blush = 1, shape, fy1, fy0, eyeS = 1, blushAt, featDy = 0, featOff, glassesGeo: ownGlasses, stubble } = {}) { // eyeS: eye size (1 = the template); stubble: { top, color, dark, flat } (a beard-shadow shell; flat: one even colour)
  const bl = blushAt ? { x: BLUSH.x + (blushAt.dx ?? 0), y: BLUSH.y + (blushAt.dy ?? 0), r: BLUSH.r * (blushAt.dr ?? 1) } : BLUSH
  // A style can serve multiple villagers with different feature positions and UV bounds.
  // Share the painted texture only between instances of this face definition.
  let atlas, gGeo = null
  const geo = shape || fy1 || fy0 ? makeFaceGeo(makeHeadSDF(shape), fy1, fy0) : faceGeo
  const stubG = stubble && stubbleGeo(makeHeadSDF(shape))
  const wireG = wire ? wireGlassesGeo({ sdf: makeHeadSDF(shape), ...wire }) : null, wireM = wire ? wireMat() : null
  function Face({ st, lod }) {
    const mat = useMemo(() => {
      atlas ??= drawFaces(TOUCH ? 640 : 1024, kind, fy1, fy0, featOff)
      return faceMat(kind, fy1, fy0, bl, featDy, st.finishEyes ? st.finishEyes(featOff) : featOff, atlas)
    }, [])
    const stubM = useMemo(() => stubble && stubbleMat(stubble), [])
    // Expressions are per instance. The atlas and accessory meshes belong
    // to the face definition and may still be in use by another rig.
    React.useLayoutEffect(() => () => {
      mat.dispose()
      if (stubM) stubM.dispose()
    }, [mat, stubM])
    const s = useRef({ A: 0, B: 0, mix: 1, mo: 1, lash: 0, big: 1, idle: 0, blinkT: 2 })
    useFrame(({ clock }, dt) => { dt = Math.min(dt, 0.05); const o = s.current, U = mat.uniforms, L = st.life, busy = !L && st.face // busy: what the current activity asks of the face (rig/activities.js)
      const forced = (typeof window !== 'undefined' && window.__chibiFace) || q.get('face')
      let mood, open
      if (L) { mood = L.mood; open = L.open }
      else { o.idle = st.move > 0.05 || st.act ? 0 : o.idle + dt; o.blinkT -= dt; if (o.blinkT < 0) o.blinkT = 2.4 + Math.random() * 2.6
        mood = st.act === 'nap' || (T.night > 0.7 && o.idle > 4) || o.idle > 25 ? 'sleepy' : st.act && EXCITED_ACTS.has(st.act) && (st.actW ?? 1) > 0.3 ? 'excited' : 'happy'
        if (busy?.mood && mood !== 'sleepy') mood = busy.mood
        // Sota smiles with his mouth closed (KT) and opens it to talk, or when something is exciting.
        if (kind === 'sota' && st.talking) { const s = clock.elapsedTime; mood = Math.sin(s * 5.3) + Math.sin(s * 3.1) > 0.1 ? 'excited' : 'happy' }
        open = o.blinkT < 0.12 ? 0 : 1 }
      const shut = st.act === 'nap' || (L && L.idle > 25 && !(L.lie > 0.3)), moT = mood === 'sleepy' ? (shut ? 0 : 0.42) : mood === 'tired' ? 0.66 : 1
      o.mo = approach(o.mo, moT, moT < o.mo ? 1.6 : 6, dt)
      let cell = CELL[mood] ?? 0, gx = L ? L.gx : 0, gy = L ? L.gy : 0, squint = (L ? L.squint : 0) + defaultSquint, blushU = (L ? 1 + 0.32 * L.blush * (0.75 + 0.25 * Math.sin(clock.elapsedTime * 2.6)) : 1) * blush
      if (busy) { const k = st.talking ? 0 : 1; gx += k * (busy.gx || 0); gy += k * (busy.gy || 0); squint += k * (busy.squint || 0); blushU *= 1 + 0.32 * (busy.blush || 0) }
      const seen = st.regard // attention (animation/notice.js): the eyes go to whoever they noticed
      if (seen?.w > .001) { gx += (seen.x - gx) * seen.w; gy += (seen.y - gy) * seen.w; squint += seen.smile * seen.w }
      if (seen?.wince) squint += seen.wince // rain or a headwind in the face
      if (L && L.fsq) squint = Math.max(squint, 0.4 * L.fsq)
      open = Math.min(open, 1) * o.mo
      let lashT = mood === 'sleepy' ? 1 : 0, bigT = (mood === 'excited' ? 1.05 : 1) + (seen ? .06 * seen.wide * seen.w + .07 * (seen.oh || 0) : 0), arc = L ? L.arc || 0 : busy && !st.talking && (busy.shut || mood === 'laugh') ? 1 : 0
      if(kind==='suzu'||kind==='genji'){
        const t=st.millTime||0,child=kind==='suzu'
        const smile=(start,len)=>Math.sin(Math.PI*Math.max(0,Math.min(1,(t-start)/len)))**2
        const mill=st.act==='nose'?smile(child?4.32:4.81,1.64):st.act==='wind'?.74*smile(child?2.75:3.5,1.67):st.act==='lift'?.74*smile(child?4.42:4.67,1.25):0
        squint+=(child?.08:.15)+.21*mill
        if(child && st.act==='nose' && mill>.32)cell=CELL.excited
        arc=Math.max(arc,mill)
      }
      if(kind==='shizuka' && st.act==='teaLaugh') arc=Math.sin(Math.PI*Math.min(1,(st.teaTime||0)/2.6))**2
      if(kind==='shizuka' && st.act==='teaWelcome' && st.teaTime<1.2) cell=CELL.excited
      if (seen?.oh > .35 && kind !== 'ume') cell = CELL.excited // a bump: a small "oh!"
      if (arc > 0) open = Math.min(open, 1 - arc)
      if (forced && FACES.includes(forced)) { cell = CELL[forced]; gx = gy = squint = 0; blushU = blush; open = forced === 'blink' || forced === 'sleepy' ? 0 : 1; lashT = forced === 'sleepy' ? 1 : 0; bigT = forced === 'excited' ? 1.05 : 1
        if (forced !== 'blink' && forced !== 'sleepy') squint = defaultSquint
        arc = forced === 'laugh' ? 1 : 0; if (arc) open = 0
        o.A = o.B = cell; o.mix = 1; o.lash = lashT; o.big = bigT }
      // Ume’s smiling lids are part of her design, independent of mouth or mood.
      if(kind==='ume'){arc=1;open=0;lashT=o.lash=0;bigT=o.big=1}
      if (cell !== o.B) { if (o.mix >= 0.5) o.A = o.B; o.B = cell; o.mix = 0 }
      o.mix = approach(o.mix, 1, 9, dt); o.lash = approach(o.lash, lashT, 6, dt)
      if(kind==='masaru'){
        U.uBrow.value=approach(U.uBrow.value,L?.brow||0,14,dt)
        bigT+=.19*(L?.wide||0)
      }
      o.big = approach(o.big, bigT, 8, dt)
      U.uCellA.value = o.A; U.uCellB.value = o.B; U.uMix.value = o.mix; U.uOpen.value = open * restOpen; U.uLash.value = o.lash; U.uBig.value = o.big * eyeS; U.uArc.value = arc
      U.uGaze.value.set(gx, gy); U.uSquint.value = squint; U.uBlush.value = blushU })
    return <group ref={lod(2)}><mesh geometry={geo} material={mat} renderOrder={2} />
      {stubG && <mesh geometry={stubG} material={stubM} renderOrder={2} />}
      {wireG ? <mesh geometry={wireG} material={wireM} /> : glassC && <mesh geometry={ownGlasses ? (gGeo || (gGeo = ownGlasses())) : glasses()} material={cel(glassC)} />}</group>
  }
  return Face
}

export const childEyes = {openSmile:true,eyeHeight:1.045,glintY:.43,iris:{edge:"#342019",top:"#382316",mid:"#5b3824",glow:"#89512c",pupil:"#321d13"}}
