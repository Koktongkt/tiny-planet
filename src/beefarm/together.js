import {pt,facing} from './layout.js'
import {farmPeriod} from './daily.js'
import {R} from '../world.js'
import {actors,bodyRadius} from '../world/blockers.js'

// Start marks are also the navigation goals. Moving beats use the same walker.
const mark=(x,y,dx=0,dy=-1)=>({n:pt(x,y),face:facing(x,y,x+dx,y+dy)})
const faceToFace=(gap=.24)=>[mark(.88,-.43,1,-.34),mark(.88+gap,-.43,-1,-.34)]
const scene=(length,marks,ends=[])=>({length,marks,ends})
const bench=gap=>[-1,1].map(sign=>{
  const y=-1.14+sign*gap
  return {...mark(1.265,y,-1,0),approach:pt(1.045,y)}
})
const lights=[mark(.828,-.43,.25,-1),mark(1.084,-.43,-.26,-1)]
export const moments={
  E1:scene(5,faceToFace(.222)),
  E2:scene(4.5,[mark(.88,-.43,1,-.28),mark(1.095,-.43,-1,-.23)]),
  E3:scene(5.5,[mark(.498,-.634,-1,-.53),mark(.462,-.92,-1,.45)]),
  E4:scene(6,[mark(.69,-.16),mark(.916,-.16)],[pt(.69,-.64),pt(.916,-.64)]),
  E5:scene(5,[mark(.82,-.42,1,-.2),mark(1.39,-.42,-1,-.18)],[null,pt(1.028,-.42)]),
  E6:scene(6,bench(.14)),
  E7:scene(4.5,[mark(.88,-.43,1,-.28),mark(1.095,-.43,-1,-.23)]),
  E9:scene(6,lights),
  G6:scene(7,[mark(.83,-.43,.48,-1),mark(1.135,-.43,-1,-.47)]),
  G9:scene(12,bench(.117)),
  G10:scene(11,lights)
}
const calendar=[
  ['morning','E1'],null,['afternoon','E6'],['evening','E9'],
  ['morning','E3'],['afternoon','E4'],null,['evening','E2'],
  ['morning','E7'],null,null,['evening','E5']
]
const rare={1:['morning','G6'],18:['afternoon','G9'],21:['evening','G10']}
/** the moment mother and daughter share on this day, as [period, scene], or null */
export const familySlot=day=>rare[day%24]||calendar[day%calendar.length]
export function familyClock(pair,record){
  let active=null,elapsed=0,last
  function end(){
    if(active)for(const w of pair)w.leave()
    active=null
  }
  function begin(id){
    const spec=moments[id]
    if(!pair.every((w,i)=>w.free&&actors.available(spec.marks[i].n,i?bodyRadius.child:bodyRadius.villager,w.n)))return
    active={id,spec,t:0,wait:0,day:last}
    pair.forEach((w,i)=>w.join({...spec.marks[i],id}))
  }
  function tick(dt,sky){
    const period=farmPeriod(sky),day=sky.day
    if(day!==last){elapsed=0;last=day}
    const slot=familySlot(day)
    if(!slot||slot[0]!==period||sky.busy||sky.rain>.12||
       (slot[1][0]==='G'&&(/rain|drizzle|storm/.test(sky.kind)||sky.rain>.02))||
       (slot[1]==='G10'&&!(sky.dusk>.54))){end();return null}
    elapsed+=dt
    if(!active&&record.shared!==day&&elapsed>12){
      begin(slot[1])
      if(active)record.shared=day
    }
    if(!active)return null
    if(active.day!==day||pair.some(w=>!w.joined)||active.t>=active.spec.length){end();return null}
    if(pair.some(w=>w.mode!=='paired')){
      active.wait+=dt
      if(active.wait>35)end()
      return null
    }
    active.t+=dt
    const {id,spec,t}=active
    if(spec.ends.length){
      const [start,duration]=id==='E4'?[1,4]:[.32,1.76]
      const u=Math.min(1,Math.max(0,(t-start)/duration))
      for(let i=0;i<2;i++){
        const dest=spec.ends[i]
        if(!dest)continue
        const a=spec.marks[i].n
        const gap=pair[i].n.distanceTo(dest)*R-a.distanceTo(dest)*R*(1-u)
        if(gap>.025){end();return null}
        if(gap>0)pair[i].stride(dest,gap)
      }
    }
    return active
  }
  return {tick,end,get active(){return !!active}}
}
