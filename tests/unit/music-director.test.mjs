import test from 'node:test'
import assert from 'node:assert/strict'
import { createDirector, lightPeriod } from '../../src/audio/music/director.js'

const day = { loc: 'outdoor', phase: 0, rain: 0 }
test('each district needs a continuous stay, and orbit does not count', () => {
  for (const [region, id] of Object.entries({village:'03',forest:'04',harbour:'05',lake:'06',meadow:'13',farm:'14',terraces:'15',peak:'16'})) {
    const {next} = createDirector()
    const here = {...day, region}
    assert.equal(next(here, 0), '01')
    assert.equal(next({...here, orbit:true}, 23), '01')
    assert.equal(next(here, 30), '01')
    assert.equal(next(here, 53), '01')
    assert.equal(next(here, 54), id)
    assert.equal(next(day, 55), id)
  }
})
test('morning, sunset and night follow the wrapped world clock, rain has hysteresis', () => {
  const {next} = createDirector()
  assert.equal(lightPeriod(-Math.PI, 'day'), 'night')
  for (const [t,phase,id] of [[0,-.45,'10'],[1,0,'01'],[2,.5,'07'],[3,1,'08'],[4,3.55,'10']])
    assert.equal(next({...day,phase:phase*Math.PI},t),id)
  for (const [t,rain,id] of [[5,.4,'10'],[6,.6,'12'],[7,.3,'12'],[8,.2,'10']])
    assert.equal(next({...day,phase:-.45*Math.PI,rain},t),id)
})
test('silent intervals alternate daytime themes and activities interrupt silence', () => {
  const d = createDirector(()=>.5)
  assert.equal(d.next(day,0),'01')
  for (const [t,id] of [[42,'02'],[124,'11']]) {
    assert.equal(d.next(day,t,true),null)
    assert.equal(d.next(day,t+39),null)
    assert.equal(d.next(day,t+40),id)
  }
  assert.equal(d.next(day,206,true),null)
  for (const [i,[loc,id]] of [['house','09'],['house','20'],['museum','17'],['train','18'],['outdoor','19']].entries())
    assert.equal(d.next({loc,sleeping:i===1,sailing:true,rain:1},207+i),id)
})
