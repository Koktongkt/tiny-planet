// A tile of sand and embedded grit. The alpha channel exposes the actual terrain at the verge.
import * as THREE from 'three'
import { mulberry32 } from './scatter.js'

export function trailTexture() {
  const width = 256, height = 512, rng = mulberry32(31791)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d'), pixels = ctx.createImageData(width,height)
  for (let y=0; y<height; y++) {
    const t = y / height * Math.PI * 2
    const edge = side => 11 + 5*Math.sin(3*t+side) + 3*Math.cos(7*t+side*4) + 2*Math.sin(17*t+side)
    const left=edge(1), right=edge(-1)
    for(let x=0; x<width; x++) {
      const shoulder = Math.abs(2*x/width-1)
      const cloud = Math.sin(x*.052 + 2*Math.sin(t*2)) * Math.cos(t*3 + x*.013)
      const grain = (rng()-.5)*(13+8*shoulder)
      const v = Math.round(249 + cloud*3.5 + grain)
      const i = (y*width+x)*4
      pixels.data[i]=v; pixels.data[i+1]=v; pixels.data[i+2]=v
      pixels.data[i+3]=Math.min(x-left,width-x-right) > rng()*2 ? 255 : 0
    }
  }
  ctx.putImageData(pixels,0,0)
  ctx.globalCompositeOperation='source-atop'
  for(let i=0;i<1500;i++) {
    const x=rng()*width, y=rng()*height, edge=Math.abs(2*x/width-1)
    if(rng()>.18+.72*edge*edge) continue
    const size=.35+rng()*(.4+1.4*edge)
    ctx.fillStyle=rng()<.55?'rgba(102,85,68,.30)':'rgba(255,249,228,.58)'
    ctx.beginPath();ctx.ellipse(x,y,size*1.65,size,.8*rng(),0,Math.PI*2);ctx.fill()
  }
  // Sparse, low tongues of turf grow into either shoulder. The cutouts inherit local grass colour.
  ctx.globalCompositeOperation='destination-out'
  ctx.fillStyle='#000'
  for (let i=0;i<140;i++) {
    const side=i%2?1:-1, y=rng()*height, t=y/height*Math.PI*2
    const lip=11+5*Math.sin(3*t+side)+3*Math.cos(7*t+side*4)+2*Math.sin(17*t+side)
    const x=side===1?lip:width-lip, length=2+rng()*5
    ctx.beginPath();ctx.moveTo(x-side*3,y-1.5);ctx.lineTo(x+side*length,y+length*.65);ctx.lineTo(x-side*2,y+1.8);ctx.fill()
  }
  const texture=new THREE.CanvasTexture(canvas)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.wrapT=THREE.RepeatWrapping
  texture.anisotropy=4
  return texture
}
