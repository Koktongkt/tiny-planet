import React from 'react'
import {artwork} from '../ui/bag/artStyle.js'
import {cold,steps} from './meals.js'

export function FoodArt({id}){return <i className="mk-icon" aria-hidden="true" style={artwork(id)}/>}
function Mist({chilled=false}){
  return <div className={'kt-mist'+(chilled?' ice':'')} aria-hidden="true">{[0,1,2].map(i=><i key={i} style={{animationDelay:-i*.65+'s'}}/>)}</div>
}
function Vessel({r,step}){
  const pan=r.method==='Sear',oven=r.method==='Bake',tea=r.drink,form=r.method==='Shape'||r.method==='Drizzle'
  const liquid=tea?(cold(r)?'#ed9473':'#b0bc60'):['jam','skyjam'].includes(r.id)?'#be4962':'#ef9b46'
  return <svg className={'kt-vessel act-'+step.replace(' ','-')} viewBox="0 0 280 220" aria-hidden="true">
    <g stroke="#5b3926" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="140" cy="188" rx="92" ry="13" fill="#492c205e" stroke="none"/>
      {oven?<g>
        <rect x="45" y="37" width="190" height="151" rx="27" fill="#f4cb8d"/>
        <path d="M48 77H232" stroke="#bd8053"/>
        <circle cx="70" cy="58" r="9" fill="#dc7355"/><circle cx="100" cy="58" r="9" fill="#719981"/>
        <rect x="63" y="91" width="154" height="81" rx="13" fill="#793c2b"/>
        <g className="kt-tray"><path d="M84 146Q88 107 140 107T196 146Z" fill="#ffc56c"/>
        <path d="M116 114l-8 13m32-16-8 13m32-11-8 13" stroke="#fff1c0" strokeWidth="7"/>
        <path d="M78 148H202" stroke="#e5aa79" strokeWidth="9"/></g>
        <rect x="92" y="81" width="96" height="10" rx="5" fill="#a76040"/>
      </g>:form?<g>
        <ellipse cx="140" cy="153" rx="103" ry="37" fill="#c5dfbc"/><ellipse cx="140" cy="148" rx="81" ry="25" stroke="#76a68c" fill="#fff1c5"/>
        <g className="kt-press"><path d="M85 151Q85 131 115 90Q142 57 166 91Q195 128 195 151Q157 173 85 151" fill={r.id==='hp'?'#f69543':'#fff4d8'}/>
        {r.id==='ball'&&<path d="M119 127H158V161H119Z" fill="#36574d"/>}</g>
        {r.id==='hp'&&<path className="kt-drip" d="M164 37Q155 47 145 107" strokeWidth="9" stroke="#ffbe36"/>}
      </g>:<>
        {pan?<path d="M209 136L262 112Q279 110 271 126L217 152Z" fill="#bb724a"/>:tea?<path d="M185 91C263 60 265 168 187 154M86 110L25 73L46 126L93 151" fill="#9ec5a5"/>:
          <path d="M65 113Q3 76 36 125L75 135M215 113Q277 76 244 125L205 135" fill="#c57341"/>}
        <path d={pan?'M41 131Q41 187 140 187T239 131Z':'M60 99Q59 187 140 187T220 99Z'} fill={pan?'#535d5c':tea?'#92c1a2':'#e27650'}/>
        {!pan&&<path d="M80 128Q94 166 123 166" fill="none" stroke="#fff2c0" opacity=".45" strokeWidth="8"/>}
        <g transform={pan?'translate(0 32)':'translate(0 0)'}>
          <ellipse cx="140" cy="99" rx={pan?99:80} ry="33" fill="#ffe2ac"/>
          <ellipse className="kt-simmer" cx="140" cy="99" rx={pan?90:72} ry="26" fill={pan?'#655347':liquid} stroke="none"/>
          {pan?<g className="kt-turn">{r.id==='toast'?<path d="M93 112V92Q70 77 117 76H164Q210 77 188 92V112Z" fill="#edb353"/>:
            r.id==='stir'?[0,1,2,3,4].map(i=><circle key={i} cx={84+i*28} cy={94+i%2*10} r="12" fill={['#f3923f','#86b84e','#ffdb98'][i%3]}/>):
            r.id==='fritter'?[0,1,2].map(i=><ellipse key={i} cx={91+i*49} cy="99" rx="24" ry="14" fill="#efaf43"/>):
            <><path d="M101 100Q122 63 183 97L201 84V113L183 101Q116 136 101 100Z" fill="#ffb966"/><path d="M132 87l6 16m11-13 6 15" stroke="#ae5d2c"/></>}</g>:
          <>{[0,1,2,3].map(i=><circle className="kt-bubble" key={i} cx={96+29*i} cy={98+6*(i%2)} r={5+i} style={{animationDelay:-i*.27+'s'}} stroke="#fff5bd" strokeWidth="2" fill="#ffefa757"/>)}
          <path className="kt-stir" d="M146 107L193 31Q201 19 208 30L204 39L163 108" fill="#c78a53"/></>}
        </g>
      </>}
    </g>
  </svg>
}
export function Counter({r,rows,stage,served,perfect}){
  const step=steps(r)[stage]
  const prepping=stage===0||stage===1
  return <div className="mk-tabletop" role="img" aria-label={step||r.name}>
    <div className="mk-reveal kt-scene">
      <div className="mk-mat"/>
      {prepping?<div className={'kt-prep act-'+step.replace(' ','-')}>
        {rows.map((row,i)=><FoodArt key={i} id={row.id}/>)}
        {stage===1&&<div className="kt-utensil" aria-hidden="true"><i/><i/><i/></div>}
      </div>:stage===2?<><Vessel r={r} step={step}/>{!['Bake','Shape','Drizzle'].includes(r.method)&&<Mist chilled={cold(r)}/>}</>:
        <div className={'kt-result'+(served?' served':'')+(stage>=3?' plated':'')}>
          <div className={step==='Lift out'?'kt-dishware lift':'kt-dishware'}/><div className="mk-made"><FoodArt id={r.id}/></div>
          {stage===3&&r.drink&&<div className="kt-pour"/>}
          {stage===3&&step==='Garnish'&&<div className="kt-herbs"><i/><i/><i/></div>}
          {!cold(r)&&!['cookie','mochi','jam','skyjam'].includes(r.id)&&<Mist/>}
          {perfect&&<b className="kt-perfect">✦ Perfect</b>}
        </div>}
    </div>
  </div>
}
