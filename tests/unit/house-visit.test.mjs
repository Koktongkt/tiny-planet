import test from 'node:test'
import assert from 'node:assert/strict'
import { newVisit, stepVisit, finishVisit, meet, dogGreeting, catGreeting } from '../../src/pets/houseVisit.js'

const kitty = () => ({state:'wander',y:0,ball:{held:false}})
const yes = () => .05
test('Pip stays outdoors by default, and decides just once at the porch', () => {
  const v = newVisit()
  let rolls = 0
  const no = () => { rolls++; return .8 }
  for (let i=0; i<300; i++) {
    assert.equal(stepVisit(v,.05,false,true,true,no),false)
    assert.equal(stepVisit(v,.05,true,false,true,no),false)
    assert.equal(stepVisit(v,.05,true,true,false,no),false)
  }
  assert.equal(rolls,0)
  for (let i=0; i<300; i++) assert.equal(stepVisit(v,.05,true,true,true,no),false)
  assert.equal(rolls,1)
  stepVisit(v,.05,true,false,true,no)
  assert.ok(stepVisit(v,.05,true,true,true,yes))
  assert.ok(v.duration >= 35 && v.duration <= 50)
})

test('visits end at the door or on player exit, with an outdoor cooldown', () => {
  const v = newVisit()
  stepVisit(v,.05,true,true,true,yes)
  stepVisit(v,v.duration,true,true,true,yes)
  assert.ok(v.leaving)
  finishVisit(v)
  assert.equal(v.active,false)
  stepVisit(v,1,false,false,true,yes)
  assert.equal(stepVisit(v,148,true,true,true,yes),false)
  assert.ok(stepVisit(v,2,true,true,true,yes))
  assert.equal(stepVisit(v,.05,false,true,true,yes),false)
  assert.equal(v.door,false)
  assert.equal(v.pair,null)
})

test('Mochi has to be available and both must arrive before an exchange', () => {
  const v = newVisit(), c = kitty()
  assert.equal(meet(v,c,.1,true),null)
  stepVisit(v,5,true,true,true,yes)
  for (const state of ['eat','nap','join','petted','chase']) assert.equal(meet(v,{...c,state},.05,true),null)
  assert.equal(meet(v,{...c,hop:{}},.05,true),null)
  assert.equal(meet(v,c,.05,false),null)
  const pair = meet(v,c,.05,true)
  pair.dogReady = true
  assert.equal(meet(v,c,.5,true).t,0)
  pair.catReady = true
  assert.equal(meet(v,c,.5,true).t,.5)
  c.bowl = 1
  assert.equal(meet(v,c,.05,true),null)
  assert.equal(meet(v,kitty(),.05,true),null)
})

test('an affectionate lick and a paw tap lead into a startled hop and bow', () => {
  const dog = {}, cat = {}
  dogGreeting(dog,.8); catGreeting(cat,.8)
  assert.ok(dog.tongue > .9 && cat.purr > .5)
  catGreeting(cat,2.2); dogGreeting(dog,2.52)
  assert.ok(cat.pawR > .9 && dog.hop > .03)
  dogGreeting(dog,3.2)
  assert.ok(dog.crouch > .8)
  catGreeting(cat,4.2); dogGreeting(dog,4.2)
  assert.equal(cat.pawR + dog.hop + dog.crouch + dog.tongue,0)
})
