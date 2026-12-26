// Night glow without lights: the dusk curve and the soft round texture shared by the bee farm and the path lanterns.
import * as THREE from 'three'
import { T } from '../common.jsx'

export const eveningGlow = () => THREE.MathUtils.smoothstep(T.night + .8 * T.dusk, .35, .93)
// a halo that fades with no visible rim against the night sky
export const softHalo = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(.9 * (1 - i / 10) ** 2.6).toFixed(3)})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
