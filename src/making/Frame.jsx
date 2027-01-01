// The Cloud pocket panel (ui/pocket) around the workbench and the cookbook, and the pieces both lists share.
import React,{useEffect,useRef,useState} from 'react'
import {newPlan,openPlan} from '../collections/fieldLessons.js'
import {Art,Find,Mark,Tool} from '../ui/pocket/parts.jsx'
import {TrackControls} from '../ui/pocket/TrackControls.jsx'
import {isSaved,isTracking} from '../ui/bag/bookmarks.js'
import {usePocket} from '../ui/pocket/fits.js'
import {tapSound} from '../ui/pocket/taps.js'
import '../ui/pocket/pocket.css'
import '../ui/pocket/pages.css'
import './workshop.css'

const doors=[['satchel','Satchel','satchel'],['guide','Guide','relic_lens'],['recipes','Recipes','noodles'],['journal','Journal','album']]
/** A phone shows the list or the picked page; a roomier screen shows both, side by side. `busy` keeps her on the job in hand. */
export function Frame({label,kind='',calm,busy,listing,back,close,visit,list,page,extra}){
  const roomy=!usePocket(),root=useRef(null)
  useEffect(()=>root.current?.focus({preventScroll:true}),[])
  return <div ref={root} className={'pk pp mk'+kind} data-sec="recipes" data-roomy={roomy||undefined} data-calm={calm} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onClickCapture={tapSound}
    onPointerDown={e=>{if(e.target===e.currentTarget&&!busy)close()}}>
    <div className="pk-stage">
      {!roomy&&!listing&&<button className="pk-x pp-back" aria-label="Back to the list" disabled={busy} onClick={back}><Mark k="back"/></button>}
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
/** the line above both lists: search takes the place of the tabs while it is open */
export function ListHead({tabs,hint,query,search,ready,only}){
  return query!=null?<Find hint={hint} value={query} onChange={search}/>:<div className="pp-line">{tabs}
    <Tool k="search" label="Search" onClick={()=>search('')}/><Tool k="tick" label="Only what is ready" aria-pressed={ready} onClick={()=>only(!ready)}/></div>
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
export const more=n=>n+' more to find'
