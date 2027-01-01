import {openPlan} from '../collections/fieldLessons.js'
import {useJobKeys} from './useJobKeys.js'
import React,{useState,useRef,useLayoutEffect} from 'react'
import {projects,stations,worksite,byOutput,output,learned,check,finish,places,most,single} from './projects.js'
import {Batch,MakingTabs} from './Batch.jsx'
import {Card,Frame,ListHead,Needs,RecipeTitle,StationMenu,more} from './Frame.jsx'
import {Rail,Title,Tool} from '../ui/pocket/parts.jsx'
import {name,unlock} from '../ui/bag/inventory.js'
import {artwork} from '../ui/bag/artStyle.js'

const featured=['bench','flour','syrup','scarf','chime','vase','board']
const ordered=[...featured.map(k=>projects.find(p=>p.id===k)),...projects.filter(p=>!featured.includes(p.id))]
const kinds=[['All','bench'],['Processing','flour'],['Tools & equipment','sickle'],['Furniture & decor','terrarium'],['Wearables & keepsakes','scarf'],['Gardening','sapling'],['Construction','post']]
const art=id=><i className="mk-icon" aria-hidden="true" style={artwork(id)}/>
import {activity,stopActivity,projectSound,calmer} from '../collections/activity.js'
function Reveal({recipe,run}){
  let inputs=recipe.needs.map(([id])=>id)
  if(inputs.length===1&&recipe.needs[0][1]>1)inputs=[inputs[0],inputs[0]]
  return <div className="mk-tabletop" role="img" aria-label={recipe.name}>
    <div key={run?'moving':'rest'} className={'mk-reveal'+(run?' mk-moving':'')}>
      <div className="mk-mat" aria-hidden="true"/><div className="mk-ground"/>
      {run&&inputs.map((id,i)=>{
        const p=i-(inputs.length-1)/2
        return <span className="mk-supply" key={i} style={{'--size':[0,42,37,29,22][inputs.length]+'%','--side':p*118+'%','--angle':p*12+'deg'}}>{art(id)}</span>
      })}
      <div className="mk-made">{art(recipe.id)}</div>
      {run&&Array.from({length:9},(_,i)=>{
        const a=2*Math.PI*i/9
        return <div className="mk-cloudlet" key={i} style={{'--dx':180*Math.cos(a)+'%','--dy':(120*Math.sin(a)-30)+'%'}}/>
      })}
      {run&&[[9,44],[73,18],[84,51]].map(([x,y],i)=><div className="mk-glint" key={x} style={{left:x+'%',top:y+'%',animationDelay:(1.19+i*.09)+'s'}}>✦</div>)}
    </div>
  </div>
}
export default function Workshop({s,review=false,initial='bench',available=stations,close,change,place,complete,reset,kitchen,visit,list:listFirst=false,go=0}){
  const [pick,select]=useState(()=>listFirst&&ordered.find(p=>available.includes(p.station)&&!check(s,p,p.station))?.id||initial),[filter,filterBy]=useState('All'),[search,query]=useState(null),[station,at]=useState(''),[ready,only]=useState(false)
  const [run,play]=useState(null),[report,tell]=useState('')
  const [free,allow]=useState(review),[showList,list]=useState(listFirst),[wanted,amount]=useState(go||1)
  const token=useRef(0),contact=useRef(0)
  useJobKeys(!!run,cancel)
  const calm=calmer(s.settings)
  function clearJob(){
    stopActivity('workshop')
    clearTimeout(token.current);clearTimeout(contact.current)
    token.current=contact.current=null
  }
  const r=projects.find(x=>x.id===pick)||projects[0]
  const preview=free&&review
  const state=preview?{...s,unlocked:{...s.unlocked,['plan:'+r.id]:true}}:s
  const stationFor=p=>available.includes(p.station)?p.station:''
  const problem=check(state,r,stationFor(r))
  const have=id=>s.inv[output(id)]||0
  const max=problem?1:most(s,r),batch=Math.min(wanted,max)
  const canMake=p=>!check(preview?{...s,unlocked:{...s.unlocked,['plan:'+p.id]:true}}:s,p,stationFor(p))
  const results=ordered.filter(p=>(!station||p.station===station)&&(filter==='All'||p.category===filter)&&(!ready||canMake(p))&&
    (!search||[p.name,p.station,...p.needs.map(([i])=>name(i))].join(' ').toLowerCase().includes(search.toLowerCase().trim())))
  const lacking=p=>p.needs.reduce((n,[id,need])=>n+Math.max(0,need-have(id)),0)
  /** what stands between her and this one, in a few words */
  function standing(p){
    if(s.tools[p.id])return 'You have it'
    if(!preview&&!learned(s,p))return 'Not learned yet'
    return lacking(p)?more(lacking(p)):available.includes(p.station)?'Ready to make':'Make at '+worksite(p.station)
  }
  function choose(id){if(run)return;openPlan(s,id);select(id);amount(1);tell('');list(false)}
  function cancel(){clearJob();play(null);tell('Cancelled · materials kept')}
  useLayoutEffect(()=>clearJob,[])
  function make(sample){
    if(run||token.current||(!sample&&problem))return
    openPlan(s,r.id)
    tell('')
    const done=()=>{
      token.current=null
      play(null)
      if(sample){tell('Preview only · materials kept');return}
      const paid=finish(state,r,stationFor(r),batch)
      if(paid){
        if(preview)s.crafted=state.crafted
        if(!calm)activity('bowl',.38,'Project finished')
        complete?.(r)
        change()
      }
      amount(1)
      tell(paid?r.name+(batch>1?' ×'+batch:'')+' · '+(s.tools[r.id]?'Tool acquired':'Added to satchel'):'Materials changed · try again')
    }
    if(calm){activity(projectSound(r),.75,undefined,'workshop');done();return}
    contact.current=setTimeout(()=>{if(token.current&&!document.hidden)activity(projectSound(r),.85,undefined,'workshop')},825)
    play(sample?'preview':'make')
    token.current=setTimeout(done,2050)
  }
  useLayoutEffect(()=>{if(go)make(false)},[])
  function scope(category,site){
    query(null);at(site);filterBy(category);only(false)
    const match=ordered.find(p=>(!site||p.station===site)&&(category==='All'||p.category===category))
    if(match){select(match.id);amount(1);tell('')}
    document.querySelector('.mk-list')?.parentElement.scrollTo(0,0)
  }
  function clear(){query(null);at('');filterBy('All');only(false)}
  const owned=have(pick)
  const tabs=kitchen&&<MakingTabs disabled={!!run} cook={()=>{clearJob();kitchen()}}/>
  const verb=r.category==='Processing'?'Process':'Make'
  const reason=problem==='Pattern locked'?unlock(r):problem.startsWith('Visit ')?'Visit '+worksite(r.station):problem
  const notice=run==='preview'?'Just showing you how…':run?(r.category==='Processing'?'Processing…':'Making…'):report||(reason||'Ready to make')
  return <Frame label="Making workshop" calm={calm} busy={!!run} listing={showList} back={()=>list(true)} close={()=>{clearJob();close()}} visit={visit&&(k=>{clearJob();visit(k)})}
    extra={review&&<><button disabled={!!run} onClick={()=>{allow(!free);tell('')}}>{free?'Use learning mode':'Unlock all patterns'}</button>
      <button disabled={!!run} onClick={()=>{reset();clear();tell('Materials restored')}}>Restock sample</button></>}
    list={<>
      <ListHead tabs={tabs||<Title>Workshop</Title>} hint="Find a pattern or a material" query={search} search={query} ready={ready} only={only}/>
      {search==null&&<div className="pp-line"><Rail label="Kinds" items={kinds} value={filter} onChange={k=>scope(k,'')}/><StationMenu stations={stations} value={station} select={k=>scope('All',k)}/></div>}
      <div className="pk-scroll"><div className="pp-cards mk-list">{results.map(p=><Card s={s} key={p.id} id={p.id} name={p.name} note={standing(p)} ready={canMake(p)} locked={!preview&&!learned(s,p)} on={p.id===pick} count={s.tools[p.id]?0:have(p.id)} choose={()=>choose(p.id)}/>)}</div>
        {!results.length&&<p className="pp-none">Nothing like that here.<button className="pk-pill soft" onClick={clear}>Show everything</button></p>}</div>
    </>}
    page={<>
      <div className="pk-scroll pp-sheet">
        <Reveal recipe={r} run={run}/>{!run&&<Tool k="again" label="See how it is made, for free" onClick={()=>make(true)}/>}
        <RecipeTitle s={s} recipe={r} busy={!!run} change={change}/>
        <p>{r.purpose}</p>
        <p className="mk-at">{r.station}{owned>0&&!s.tools[r.id]&&<> · {owned} in your satchel</>}</p>
        <Needs busy={!!run} rows={r.needs.map(([id,n])=>{const next=byOutput.get(output(id));return {key:id,id,label:name(id),have:have(id),need:n*batch,open:next&&(()=>{clear();choose(next.id)})}})}/>
        <p className="pp-note" role="status" data-stuck={!run&&!report&&!!problem||undefined}>{notice}</p>
      </div>
      <div className="pp-acts">
        {run?<><div className="mk-timer"><i/></div><button className="pk-pill pale" aria-keyshortcuts="Escape" onClick={cancel}>Cancel</button></>:<>
          {!problem&&!single(r)&&max>1&&<Batch value={batch} max={max} onChange={amount} noun="to make"/>}
          <button className="pk-pill main" disabled={!!problem} aria-label={verb+(single(r)?'':' ×'+batch)} onClick={()=>make(false)}>{verb}</button>
          {places.has(output(pick))&&owned>0&&place&&<button className="pk-pill pale" onClick={()=>place(output(pick))}>Place</button>}
        </>}
      </div>
    </>}/>
}
