// Regenerate the first-party review texture with node tools/bake-railway-ballast.mjs
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'

// Paint at track scale once. Nine bays share a mipmapped tile so distant
// ballast blends into a single tone instead of shimmering on camera moves.
function paintBallast(){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=1152
  const c=canvas.getContext('2d')
  let seed=433
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.fillStyle='#887c70'
  c.fillRect(0,0,512,1152)
  const palette=['#b2ac9e','#c4b9a5','#a99e8e','#b6a693','#a19b92','#c9bda8','#b7b2a9']
  function chip(x,y,r){
    const tone=palette[Math.floor(rand()*palette.length)]
    const angle=rand()*Math.PI, ratio=.58+rand()*.38
    const shape=new Path2D()
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7, d=r*(.78+rand()*.35)
      shape.lineTo(Math.cos(a)*d,Math.sin(a)*d)
    }
    shape.closePath()
    for(const dy of y<20?[0,1152]:y>1132?[0,-1152]:[0]){
      c.save()
      c.translate(x,y+dy)
      c.rotate(angle)
      c.scale(1,ratio)
      c.fillStyle='#5b4c414f'
      c.fill(shape)
      c.scale(.91,.91)
      c.fillStyle=tone
      c.fill(shape)
      c.clip(shape)
      c.rotate(-angle)
      c.fillStyle='#fff6df38'
      c.fillRect(-r,-1.2*r,r*2,.84*r)
      c.fillStyle='#533f3426'
      c.fillRect(-r,.48*r,r*2,r)
      c.restore()
    }
  }
  for(const spacing of [7,15]){
    for(let y=0;y<1152;y+=spacing)for(let x=0;x<512;x+=spacing){
      chip(x+rand()*spacing,(y+rand()*spacing)%1152,spacing*(.53+rand()*.54))
    }
  }
  for(let i=0;i<=9;i++){
    const y=i*128
    const shade=c.createLinearGradient(0,y-43,0,y+43)
    for(const [stop,alpha] of [[0,0],[.26,.33],[.74,.33],[1,0]])
      shade.addColorStop(stop,'rgba(63,42,32,'+alpha+')')
    c.fillStyle=shade
    c.fillRect(129,y-43,254,86)
  }
  for(const x of [178,334]){
    const shade=c.createLinearGradient(x-25,0,x+25,0)
    shade.addColorStop(0,'#49392a00')
    shade.addColorStop(.5,'#49392a78')
    shade.addColorStop(1,'#49392a00')
    c.fillStyle=shade
    c.fillRect(x-25,0,50,1152)
  }
  // Tint only the shoulder. Keep the middle, sleeper shadows and gauge intact.
  // Use the terrain underneath for the last few pixels instead of a painted
  // green border. Everything is baked into the existing colour map.
  const pixels=c.getImageData(0,0,512,1152)
  const clamp=v=>Math.min(1,Math.max(0,v))
  for(let y=0;y<1152;y++){
    for(const mirror of [0,1]){
      const angle=2*Math.PI*y/1152+mirror*2.6
      const reach=54+10*Math.sin(7*angle)+8*Math.sin(15*angle)+4*Math.sin(48*angle)
      for(let j=0;j<96;j++){
        const index=4*(512*y+(mirror?511-j:j))
        const cover=clamp((reach-j+8*rand())/39)
        const moss=clamp((reach-j-8)/28)
        const shade=rand()*11-4
        const soil=[172-43*moss,148+23*moss,106-28*moss]
        for(let k=0;k<3;k++)pixels.data[index+k]=pixels.data[index+k]*(1-cover*.88)+(soil[k]+shade)*cover*.88
        if(j<reach*.54+rand()*7)pixels.data[index+3]=0
      }
    }
  }
  c.putImageData(pixels,0,0)
  for(const mirror of [0,1]){
    c.save()
    if(mirror){c.translate(512,0);c.scale(-1,1)}
    for(let i=0;i<230;i++){
      const x=28+rand()*43,y=rand()*1152
      chip(x,y,2+rand()*5)
    }
    for(let i=0;i<170;i++){
      const x=25+rand()*25,y=rand()*1152
      const ink=['#86ac56','#9ebf62','#769945','#97b656'][i%4]
      for(let k=-1;k<=1;k++){
        c.fillStyle=ink
        c.beginPath()
        c.ellipse(x+rand()*7,y+4*k,4+rand()*7,1.5+rand()*1.6,k*.61,0,2*Math.PI)
        c.fill()
      }
    }
    c.restore()
  }
  return canvas.toDataURL('image/webp',.92)
}

const browser=await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {})
try {
  const page=await browser.newPage()
  const data=await page.evaluate(paintBallast)
  if(!data.startsWith('data:image/webp;'))throw new Error('WebP encoding unavailable')
  await writeFile(new URL('../src/assets/ballast.webp',import.meta.url),Buffer.from(data.split(',')[1],'base64'))
} finally {
  await browser.close()
}
