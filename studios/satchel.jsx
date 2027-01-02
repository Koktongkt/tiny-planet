import { PocketAudio } from './PocketAudio.jsx'
import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-600.css'
import React, {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {fresh} from '../src/save/schema.js'
import {recordGain} from '../src/ui/bag/records.js'
import {IconDefs} from '../src/game/icons.jsx'
import {FOOD} from '../src/systems/buffs.js'

import village from '../screenshots/village-square.png'
import lake from '../screenshots/zones-lake-waterfall.png'
import meadow from '../screenshots/zones-meadow-mills.png'

function sample(){
  const s=fresh()
  s.inv={soup:2,mushroom:5,berries:8,jam:3,flower:4,wreath:1,
    onigiri:2,rice:7,teacup:3,tea:8,honey:3,honey_persimmon:2,
    basket:1,wood:12,acorn_cookie:3,acorn:6,shell:5,chime:1,
    crystal:2,crystal_lamp:1,fish:5,grilledfish:1,lavender:2,mosslamp:1,
    pinecone:3,pine_tea:2,strawberry:6,bamboo_shoot:3,sunflower:1,clay:8,herbs:4,water:1,reed:6,carrot:3,
    fluff_pillow:1,wool_scarf:1,shard_charm:1,seedpack:2,onigiri_perfect:1}
  s.tools={rod:true,can:true,lantern:true,bike:true}
  s.personal.drawer={wood:6,acorn:3}
  Object.keys({...s.inv,...s.tools}).forEach((id,i)=>{s.day=2+Math.floor(i/3);recordGain(s,id);s.seen[id]=true})
  s.fish={minnow:{firstDay:3,best:7,count:4},crucian:{firstDay:8,best:19,count:1}}
  s.day=17
  for(const [i,id] of ['grandma','koharu','mitsuki','masaru','fisherman','yui','nagi','mio'].entries()){
    s.friends.list[id]={metDay:i+1,hearts:4-i/2,seen:{},hit:{}}
  }
  s.errands.list=[
    {id:'studio-honey',accepted:true,npcId:'mitsuki',wants:[{itemId:'honey',count:2}],day:16},
    {id:'studio-wood',accepted:true,npcId:'masaru',wants:[{itemId:'wood',count:15}],day:17}
  ]
  s.errands.log=[{npcId:'koharu',day:14,wants:[{itemId:'jam',count:1}]}]
  s.studioAlbum=[village,lake,meadow].map((src,i)=>({id:'photo'+i,src,day:16-3*i}))
  for(const id of ['sunflower','crystal','rice','lavender'])recordGain(s,id)
  s.satchel.favourites=['berries','honey','lavender']
  s.satchel.tracked='live-soup'
  return s
}
import './trimReview.css'

import Drawer from '../src/home/Drawer.jsx'
import '../src/home/cottage.css'
import Pocket from '../src/ui/pocket/Pocket.jsx'

function Studio(){
  const [s,save]=useState(sample),[open,show]=useState(true),[message,tell]=useState('')
  const [page,go]=useState('bag')
  const [,update]=React.useReducer(n=>n+1,0)
  function use(id){if(!--s.inv[id])delete s.inv[id];return true}
  function returnToBag(){go('bag');show(true);tell('')}
  React.useEffect(()=>{
    function escape(e){
      if(e.key==='Escape'&&page!=='bag')returnToBag()
      if(page==='room'&&e.code==='KeyF')go('drawer')
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[page])
  return <><IconDefs/>
    {page==='room'||page==='drawer'?<div className="bedside">
      {page==='room'?<div className="nightstand">
        <h2>Inside the cottage</h2><p>Select the drawer beneath the bedside lamp.</p>
        <div className="lamp"><i/></div>
        <div className="cabinet"><button onClick={()=>go('drawer')} aria-label="Open bedside drawer">Bedside drawer <b>F</b></button><i/></div>
        <button className="toBag" onClick={returnToBag}>Back to satchel</button>
      </div>:<dialog open className="cottage" aria-label="Bedside drawer">
        <div className="drawer-head"><h3>Bedside drawer</h3><button onClick={returnToBag}>Back to satchel</button></div>
        <div className="tp-scroll"><Drawer s={s} change={update}/></div>
      </dialog>}
    </div>:open?<Pocket studioControl={<PocketAudio/>} start="guide" s={s} change={()=>{}} close={()=>show(false)} photos={()=>s.studioAlbum} removePhoto={id=>{s.studioAlbum=s.studioAlbum.filter(p=>p.id!==id)}}
      preferences={()=>{show(false);tell('Sound and camera settings are available in the full game.')}}
      reset={()=>{save(sample());show(false);tell('Sample restored.')}}
      neighbour="Koharu" gift={id=>use(id)&&{who:'koharu',pleased:true,after(){show(false);tell('Koharu loves it!')}}} eat={use} buff={id=>FOOD[id.replace(/_perfect$/,'')]?.[0]}
      place={id=>{use(id);show(false);tell('In the game you can now choose a location.')}}/>:
      <div id="demo">Tiny Planet<h2>Cloud Pocket</h2>{message}<p>Sample inventory. Your game save is untouched.</p>
      <button onClick={returnToBag}>Open satchel</button>{' '}
      <button onClick={()=>go('room')}>Cottage</button></div>}</>
}
createRoot(document.getElementById('root')).render(<Studio/>)
