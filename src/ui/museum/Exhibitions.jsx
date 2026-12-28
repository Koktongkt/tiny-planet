// Hoshino's museum panel: Give, Collection and Rewards in the Cloud pocket look.
// Opened at the desk (Give), from the ledger while he is out (Give) or from a plinth (Collection, on that item).
import React,{useState,useReducer,useEffect,useLayoutEffect,useRef} from 'react'
import {TALK,talkActor} from '../../talk/state.js'
import {donationSound} from '../../collections/activity.js'
import portrait from './hoshino.webp'
import {offers,eligible,handOver,giveAll,tradeCost,exchange} from '../../systems/museumDesk.js'
import {goal,prizes,collected,collectionSize,earned,availablePrize,ownedPrize,claimPrize,makePrize,wearPrize,canSpend,equipped,readyPrizes,nextPrize} from '../../systems/museumRewards.js'
import {artwork} from '../bag/artStyle.js'
import art from '../bag/finds.json' with {type:'json'}
import {FISH_TEXT,PLAQUE_TEXT,HOSHINO_LINES} from '../../game/itemsC.js'
import {FISH_BY_ID} from '../../game/fishTable.js'
import {digTrail,galleries,sightings,seasonFor,evidence,exhibit,total,filed,awarded} from '../../systems/exhibitions.js'
import {turn} from '../pocket/parts.jsx'
import {tapSound} from '../pocket/taps.js'
import '../pocket/pocket.css'
import './museum.css'

const label=id=>sightings[id]?.[0]||FISH_TEXT[id]?.name||art[id]?.name||id
const Art=({id})=><i className="pk-art" aria-hidden="true" style={artwork(sightings[id]?.[1]||id)}/>
const galleryOf=id=>galleries.find(g=>g.items.includes(id))
const patron={id:'patron',title:'Museum Patron',art:'moon_crystal'}
const groups=[...galleries,patron]
const reached=(s,g)=>g===patron?collected(s):total(s,g)
const size=g=>g===patron?collectionSize:g.items.length
const target=p=>p.gallery==='patron'?collectionSize:goal(galleries.find(g=>g.id===p.gallery),p.percent)
const plural=(n,word)=>n+' '+word+(n===1?'':'s')
const preferred=(s,g)=>g.items.find(id=>eligible(s,id))||g.items.find(id=>evidence(s,id)&&!filed(s,id))||g.items.find(id=>filed(s,id))||g.items[0]
const here=(s,id)=>s.journal.relics[id]?.firstDay??s.journal.forage[id]?.firstDay??s.fish[id]?.firstDay??s.satchel.notes[sightings[id]?.[0]]??s.satchel.first[id]??s.museum.donated[id]

// Where to look. This is all an undiscovered entry may say, so it never names the item.
function hint(id){
 if(sightings[id])return sightings[id][2]
 const fish=FISH_BY_ID[id],season=seasonFor(id),zone=art[id]?.zone
 if(fish)return 'Try fishing near '+fish.spots.join(' or ')+'.'
 if(!zone||zone==='Keeper ruins')return 'Dig at the keeper sites.'
 if(season)return zone.toLowerCase()===season?'Look around in '+season+'.':zone+', in '+season+'.'
 return 'Look around '+zone+'.'
}
function story(s,id){
 if(FISH_BY_ID[id]&&s.fish[id]?.best)return 'Your best is '+s.fish[id].best+' cm, from '+plural(s.fish[id].count,'catch').replace('catchs','catches')+'.'
 const plaque=PLAQUE_TEXT[id],name=label(id)+'. '
 return plaque?(plaque.startsWith(name)?plaque.slice(name.length):plaque):hint(id)
}

function Steps({n,of}){
 return of>10?<div className="pk-bar"><i style={{width:Math.min(100,100*n/of)+'%'}}/></div>:
  <span className="pk-steps" aria-hidden="true">{Array.from({length:of},(_,i)=><i key={i} className={i<n?'on':''}/>)}</span>
}
function Galleries({list,active,pick,flagged}){
 const row=useRef()
 useEffect(()=>{row.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})},[active])
 return <nav className="mu-tabs" aria-label="Galleries" ref={row}>{list.map(g=>
  <button key={g.id} aria-label={g.title+(flagged(g)?', reward ready':'')} title={g.title} aria-pressed={active===g} onClick={()=>pick(g)}>
   <Art id={g.art}/>{flagged(g)&&<em className="pk-badge">!</em>}</button>)}</nav>
}

function Give({s,give,all,look}){
 const list=offers(s)
 const [picked,pick]=useState(null)
 const [confirm,ask]=useState(false)
 const [spot,place]=useState(null)
 const grid=useRef(),menu=useRef()
 const id=list.includes(picked)?picked:null
 // The name and the menu follow the chosen item and stay inside the page.
 useLayoutEffect(()=>{
  const el=id&&grid.current?.querySelector('[aria-pressed=true]')
  if(!el){place(null);return}
  const mid=el.offsetLeft+el.offsetWidth/2,width=el.offsetParent.clientWidth
  place({mid,top:el.offsetTop,under:el.offsetTop+el.offsetHeight+6,left:Math.max(8,Math.min(width-180,mid-86)),shift:mid<width*.3?'-28%':mid>width*.7?'-72%':'-50%'})
 },[id])
 useEffect(()=>{if(spot)menu.current?.scrollIntoView({block:'nearest'})},[spot])
 if(!list.length)return <div className="mu-body"><div className="mu-empty"><Art id="relic_bowl"/><p>{collected(s)===collectionSize?'Every display is filled.':'Nothing new in your bag right now.'}</p></div></div>
 const first=id||list[0]
 return <div className="mu-body mu-split mu-give">
  <div className="mu-main">
   <div className="pk-scroll" onClick={e=>{if(!e.target.closest('button'))pick(null)}}>
    <div className="pk-grid" ref={grid}>{list.map((k,i)=><button key={k} data-id={k} style={turn(i,5)} className="pk-item" aria-label={label(k)} title={label(k)} aria-pressed={k===id}
      onClick={()=>{ask(false);pick(k===id?null:k)}}><Art id={k}/>{s.inv[k]>1&&<em className="pk-num">{s.inv[k]}</em>}</button>)}</div>
    {id&&spot&&<><div className="pk-tip" style={{left:spot.mid,top:spot.top,transform:'translate('+spot.shift+',-86%)'}}>{label(id)}</div>
     <div className="pk-menu" ref={menu} style={{left:spot.left,top:spot.under}}>
      <button className="go" onClick={()=>give(id)}>Give</button><button onClick={()=>look(id)}>Look closer</button>
      <small>{s.inv[id]>1?'You’ll keep '+(s.inv[id]-1)+'.':'It’s your only one.'}</small></div></>}
   </div>
   {list.length>1&&<div className="mu-foot">{confirm?<><p>One of each? The rest stay in your bag.</p>
     <button className="pk-pill soft" onClick={()=>ask(false)}>No</button><button className="pk-pill" onClick={all}>Yes, give</button></>:
     <button className="pk-pill" onClick={()=>{pick(null);ask(true)}}>Give all {list.length}</button>}</div>}
  </div>
  <aside className="mu-card"><Art id={first}/><div className="mu-text"><h3>{label(first)}</h3><p>{story(s,first)}</p><p className="mu-note">{s.inv[first]>1?s.inv[first]+' in your bag':'Your only one'}</p></div>
   <div className="mu-act"><button className="pk-pill" onClick={()=>give(first)}>Give</button></div></aside>
 </div>
}

function Thanks({s,gift,look,more,rewards}){
 const {ids,ready}=gift,one=ids.length===1&&ids[0],last=galleryOf(ids.at(-1)),next=!ready.length&&nextPrize(s,last)
 const button=useRef()
 useEffect(()=>button.current?.focus({preventScroll:true}),[])
 return <div className="mu-body"><div className="mu-main">
  <div className="pk-scroll"><div className="mu-thanks" role="status">
   <div className={'mu-show'+(one?'':' many')}>{ids.slice(0,12).map(k=><Art key={k} id={k}/>)}</div>
   <div className="mu-words"><h3>{one?label(one):plural(ids.length,'new display')}</h3>
   {one?<p>{story(s,one)}</p>:ids.length>12&&<p>and {ids.length-12} more on show</p>}
   {ready.slice(0,2).map(p=><button key={p.id} className="mu-prize" onClick={()=>rewards(p.gallery)}><Art id={p.art}/><span><b>{p.name}</b><small>New reward, ready to claim!</small></span></button>)}
   {ready.length>2&&<p>and {plural(ready.length-2,'more reward')}</p>}
   {next&&<button className="mu-prize" onClick={()=>rewards(next.gallery)}><Art id={next.art}/><span><b>{next.name}</b>
     <small>{target(next)-reached(s,last)} more for {last.title}</small><Steps n={reached(s,last)} of={target(next)}/></span></button>}</div>
  </div></div>
  <div className="mu-foot"><button className="pk-pill soft" onClick={()=>look(ids[0])}>See it</button>
   <button ref={button} className="pk-pill" onClick={more}>{offers(s).length?'Give more':'Done'}</button></div>
 </div></div>
}

function Collection({s,id,select,photos,season,give,update}){
 const [pending,ask]=useState(null)
 const g=galleryOf(id),count=total(s,g),next=nextPrize(s,g),left=next?target(next)-count:0
 const seen=evidence(s,id),done=filed(s,id),can=eligible(s,id),starred=s.inv[id]>0&&s.satchel.favourites.includes(id)&&s.museum.donated[id]==null&&!done
 const albums=g.id==='life'?photos().filter(p=>p.src):[]
 const print=albums.find(p=>s.unlocked['print:'+id+':'+p.id])
 const cost=!done&&!can&&tradeCost(s,id),price=cost&&{[cost[0]]:cost[1]},day=here(s,id)
 const inSeason=g.id==='year'?g.items.filter(k=>seasonFor(k)===season).length:0,trail=g.id==='ruins'?digTrail(s):null
 const choose=k=>{ask(null);select(k)}
 function trade(){
  if(pending!==id){ask(id);return}
  if(exchange(s,id)){ask(null);update()}
 }
 const note=can?s.inv[id]+(done?' in your bag, for the tank':' in your bag'):starred?'Starred, so it stays with you. Unstar it in your satchel to give it.':
  done?(s.museum.donated[id]!=null?'On display':'In the collection')+(day!=null?' · found day '+(day+1):''):seen&&!cost&&!sightings[id]?'Bring one to Hoshino.':''
 return <div className="mu-body mu-split">
  <div className="mu-main">
   <Galleries list={galleries} active={g} pick={x=>choose(preferred(s,x))} flagged={x=>readyPrizes(s,x.id).length>0}/>
   <div className="mu-title"><h3>{g.title}</h3><p>{count} of {g.items.length}{readyPrizes(s,g.id).length?' · reward ready!':next?' · next reward in '+left:' · complete!'}</p></div>
   <div className="pk-scroll">
    <div className="pk-grid">{g.items.map((k,i)=>{const known=!!evidence(s,k),name=known?label(k):'Undiscovered'
     return <button key={k} data-id={k} style={turn(i,5)} className="pk-item" data-hidden={!known} aria-label={name} title={name} aria-pressed={k===id} onClick={()=>choose(k)}>
      <Art id={k}/>{filed(s,k)?<em className="pk-tick">✓</em>:eligible(s,k)?<em className="pk-badge">New</em>:null}</button>})}</div>
    {trail&&<details className="mu-more"><summary>{plural(trail.filter(x=>x.open).length,'dig site')} open today ▾</summary>{trail.map(x=><div key={x.i}>{x.name}<b>{x.open?'Open':'Tomorrow'}</b></div>)}</details>}
    {inSeason>0&&<p className="mu-more">{inSeason} of these {inSeason===1?'is':'are'} in season now.</p>}
   </div>
  </div>
  <aside className="mu-card" data-hidden={!seen} aria-live="polite">{print?<img className="mu-print" src={print.src} alt={label(id)}/>:<Art id={id}/>}
   <div className="mu-text"><h3>{seen?label(id):'???'}</h3><p>{seen?story(s,id):hint(id)}</p>{note&&<p className="mu-note">{note}</p>}
    {cost&&<p className="mu-note">Hoshino would swap one for {cost[1]} × {label(cost[0])}.</p>}</div>
   {can?<div className="mu-act"><button className="pk-pill" onClick={()=>give(id)}>Give</button></div>:
    seen&&!done&&sightings[id]?<div className="mu-act"><button className="pk-pill" onClick={()=>{if(exhibit(s,id))update()}}>Add</button></div>:
    cost?<div className="mu-act"><button className="pk-pill soft" disabled={!canSpend(s,price)} onClick={trade}>{pending===id?'Yes, swap':'Swap'}</button></div>:null}
   {!done&&albums.length>0&&<div className="mu-photos">{seen?'Or use a photo':'Got a photo of it?'}{albums.map(p=><button key={p.id} onClick={()=>{if(exhibit(s,id,p.id))update()}}><img alt={'Use photo from day '+(p.day+1)} src={p.src}/></button>)}</div>}
  </aside>
 </div>
}

const kinds={decor:'For your cottage',outfit:'Outfit',rod:'Fishing rod',plaque:'Plaque',neck:'Necklace',bag:'Satchel charm',head:'Hat'}
function Rewards({s,focus,pick,update}){
 const g=groups.find(x=>x.id===focus)||groups[0],n=reached(s,g)
 const act=(fn,p)=>{if(fn(s,p.id))update()}
 return <div className="mu-body"><div className="mu-main">
  <Galleries list={groups} active={g} pick={x=>pick(x.id)} flagged={x=>readyPrizes(s,x.id).length>0}/>
  <div className="mu-title"><h3>{g.title}</h3><p>{n} of {size(g)}</p></div>
  <div className="pk-scroll"><div className="mu-prizes">
   {prizes.filter(p=>p.gallery===g.id).map(p=>{
    const ready=availablePrize(s,p),got=earned(s,p),owned=ownedPrize(s,p),make=got&&p.needs&&!owned,of=target(p)
    return <article className="mu-prize" key={p.id} data-ready={ready&&!got}><Art id={p.art}/><div><b>{p.name}</b>
     {owned&&p.type==='plaque'?<input aria-label="Plaque signature" maxLength={24} placeholder="Sign your name" defaultValue={s.unlocked['museum:signature']||''} onChange={e=>{s.unlocked['museum:signature']=e.target.value;update()}}/>:
      <small>{!ready?of-n+' more':!got?(p.needs?'Recipe ready!':'Ready!'):make?Object.entries(p.needs).map(([k,c])=>Math.min(s.inv[k]||0,c)+'/'+c+' '+label(k)).join(', '):p.type==='decor'?'In your cottage’s Decorate list':kinds[p.type]}</small>}
     {!got&&<Steps n={Math.min(n,of)} of={of}/>}</div>
     {!ready?null:!got?<button className="pk-pill" onClick={()=>act(claimPrize,p)}>Claim</button>:
      make?<button className="pk-pill" disabled={!canSpend(s,p.needs)} onClick={()=>act(makePrize,p)}>Make</button>:
      ['decor','plaque'].includes(p.type)?null:<button className="pk-pill soft" onClick={()=>act(wearPrize,p)}>{equipped(s,p)?'Take off':p.type==='rod'?'Use':'Wear'}</button>}
    </article>})}</div>
   {g!==patron&&awarded(s,g)&&<details className="mu-more"><summary>{g.reward}</summary><p>{g.text}</p></details>}
  </div>
 </div></div>
}

const tabs=[['Give','relic_bowl'],['Collection','relic_lens'],['Rewards','wreath']]
export default function Exhibitions({s,initial,season,photos,close,update:save,donate,inspect=false,start,ledger=false}){
 const [tab,open]=useState(start||(inspect?'Collection':'Give'))
 const [id,select]=useState(()=>initial||preferred(s,galleries[0]))
 const [focus,pick]=useState(()=>(readyPrizes(s)[0]?.gallery)||galleryOf(id).id)
 // undefined is the first visit. Returning to Give dismisses the line without repeating it.
 const [gift,thank]=useState()
 useLayoutEffect(()=>{
  if(inspect||ledger||tab!=='Give'||gift===null)return
  const npc=talkActor('scholar')
  if(!npc)return
  const hall=!!npc.inMuseum
  const emotion=gift?(gift.line===HOSHINO_LINES.donate[2]?'laugh':'happy'):(hall?'hello':'chat')
  // Publish just the current line. Opening TALK.open would also open a second panel.
  const desk={open:npc,hall,page:0,lines:{emotions:[emotion]}}
  TALK.desk=desk
  return ()=>{if(TALK.desk===desk)TALK.desk=null}
 },[inspect,ledger,tab,gift])
 const [,refresh]=useReducer(x=>x+1,0)
 const root=useRef(),back=useRef()
 const ready=readyPrizes(s).length,n=offers(s).length
 const update=()=>{save();refresh()}
 const show=t=>{thank(null);open(t)}
 const look=k=>{select(k);show('Collection')}
 function hand(ids){
  const before=new Set(readyPrizes(s).map(p=>p.id))
  let full=''
  const one=k=>{const line=donate(k,label(k),true);if(typeof line==='string')full=line;return line}
  const given=ids==='all'?giveAll(s,one):handOver(s,ids,one)?[ids]:[]
  if(!given.length)return
  donationSound(given.length,ledger)
  thank({ids:given,ready:readyPrizes(s).filter(p=>!before.has(p.id)),
   line:full||HOSHINO_LINES.donate[collected(s)%HOSHINO_LINES.donate.length]})
  open('Give')
  update()
 }
 back.current=()=>gift?thank(null):close()
 useEffect(()=>{
  root.current?.focus({preventScroll:true})
  const exit=e=>{if(e.code==='Escape'){e.stopImmediatePropagation();back.current()}}
  window.addEventListener('keydown',exit,true)
  return ()=>window.removeEventListener('keydown',exit,true)
 },[])
 const line=gift?gift.line:n?(ledger?'Leave it on my desk! ':'Oh! ')+(n===1?'Something':n+' things')+' I don’t have yet!':
  collected(s)===collectionSize?HOSHINO_LINES.full[0]:HOSHINO_LINES.empty[1]
 // Letters typed in the plaque and Tab stay in the panel instead of opening the satchel or journal.
 return <div className="pk mu" data-tab={tab} ref={root} role="dialog" aria-modal="true" aria-label={ledger?'Donation ledger':'Hoshino'} tabIndex={-1} onClickCapture={tapSound} style={{outline:'none'}}
   onKeyDown={e=>e.stopPropagation()} onPointerDown={e=>{if(e.target===e.currentTarget)close()}}>
  <div className="pk-stage">
   <button className="pk-x" aria-label="Close" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19"/></svg></button>
   <section className={'pk-page'+(tab==='Give'?' mu-desk':'')} key={tab+!!gift}>
    {gift?<Thanks s={s} gift={gift} look={look} rewards={x=>{pick(x);show('Rewards')}} more={()=>offers(s).length?thank(null):close()}/>:
     tab==='Give'?<Give s={s} give={hand} all={()=>hand('all')} look={look}/>:
     tab==='Rewards'?<Rewards s={s} focus={focus} pick={pick} update={update}/>:
     <Collection s={s} id={id} select={select} photos={photos} season={season} give={hand} update={update}/>}
   </section>
   {tab==='Give'&&<div className="mu-who"><img src={portrait} alt=""/><p>{line}</p></div>}
   <nav className="pk-dock" aria-label="Museum">{tabs.map(([t,a])=><button key={t} title={t} aria-pressed={tab===t}
     onClick={()=>{if(t==='Rewards'&&!readyPrizes(s,focus).length)pick(readyPrizes(s)[0]?.gallery||(tab==='Collection'?galleryOf(id).id:focus));show(t)}}>
     <Art id={a}/><span>{t}</span>{t==='Rewards'&&ready>0&&<em className="pk-badge" aria-label={ready+' ready'}>{ready}</em>}</button>)}</nav>
  </div>
 </div>
}
