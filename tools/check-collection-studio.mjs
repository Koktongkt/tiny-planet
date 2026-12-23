import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {references} from '../src/collections/catalogue.js'

const browser=await chromium.launch({
  executablePath: process.env.PW_CHROMIUM || undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage({viewport:{width:720,height:640}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=process.argv[2] || 'http://localhost:5190/collectionstudio.html'
  await page.goto(url)
  await page.waitForSelector('output[data-anchor=true]',{timeout:90000})
  const rows=await page.evaluate(async()=>{
    const el=document.querySelector('output'), slider=document.querySelector('input'), picker=document.querySelector('select')
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const results=[]
    for(const option of picker.options){
      picker.value=option.value
      picker.dispatchEvent(new Event('change',{bubbles:true}))
      for(let i=0;i<90 && el.dataset.item!==option.value;i++)await frame()
      if(el.dataset.item!==option.value)throw Error('Selection failed: '+option.value)
      document.querySelector('#grip').click()
      for(let i=0;i<4;i++)await frame()
      assertFrame()
      function assertFrame(){if(Math.abs(Number(el.dataset.t)-Number(slider.value)/1000)>.00001)throw Error('Stale frame for '+option.value)}
      const grip=Number(el.dataset.palm)
      slider.value=940
      await frame()
      await frame()
      assertFrame()
      results.push({id:option.value,grip,bag:Number(el.dataset.bag)})
    }
    return results
  })
  console.table(rows)
  assert.deepEqual(errors,[])
  assert.deepEqual(rows.map(r=>r.id),references)
  // This checks the rig and control wiring. Inspect the printed distances alongside each model.
  for(const row of rows)assert.ok(row.grip < .01 && row.bag < .025, row.id)
  assert.equal(await page.evaluate(()=>localStorage.getItem('tinyplanet.save.v1')),null)
} finally {
  await browser.close()
}
