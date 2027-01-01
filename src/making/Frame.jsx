// The Cloud pocket panel (ui/pocket) around the workbench and the cookbook, and the pieces both lists share.
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {newPlan,openPlan} from '../collections/fieldLessons.js'
import {Art,Mark,Tool} from '../ui/pocket/parts.jsx'
import {NoRecipes,RecipeBrowse} from '../ui/pocket/RecipeBrowse.jsx'
import {browseRecipes} from './browse.js'
import {standing} from './ready.js'
import {TrackControls} from '../ui/pocket/TrackControls.jsx'
import {isSaved,isTracking} from '../ui/bag/bookmarks.js'
import {usePocket} from '../ui/pocket/fits.js'
import {tapSound} from '../ui/pocket/taps.js'
import '../ui/pocket/pocket.css'
import '../ui/pocket/pages.css'
import './workshop.css'

const doors=[['satchel','Satchel','satchel'],['guide','Guide','relic_lens'],['recipes','Recipes','noodles'],['journal','Journal','album']]
/** A phone shows the list or the picked page; a roomier screen shows both, side by side. `busy` keeps her on the job in hand. */
export function Frame({nested,label,kind='',calm,busy,listing,back,close,visit,list,page,extra}){
  const roomy=!usePocket(),root=useRef(null)
  useEffect(()=>root.current?.focus({preventScroll:true}),[])
  useEffect(()=>{
    if(!nested||busy)return
    const key=e=>{
      if(e.code==='Escape'){e.stopImmediatePropagation();back()}
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[nested,busy,back])
  return <div ref={root} className={'pk pp mk'+kind} data-sec="recipes" data-roomy={roomy||undefined} data-calm={calm} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onClickCapture={tapSound}
    onPointerDown={e=>{if(e.target===e.currentTarget&&!busy)close()}}>
    <div className="pk-stage">
      {((!roomy&&!listing)||(roomy&&nested))&&<button className="pk-x pp-back" aria-label={nested?"Back to recipe":"Back to the list"} disabled={busy} onClick={back}><Mark k="back"/></button>}
      <button className="pk-x" aria-label="Close" onClick={close}><Mark k="close"/></button>
      <section className="pk-page">
        {(roomy||listing)&&<div className="pp-view" key="list" inert={busy?'':undefined}>{list}</div>}
        {roomy?<aside className="pp-side">{page}</aside>:!listing&&<div className="pp-view mk-one" key="page" data-deep>{page}</div>}
      </section>
      {extra&&(roomy||!listing)&&<div className="mk-extra">{extra}</div>}
      {visit&&<nav className="pk-dock" aria-label="Sections">{doors.map(([k,name,art])=>
        <button key={k} title={name} aria-pressed={k==='recipes'} disabled={busy} onClick={()=>{if(k!=='recipes')visit(k);else if(!roomy)back()}}><Art id={art}/><span>{name}</span></button>)}</nav>}
    </div>
  </div>
}
const all={query:null,recipeFilter:'All',category:'All',station:''}
/** Live in the station itself, so opening a page on a phone doesn't lose the list. */
export function useStationList(){
  const [view,set]=useState(all),scroll=useRef(0)
  function look(patch){scroll.current=0;set({...view,...patch})}
  return {view,look,scroll,clear:()=>look(all)}
}

export function StationList({s,browser,tabs,recipes,near,sample,current,choose,select,count,children}){
  const {view,look,scroll,clear}=browser,pane=useRef(null),previous=useRef(view)
  const making={standing(id){
    const status=standing(s,id,near)
    return sample?{...status,locked:false}:status
  }}
  const shelf=view.query!=null?recipes:recipes.filter(r=>(!view.station||r.station===view.station)&&(view.category==='All'||r.category===view.category))
  const results=browseRecipes(s,shelf,{...view,making})
  useLayoutEffect(()=>{
    pane.current.scrollTop=scroll.current
    // A filter can remove the selected card on a wide screen. Preview the first match
    // without reading it on the player's behalf or opening a detail page on a phone.
    if(previous.current!==view&&results.length&&!results.some(x=>x.r.id===current))select(results[0].r.id)
    previous.current=view
  },[view])
  return <>
    <RecipeBrowse tabs={tabs} query={view.query} recipeFilter={view.recipeFilter} look={look}>{children}</RecipeBrowse>
    <div className="pk-scroll" ref={pane} onScroll={e=>{scroll.current=e.currentTarget.scrollTop}}>
      <div className="pp-cards mk-list">{results.map(({r,j})=><Card s={s} key={r.id} id={r.id} name={r.name}
        note={j.note} ready={j.ready&&j.here} locked={j.locked} on={r.id===current} count={count(r)} choose={()=>choose(r)}/>)}</div>
      {!results.length&&<NoRecipes clear={clear}/>}
    </div>
  </>
}
/** choose one station out of many */
export function StationMenu({stations,value,select}){
  const [open,toggle]=useState(false),node=useRef(null)
  useEffect(()=>{
    if(!open)return
    const outside=e=>{if(!node.current.contains(e.target))toggle(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  return <div className="mk-where" ref={node} onKeyDown={e=>{if(open&&e.key==='Escape'){toggle(false);e.stopPropagation();e.nativeEvent.stopImmediatePropagation()}}}>
    <Tool k="pin" label={value||'All stations'} aria-pressed={!!value} aria-expanded={open} onClick={()=>toggle(!open)}/>
    {open&&<div className="pk-menu" role="group" aria-label="Station">{['',...stations].map(k=><button key={k} className={k===value?'go':''} aria-pressed={k===value}
      onClick={()=>{select(k);toggle(false)}}>{k||'All stations'}</button>)}</div>}
  </div>
}
/** one thing to make: picture, name and what stands in the way */
export function Card({s,id,name,note,ready,locked,on,count,choose}){
  const fresh=newPlan(s,id),tracking=isTracking(s,id),marker=tracking?'Tracking':isSaved(s,id)?'Bookmarked':''
  const detail=[fresh&&'New recipe',marker].filter(Boolean).join(', ')
  return <div className="pp-card" data-locked={locked||undefined}><button className="pp-open" data-id={id} aria-description={detail||undefined} aria-current={on||undefined} onClick={choose}>
    <Art id={id}/>{fresh&&<i className="pp-new" title="New recipe"/>}
    {tracking?<em className="pk-tick" title={marker} aria-hidden="true">✓</em>
      :marker&&<i className="pp-pack-pin" title={marker}><Mark k="bookmark"/></i>}
    <b>{name}</b><small data-ready={ready||undefined}>{note}</small></button>{count>0&&<em className="pk-num" title="In your satchel">{count}</em>}</div>
}
export function RecipeTitle({s,recipe,busy,change}){
  return <div className="mk-title">
    <h2 className="pp-title">{recipe.name}</h2>
    {!busy&&<TrackControls s={s} goalKey={recipe.id} update={()=>{openPlan(s,recipe.id);change()}}/>}
  </div>
}
export function Needs({rows,busy}){
  return <div className="pp-needs mk-needs">{rows.map(({key,id,label,have,need,open})=><button key={key} title={label} aria-label={label+', '+have+' of '+need} disabled={!open||busy} onClick={open}
    data-short={have<need||undefined}><span><Art id={id}/></span><b>{have} / {need}</b></button>)}</div>
}
