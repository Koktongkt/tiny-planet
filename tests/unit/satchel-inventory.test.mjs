import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, migrate, SAVE_VERSION } from '../../src/save/schema.js'
import { transfer } from '../../src/home/personal.js'
import { recordGain } from '../../src/ui/bag/records.js'
import { book, carried, checklist, discovered, finds, group, known, uses, name, info, recipeById, unlock } from '../../src/ui/bag/inventory.js'

test('v9 stacks keep their contents and unknown acquisition dates', () => {
  const s=migrate({v:9,day:9,seen:{wood:true},inv:{wood:2}})
  assert.equal(s.v, SAVE_VERSION)
  assert.equal(s.inv.wood,2)
  recordGain(s,'wood')
  assert.equal(discovered(s,'wood'),undefined)
  recordGain(s,'honey')
  s.day++
  recordGain(s,'honey')
  s.satchel.favourites.push('wood')
  s.satchel.notes['Duck family']=0
  s.satchel.tracked='live-soup'
  assert.equal(discovered(s,'honey'),9)
  assert.equal(s.satchel.last.honey,3)
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).satchel,s.satchel)
})
test('guide retains zero-based records and keeps catch counts out of inventory',()=>{
  const s=fresh()
  s.fish.koi={count:4,firstDay:0,best:22}
  s.journal.relics.relic_tile={firstDay:0,count:1}
  assert.ok(known(s,'koi'))
  assert.equal(discovered(s,'koi'),0)
  assert.equal(discovered(s,'relic_tile'),0)
  assert.equal(checklist(s,{needs:[['koi',1]]})[0].have,0)
})
test('all illustrations have a plan and all plans have a checklist and unlock rule',()=>{
  const plans=book
  assert.equal(plans.length,152)
  assert.equal(new Set(book.map(r=>r.id)).size,book.length)
  assert.equal(finds.length,124)
  assert.equal(name('bamboo_shoot'),'Spring field peas')
  for(const id of finds){
    assert.ok(id==='eggshell'||plans.some(r=>uses(r,id)),id) // the eggshell is for the museum
    assert.ok(info(id).where)
  }
  for(const r of book){
    assert.ok(checklist(fresh(),r).length)
    assert.ok(unlock(r))
  }
})
test('one stack, alternative ingredients and home drawer totals stay distinct',()=>{
  const s=fresh(), recipe={needs:[[['wood','acorn'],3],['cookie',1]]}
  s.inv={wood:2,acorn:1,acorn_cookie:1}
  assert.equal(checklist(s,recipe)[1].have,1)
  assert.ok(transfer(s,'wood',true))
  const row=checklist(s,recipe)[0]
  assert.equal(row.have,2)
  assert.equal(row.stored,1)
  assert.ok(transfer(s,'wood',false))
  assert.equal(checklist(s,recipe)[0].have,3)
})

import { slot } from '../../src/ui/bag/artIndex.js'
import { catalogue } from '../../src/collections/catalogue.js'
import { relatedTo } from '../../src/ui/bag/inventory.js'
import { projects } from '../../src/making/projects.js'
import { RECIPES } from '../../src/game/recipes.js'
test('the illustrated sheets cover every inventory stack, plan, output and alternative recipe',()=>{
  for(const id of Object.keys(catalogue)) assert.ok(slot(id),id)
  for(const r of book){
    assert.ok(slot(r.icon),r.id)
    assert.equal(r.icon,r.id)
  }
  assert.equal(new Set(book.map(r=>slot(r.icon))).size,151) // birch planks share the wooden plank picture
  assert.equal(new Set(finds.map(slot)).size,124)
  assert.equal(slot('onigiri_perfect'),slot('ball'))
  assert.ok(relatedTo('onigiri').some(r=>r.id==='ball'))
})
test('a recipe tracked from the old bench list still opens its plan',()=>{
  for(const r of RECIPES)assert.ok(recipeById('live-'+r.id),r.id)
  assert.equal(recipeById('live-soup').id,'soup')
  assert.equal(recipeById('live-onigiri').id,'ball')
  assert.equal(recipeById('live-jam_sky').id,'skyjam')
  assert.equal(recipeById('live-soup_veg').id,'veg')
  assert.equal(recipeById('scarf').id,'scarf')
  assert.equal(recipeById(''),undefined)
  assert.equal(recipeById(undefined),undefined)
})
test('a landing net made before it was retired keeps its name, page and place, and nobody can make another',()=>{
  const s=migrate(JSON.parse(JSON.stringify({...fresh(),v:11,tools:{net:true},satchel:{...fresh().satchel,tracked:'net'}})))
  assert.ok(carried(s,'net'))
  assert.equal(name('net'),'Landing net')
  assert.equal(group('net'),'Tools')
  assert.match(info('net').text,/keepsake/)
  assert.equal(recipeById(s.satchel.tracked),undefined)
  assert.ok(!book.some(r=>r.id==='net')&&!projects.some(r=>r.id==='net'))
})
