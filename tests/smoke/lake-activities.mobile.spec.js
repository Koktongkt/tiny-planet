import {test,expect} from '@playwright/test'
import {boot,watchErrors,tapWorldBubble} from './helpers.js'
import {bankSeat} from '../../src/world/lakeBank.js'
import {landing,launch,forward,ruins,lake,navigable,waterRadius} from '../../src/world/lakeRide.js'

test('lake touch actions cover the bank, skiff, seal, fish and return',async({page})=>{
  test.setTimeout(560000)
  const errors=watchErrors(page)
  await boot(page,'?enter&nosave&t=day&weather=clear&out')
  const near=()=>page.evaluate(()=>window.__game.G.near?.id)
  const button=name=>page.getByRole('button',{name,exact:true})
  async function place(n){
    await page.evaluate(([n,f])=>{
      const p=window.__player
      p.n.fromArray(n);p.fwd.fromArray(f).projectOnPlane(p.n).normalize();p.face.copy(p.fwd)
      p.h=p.vy=p.gs=p.move=0;p.target=null
      window.__camBehind()
    },[n.toArray(),forward.toArray()])
  }
  // Use the quiet day to test a clear throwing lane, independent of the encounter clock.
  await page.evaluate(()=>{window.__game.G.s.day=3})
  await place(bankSeat.approach)
  await expect.poll(()=>page.evaluate(()=>window.__game.G.near?.verb)).toBe('Sit on')
  await page.evaluate(()=>window.__game.G.near.act())
  await expect(button('Skip a stone')).toBeVisible({timeout:90000})
  await button('Skip a stone').tap({timeout:60000})
  await expect(button('Skip a stone')).toBeHidden()
  await page.evaluate(()=>window.__game.G.near.act())
  await expect.poll(()=>page.evaluate(()=>!!window.__player.marketSeat)).toBe(false)
  await place(landing)
  await tapWorldBubble(page,'Board the rowboat')
  await expect.poll(()=>page.evaluate(()=>window.__player.rowing?.castOff),{timeout:90000}).toBe(1)
  const approach=lake.clone().projectOnPlane(ruins).normalize()
  await place(ruins.clone().multiplyScalar(waterRadius).addScaledVector(approach,1.8).normalize())
  await expect.poll(near).toBe('lake-inspect')
  await expect(button('Alight at the pier')).toHaveCount(0)
  await page.evaluate(()=>window.__game.G.near.act())
  expect(await page.evaluate(()=>Number.isFinite(window.__player.rowing.inspected))).toBe(true)
  const spots=await page.evaluate(()=>window.__layout.spots.filter(s=>s.item==='fish'&&s.zone==='lake').map(s=>s.n.toArray()))
  const water=spots.flatMap(v=>[.09,.16,.24,.29].map(t=>lake.clone().fromArray(v).lerp(lake,t).normalize())).find(n=>navigable(n)&&n.angleTo(ruins)*waterRadius>2)
  expect(water).toBeTruthy()
  await place(water)
  await expect.poll(near).toMatch(/^fish-lake-/)
  await page.evaluate(()=>{window.__game.G.s.tools.rod=true})
  await page.keyboard.press('e')
  await expect.poll(()=>page.evaluate(()=>window.__game.G.ui.fish?.spot)).toMatch(/^fish-lake-/)
  await page.keyboard.press('Escape')
  await expect.poll(()=>page.evaluate(()=>window.__game.G.ui.fish)).toBeNull()
  await place(launch)
  await expect.poll(near).toBe('lake-land')
  await tapWorldBubble(page,'Alight at the pier')
  expect(await page.evaluate(()=>window.__player.rowing)).toBeNull()
  errors.check()
})
