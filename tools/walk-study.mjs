// Run against the development server. One six-villager frame per PNG.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [out='walk-study',url='http://localhost:5199',mode='all']=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1320,height:336}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('/bodystudio.html?still&face=happy&lineup&manual',url).href)
  await page.waitForFunction(()=>!!window.walkShot,null,{timeout:90000})
  mkdirSync(out,{recursive:true})
  for(const s of ['B','A','old','side','free','rear']){
    const match=['side','free','rear'].includes(s)
    if(mode==='matched'&&!match || mode==='natural'&&match)continue
    for(let i=0;i<96;i++){
      const t=i/16
      // Ramp for 0.375 s at each end. In the matched clips the walker
      // meets a blocker at 4 s, settles, then resumes after a short pause.
      const u=match&&t>=4 ? Math.max(0,Math.min(1,(t-4.75)/.25)) : 1
      const move=match&&t>=4&&t<4.25 ? 1-(t-4)*4 : Math.min(1,t/.375,(6-t)/.375,u)
      let travel=t<.375?t*t/.75:t<=5.625?t-.1875:5.625-(6-t)**2/.75
      if(match&&t>=4)travel=t<4.75?3.8125:t<5?3.8125+(t-4.75)**2/.5:travel-.875
      const f={t:travel,move}
      if(s==='rear'){
        const q=Math.min(1,Math.max(0,(t-1.25)/1.5))
        f.yaw=-90-90*q*q*(3-2*q)
        f.turn=-Math.sin(q*Math.PI)
      }
      const args=[match?'B':s,f,s==='side'?-90:s==='rear'?180:s==='free'?0:-35,s==='free'?0:'approved',match]
      const image=await page.evaluate(args=>window.walkShot(...args),args)
      if(errors.length) throw Error(errors.join('\n'))
      writeFileSync(join(out,s+i+'.png'),Buffer.from(image.split(',')[1],'base64'))
    }
  }
}finally{await browser.close()}
