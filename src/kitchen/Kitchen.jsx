import {useJobKeys} from '../making/useJobKeys.js'
import React,{useLayoutEffect,useRef,useState} from 'react'
import {meals,dishFor,ingredients,steps,benefit,blocked,learnedMeal,beginMeal,portions} from './meals.js'
import {Batch,MakingTabs} from '../making/Batch.jsx'
import {name,unlock} from '../ui/bag/inventory.js'
import {Counter,FoodArt} from './Counter.jsx'
import {activity,cookingSound,calmer} from '../collections/activity.js'
import '../making/workshop.css'
import './kitchen.css'

const featured=['soup','bread','cup','ball','stir','cake','iced','noodles']
const dishes=[...featured.map(id=>meals.find(r=>r.id===id)),...meals.filter(r=>!featured.includes(r.id))]
const filters=[['All','soup'],['Stove','ball'],['Oven','bread'],['Drinks','cup']]
const stations=['','Kitchen','Bakery oven','Kitchen kettle']
const clock=()=>performance.now()
const label=row=>row.fish?(row.have?name(row.id):'Cooking fish'):row.options.map(name).join(' or ')
export default function Kitchen({s,initial='soup',review=false,atStove=true,atBench=false,workshop,list:listFirst=false,go=0,close,bag,reset,complete,change,eat}){
  const [pick,select]=useState(initial),[search,query]=useState(''),[filter,scope]=useState(0),[ready,only]=useState(false)
  const [sample,allow]=useState(review),[list,show]=useState(listFirst),[report,tell]=useState('')
  const [run,play]=useState(null),[plate,setPlate]=useState(null),job=useRef(null),[wanted,amount]=useState(go||1)
  useJobKeys(!!run,cancel,run?.auto?null:taste)
  const r=meals.find(x=>x.id===pick)||dishes[0]
  const access={sample:review&&sample,atStove,atBench}
  const rows=ingredients(s,r),problem=blocked(s,r,access),actions=steps(r)
  const max=problem?1:portions(s,r),batch=run?.batch||Math.min(wanted,max)
  const results=dishes.filter(d=>(!filter||d.station===stations[filter])&&(!ready||!blocked(s,d,access))&&
    [d.name,d.station,...ingredients(s,d).map(label)].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
  const count=d=>(s.inv[d.makes]||0)+(s.inv[d.makes+'_perfect']||0)
  const effect=benefit(plate?.id||r.makes)
  function choose(d){if(job.current)return;select(d.id);amount(1);setPlate(null);tell('');show(false)}
  function clear(){scope(0);query('');only(false)}
  function stop(){
    const current=job.current
    if(current){current.cleanup();current.session.cancel();job.current=null}
  }
  useLayoutEffect(()=>stop,[])
  function cancel(){stop();play(null);tell('Cancelled · ingredients kept')}
  function finish(skip=false){
    const current=job.current
    if(!current)return
    current.cleanup();job.current=null;play(null)
    const result=current.session.finish({perfect:current.perfect,skip})
    if(!result){tell('Ingredients changed · try again');return}
    activity('bowl',.68,'Dish ready')
    complete?.(r,result)
    setPlate({id:result.item,served:false});amount(1)
    const made=current.session.batch>1?current.session.batch+' portions packed':'Packed'
    tell((result.perfect?'Perfect · '+made.toLowerCase():made)+' in satchel')
    change()
  }
  function start(){
    if(job.current||problem)return
    const session=beginMeal(s,r,access,batch)
    if(!session)return
    tell('');setPlate(null)
    const calm=calmer(s.settings)||s.settings.gentleTiming
    const j=job.current={session,begin:clock(),duration:session.auto?2550:calm?9500:6400,step:-1,perfect:false}
    function visibility(){
      if(document.hidden)j.paused??=clock()
      else if(j.paused!=null){j.begin+=clock()-j.paused;j.paused=null}
    }
    j.cleanup=()=>{clearInterval(j.timer);document.removeEventListener('visibilitychange',visibility)}
    document.addEventListener('visibilitychange',visibility)
    visibility()
    function update(){
      if(j!==job.current||j.paused!=null)return
      const t=(clock()-j.begin)/j.duration
      if(t>=1){finish();return}
      const stage=t<.12?0:t<.30?1:t<.76?2:t<.9?3:4
      if(j.step!==stage){
        j.step=stage
        if(stage===2||(!session.auto&&(stage===1||stage===3)))activity(cookingSound(r,actions[stage]),stage===2?.85:.5)
      }
      play({stage,t,hot:t>=.48&&t<=.72,perfect:j.perfect,tried:j.tried,auto:session.auto,batch})
    }
    j.timer=setInterval(update,45);update()
  }
  useLayoutEffect(()=>{if(go)start()},[])
  function taste(){
    const j=job.current
    if(!j||j.tried||j.session.auto||j.paused!=null)return
    const t=(clock()-j.begin)/j.duration
    j.tried=true;j.perfect=t>=.48&&t<=.72
  }
  function enjoy(){
    if(!plate||!s.inv[plate.id])return
    const before=s.energy
    if(!eat(plate.id))return
    const gain=Math.round(s.energy-before)
    tell((r.drink?'Drank ':'Ate ')+r.name+(gain?' · +'+gain+' energy':'')+' · '+effect.name)
    setPlate(null);change()
  }
  const kind=r.method==='Chill'?'Mix':r.drink?'Brew':r.method==='Bake'?'Bake':'Cook'
  const available=count(r)
  const tabs=workshop&&<MakingTabs cooking disabled={!!run} craft={()=>{stop();workshop()}}/>
  return <div className="mk-veil" data-calm={calmer(s.settings)}>
    <section className={'mk kt'+(list?' list-open':'')} role="dialog" aria-label="Cottage cookbook">
      <div className="mk-corner">
        <details onMouseDown={e=>{if(e.target.closest('button'))e.preventDefault()}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}>
          <summary aria-label="Kitchen options">•••</summary>
          <div onClick={e=>{if(e.target.closest('button'))e.currentTarget.parentElement.open=false}}>
            <button onClick={()=>{stop();close()}}>{review?'Open workshop':'Close kitchen'}</button>
            {bag&&<button onClick={()=>{stop();bag()}}>Open satchel</button>}
            {review&&<><button disabled={!!run} onClick={()=>{allow(!sample);tell('')}}>{sample?'Use learning mode':'Unlock all recipes'}</button>
            <button disabled={!!run} onClick={()=>{reset();clear();setPlate(null);tell('Ingredients restored')}}>Restock sample</button></>}
          </div>
        </details>
      </div>
      <div className="mk-body">
        <div className="mk-index" inert={run?'':undefined} aria-disabled={!!run}>
          <div className="mk-heading">{tabs||<h1><span aria-hidden="true">★</span> Cookbook</h1>}<b>{results.length} / {meals.length}</b><button className="mk-mobile" onClick={()=>{stop();close()}}>Close</button></div>
          <div className="mk-search"><input type="search" value={search} onChange={e=>query(e.target.value)} aria-label="Search cookbook" placeholder="Find a dish or ingredient"/></div>
          <div className="mk-types">{filters.map(([title,id],i)=><button key={id} aria-pressed={filter===i} onClick={()=>{scope(i);query('');only(false);document.querySelector('.kt .mk-list')?.scrollTo(0,0)}}><FoodArt id={id}/>{title}</button>)}</div>
          <div className="kt-switch"><button aria-pressed={ready} onClick={()=>only(!ready)}>Ready to cook</button><label>Auto-cook<input type="checkbox" checked={s.settings.autoCook} onChange={e=>{s.settings.autoCook=e.target.checked;change()}}/></label></div>
          <div className="mk-list">{results.map(d=><button key={d.id} data-id={d.id} aria-pressed={r===d} onClick={()=>choose(d)}>
            <FoodArt id={d.id}/><span>{d.name}<small>{d.station} · {blocked(s,d,access)?d.method:<em>Ready</em>}</small></span>
            <b>{!sample&&!learnedMeal(s,d)?'◇':count(d)?'×'+count(d):'›'}</b>
          </button>)}
          {!results.length&&<button onClick={clear}>No matches · Clear filters</button>}</div>
        </div>
        <div className="mk-project">
          <div className="mk-heading"><button className="mk-mobile" disabled={!!run} onClick={()=>show(true)}>‹ List</button>{tabs||<h1><span aria-hidden="true">★</span> Cookbook</h1>}</div>
          <Counter r={r} rows={rows} stage={run?.stage??-1} served={plate?.served} perfect={plate?.id.endsWith('_perfect')}/>
          <div className="mk-paper"><div className="mk-details">
            <div className="station-line">{r.station} <span>·</span> {r.drink?'Drinks':'Meals & snacks'}</div>
            <div className="mk-title"><h2>{r.name}</h2><b>{available} in bag</b></div>
            {run?<div className="kt-progress">
              <p>{actions[run.stage]} · {run.stage+1} of 5</p>
              <div className="kt-bar">{!run.auto&&<i/>}<b style={{left:run.t*100+'%'}}/></div>
              <div role="status">{run.auto?'Auto-cooking':run.tried?run.perfect?'Perfect timing!':'Regular dish · still delicious':run.hot?'Taste now for a perfect result':'Optional · taste when the marker reaches gold'}</div>
            </div>:plate?<><p>{plate.served?'Served at the cottage table. ':''}{effect.name} · {effect.desc} for {effect.duration} game minutes.</p><div className="mk-notice" role="status">{plate.served?'Ready to enjoy · +'+effect.energy+' energy':report}</div></>:<>
              <p>{r.purpose}</p>
              <div className="mk-needs">{rows.map(row=>{
                const source=dishFor(row.id)
                return <button key={row.id} disabled={!source} data-missing={row.have<row.need*batch} onClick={()=>{clear();choose(source)}}>
                  <FoodArt id={row.id}/><span>{label(row)}{source?' ›':''}<strong>{row.have} / {row.need*batch}</strong></span>
                </button>
              })}</div>
              <div className="mk-status"><div className="mk-notice" role="status">{report||(problem==='Recipe locked'?unlock(r):problem||'+'+effect.energy+' energy · '+effect.name+' · '+effect.duration+' min')}</div>
                {!problem&&max>1&&<Batch value={batch} max={max} onChange={amount} noun="portions"/>}</div>
            </>}
          </div>
          <div className="mk-bottom">
            {run?<><button className="mk-replay" aria-keyshortcuts="Escape" onClick={cancel}>Cancel</button><button className="mk-put" onClick={()=>finish(true)}>Skip</button>
              {!run.auto&&<button className={'mk-make'+(run.hot?' hot':'')} disabled={run.tried} aria-keyshortcuts="T" title="Taste (T)" onClick={taste}>{run.tried?'Tasted':'Taste'}</button>}</>:
              plate?<><button className="mk-replay" onClick={()=>{setPlate(null);tell('Kept in satchel')}}>Keep</button>
                {!plate.served&&<button className="mk-put" onClick={()=>setPlate({...plate,served:true})}>Serve</button>}
                <button className="mk-make" onClick={enjoy}>{r.drink?'Drink':'Eat'}</button></>:
              <>{available?<button className="mk-replay" onClick={()=>setPlate({id:s.inv[r.makes]?r.makes:r.makes+'_perfect',served:true})}>Serve</button>:<span className="kt-mode">{s.settings.autoCook?'Auto-cook':r.method}</span>}
                <button className="mk-make" disabled={!!problem} onClick={start}>{problem||(s.settings.autoCook?'Auto-cook':kind)+' ×'+batch}</button></>}
          </div></div>
        </div>
      </div>
    </section>
  </div>
}
