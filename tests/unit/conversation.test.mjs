import test from 'node:test'
import assert from 'node:assert/strict'
import { line as cue } from '../../src/talk/chats/pick.js'
import { PROFILES, passingLine } from '../../src/talk/profiles.js'
import { emotions } from '../../src/audio/villagerVoices.js'
import { delivery } from '../../src/audio/conversation.js'

const reply = (text,previous) => delivery({pages:[text],greetingPage:-1},0,previous)

test('every resident has varied readings and retains ordinary speech',()=>{
  for (const {name,lines} of Object.values(PROFILES)) {
    const text = Object.values(lines).flat()
    const feelings = new Set()
    for (const line of text) {
      const {text:words,feel} = cue(line), {feeling,level} = delivery({pages:[words],emotions:[feel],greetingPage:-1},0)
      assert.ok(emotions.includes(feeling),name)
      assert.ok(level >= .86 && level <= 1,name)
      assert.ok(words.length <= 130 && !/[—–']| - /.test(words),words)
      feelings.add(feeling)
    }
    assert.ok(feelings.has('chat') && feelings.size >= 3,name)
  }
})

test('subtext, questions, hushed remarks and one-page responses',()=>{
  assert.equal(reply('Pip’s nose tickles! He can smell the cookie crumbs on my fingers.').feeling,'laugh')
  assert.equal(reply('Shh!').feeling,'chat')
  assert.ok(reply('Shh!').level < reply('Sure.').level)
  assert.equal(reply('Thank you.').feeling,'happy')
  assert.equal(reply('How can I help?').feeling,'curious')
  assert.equal(reply('New prose.').feeling,'chat')
  assert.equal(reply('constructor').feeling,'chat')
})

test('a passing remark is about what they are doing, and is never read as a greeting',()=>{
  for (const [key,profile] of Object.entries(PROFILES)) {
    for (const stage of Object.keys(profile.lines)) {
      const lines = passingLine(key,{period:'day',stage})
      assert.equal(lines.pages.length,1,key)
      assert.ok(profile.lines[stage].some(l=>cue(l).text===lines.pages[0]),key+' '+stage)
      assert.equal(lines.name,profile.name)
      assert.notEqual(delivery(lines,0).feeling,'hello',key+' '+lines.pages[0])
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
