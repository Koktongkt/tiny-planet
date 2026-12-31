import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Group} from 'three'
import {fresh,migrate} from '../../src/save/schema.js'
import {lessons} from '../../src/collections/fieldLessons.js'
import {shareMeal,options,things,nearby,giftLesson,giftAllowed,finishOuting} from '../../src/systems/social.js'
import {keepCatch,landingChoice} from '../../src/systems/fish.js'
import {donate} from '../../src/systems/collection.js'
import {PROFILES} from '../../src/talk/profiles.js'
import {accept,deliver} from '../../src/systems/errands.js'
import {lessonSites} from '../../src/systems/lessonSites.js'
const restore=s=>migrate(JSON.parse(JSON.stringify(s)))
test('social teaching recognises all gift teachers and perfect equivalents, once across reloads',()=>{
 const s=fresh(),notes=[],book=lessons(p=>notes.push(p.id),s)
 const gifts=book.recipes.filter(p=>p.gift)
 assert.equal(gifts.length,19)
 for(const r of gifts){
   const [person,item]=r.gift
   assert.ok(Object.values(PROFILES).some(p=>p.name===person),person)
   giftLesson(book,'Someone else',item,0)
   assert.equal(book.known.has(r.id),false)
   giftLesson(book,person,item,0)
   assert.ok(s.unlocked['plan:'+r.id])
 }
 const again=lessons(p=>notes.push(p.id),restore(s))
 again.gift('Koharu','acorn_cookie_perfect')
 assert.equal(notes.length,19)
 assert.ok(giftAllowed('basket'))
 assert.ok(!giftAllowed('rod')&&!giftAllowed('sickle'))
 const perfect=lessons()
 perfect.gift('Jiro','onigiri_perfect')
 assert.ok(perfect.known.has('carp'))
})
test('multi-day gifts, different tea guests and distinct gate checks survive saving',()=>{
 const s=fresh(),b=lessons(undefined,s)
 giftLesson(b,'Kiko','jam',0)
 giftLesson(b,'Kiko','jam',0)
 assert.equal(b.count('tart'),1)
 s.inv={teacup:2,pine_tea_perfect:1,jam:3}
 assert.ok(shareMeal(s,'baker','teacup',b))
 assert.equal(shareMeal(s,'baker','teacup',b),false)
 assert.equal(s.inv.teacup,1)
 b.progress('goldbowl',0)
 const saved=restore(s),book=lessons(undefined,saved)
 giftLesson(book,'Kiko','jam',1)
 for(const a of lessonSites)book.progress(a.id,a.token)
 assert.equal(new Set(lessonSites.map(a=>a.pos.toArray().join())).size,5)
 assert.ok(shareMeal(saved,'angler','pine_tea_perfect',book))
 for(const id of ['loaf','tart','springcup','goldbowl'])assert.ok(book.known.has(id),id)
 assert.equal(saved.friends.list.baker.hearts,.5)
})
test('starred supplies, wrong person and stale requests cannot be spent',()=>{
 const s=fresh(),book=lessons(undefined,s)
 s.inv={teacup:1,berries:4}
 s.satchel.favourites=['teacup','berries']
 assert.equal(shareMeal(s,'baker','teacup',book),false)
 s.errands.list=[{id:'b',day:0,npcId:'baker',wants:[{itemId:'berries',count:4}],reward:{coins:2}}]
 assert.ok(accept(s.errands,'b'))
 const requests=()=>options(s,'baker','Kiko',book).requests
 assert.equal(requests()[0].ready,false)
 assert.equal(options(s,'farmer','Tetsuo',book).requests.length,0)
 s.satchel.favourites=[]
 s.day++
 assert.deepEqual(requests(),[])
 s.day--
 assert.equal(requests()[0].ready,true)
 assert.equal(deliver(s.errands,'b',s.inv).coins,2)
 assert.equal(deliver(s.errands,'b',s.inv),null)
})
test('a companion needs to be present, free and near, one reward per day',()=>{
 const player={wPos:new Vector3()},actor={ready:true,obj:new Group(),w:{}}
 assert.ok(nearby(actor,player))
 actor.w.event=true
 assert.ok(!nearby(actor,player))
 actor.w.event=false
 actor.st={gift:true}
 assert.ok(nearby(actor,player),'still pleased about a gift, and free to do more together')
 actor.obj.position.x=3
 assert.ok(!nearby(actor,player))
 const s=fresh()
 assert.ok(finishOuting(s,'angler','minnow'))
 assert.ok(!finishOuting(restore(s),'angler','koi'))
 assert.equal(s.friends.list.angler.hearts,.5)
 assert.deepEqual(s.inv,{})
})
test('keep, release and give are mutually exclusive, and any other action leaves the choice open',()=>{
 for(const action of ['keep','release','donate']){
   const s=fresh()
   s.inv.koi=2
   keepCatch(s,{fishId:'koi',size:54},id=>s.inv[id]++)
   const choice=landingChoice(s,'koi')
   assert.equal(choice('photo'),false)
   assert.equal(s.inv.koi,3)
   assert.equal(choice('donate',()=>false),false)
   assert.ok(choice(action,id=>donate(s.museum,id,s.inv,s.day)))
   assert.equal(choice('release'),false)
   assert.equal(s.inv.koi,action==='keep'?3:2)
   assert.equal(s.museum.donated.koi,action==='donate'?0:undefined)
   assert.equal(restore(s).fish.koi.best,54)
 }
})

const ids=(...a)=>things(...a).map(t=>t.id)
test('the talk box offers only what leads somewhere',()=>{
 const s=fresh(),book=lessons(undefined,s)
 assert.deepEqual(ids(s,'grandma','Grandma Fuku',book),book.recipes.some(r=>r.gift?.[0]==='Grandma Fuku'||r.quest?.[0]==='Grandma Fuku')?['gift','learn']:['gift'])
 s.friends.list.grandma={npcId:'grandma',hearts:1,giftedToday:true}
 assert.ok(!ids(s,'grandma','Grandma Fuku',book).includes('gift'),'one gift a day')
 assert.ok(!ids(s,'angler','Jiro',book).includes('fish')&&ids(s,'angler','Jiro',book,{canFish:true}).includes('fish'))
 finishOuting(s,'angler','minnow')
 assert.ok(!ids(s,'angler','Jiro',book,{canFish:true}).includes('fish'),'one cast a day')
 assert.ok(ids(s,'scholar','Professor Hoshino',book).includes('museum')&&!ids(s,'cook','Daikichi',book).includes('museum'))
})
test('eating together shows the dish she carries, once a day',()=>{
 const s=fresh(),book=lessons(undefined,s),meal=()=>things(s,'cook','Daikichi',book).find(t=>t.id==='meal')
 assert.equal(meal(),undefined)
 s.inv={soup:1,wood:3}
 assert.deepEqual(meal(),{id:'meal',label:'Eat together',art:'soup',ready:false})
 s.satchel.favourites=['soup'];assert.equal(meal(),undefined)
 s.satchel.favourites=[];shareMeal(s,'cook','soup',book);s.inv={soup:1}
 assert.equal(meal(),undefined)
})
test('Learn stays while they have something to teach, and is ready when she has what it needs',()=>{
 const s=fresh(),book=lessons(undefined,s),learn=(npc='baker',person='Kiko')=>things(s,npc,person,book).find(t=>t.id==='learn')
 assert.equal(learn().ready,false)
 s.inv={jam:1};assert.equal(learn().ready,true)
 s.satchel.favourites=['jam'];assert.equal(learn().ready,false,'a starred jar stays hers')
 s.satchel.favourites=[];s.friends.list.baker={npcId:'baker',hearts:0,giftedToday:true}
 assert.equal(learn().ready,false,'a lesson gift is the gift of the day')
 for(const r of book.recipes.filter(r=>r.gift?.[0]==='Kiko'||r.quest?.[0]==='Kiko'))book.known.add(r.id)
 assert.equal(learn(),undefined)
 const study=book.recipes.find(r=>r.study&&r.id==='tile')
 assert.ok(study&&!learn('scholar','Professor Hoshino').ready)
 s.museum.donated[study.study[0]]=0
 assert.equal(learn('scholar','Professor Hoshino').ready,true,'a donated original can still be studied')
})
test('a favour shows from the day the note is up, and is ready when she can hand it over',()=>{
 const s=fresh(),book=lessons(undefined,s),favour=()=>things(s,'baker','Kiko',book).find(t=>t.id==='favour')
 assert.equal(favour(),undefined)
 s.errands.list=[{id:'b',day:0,npcId:'baker',wants:[{itemId:'berries',count:4}],reward:{coins:2}}]
 assert.deepEqual(favour(),{id:'favour',label:'Favour',art:'berries',ready:false})
 accept(s.errands,'b');s.inv={berries:4}
 assert.equal(favour().ready,true)
 deliver(s.errands,'b',s.inv);assert.equal(favour(),undefined)
})
