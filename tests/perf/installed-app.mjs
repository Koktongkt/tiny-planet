import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const recipes=JSON.parse(readFileSync(new URL('../../src/collections/islandPlan.json',import.meta.url))).length
const b=await chromium.launchPersistentContext('',{channel:'chromium',headless:false,viewport:null,args:['--window-size=440,880','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
try{
  const url='http://localhost:4173/'
  const browser=b.browser()
  const api=browser?await browser.newBrowserCDPSession():await b.newCDPSession(b.pages()[0])
  await api.send('PWA.install',{manifestId:url,installUrlOrBundleUrl:url})
  console.log('PWA installation complete')
  await api.send('PWA.changeAppUserSettings',{manifestId:url,displayMode:'standalone'})
  const started=b.waitForEvent('page',{timeout:60000})
  console.log(await api.send('PWA.launch',{manifestId:url,url:url+'?enter&out&t=day&fastboot&at=meadow'}))
  const page=await started
  page.setDefaultTimeout(600000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.waitForLoadState('domcontentloaded')
  console.log('Launched',page.url(),await page.evaluate(()=>matchMedia('(display-mode: standalone)').matches))
  await page.waitForFunction(()=>window.__game?.G?.making&&window.__loadMarks?.game&&window.__calls>0&&!document.getElementById('ld'))
  const data=await page.evaluate(()=>{
   const {L,G}=window.__game
   const extra=L.spots.filter(s=>s.extra)
   return {standalone:matchMedia('(display-mode: standalone)').matches,extra:extra.length,missing:extra.filter(s=>s.n===s.stand).map(s=>s.id),review:!!window.__fields,stove:!!G.making.cookbook,bench:!!G.making.bench,records:G.fieldBook.recipes.length,calls:window.__calls}
  })
  console.log(data)
  await page.evaluate(()=>window.__game.G.making.browse('flour'))
  await page.locator('.mk').waitFor()
  await page.getByText('Wheat flour',{exact:true}).first().waitFor({state:'attached'})
  console.log('Workshop opened')
  await page.evaluate(()=>window.__game.G.making.cookbook('soup',true))
  await page.getByRole('dialog',{name:'Cottage cookbook'}).first().waitFor({state:'attached',timeout:90000})
  console.log('Kitchen opened')
  assert.ok(data.extra===53&&data.stove&&data.bench&&data.standalone&&!data.review&&data.records===recipes)
  assert.deepEqual(data.missing,[])
  assert.deepEqual(errors,[])
  await api.send('PWA.uninstall',{manifestId:url})
}finally{await b.close()}
