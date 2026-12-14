// Run with Vite or a standalone copy of the travel studio.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:600,height:455}})
  await page.goto((process.argv[2]||'http://localhost:5190/travelstudio.html')+'?manual&actions')
  await page.waitForFunction(()=>!!window.travelShot,null,{timeout:120000})
  for(const face of [null,'happy','blink','sleepy','excited','focus','laugh']){
    const eyes=await page.evaluate(face=>{
      window.__chibiFace=face
      window.travelShot(1.2)
      return window.umeEyes()
    },face)
    assert.equal(eyes.length,2)
    for(const values of eyes)assert.deepEqual(values,[0,1])
    console.log(face||'wave',eyes)
  }
}finally{await browser.close()}
