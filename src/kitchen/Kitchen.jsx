import {openPlan} from '../collections/fieldLessons.js'
import {useJobKeys} from '../making/useJobKeys.js'
import React,{useLayoutEffect,useRef,useState} from 'react'
import {meals,dishFor,ingredients,steps,benefit,blocked,learnedMeal,beginMeal,portions} from './meals.js'
import {Batch,MakingTabs} from '../making/Batch.jsx'
import {Card,Frame,ListHead,Needs,RecipeTitle,more} from '../making/Frame.jsx'
import {Rail,Title} from '../ui/pocket/parts.jsx'
import {name,unlock} from '../ui/bag/inventory.js'
import {Counter} from './Counter.jsx'
import {activity,stopActivity,cookingSound,calmer} from '../collections/activity.js'
import './kitchen.css'

const featured=['soup','bread','cup','ball','stir','cake','iced','noodles']
const dishes=[...featured.map(id=>meals.find(r=>r.id===id)),...meals.filter(r=>!featured.includes(r.id))]
const shelves=[['All','soup'],['Stove','ball'],['Oven','bread'],['Drinks','cup']]
const stations={Stove:'Kitchen',Oven:'Bakery oven',Drinks:'Kitchen kettle'}
const clock=()=>performance.now()
const label=row=>row.fish?(row.have?name(row.id):'Cooking fish'):row.options.map(name).join(' or ')
export default function Kitchen({s,initial='soup',review=false,atStove=true,atBench=false,workshop,list:listFirst=false,go=0,close,visit,reset,complete,change,eat}){
  const [pick,select]=useState(initial),[search,query]=useState(null),[filter,scope]=useState('All'),[ready,only]=useState(false)
  const [sample,allow]=useState(review),[list,show]=useState(listFirst),[report,tell]=useState('')
  const [run,play]=useState(null),[plate,setPlate]=useState(null),job=useRef(null),[wanted,amount]=useState(go||1)
  useJobKeys(!!run,cancel,run?.auto?null:taste)
  const r=meals.find(x=>x.id===pick)||dishes[0]
  const access={sample:review&&sample,atStove,atBench}
  const rows=ingredients(s,r),problem=blocked(s,r,access),actions=steps(r)
  const max=problem?1:portions(s,r),batch=run?.batch||Math.min(wanted,max)
  const results=dishes.filter(d=>(filter==='All'||d.station===stations[filter])&&(!ready||!blocked(s,d,access))&&
    (!search||[d.name,d.station,...ingredients(s,d).map(label)].join(' ').toLowerCase().includes(search.trim().toLowerCase())))
  const count=d=>(s.inv[d.makes]||0)+(s.inv[d.makes+'_perfect']||0)
  const effect=benefit(plate?.id||r.makes)
  function choose(d){if(job.current)return;openPlan(s,d.id);select(d.id);amount(1);setPlate(null);tell('');show(false)}
  function clear(){scope('All');query(null);only(false)}
  function stop(){
    const current=job.current
    if(current){stopActivity('kitchen');current.cleanup();current.session.cancel();job.current=null}
  }
  useLayoutEffect(()=>stop,[])
  function cancel(){stop();play(null);tell('Cancelled · ingredients kept')}
  function finish(skip=false){
    const current=job.current
    if(!current)return
    stopActivity('kitchen')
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
    openPlan(s,r.id)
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
        if(stage===2||(!session.auto&&(stage===1||stage===3)))activity(cookingSound(r,actions[stage]),stage===2?.85:.5,undefined,'kitchen')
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
  const lacking=d=>ingredients(s,d).reduce((n,x)=>n+Math.max(0,x.need-x.have),0)
  /** what stands between her and this dish, in a few words */
  function standing(d){
    if(!sample&&!learnedMeal(s,d))return 'Not learned yet'
    return lacking(d)?more(lacking(d)):blocked(s,d,access)?'Cook at the stove':'Ready to cook'
  }
  const verb=s.settings.autoCook?'Auto-cook':kind
  return <Frame label="Cottage cookbook" kind=" kt" calm={calmer(s.settings)} busy={!!run} listing={list} back={()=>show(true)} close={()=>{stop();close()}} visit={visit&&(k=>{stop();visit(k)})}
    extra={review&&<><button disabled={!!run} onClick={()=>{allow(!sample);tell('')}}>{sample?'Use learning mode':'Unlock all recipes'}</button>
      <button disabled={!!run} onClick={()=>{reset();clear();setPlate(null);tell('Ingredients restored')}}>Restock sample</button></>}
    list={<>
      <ListHead tabs={tabs||<Title>Cookbook</Title>} hint="Find a dish or an ingredient" query={search} search={query} ready={ready} only={only}/>
      {search==null&&<div className="pp-line"><Rail label="Kinds" items={shelves} value={filter} onChange={k=>{scope(k);only(false);document.querySelector('.kt .pk-scroll')?.scrollTo(0,0)}}/>
        <label className="kt-auto">Auto-cook<input type="checkbox" checked={!!s.settings.autoCook} onChange={e=>{s.settings.autoCook=e.target.checked;change()}}/></label></div>}
      <div className="pk-scroll"><div className="pp-cards mk-list">{results.map(d=><Card s={s} key={d.id} id={d.id} name={d.name} note={standing(d)} ready={!blocked(s,d,access)} locked={!sample&&!learnedMeal(s,d)} on={r===d} count={count(d)} choose={()=>choose(d)}/>)}</div>
        {!results.length&&<p className="pp-none">Nothing like that here.<button className="pk-pill soft" onClick={clear}>Show everything</button></p>}</div>
    </>}
    page={<>
      <div className="pk-scroll pp-sheet">
        <Counter r={r} rows={rows} stage={run?.stage??-1} served={plate?.served} perfect={plate?.id.endsWith('_perfect')}/>
        <RecipeTitle s={s} recipe={r} busy={!!run||!!plate} change={change}/>
        {run?<div className="kt-progress">
          <p>{actions[run.stage]} · {run.stage+1} of 5</p>
          <div className="kt-bar">{!run.auto&&<i/>}<b style={{left:run.t*100+'%'}}/></div>
          <p className="pp-note" role="status">{run.auto?'Auto-cooking':run.tried?run.perfect?'Perfect timing!':'Regular dish · still delicious':run.hot?'Taste now for a perfect result':'Taste when the marker reaches gold'}</p>
        </div>:plate?<><p>{plate.served?'Served at the cottage table. ':''}{effect.name}: {effect.desc} for {effect.duration} game minutes.</p>
          <p className="pp-note" role="status">{plate.served?'Ready to enjoy · +'+effect.energy+' energy':report}</p></>:<>
          <p>{r.purpose}</p>
          <p className="mk-at">{r.station}{available>0&&<> · {available} in your satchel</>}</p>
          <Needs rows={rows.map(row=>{const source=dishFor(row.id);return {key:row.id,id:row.id,label:label(row),have:row.have,need:row.need*batch,open:source&&(()=>{clear();choose(source)})}})}/>
          <p className="pp-note" role="status" data-stuck={!report&&!!problem||undefined}>{report||(problem==='Recipe locked'?unlock(r):problem||'+'+effect.energy+' energy · '+effect.name+' · '+effect.duration+' min')}</p></>}
      </div>
      <div className="pp-acts">
        {run?<>{!run.auto&&<button className={'pk-pill main'+(run.hot?' hot':'')} disabled={run.tried} aria-keyshortcuts="T" title="Taste (T)" onClick={taste}>{run.tried?'Tasted':'Taste'}</button>}
          <button className="pk-pill pale" onClick={()=>finish(true)}>Skip</button><button className="pk-pill pale" aria-keyshortcuts="Escape" onClick={cancel}>Cancel</button></>:
        plate?<><button className="pk-pill main" onClick={enjoy}>{r.drink?'Drink':'Eat'}</button>
          {!plate.served&&<button className="pk-pill pale" onClick={()=>setPlate({...plate,served:true})}>Serve</button>}
          <button className="pk-pill pale" onClick={()=>{setPlate(null);tell('Kept in your satchel')}}>Keep</button></>:<>
          {!problem&&max>1&&<Batch value={batch} max={max} onChange={amount} noun="portions"/>}
          <button className="pk-pill main" disabled={!!problem} aria-label={verb+' ×'+batch} onClick={start}>{verb}</button>
          {available>0&&<button className="pk-pill pale" onClick={()=>setPlate({id:s.inv[r.makes]?r.makes:r.makes+'_perfect',served:true})}>Serve one</button>}</>}
      </div>
    </>}/>
}
