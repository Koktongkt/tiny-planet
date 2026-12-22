import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:750}:{width:760,height:520}})
    const errors=[]
    page.on('pageerror',err=>{console.log(err.message);errors.push(err.message)})
    await page.addInitScript(()=>{window.__snap=1})
    const url=new URL(process.argv[2]||'http://localhost:5173/')
    url.search='?enter&nosave&out&at=store&phase=-.84&camd=.44&storeAudit'+(touch?'&touch=1':'')
    await page.goto(url.href,{timeout:180000})
    await page.waitForFunction(()=>window.__loadMarks?.game&&!document.getElementById('ld')&&window.__talk?.keeper?.ready,null,{timeout:300000})
    console.log('ready',touch,await page.evaluate(()=>[window.__storeAudit,window.__talk.near?.key,window.__talk.keeper.distance(window.__player)]))
    await page.waitForFunction(()=>window.__talk.near?.key==='masaru',null,{timeout:90000})
    page.setDefaultTimeout(90000)
    if(touch)await page.locator('.tk-bubble .tp-prompt').tap()
    else await page.keyboard.press('e')
    console.log('after input',await page.evaluate(()=>[window.__talk.open?.key,document.querySelector('.tk-bubble')?.innerText,window.__talk.nearD]))
    await page.getByRole('dialog',{name:'Talking with Masaru'}).waitFor()
    const paused=await page.evaluate(()=>window.__storeAudit.t)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    if(process.env.STORE_SHOT)await page.screenshot({path:process.env.STORE_SHOT+(touch?'-touch':'')+'.jpg',animations:'disabled'})
    assert.equal(await page.evaluate(()=>window.__storeAudit.t),paused)
    if(touch)await page.locator('.tk-x').tap()
    else await page.keyboard.press('Escape')
    await page.waitForFunction(t=>!window.__talk.open&&window.__storeAudit.t!==t,paused,{timeout:150000})
    assert.deepEqual(errors,[])
    console.log(touch?'touch':'keyboard','talk and resume passed')
    await page.close()
  }
}finally{await browser.close()}
