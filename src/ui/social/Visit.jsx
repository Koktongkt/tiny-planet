import React,{useEffect,useState} from 'react'
import {name} from '../bag/inventory.js'
import {Card,Tabs} from '../pocket/Card.jsx'
import {Art,Face,firstName} from '../pocket/parts.jsx'
import {giftAllowed,options} from '../../systems/social.js'
import './visit.css'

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
  return <Card className="visit" label={'Together with '+person} title={'With '+firstName(npc)} icon={<Face id={npc}/>} close={close}>
      <Tabs label="Together" items={tabs.map(t=>[t])} value={tab} onChange={set}/>
      {busy?<p className="pc-tip">They’re busy right now. Try again when they’re free.</p>:tab==='Lessons'?<>
        {noLessons&&<p className="pc-tip">Try sharing a meal or helping with a village request.</p>}
        {data.lessons.map(r=>{
          const item=r.held||r.item
          const canStudy=r.study&&(s.inv[r.study]>0||s.museum.donated[r.study]!=null)
          const canGive=!!r.held&&!r.study&&!gifted&&giftAllowed(r.held)
          return <article className="pc-row" key={r.id}><Art id={r.id}/><span>{r.name}
            <small>{r.known?'Learned':r.hint||'Give '+name(item)}{!r.known&&r.total?' · '+r.count+'/'+r.total:''}</small>
            {canGive&&!r.known&&<small>{name(item)} ×{s.inv[item]}</small>}</span>
            {!r.known&&canStudy&&<button className="pc-do" onClick={()=>act('study',r.id)}>Study</button>}
            {!r.known&&canGive&&<button className="pc-do" onClick={()=>act('give',item)}>Give one</button>}
          </article>
        })}
        {gifted&&<p className="pc-tip">You’ve already given a gift today.</p>}
        <p className="pc-tip">Studying an item keeps it in place. Starred items stay in your satchel.</p>
      </>:tab==='Share'?<>
        <p className="pc-tip">{data.shared?'You already ate together today.':picnic?'Spread your maple blanket and share one portion.':'Share one portion here, or bring a maple blanket to the lake or lookout for a picnic.'}</p>
        {!data.shared&&!data.meals.length&&<p className="pc-tip">Bring a prepared dish or a drink.</p>}
        {!data.shared&&data.meals.map(id=><article className="pc-row" key={id}><Art id={id}/><span>{name(id)}
          <small>×{s.inv[id]} · {s.friends.list[npc]?.seen?.[id.replace(/_perfect$/,'')]||'Try together'}</small></span>
          <button className="pc-do" onClick={()=>act('meal',id)}>{picnic?'Picnic':'Share'}</button></article>)}
        {['angler','fisherman'].includes(npc)&&<article className="pc-row"><Art id="rod"/><span>Side by side
          <small>{data.fished?'You fished together today.':canFish?'One cast together':'Meet by open water with your rod.'}</small></span>
          {!data.fished&&canFish&&<button className="pc-do" onClick={()=>act('fish')}>Cast</button>}</article>}
      </>:<>
        {!data.requests.length&&<p className="pc-tip">No requests from {person} on the board today.</p>}
        {data.requests.map(r=><article className="pc-row" key={r.id}><Art id={r.wants[0].itemId}/><span>{r.wants.map(w=>name(w.itemId)+' ×'+w.count).join(' + ')}
          <small>{r.accepted?r.ready?'Ready to deliver':'Bring the requested items unstarred':'On the village board'}</small></span>
          <button className="pc-do" disabled={r.accepted&&!r.ready} onClick={()=>act(r.accepted?'deliver':'accept',r.id)}>{r.accepted?'Deliver':'Accept'}</button></article>)}
        {data.lessons.filter(r=>r.total&&!r.known).map(r=><article className="pc-row" key={r.id}><Art id={r.id}/><span>{r.hint}<small>{r.count} of {r.total} · Learn {r.name}</small></span></article>)}
      </>}
  </Card>
}
