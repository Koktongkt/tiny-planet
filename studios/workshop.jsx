import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {fresh} from '../src/save/schema.js'
import Workshop from '../src/making/Workshop.jsx'
import {projects,byOutput,output} from '../src/making/projects.js'
import Satchel from '../src/ui/bag/Satchel.jsx'
import {IconDefs} from '../src/game/icons.jsx'
import {G} from '../src/game/store.js'
import {JournalBook,useBookFits} from '../src/ui/journal/book/JournalBook.jsx'
import {Journal} from '../src/ui/journal/Journal.jsx'
import {entries,progress} from '../src/systems/collection.js'
import {roomStage} from '../src/making/stage.js'
import {artwork} from '../src/ui/bag/artStyle.js'
import {name} from '../src/ui/bag/inventory.js'
import Kitchen from '../src/kitchen/Kitchen.jsx'
import {registerMeals,meals,eatSample,menu} from '../src/kitchen/meals.js'
import {ITEMS} from '../src/game/items.js'
import {FOOD} from '../src/systems/buffs.js'
registerMeals(ITEMS)
function Room({s,id,close}){
  const el=React.useRef(),scene=React.useRef()
  const [layout,put]=useState(()=>s.placed.slice()),[index,focus]=useState(()=>{const empty=Array.from({length:6},(_,i)=>i).find(i=>!s.placed[i]);return empty??0})
  const [turn,rotate]=useState(0)
  const [flat,fallback]=useState(false)
  React.useLayoutEffect(()=>{
    try{scene.current=roomStage(el.current)}catch{fallback(true)}
    return ()=>scene.current?.dispose()
  },[])
  const current=layout[index],key=output(id),left=s.inv[key]||0
  React.useLayoutEffect(()=>{
    const copy=layout.slice()
    if(!copy[index]&&left)copy[index]={id,turn}
    scene.current?.display(copy,index)
  },[layout,index,turn,id,left])
  function save(next){s.placed=next;put(next)}
  function toggle(){
    const next=layout.slice()
    if(current){
      const k=output(current.id)
      s.inv[k]=(s.inv[k]||0)+1
      next[index]=null
    }else if(left){
      if(!--s.inv[key])delete s.inv[key]
      next[index]={id,turn}
    }
    save(next)
  }
  function spin(){
    if(current){const next=layout.slice();next[index]={...current,turn:(current.turn+1)%4};save(next)}
    else rotate((turn+1)%4)
  }
  return <div className="mk-veil"><section className="mk mk-room">
    <header><h1>Cottage</h1><button className="mk-close" onClick={close}>Workshop ›</button></header>
    {flat?<div className="mk-floor">{Array.from({length:6},(_,i)=>{
      const piece=layout[i]||(i===index&&left?{id,turn}:null)
      return <button key={i} aria-pressed={i===index} onClick={()=>focus(i)}>{i+1}
        {piece&&<i style={{...artwork(piece.id),transform:'rotate('+piece.turn*90+'deg)'}}/>}
      </button>
    })}</div>:<canvas ref={el} aria-label="Cottage furniture preview"/>}
    <div className="mk-roomtray"><div className="mk-slots">{Array.from({length:6},(_,i)=><button key={i} aria-pressed={i===index} onClick={()=>focus(i)}>{i+1}</button>)}</div>
      <strong>{current?name(current.id):left?name(id):'Empty space'}</strong>
      <button disabled={!left&&!current} onClick={spin}>Rotate</button>
      <button disabled={!left&&!current} onClick={toggle}>{current?'Pick up':'Place'}</button>
    </div>
  </section></div>
}

function stock(){
  const s=fresh()
  s.day=17
  for(const r of projects)for(const [i] of r.needs){
    if(!byOutput.has(output(i))){s.inv[output(i)]=9;s.seen[output(i)]=true}
  }
  Object.assign(s.inv,{board:4,linen:3,yarn:4,copper:3,blue:2,yellow:2,glaze:2})
  for(const r of meals)for(const [ids] of r.needs)for(const i of [ids].flat())if(i!=='fish'&&!menu.has(i))s.inv[i]=9
  s.energy=45
  for(const k in s.inv)s.seen[k]=true
  return s
}
function Studio(){
  const [s,save]=useState(stock),[page,go]=useState(document.body.dataset.start==='kitchen'?'kitchen':'make'),[id,pick]=useState('bench'),[sub,read]=useState('fish')
  const [meal,choose]=useState('soup'),[origin,returnTo]=useState('make')
  function cook(id){if(id)choose(id);go('kitchen')}
  function openBag(from){returnTo(from);go('bag')}
  const full=useBookFits()
  const [,refresh]=React.useReducer(x=>x+1,0)
  function journal(tab,key){
    G.s=s
    if(tab){read(tab);G.ui.journalAt={tab:'discoveries',sub:tab,pick:key}}
    go('journal')
  }
  function back(){go('bag')}
  return <><IconDefs/>{page==='make'?<Workshop kitchen={cook} s={s} initial={id} review reset={()=>save(stock())} change={refresh} close={()=>openBag('make')} complete={r=>pick(r.id)} place={item=>{pick(byOutput.get(item).id);go('place')}}/>:
    page==='kitchen'?<Kitchen review workshop={()=>go('make')} s={s} initial={meal} reset={()=>save(stock())} change={refresh} close={()=>go('make')} bag={()=>openBag('kitchen')} eat={id=>eatSample(s,id,0)} complete={r=>choose(r.id)}/>:
    page==='place'?<Room s={s} id={id} close={()=>go('make')}/>:
    page==='journal'?(full?<JournalBook onClose={back}/>:<Journal touch tab={sub} onTab={read} entries={sub==='photos'?[]:entries(sub,s)} progress={progress(s)} onClose={back}/>):
    <Satchel kitchen={cook} eat={id=>eatSample(s,id,0)} s={s} change={refresh} close={()=>go(origin)} reset={()=>{save(stock());go('make')}} buff={id=>FOOD[id.replace(/_perfect$/,'')]?.[0]} journal={journal} recipes={r=>{if(r&&byOutput.has(output(r.id)))pick(r.id);go('make')}} place={item=>{pick(byOutput.get(item).id);go('place')}} workshop={k=>{if(k)pick(k);go('make')}}/>}</>
}
createRoot(document.getElementById('root')).render(<Studio/>)
