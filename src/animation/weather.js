import {Vector3} from 'three'
import {integrate,SPR} from '../physics/springs.js'
import {R} from '../world.js'
import {coastalWind,wind} from '../world/wind.js'
import {meadowGust} from '../world/meadowBloom.js'
import {WIND_DIR,WIND_SIDE} from '../world/meadowLayout.js'
// What the weather does to a person. The meadow grass, the mill and everyone's
// hair share one gust: the same direction, band and clock.
const blow=new Vector3()
const clamp=(x,r)=>Math.max(-r,Math.min(r,x))
const ease=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt))

// Wind in the character's own frame: along is a push from behind, across a
// push toward +X. gust runs 0 to 1 as the band passes. All are 0 indoors.
export function feelWind(out,n,fwd,right){
  const t=wind.time.value,a=n.dot(WIND_DIR)*R,c=n.dot(WIND_SIDE)*R
  const gust=meadowGust(a,c,t),force=Math.min(1,coastalWind.value*(.34+.9*gust))
  blow.copy(WIND_DIR).addScaledVector(n,-n.dot(WIND_DIR))
  // Near the wind's own poles there is no clear direction, so it fades.
  const clear=Math.min(1,blow.length()/.3)
  if(blow.lengthSq()>1e-8)blow.normalize()
  const flutter=1+.32*Math.sin(5.1*t+a*2.3)+.2*Math.sin(8.7*t+c*3.1)
  out.gust=gust;out.force=force*clear
  out.along=blow.dot(fwd)*force*clear*flutter
  out.across=blow.dot(right)*force*clear*flutter
  return out
}
export const calm=()=>({gust:0,force:0,along:0,across:0})

// Under a roof or behind a counter, or already carrying cover.
const covered=new Set(['shelter','inside','sell','cook','tout','knead','teaIdle','teaPour','teaWelcome','sit','nap','scoop','stamp'])
const parasol=new Set(['Mina'])
export const inRain=(name,st,stage)=>!parasol.has(name)&&!covered.has(st.act)&&!covered.has(stage)

export function makeWeather(name,reduced=false,random=Math.random){
  const lean=SPR(),tip=SPR(),amount=reduced?.3:1
  let hunch=0,dry=true,look=9,wait=0
  return {
    get hunch(){return hunch},
    step(st,dt,air,rain,stage){
      if(!(dt>0))return
      const moving=Math.min(1,st.move||0),out=rain>.04&&inRain(name,st,stage)
      hunch=ease(hunch,out?Math.min(1,rain*1.4)*(.45+.55*moving):0,2.2,dt)
      // The first drops: each person notices in their own time.
      if(rain<.02)dry=true
      else if(dry&&out){dry=false;wait=.2+2.6*random();look=-wait}
      look+=dt
      // Lean into the wind, more when walking. Brace a little against a gust.
      const k=.35+.65*moving
      integrate(lean,-.13*air.along*k,5,.7,dt)
      integrate(tip,.09*air.across*k,5,.7,dt)
    },
    get glance(){return look<=0||look>=1.7?0:Math.sin(Math.PI*look/1.7)**2},
    // KT picked these angles from .6, 1 and 1.4 times their size.
    // Before hand targets. Occupied arms are left to the grip.
    pose(B,free=true,share=1){
      const s=amount*share,h=hunch*s
      B.chest.rotation.x+=.13*h+lean.x*s
      B.chest.rotation.z+=tip.x*s
      B.head.rotation.x+=.09*h-.5*lean.x*s-.2*this.glance*s
      B.head.rotation.z-=.6*tip.x*s
      if(free){
        B.upL.rotation.z+=.16*h;B.upR.rotation.z-=.16*h
        B.upL.rotation.x-=.16*h;B.upR.rotation.x-=.16*h
        B.foL.rotation.x-=.5*h;B.foR.rotation.x-=.5*h
      }
    },
  }
}
export const wince=(hunch,air)=>clamp(.3*hunch+.22*Math.max(0,-air.along),.4)
