import {test,expect} from '@playwright/test'
import {boot,watchErrors} from './helpers.js'

test('both outdoor bee residents offer dialogue and register first meetings',async({page})=>{
  test.setTimeout(480000)
  const errors=watchErrors(page)
  await boot(page,'?enter&nosave&t=day&out&at=bee-day')
  await page.waitForFunction(()=>window.__sb&&window.__talk?.locals?.filter(n=>n.ready).length===2,null,{timeout:90000})
  for(const key of ['mitsuki','koharu']){
    // Approach from the side away from the other resident.
    await page.waitForFunction(key=>{
      const p=window.__player,actors=window.__talk.locals
      const who=actors.find(a=>a.key===key),other=actors.find(a=>a.key!==key)
      if(!who?.ready||!other)return false
      // Send E on the frame that offers this resident. Either walker may
      // become the nearest by the time a second browser command arrives.
      if(window.__talk.near===who&&window.__talk.nearD<.39){
        const event={code:'KeyE',key:'e',bubbles:true,cancelable:true}
        document.dispatchEvent(new KeyboardEvent('keydown',event))
        document.dispatchEvent(new KeyboardEvent('keyup',event))
        return true
      }
      const side=who.n.clone().sub(other.n).projectOnPlane(who.n).normalize()
      p.n.copy(who.n).addScaledVector(side,.29/who.obj.position.length()).normalize()
      p.fwd.copy(side).negate().projectOnPlane(p.n).normalize()
      return false
    },key,{timeout:60000})
    await expect(page.getByRole('dialog',{name:new RegExp(key,'i')})).toBeVisible()
    expect(await page.evaluate(key=>window.__game.G.s.friends.list[key]?.metDay!=null,key)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(page.locator('.tk-box')).toBeHidden()
  }
  errors.check()
})
