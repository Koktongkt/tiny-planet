import {useJobKeys} from './useJobKeys.js'
import React,{useState,useRef,useLayoutEffect} from 'react'
import {projects,stations,byOutput,output,learned,check,finish,places,most,single} from './projects.js'
import {Batch,MakingTabs} from './Batch.jsx'
import {name,unlock} from '../ui/bag/inventory.js'
import {artwork} from '../ui/bag/artStyle.js'
import './workshop.css'

const featured=['bench','flour','syrup','scarf','chime','vase','board']
const ordered=[...featured.map(k=>projects.find(p=>p.id===k)),...projects.filter(p=>!featured.includes(p.id))]
function StationMenu({value,select}){
  const [open,toggle]=useState(false)
  const node=useRef()
  useLayoutEffect(()=>{
    if(!open)return
    function outside(e){if(!node.current.contains(e.target))toggle(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  return <div ref={node} className="mk-menu" onKeyDown={e=>{if(e.key==='Escape'){toggle(false);e.stopPropagation()}}}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))toggle(false)}}>
    <button aria-label="Station" aria-expanded={open} onClick={()=>toggle(!open)}>{value||'All stations'}<span>⌄</span></button>
    {open&&<div>{['',...stations].map(k=><button key={k} onMouseDown={e=>e.preventDefault()} aria-pressed={k===value}
      onClick={()=>{select(k);toggle(false)}}>{k||'All stations'}</button>)}</div>}
  </div>
}
const groups=['All projects','Processing','Tools & equipment','Furniture & decor','Wearables & keepsakes','Gardening','Construction']
const titles=['All','Process','Tools','Decor','Textiles','Garden','Build']
const icon=['bench','flour','sickle','terrarium','scarf','sapling','bridge']
const art=id=><i className="mk-icon" aria-hidden="true" style={artwork(id)}/>
import {activity,projectSound,calmer} from '../collections/activity.js'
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
export default function Workshop({s,review=false,initial='bench',available=stations,close,change,place,complete,reset,kitchen,list:listFirst=false,go=0}){
  const [pick,select]=useState(()=>listFirst&&ordered.find(p=>available.includes(p.station)&&!check(s,p,p.station))?.id||initial),[filter,filterBy]=useState(0),[search,query]=useState(''),[station,at]=useState(''),[ready,only]=useState(false)
  const [run,play]=useState(null),[report,tell]=useState('')
  const [free,allow]=useState(review),[showList,list]=useState(listFirst),[wanted,amount]=useState(go||1)
  const token=useRef(0),contact=useRef(0)
  useJobKeys(!!run,cancel)
  const calm=calmer(s.settings)
  function clearJob(){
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
  const results=ordered.filter(p=>(!station||p.station===station)&&(!filter||p.category===groups[filter])&&
    (!ready||canMake(p))&&
    [p.name,p.station,...p.needs.map(([i])=>name(i))].join(' ').toLowerCase().includes(search.toLowerCase().trim()))
  function choose(id){if(run)return;select(id);amount(1);tell('');list(false)}
  function cancel(){clearJob();play(null);tell('Cancelled · materials kept')}
  useLayoutEffect(()=>clearJob,[])
  function make(sample){
    if(run||token.current||(!sample&&problem))return
    tell('')
    const done=()=>{
      token.current=null
      play(null)
      if(sample){tell('Preview only · materials kept');return}
      const paid=finish(state,r,stationFor(r),batch)
      if(paid){
        if(preview){s.crafted=state.crafted;if(r.id==='bridge')s.unlocked.bridge=true}
        if(!calm)activity('bowl',.38,'Project finished')
        complete?.(r)
        change()
      }
      amount(1)
      tell(paid?r.name+(batch>1?' ×'+batch:'')+' · '+(s.tools[r.id]?'Tool acquired':r.id==='bridge'?'Crossing unlocked':'Added to satchel'):'Materials changed · try again')
    }
    if(calm){activity(projectSound(r),.75);done();return}
    contact.current=setTimeout(()=>{if(token.current&&!document.hidden)activity(projectSound(r),.85)},825)
    play(sample?'preview':'make')
    token.current=setTimeout(done,2050)
  }
  useLayoutEffect(()=>{if(go)make(false)},[])
  function scope(category,site){
    query('');at(site);filterBy(category);only(false)
    const match=ordered.find(p=>(!site||p.station===site)&&(!category||p.category===groups[category]))
    if(match) {select(match.id);amount(1);tell('')}
    const grid=document.querySelector('.mk-list')
    if(grid)grid.scrollTop=0
  }
  function clear(){query('');at('');filterBy(0);only(false)}
  const owned=have(pick)
  const tabs=kitchen&&<MakingTabs disabled={!!run} cook={()=>{clearJob();kitchen()}}/>
  return <div className="mk-veil" data-calm={calm}>
    <section className={'mk'+(showList?' list-open':'')} role="dialog" aria-label="Making workshop">
      <div className="mk-corner">
        <details onMouseDown={e=>{if(e.target.closest('button'))e.preventDefault()}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}
          onKeyDown={e=>{if(e.key==='Escape')e.currentTarget.open=false}}>
          <summary aria-label="Workshop options" title="Workshop options">•••</summary>
          <div onClick={e=>{if(e.target.closest('button'))e.currentTarget.parentElement.open=false}}>
            <button onClick={()=>{clearJob();close()}}>{review?'Open satchel':'Close workshop'}</button>
            {review&&<><button disabled={!!run} onClick={()=>{allow(!free);tell('')}}>{free?'Use learning mode':'Unlock all patterns'}</button>
            <button disabled={!!run} onClick={()=>{reset();clear();tell('Materials restored')}}>Restock sample</button></>}
          </div>
        </details>
      </div>
      <div className="mk-body">
        <div className="mk-index" aria-disabled={!!run} inert={run?'':undefined}>
          <div className="mk-heading">{tabs||<h1><span aria-hidden="true">★</span> Workshop</h1>}<b>{results.length} / {projects.length}</b><button className="mk-mobile" onClick={()=>{clearJob();close()}}>Close</button></div>
          <div className="mk-search"><input type="search" value={search} placeholder="Search patterns or materials" aria-label="Search projects" onChange={e=>query(e.target.value)}/></div>
          <div className="mk-types">{titles.map((k,i)=><button key={k} title={groups[i]} aria-pressed={filter===i} onClick={()=>{scope(i,'')}}>{art(icon[i])}{k}</button>)}</div>
          <div className="mk-select"><StationMenu value={station} select={k=>scope(0,k)}/>
          <button aria-pressed={ready} onClick={()=>only(!ready)}>Ready</button></div>
          <div className="mk-list">{results.map(p=><button key={p.id} data-id={p.id} aria-pressed={p.id===pick} onClick={()=>choose(p.id)}>
            {art(p.id)}<span>{p.name}<small>{p.station}{canMake(p)&&<em> · Ready</em>}</small></span>
            <b>{!preview&&!learned(s,p)?'◇':s.tools[p.id]?'✓':have(p.id)?'×'+have(p.id):'›'}</b></button>)}
            {!results.length&&<button onClick={clear}>No matches · Clear filters</button>}
          </div>
        </div>
        <div className="mk-project">
          <div className="mk-heading"><button className="mk-mobile" disabled={!!run} onClick={()=>list(true)}>‹ List</button>{tabs||<h1><span aria-hidden="true">★</span> Workshop</h1>}</div>
          <Reveal recipe={r} run={run}/>
          <div className="mk-paper"><div className="mk-details">
            <div className="mk-station-line">{r.station} <span>·</span> {r.category}</div><div className="mk-title"><h2>{r.name}</h2><b>{s.tools[r.id]?'Owned':owned+' in bag'}</b></div>
            <p>{r.purpose}</p>
            <div className="mk-needs">{r.needs.map(([id,n])=>{
              const next=byOutput.get(output(id))
              return <button key={id} disabled={!next||!!run} onClick={()=>{clear();choose(next.id)}} data-missing={have(id)<n*batch}>
                {art(id)}<span>{name(id)}{next?' ›':''}<strong>{have(id)} / {n*batch}</strong></span>
              </button>
            })}</div>
            <div className="mk-status"><div className="mk-notice" role="status">{run==='preview'?'Previewing '+r.name+'…':run?(r.category==='Processing'?'Processing…':'Making…'):report||(problem==='Pattern locked'?unlock(r):problem||'Materials ready')}</div>
              {!run&&!problem&&!single(r)&&max>1&&<Batch value={batch} max={max} onChange={amount} noun="to make"/>}</div>
          </div>
          <div className="mk-bottom">
            {run?<><button className="mk-replay" aria-keyshortcuts="Escape" onClick={cancel}>Cancel</button><div className="mk-timer"><i/></div></>:<>
              <button className="mk-replay" onClick={()=>make(true)} title="Show the animation without using materials">↻ Replay</button>
              {places.has(output(pick))&&owned>0&&place&&<button className="mk-put" onClick={()=>place(output(pick))}>Place</button>}
              <button className="mk-make" disabled={!!problem} onClick={()=>make(false)}>{problem||((r.category==='Processing'?'Process':'Make')+(single(r)?'':' ×'+batch))}</button>
            </>}
          </div></div>
        </div>
      </div>
    </section>
  </div>
}
