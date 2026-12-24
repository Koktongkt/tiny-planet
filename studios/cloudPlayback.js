import './cloudFilm.js'
import {scene,gl,camera,sheep,clips} from './cloudFilm.js'
import {Group,Vector3} from 'three'
import {cloudSheep} from '../src/meadow/cloudSheep.js'
import {bindSheep,duration} from '../src/meadow/cloudMotion.js'
import {makeFlock,turning} from '../src/meadow/cloudFlock.js'
import {R} from '../src/world.js'
import {addBlockers} from '../src/world/blockers.js'
import {COUNTRYSIDE,DESTINATION_BLOCKERS,MILL_YARD_BLOCKERS,MILL,MILL_R,WIND_SIDE,WIND_DIR} from '../src/world/meadowLayout.js'
addBlockers('preview',[...COUNTRYSIDE,...DESTINATION_BLOCKERS,...MILL_YARD_BLOCKERS,{n:MILL,r:MILL_R/R}])
const controls=document.querySelector('nav')
const model=new Group()
scene.add(model)
const flock=Array.from({length:4},(_,i)=>{
  const o=cloudSheep()
  model.add(o)
  return {n:new Vector3(),f:new Vector3(),o,pose:bindSheep(o,i)}
})
const tick=makeFlock(flock)
const centre=new Vector3(),target=new Vector3()
let elapsed=0,clock=0,prev=0,paused=false,mode='eat',rate=1
const modes={morning:9,shade:12,rain:15,after:16,night:22}
function press(button){
  const key=button.dataset.key
  if(key==='pause'){paused=!paused;button.textContent=paused?'Play':'Pause';return}
  if(key==='rate'){rate=rate===1?2:rate===2?.5:1;button.textContent=rate+'×';return}
  controls.querySelector('.active')?.classList.remove('active')
  button.classList.add('active')
  elapsed=0;mode=key;paused=false
  controls.querySelector('[data-key=pause]').textContent='Pause'
}
controls.onclick=e=>{if(e.target.dataset.key)press(e.target)}
document.querySelector('main').prepend(gl.domElement)
const label=document.querySelector('output')
const names={eat:'Grazing',look:'Looking around',walk:'Walking',trot:'Trotting',hop:'Happy hop',sit:'Sitting down',sleep:'Sleeping',rise:'Standing up',shake:'Wool shake',stretch:'Stretching',bleat:'Bleating',rest:'Resting',idle:'Idle',greet:'Greeting'}
function frame(now){
  const dt=paused?0:Math.min(.1,(now-prev)*.001)*rate
  prev=now
  elapsed+=dt
  model.visible=mode in modes
  sheep.visible=!model.visible
  if(sheep.visible){
    const selected=clips.find(c=>c.name===mode)
    const t=selected?selected.start+elapsed%duration[mode]:elapsed%window.total
    const active=clips.findLast(c=>c.start<=t)
    label.textContent=names[active.name]
    camera.zoom=1
    camera.updateProjectionMatrix()
    window.draw(t,false)
  }else{
    const count=Math.ceil(dt/.04)
    for(let i=0;i<count;i++)tick(dt/count,modes[mode],mode==='rain',mode==='after')
    clock+=dt
    centre.set(0,0,0)
    for(const s of flock)centre.add(s.n)
    centre.multiplyScalar(.25)
    let spread=.55
    for(const s of flock){
      target.copy(s.n).sub(centre).multiplyScalar(R)
      s.o.position.set(target.dot(WIND_SIDE),0,-target.dot(WIND_DIR))
      s.o.rotation.y=Math.atan2(s.f.dot(WIND_SIDE),-s.f.dot(WIND_DIR))
      s.pose(s.action,s.action==='sleep'?Math.min(s.elapsed,2.5):s.elapsed,clock,s.travel,s.speed,mode==='rain'?.91:.15,false,s.span,turning(s,dt))
      spread=Math.max(spread,s.o.position.length())
    }
    camera.zoom=.205/(spread+.23)
    camera.updateProjectionMatrix()
    camera.position.set(.26,1,1.3)
    camera.lookAt(0,.12,0)
    label.textContent=flock.map(s=>names[s.action]).join(' · ')
    gl.render(scene,camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
