import React,{useState,useReducer,useEffect} from 'react'
import portrait from './hoshino.webp'
import {offers,handOver,tradeCost,exchange} from '../../systems/museumDesk.js'
import {goal,prizes,collected,collectionSize,earned,availablePrize,ownedPrize,claimPrize,makePrize,wearPrize,canSpend,equipped} from '../../systems/museumRewards.js'
import {artwork} from '../bag/artStyle.js'
import art from '../bag/finds.json' with {type:'json'}
import {FISH_TEXT,PLAQUE_TEXT} from '../../game/itemsC.js'
import {FISH_BY_ID} from '../../game/fishTable.js'
import {digTrail,galleries,sightings,seasonFor,evidence,exhibit,total,filed,awarded} from '../../systems/exhibitions.js'
import './exhibitions.css'
import './desk.css'

const label=id=>sightings[id]?.[0]||FISH_TEXT[id]?.name||art[id]?.name||id
const icon=id=><i aria-hidden="true" style={artwork(sightings[id]?.[1]||id)}/>
const preferred=(s,g)=>g.items.find(id=>evidence(s,id)&&!filed(s,id))||g.items.find(id=>filed(s,id))||g.items[0]
const here=(s,id)=>s.journal.relics[id]?.firstDay??s.journal.forage[id]?.firstDay??s.fish[id]?.firstDay??s.satchel.notes[sightings[id]?.[0]]??s.satchel.first[id]??s.museum.donated[id]
function detail(s,id){
 const f=FISH_BY_ID[id],a=art[id],season=seasonFor(id)
 if(sightings[id])return sightings[id][2]+' '
 if(f)return s.fish[id]?.best?'Personal best · '+s.fish[id].best+' cm · '+s.fish[id].count+' caught':'Look near '+f.spots.join(' or ')+'.'
 if(season)return a.zone.toLowerCase()===season?a.zone:a.zone+' · '+season
 if(PLAQUE_TEXT[id])return PLAQUE_TEXT[id]
 if(a?.zone==='Keeper ruins')return 'Keeper dig sites'
 return a?.zone
}
function Donations({s,donate,refresh,preferredId}){
 const [filter,show]=useState('All')
 const all=offers(s)
 const groups=[
  ['All','relic_bowl',all],
  ['Finds','relic_mask',all.filter(k=>!FISH_BY_ID[k])],
  ['Fish','koi',all.filter(k=>FISH_BY_ID[k])]
 ]
 const ids=groups.find(([name])=>name===filter)[2]
 const [choice,choose]=useState(preferredId||ids[0])
 const [confirm,ask]=useState(null)
 const [result,say]=useState('')
 const id=ids.includes(choice)?choice:ids[0]
 const pending=confirm===id&&!!id
 function submit(){
  if(!pending){ask(id);return}
  const ok=handOver(s,confirm,k=>donate(k,label(k)))
  say(ok?'✓ '+label(confirm)+' donated':'Item unavailable')
  choose(null)
  ask(null)
  refresh()
 }
 return <div className="ex-body">
  <nav className="hd-filters" aria-label="Donation filters">{groups.map(([name,artId,list])=>
   <button key={name} aria-pressed={filter===name} onClick={()=>{show(name);choose(list[0]);ask(null);say('')}}>
    {icon(artId)}{name}<b>{list.length}</b>
   </button>)}</nav>
  <main>
   <div className="ex-title"><h3>Donations</h3><span>{ids.length} eligible</span></div>
   {id?<><div className="ex-focus">
    <div className="ex-picture">{icon(id)}</div>
    <div><small>{FISH_BY_ID[id]?'Aquarium':galleries.find(x=>x.items.includes(id)).title}</small><h4>{label(id)}</h4>
     <p>{pending?'Donate one?':FISH_BY_ID[id]&&s.fish[id]?.best?'Best · '+s.fish[id].best+' cm':'In bag · '+s.inv[id]}</p>
     <div className="hd-actions">{pending&&<button onClick={()=>ask(null)}>Cancel</button>}
      <button className="ex-go" onClick={submit}>{pending?'Confirm':'Donate one'}</button></div>
    </div>
   </div>
   <div className="ex-grid hd-items">{ids.map(k=><button key={k} aria-label={label(k)} title={label(k)}
     aria-pressed={k===id} onClick={()=>{choose(k);ask(null);say('')}}>
     {icon(k)}<b>×{s.inv[k]}</b></button>)}</div></>:
    <div className="ex-focus"><div className="ex-picture">{icon('relic_bowl')}</div>
     <h4>{collected(s)===collectionSize?'All displays filled':'No eligible items'}</h4></div>}
   <strong role="status">{result}</strong>
  </main>
 </div>
}

const patron={id:'patron',title:'Museum Patron',art:'moon_crystal'}
const fmt=cost=>Object.entries(cost).map(([k,n])=>n+' × '+label(k)).join(' · ')
function Rewards({s,refresh,update,focus,pick}){
 const groups=[...galleries,patron]
 const g=groups.find(x=>x.id===focus)
 const progress=x=>x===patron?collected(s):total(s,x)
 const n=progress(g),cap=g===patron?collectionSize:g.items.length
 function act(fn,p){if(fn(s,p.id)){update();refresh()}}
 return <div className="ex-body">
  <nav aria-label="Reward galleries">{groups.map(x=><button key={x.id} aria-pressed={g===x} onClick={()=>pick(x.id)}>
   {icon(x.art)}{x.title}<b>{prizes.some(p=>p.gallery===x.id&&availablePrize(s,p)&&!earned(s,p))?'★':progress(x)+'/'+(x.items?.length||collectionSize)}</b></button>)}</nav>
  <main key={g.id}>
   <div className="ex-title"><h3>{g.title}</h3><span>{n} / {cap} exhibited</span></div>
   <div className="hd-track"><div style={{width:100*n/cap+'%'}}/></div>
   {prizes.filter(p=>p.gallery===g.id).map(p=>{
    const ready=availablePrize(s,p),got=earned(s,p),owned=ownedPrize(s,p)
    const missing=(g===patron?cap:goal(g,p.percent))-n
    const make=got&&p.needs&&!owned
    return <article className="hd-prize" key={p.id} data-ready={ready}>
     <div>{icon(p.art)}</div>
     <section><small>{g===patron?'ALL GALLERIES':p.percent+'%'} · {p.needs&&!owned?'RECIPE':({decor:'COTTAGE',outfit:'WARDROBE',rod:'FISHING',plaque:'HONOURS'})[p.type]||'ACCESSORY'}</small>
      <h4>{p.name}</h4>
      {make&&<p>{fmt(p.needs)}</p>}
      {owned&&p.type==='decor'&&<p>✓ Cottage · Decorate</p>}
      {owned&&p.type==='plaque'&&<input aria-label="Plaque signature" maxLength={24} placeholder="Sign your name" defaultValue={s.unlocked['museum:signature']||''} onChange={e=>{s.unlocked['museum:signature']=e.target.value;update()}}/>}
     </section>
     {!ready?<span>{missing} more</span>:!got?<button className="ex-go" onClick={()=>act(claimPrize,p)}>Claim</button>:
      make?<button disabled={!canSpend(s,p.needs)} className="ex-go" onClick={()=>act(makePrize,p)}>Make</button>:
      ['decor','plaque'].includes(p.type)?<strong>✓</strong>:
      <button className="ex-go" onClick={()=>act(wearPrize,p)}>{equipped(s,p)?'Remove':p.type==='rod'?'Equip':'Wear'}</button>}
    </article>
   })}
   {g!==patron&&awarded(s,g)&&<details><summary>{g.reward}</summary>{g.text}</details>}
  </main>
 </div>
}

export default function Exhibitions({s,initial,season,photos,close,update,donate,inspect=false,start,ledger=false}){
 const [tab,switchTab]=useState(start||(inspect||!donate?'Exhibitions':'Donate'))
 const [id,select]=useState(()=>initial||preferred(s,galleries[0]))
 const [focus,pick]=useState(()=>galleries.find(x=>x.items.includes(initial))?.id||'ruins')
 const [pending,ask]=useState(null)
 const [,refresh]=useReducer(x=>x+1,0)
 const g=galleries.find(x=>x.items.includes(id))
 const count=total(s,g)
 const albums=g.id==='life'?photos().filter(p=>p.src):[]
 const print=albums.find(p=>s.unlocked['print:'+id+':'+p.id])
 const day=here(s,id),seen=evidence(s,id),done=filed(s,id)
 const cost=donate&&!inspect&&!done&&tradeCost(s,id)
 const next=prizes.find(p=>p.gallery===g.id&&!earned(s,p))
 function change(key){select(key);ask(null)}
 function submit(photo){if(exhibit(s,id,photo)){update();refresh()}}
 function trade(){
  if(pending!==id){ask(id);return}
  if(exchange(s,id)){update();refresh();ask(null);switchTab('Donate')}
 }
 useEffect(()=>{
  const exit=e=>{if(e.code==='Escape'){e.stopImmediatePropagation();close()}}
  window.addEventListener('keydown',exit,true)
  return ()=>window.removeEventListener('keydown',exit,true)
 },[close])
 return <div className="ex-veil" onPointerDown={e=>{if(e.target===e.currentTarget)close()}}>
  <section className="ex-book hd-book" role="dialog" aria-modal="true" aria-label="Hoshino">
   <header><img className="hd-face" src={portrait} alt=""/><div><small>LAKESIDE MUSEUM</small><h2>{ledger?'Donation ledger':'Hoshino'}</h2></div>
   <div className="hd-tabs">{(inspect||!donate?['Exhibitions','Rewards']:['Donate','Exhibitions','Rewards']).map(t=>
    <button key={t} aria-pressed={tab===t} onClick={()=>{if(tab==='Exhibitions'&&t==='Rewards')pick(g.id);switchTab(t);ask(null)}}>{t}</button>)}</div>
    <span>{collected(s)} / {collectionSize} exhibited</span>
    <button aria-label="Close" onClick={close}>×</button></header>
   {tab==='Donate'?<Donations preferredId={id} s={s} donate={donate} refresh={refresh}/>:tab==='Rewards'?<Rewards focus={focus} pick={pick} s={s} refresh={refresh} update={update}/>:
   <div className="ex-body">
    <nav aria-label="Galleries">{galleries.map(x=><button key={x.id} aria-pressed={g===x} onClick={()=>change(preferred(s,x))}>
     {icon(x.art)}{x.title}<b>{total(s,x)+'/'+x.items.length}</b></button>)}</nav>
    <main key={g.id}>
     <div className="ex-title"><h3>{g.title}</h3><span>{count} of {g.items.length} exhibited</span></div>
     <div className="ex-focus" aria-live="polite">
      <div className="ex-picture">{print?<img src={print.src} alt={label(id)}/>:icon(id)}</div>
      <div>
       <small>{print?'Photograph':seen||'To discover'}{day!=null?' · Day '+(day+1):''}</small>
       <h4>{label(id)}</h4><p>{detail(s,id)}</p>
       {seen&&!done&&(sightings[id]||FISH_BY_ID[id])&&<button className="ex-go" onClick={()=>submit()}>Exhibit</button>}
        {cost&&<div className="hd-actions"><span>{fmt({[cost[0]]:cost[1]})}</span><button disabled={!canSpend(s,{[cost[0]]:cost[1]})} className="ex-go" onClick={trade}>{pending===id?'Confirm trade':'Trade'}</button></div>}
       {done&&<strong>✓ {print?'Photo on display':seen==='On display'?'Donated':'In the catalogue'}</strong>}
      </div>
     </div>
     {g.id==='life'&&!done&&albums.length>0&&<details><summary>Choose photo</summary>
      <div className="ex-photos">{albums.map(p=><button key={p.id} onClick={()=>submit(p.id)}><img alt={'Exhibit photo from day '+(p.day+1)} src={p.src}/></button>)}</div></details>}
     <div className="ex-grid">{g.items.map(k=><button key={k} aria-label={label(k)} title={label(k)} data-found={!!evidence(s,k)} aria-pressed={k===id} onClick={()=>change(k)}>{icon(k)}{filed(s,k)&&<b>✓</b>}</button>)}</div>
     {g.id==='ruins'&&<details className="ex-route"><summary>Excavation trail · {digTrail(s).filter(x=>x.open).length} open today</summary>
      {digTrail(s).map(x=><div key={x.i}>{x.name}<b>{x.open?'Open':'Return tomorrow'}</b></div>)}</details>}
     {g.id==='year'&&<p className="ex-season">In season · {g.items.filter(k=>seasonFor(k)===season).map(label).join(' · ')}</p>}
     <footer>{icon(next?.art||g.art)}<div><small>{next?next.percent+'% REWARD':'COMPLETE'}</small><h4>{next?.name||'All rewards claimed'}</h4></div>
      <button className="ex-go" onClick={()=>{pick(g.id);switchTab('Rewards')}}>Rewards</button></footer>

    </main>
   </div>}
  </section>
 </div>
}
