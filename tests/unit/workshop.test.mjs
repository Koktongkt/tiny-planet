import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,migrate} from '../../src/save/schema.js'
import {projects,check,finish,learned,output,places,stations} from '../../src/making/projects.js'
import {slot} from '../../src/ui/bag/artIndex.js'
import {lessons} from '../../src/collections/fieldLessons.js'
test('all making patterns have a station, reachable recipe and illustrated inventory output',()=>{
  assert.equal(projects.length,80)
  assert.equal(places.size,25)
  assert.equal(stations.length,16)
  for(const p of projects){
    const s=fresh(),book=lessons(r=>{s.unlocked['plan:'+r.id]=true})
    assert.ok(slot(output(p.id)),p.id)
    assert.deepEqual(slot(p.id),slot(output(p.id)),p.id)
    for(const [key] of p.needs)assert.ok(slot(key),p.id+' needs '+key)
    for(const [key,n] of p.needs){
      s.inv[output(key)]=n
      book.find(key)
    }
    if(p.gift||p.study||p.quest)assert.equal(learned(s,p),false)
    if(p.gift)book.gift(...p.gift)
    if(p.study)book.study(p.study[0])
    if(p.quest)for(let n=1;n<=4;n++)book.progress(p.id,n)
    assert.equal(learned(s,p),true,p.id)
    const before=JSON.stringify(s)
    assert.equal(finish(s,p,'elsewhere'),false)
    assert.equal(JSON.stringify(s),before)
    assert.equal(finish(s,p,p.station),true,p.id)
    const id=output(p.id)
    assert.equal(s.crafted,1)
    assert.ok(s.tools[id]||s.inv[id]===1||p.id==='bridge'&&s.unlocked.bridge)
    assert.ok(s.seen[id])
    assert.equal(finish(s,p,p.station),false)
    assert.equal(migrate(JSON.parse(JSON.stringify(s))).crafted,1)
  }
})
test('processed goods feed downstream projects, spare quantities remain and the drawer is never spent',()=>{
  const s=fresh(), get=id=>projects.find(p=>p.id===id)
  s.inv={wheat:3,water:1};s.personal.drawer={wheat:6}
  assert.equal(finish(s,get('flour'),'Windmill'),true)
  assert.equal(check(s,get('flour'),'Windmill'),'Missing materials')
  assert.equal(finish(s,get('noodle'),'Mill worktable'),true)
  assert.deepEqual(s.inv,{wheat:1,noodle:1})
  assert.equal(s.personal.drawer.wheat,6)
  assert.equal(s.crafted,2)
})
