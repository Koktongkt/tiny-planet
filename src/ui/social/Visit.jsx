import React,{useEffect} from 'react'
import {name} from '../bag/inventory.js'
import {Card} from '../pocket/Card.jsx'
import {Art,Face,firstName} from '../pocket/parts.jsx'
import {lessonStep,options} from '../../systems/social.js'
import './visit.css'

const TITLES={meal:'Eat with ',learn:'Learn from ',favour:'A favour for '}
export default function Visit({s,book,npc,person,page,act,close,picnic=false,busy=false}){
  const {lessons,meals,requests}=options(s,npc,person,book),friend=s.friends.list[npc],title=TITLES[page]+firstName(npc)
  useEffect(()=>{
    const key=e=>{if(e.code==='Escape')close()}
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[close])
  return <Card className="visit" label={title} title={title} icon={<Face id={npc}/>} close={close}>
      {busy?<p className="pc-tip">They’re busy right now. Try again when they’re free.</p>:page==='learn'?<>
        {lessons.map(r=>{
          const item=r.held||r.item,step=lessonStep(s,npc,r)
          return <article className="pc-row" key={r.id}><Art id={r.id}/><span>{r.name}
            <small>{r.known?'Learned':r.hint||'Give '+name(item)}{!r.known&&r.total?' · '+r.count+'/'+r.total:''}</small>
            {step==='give'&&<small>{name(item)} ×{s.inv[item]}</small>}</span>
            {step==='study'&&<button className="pc-do" onClick={()=>act('study',r.id)}>Study</button>}
            {step==='give'&&<button className="pc-do" onClick={()=>act('give',item)}>Give one</button>}
          </article>
        })}
        {friend?.giftedToday&&lessons.some(r=>!r.known&&!r.study&&r.held)&&<p className="pc-tip">You’ve already given a gift today.</p>}
        <p className="pc-tip">{lessons.some(r=>!r.known&&r.study)&&'Studying an item keeps it in place. '}Starred items stay in your satchel.</p>
      </>:page==='meal'?<>
        <p className="pc-tip">{picnic?'Spread your maple blanket and share one portion.':'Share one portion here, or bring a maple blanket to the lake or lookout for a picnic.'}</p>
        {meals.map(id=><article className="pc-row" key={id}><Art id={id}/><span>{name(id)}
          <small>×{s.inv[id]} · {friend?.seen?.[id.replace(/_perfect$/,'')]||'Try together'}</small></span>
          <button className="pc-do" onClick={()=>act('meal',id)}>{picnic?'Picnic':'Share'}</button></article>)}
      </>:requests.map(r=><article className="pc-row" key={r.id}><Art id={r.wants[0].itemId}/><span>{r.wants.map(w=>name(w.itemId)+' ×'+w.count).join(' + ')}
          <small>{r.accepted?r.ready?'Ready to deliver':'Bring the requested items unstarred':'On the village board'}</small></span>
          <button className="pc-do" disabled={r.accepted&&!r.ready} onClick={()=>act(r.accepted?'deliver':'accept',r.id)}>{r.accepted?'Deliver':'Accept'}</button></article>)}
  </Card>
}
