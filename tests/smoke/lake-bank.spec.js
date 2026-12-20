import {test,expect} from '@playwright/test'
import {boot,watchErrors} from './helpers.js'
import {bankSeat,lawn} from '../../src/world/lakeBank.js'

test('lake bank offers sitting, dipping, lying down and standing again',async({page})=>{
  test.setTimeout(420000)
  const errors=watchErrors(page)
  await boot(page,'?enter&nosave&t=day&weather=clear&out')
  async function stand(n){
    await page.evaluate(([point,face])=>{
      const p=window.__player
      p.n.fromArray(point);p.fwd.fromArray(face);p.face.copy(p.fwd)
      p.h=p.vy=p.move=p.gs=0;p.target=null
      window.__camBehind()
    },[n.toArray(),bankSeat.fwd.toArray()])
  }
  async function choose(verb){
    await expect.poll(()=>page.evaluate(()=>window.__game.G.near?.verb),{timeout:45000}).toBe(verb)
    await page.evaluate(()=>window.__game.G.near.act())
  }
  await stand(bankSeat.approach)
  await choose('Sit on')
  expect(await page.evaluate(()=>typeof window.__player.marketSeat?.pose)).toBe('function')
  await choose('Stand up')
  await stand(lawn)
  await choose('Lie down')
  expect(await page.evaluate(()=>window.__herRest)).toBe('lie')
  await choose('Get up')
  expect(await page.evaluate(()=>window.__herRest)).toBeNull()
  errors.check()
})
