import test from 'node:test'
import assert from 'node:assert/strict'
import { PROFILES, buildLines } from '../../src/talk/profiles.js'
import { emotions } from '../../src/audio/villagerVoices.js'
import { readings, delivery } from '../../src/audio/conversation.js'

const reply = (text,previous) => delivery({pages:[text],greetingPage:-1},0,previous)

test('every resident has varied readings and retains ordinary speech',()=>{
  for (const {name,lines} of Object.values(PROFILES)) {
    const text = Object.values(lines).flat()
    const feelings = new Set()
    for (const line of text) {
      const {feeling,level} = reply(line)
      assert.ok(emotions.includes(feeling),name)
      assert.ok(level >= .86 && level <= 1,name)
      feelings.add(feeling)
    }
    assert.ok(feelings.has('chat') && feelings.size >= 3,name)
  }
  for (const cue of Object.values(readings)) assert.ok(cue==='soft'||emotions.includes(cue))
})

test('subtext, questions, hushed remarks and one-page responses',()=>{
  assert.equal(reply('Moon fishing is poetry. And mosquitoes.').feeling,'laugh')
  assert.equal(reply('Almost… almost…').feeling,'curious')
  assert.equal(reply('In my day the windmills were taller. Or I was smaller.').feeling,'laugh')
  assert.equal(reply('Snack? …Snack!').feeling,'happy')
  assert.equal(reply('Pip’s nose tickles! He can smell the cookie crumbs on my fingers.').feeling,'laugh')
  for (const line of ['Shh!','Mind the dust! I’m almost done with this patch.','Sleepy. Maybe.']) {
    const cue = reply(line)
    assert.equal(cue.feeling,'chat')
    assert.ok(cue.level < reply('Sure.').level)
  }
  assert.equal(reply('Thank you.').feeling,'happy')
  assert.equal(reply('How can I help?').feeling,'curious')
  assert.equal(reply('New prose.').feeling,'chat')
  assert.equal(reply('constructor').feeling,'chat')
})

test('routines and friendship inserts never turn into extra greetings',()=>{
  for (const [key,profile] of Object.entries(PROFILES)) {
    for (const stage of [undefined,...Object.keys(profile.lines).filter(k=>k!=='any')]) {
      for (const friendship of [undefined,'Oh, it’s you again! Hello, hello.']) {
        const lines = buildLines(key,{period:'day',weather:'clear',stage,friendship})
        const cues = lines.pages.map((_,i)=>delivery(lines,i).feeling)
        assert.equal(cues.filter(x=>x==='hello').length,1,key)
        const first = stage && ['cap boy','tall teen','masaru','mitsuki','koharu'].includes(key)
        if (first) assert.ok(profile.lines[stage].includes(lines.pages[0]))
        if (friendship) {
          assert.equal(lines.pages[1],friendship)
          assert.equal(cues[1],'chat')
        }
        assert.equal(cues[first ? friendship ? 2 : 1 : 0],'hello')
      }
    }
  }
})

test('automatic emotional peaks have a quieter response between them, authored beats and gifts win',()=>{
  for (const last of ['happy','surprise','sad','laugh']) {
    for (const line of ['Acorn!','Oh!','Sorry.','Heh.']) {
      assert.equal(reply(line,last).feeling,'chat')
      assert.notEqual(reply(line,'chat').feeling,'chat')
    }
    assert.equal(reply('Wanna see my rock?',last).feeling,'curious')
    assert.equal(delivery({pages:['…'],emotions:['laugh']},0,last).feeling,'laugh')
    assert.equal(delivery({gift:'dislike',emotions:['laugh']},0,last).feeling,'sad')
  }
})
