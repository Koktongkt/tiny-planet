import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hookGame} from '../../src/audio/hooks.js'
import {render} from '../../src/audio/sfx.js'
import {effectLayer} from '../../src/audio/layers.js'

test('the cottage follows the visible fire and book without replaying skipped pages',()=>{
  const heard=[]
  const home={inside:true,fire:1,heat:.9,pose:{kind:'read',page:0,book:1}}
  const w={__home:home,__herNearStove:true}
  const h=hookGame({play:(k,o)=>heard.push([k,o])},w)
  const tick=t=>h.tick({},{},t)
  tick(1);tick(1.1)
  assert.equal(heard.length,1)
  assert.equal(heard[0][0],'ember')
  assert.equal(heard[0][1].vol,.9)
  w.__herNearStove=false;tick(3)
  assert.ok(heard[1][1].vol<.45)
  home.fire=0
  for(const page of [.1,.4,.6,1,1.4,1.6,2]){home.pose.page=page;tick(4+page)}
  assert.deepEqual(heard.map(([k])=>k),['ember','ember','page','page'])
  home.pose={kind:'read',book:1,page:0};tick(7)
  home.pose.page=2;tick(8)
  home.pose.book=0;home.fire=1;home.inside=false;tick(10)
  assert.equal(heard.length,4)
  assert.equal(effectLayer('ember'),'ambience')
  assert.ok(render('ember').some(x=>Math.abs(x)>.1))
})
test('a batch of birch rewards causes one inventory feedback event',()=>{
  const heard=[],inv={},w={__game:{G:{s:{inv},ui:{}}}}
  const h=hookGame({play:k=>heard.push(k)},w)
  h.tick({}, {}, 1)
  Object.assign(inv,{birch_log:2,birch_bark:1})
  h.tick({}, {}, 2);h.tick({}, {}, 3)
  assert.deepEqual(heard,['bag'])
})
