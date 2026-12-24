import React,{useEffect,useState} from 'react'
import {name} from '../bag/inventory.js'
import {artwork} from '../bag/artStyle.js'
import {giftAllowed,options} from '../../systems/social.js'
import './visit.css'

function Item({id}){
  const art=artwork(id?.replace(/_perfect$/,''))
  return art?<i style={art} aria-hidden="true"/>:null
}
export default function Visit({s,book,npc,person,act,close,canFish=false,picnic=false,busy=false}){
  const data=options(s,npc,person,book)
  const [tab,set]=useState('Lessons')
  const gifted=s.friends.list[npc]?.giftedToday
  const tabs=['Lessons','Share','Requests']
  const noLessons=!data.lessons.length
  useEffect(()=>{
    const key=e=>{if(e.code==='Escape')close()}
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[close])
  return <div className="visit-cover" onPointerDown={e=>{if(e.target===e.currentTarget)close()}}>
    <section className="visit" role="dialog" aria-modal="true" aria-label={'Together with '+person}>
      <header><div><small>DAY {s.day+1}  /  TOGETHER</small><h2>{person}</h2></div>
        <button onClick={close} aria-label="Close">×</button></header>
      <nav>{tabs.map(t=><button key={t} onClick={()=>set(t)} aria-pressed={t===tab}>{t}</button>)}</nav>
      <main>
      {busy?<p>They’re busy right now. Try again when they’re free.</p>:tab==='Lessons'?<>
        {noLessons&&<p>Try sharing a meal or helping with a village request.</p>}
        {data.lessons.map(r=>{
          const item=r.held||r.item
          const canStudy=r.study&&(s.inv[r.study]>0||s.museum.donated[r.study]!=null)
          const canGive=!!r.held&&!r.study&&!gifted&&giftAllowed(r.held)
          return <article key={r.id}><Item id={r.id}/><div><b>{r.name}</b>
            <span>{r.known?'Learned':r.hint||'Give '+name(item)}{!r.known&&r.total?' · '+r.count+'/'+r.total:''}</span>
            {canGive&&!r.known&&<small>{name(item)} ×{s.inv[item]}</small>}</div>
            {!r.known&&canStudy&&<button onClick={()=>act('study',r.id)}>Study</button>}
            {!r.known&&canGive&&<button onClick={()=>act('give',item)}>Give one</button>}
          </article>
        })}
        {gifted&&<p>You’ve already given a gift today.</p>}
        <p>Studying an item keeps it in place. Starred items stay in your satchel.</p>
      </>:tab==='Share'?<>
        <p>{data.shared?'You already ate together today.':picnic?'Spread your maple blanket and share one portion.':'Share one portion here, or bring a maple blanket to the lake or lookout for a picnic.'}</p>
        {!data.shared&&!data.meals.length&&<p>Bring a prepared dish or a drink.</p>}
        {!data.shared&&data.meals.map(id=><article key={id}><Item id={id}/><div><b>{name(id)}</b>
          <span>×{s.inv[id]} · {s.friends.list[npc]?.seen?.[id.replace(/_perfect$/,'')]||'Try together'}</span></div>
          <button onClick={()=>act('meal',id)}>{picnic?'Picnic':'Share'}</button></article>)}
        {['angler','fisherman'].includes(npc)&&<article><Item id="rod"/><div><b>Side by side</b>
          <span>{data.fished?'You fished together today.':canFish?'One cast together':'Meet by open water with your rod.'}</span></div>
          {!data.fished&&canFish&&<button onClick={()=>act('fish')}>Cast</button>}</article>}
      </>:<>
        {!data.requests.length&&<p>No requests from {person} on the board today.</p>}
        {data.requests.map(r=><article key={r.id}><Item id={r.wants[0].itemId}/><div><b>{r.wants.map(w=>name(w.itemId)+' ×'+w.count).join(' + ')}</b>
          <span>{r.accepted?r.ready?'Ready to deliver':'Bring the requested items unstarred':'On the village board'}</span></div>
          <button disabled={r.accepted&&!r.ready} onClick={()=>act(r.accepted?'deliver':'accept',r.id)}>{r.accepted?'Deliver':'Accept'}</button></article>)}
        {data.lessons.filter(r=>r.total&&!r.known).map(r=><article key={r.id}><Item id={r.id}/><div><b>{r.hint}</b><span>{r.count} of {r.total} · Learn {r.name}</span></div></article>)}
      </>}
      </main>
    </section>
  </div>
}
