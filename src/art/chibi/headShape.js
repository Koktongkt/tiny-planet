// The chibi head shape in the head frame, as a signed distance function: the skull ellipsoid, optional lumps, the jaw
// ellipsoid pair (cheek) and the mid-face shapes. Plain JS (no three / React) so tools can load it in node
// (tools/face-trace.mjs computes the front silhouette from it). castFace.jsx re-exports everything here.
export const HR = [0.068 / 1.17, 0.0584 / 1.17, 0.0648 / 1.17]
export const CHEEK = [0, -0.026, 0.012, 0.05, 0.0295, 0.035, 0.016]
export const MIDFACE = [[-0.0278, 0.0397, 0.02, 0.0058, 0.014, 0.0012, 0.001], [-0.0345, 0.0303, 0.03, 0.0162, 0.0243, 0.0055]]
export const MID_FADE = 0
// the template eye centre and the template mouth line, head frame (castFace.jsx draws them; kept in step by a unit test)
export const EYE_Y = -0.0153 + 0.0022 - 0.0048, EYE_X = 0.0278 - 0.0032 - 0.0009
export const MOUTH_Y = -0.0351 + 0.0022 + 0.0008 - 0.0014
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
const ocol = (x, y, z, cx, cy, cz, rx, hy, rz, r) => { const a = (x - cx) / rx, c = (z - cz) / rz, qx = (Math.sqrt(a * a + c * c) - 1) * Math.min(rx, rz), qy = Math.abs(y - cy) - hy
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r }
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz; return (Math.sqrt(a * a + b * b + c * c) - 1) * Math.min(rx, ry, rz) }
/** head SDF in the head frame. headS scales the skull radii (body.headS), cheek is the jaw ellipsoid (body.cheek);
 *  cranium / chin extra lumps (body.cranium, body.chin); all must match the character's body so the face decal and anything placed on the face sit on the baked surface. */
export const makeHeadSDF = ({ headS = [1, 1, 1], cranium = null, chin = null, lumps = [], cheek = CHEEK, midface = MIDFACE, fade: mfade = MID_FADE } = {}) => { const hr = HR.map((r, i) => r * headS[i])
  return (x, y, z) => { const [cx, cy, cz, rx, ry, rz, k, jh] = cheek
    // optional 8th cheek value jh (Fuku): the jaw ellipsoid is stretched up by jh (straight sides, elliptical bottom)
    const jaw = (jx) => jh == null ? ell(x, y, z, jx, cy, cz, rx, ry, rz) : ell(x, y - Math.min(Math.max(y - cy, 0), jh), z, jx, cy, cz, rx, ry, rz)
    let h = ell(x, y, z, 0, 0, 0, ...hr); for (const L of [cranium, chin, ...lumps]) if (L) { const [cy, cz, rx, ry, rz, k, lx = 0] = L; h = smin(h, lx ? Math.min(ell(x, y, z, -lx, cy, cz, rx, ry, rz), ell(x, y, z, lx, cy, cz, rx, ry, rz)) : ell(x, y, z, 0, cy, cz, rx, ry, rz), k) } // optional 7th value lx: a mirrored pair at ±lx
    h = smin(h, Math.min(jaw(-cx), jaw(cx)), k)
    const fade = mfade * x * x
    for (const [my, mz, a, b, c, mk, r] of midface) h = smin(h, (r != null ? ocol(x, y, z, 0, my, mz, a, b, c, r) : ell(x, y, z, 0, my, mz, a, b, c)) + fade, mk)
    return h } }
export const headSDF = makeHeadSDF()
