import {PADDIES,R,height,wind} from '../world.js'
import {farmPoint} from '../world/millLayout.js'
import {OUTLET_X} from '../world/paddyInspections.js'
import {MILL} from '../world/meadowLayout.js'

// Inspect one approach per plot. The top terrace uses its downstream lip.
// Keep the two sides of a shared spillway distinct.
export const lessonSites=PADDIES.map((p,k)=>{
  const x=OUTLET_X+(k===PADDIES.length-1?.13:-.13)
  const y=p.y+(k===PADDIES.length-1?-1:1)*p.depth*Math.sqrt(1-((x-p.x)/p.width)**2)
  return {n:farmPoint(x,y),id:'goldbowl',teacher:'farmer',token:k,verb:'Inspect',name:'paddy gate '+(k+1),reach:.53,icon:'rice'}
})
lessonSites.push({n:MILL,id:'loaf',teacher:'genji',token:0,verb:'Turn',name:'the mill sails',reach:1.08,icon:'wheat'})
for(const a of lessonSites)a.pos=a.n.clone().multiplyScalar(R+height(a.n)+.065)

export function offerLessons(G,pp,consider,anchor,toast){
  if(!G.fieldBook||G.ui.panel||G.ui.fish)return
  for(const a of lessonSites){
    const d=pp.distanceTo(a.pos)
    if(d>a.reach||G.s.friends.list[a.teacher]?.metDay==null||G.fieldBook.known.has(a.id)||G.s.unlocked['lesson:'+a.id+':'+a.token])continue
    consider({kind:'ext',id:'lesson-'+a.id+a.token,verb:a.verb,name:a.name,icon:a.icon,at:anchor(a.pos,.12),act(){
      if(G.fieldBook.known.has(a.id))return
      if(a.id==='loaf')G.sailUntil=wind.time.value+3
      G.fieldBook.progress(a.id,a.token)
      if(a.id==='goldbowl')toast('Paddy gates · '+G.fieldBook.count(a.id)+' of 4','rice')
    }},d,a.reach)
  }
}
