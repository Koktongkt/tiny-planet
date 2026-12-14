import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
const [out='travel-frames',url='http://localhost:5190']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  for(const farm of [false,true]){
    const page=await browser.newPage({viewport:{width:960,height:728}})
    page.on('pageerror',e=>console.error(e))
    await page.goto(url+'/travelstudio.html?manual'+(farm?'&farm':''))
    await page.waitForFunction(()=>window.travelShot!==undefined)
    for(let i=-3;i<120;i++){
      const data=await page.evaluate(t=>window.travelShot(t),Math.max(0,i/20))
      if(i>=0)writeFileSync(out+'/'+(farm?'b':'a')+i+'.png',Buffer.from(data.split(',')[1],'base64'))
    }
    await page.close()
  }
}finally{await browser.close()}
