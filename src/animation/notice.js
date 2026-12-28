import {integrate,SPR} from '../physics/springs.js'
import {headingGap} from './pivot.js'
// Who a villager looks at, and how. Eyes go first, the head follows, the
// shoulders only help when the hands are free. Yaw is radians toward +X.
const clamp=(x,r)=>Math.max(-r,Math.min(r,x))
const ease=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt))
const R=10.4, HER_EYES=.34

// Share of the angle the head covers. Eyes take what is left. KT picked .6 from .35, .6 and .85.
const HEAD=.6
// range in world units, seconds held, share of the usual head turn, seconds
// before looking again, then nod, smile and wide eyes (0 for none).
const usual=[1.15,2.2,1,13,.05,.12,0]
const people={
  Momo:[1.5,4.6,1.25,7,0,.02,1], Yui:[1.4,3.4,1.15,9,0,.06,.8], Kenta:[1.35,2.6,1.2,9,.03,.1,.7],
  Sota:[1.3,1.5,1.2,8,0,.05,.5], Hana:[1.45,3,1.15,9,.06,.22,.5], Suzu:[1.4,2.8,1.15,9,.05,.18,.4],
  Shizuka:[1.2,2.6,.8,15,.15,.14,0], Ume:[.95,3.2,.85,18,.14,0,0], Fuku:[1.2,3.4,.95,12,.1,.24,0],
  Ishi:[1.1,3.4,.7,16,.09,.16,0], Gonta:[.85,1.3,.35,20,.05,0,0], Jiro:[.8,1.4,.4,20,.03,0,0],
  Tetsuo:[1,1.9,.75,16,.1,.05,0], Genji:[.95,1.8,.7,16,.08,.05,0], Hoshino:[1,1.7,.85,15,.03,.08,.3],
  Tanabe:[1.3,1.8,1,11,.1,.12,0], Daikichi:[1.4,2.2,1.1,10,.07,.2,0], Kiko:[1.3,2.3,1,11,.06,.2,0],
  Oharu:[1.25,2.4,.95,12,.08,.16,0], Natsu:[1.2,2,1,11,.04,.14,0], Aiko:[1.1,2.2,.9,14,.07,.12,0],
  Masaru:[1.3,2.4,1,11,.09,.2,0], Mitsuki:[1.3,2.6,1,11,.07,.22,0], Koharu:[1.45,3.6,1.2,8,0,.12,.8],
}
// The pose or prop needs the head, or a partner already has their attention.
const taken=new Set(['nap','teaPour','teaTaste','hoe','offerSeedling','takeStraw','yuiSeed','yuiStraw','nose','lift','antWatch'])
// Calm moments. Any other action keeps to a shorter, smaller glance.
const free=new Set(['look','chat','sit','wave','greet','teaIdle','sell','tout','welcome','stretch','breeze'])

export function makeNotice(name,reduced=false,random=Math.random){
  const [range,hold,share,again,nod,smile,wide]=people[name]??usual
  const head=SPR(),regard={w:0,x:0,y:0,smile:0,wide:0}
  let near=1,who=null,left=0,wait=1+random()*3,age=0,weight=0,yaw=0,up=0,amount=1
  function bearing(at,n,fwd,eyes,mine){
    const distance=at.distanceTo(n)*R
    return {distance,yaw:distance<.02?0:headingGap(fwd,at,n),up:Math.atan2(eyes-mine,Math.max(.2,distance))}
  }
  const found={}
  function see(at,n,fwd,eyes,mine){Object.assign(found,bearing(at,n,fwd,eyes,mine));return found}
  return {
    regard,
    get who(){return who},
    get weight(){return weight},
    step(st,dt,n,fwd,full){
      if(!(dt>0))return
      const sights=st.sights,act=st.act,mine=(st.tall||.455)*.75
      const blocked=!full||!sights||st.scene||taken.has(act)||st.familyLink||st.sisterAct||st.fishAction||
        st.life?.fid||st.greeting||st.millHidden
      wait=Math.max(0,wait-dt)
      let next=null,spot=null
      if(!blocked){
        if(sights.her){
          spot=see(sights.her,n,fwd,HER_EYES,mine)
          // Someone who leaves and comes back is worth another look.
          if(spot.distance>range*1.6)wait=Math.min(wait,1.5)
          if(st.talking||st.eyesOn||st.startled)next='her'
          else if(!st.friend&&Math.abs(spot.yaw)<(who==='her'?2.2:1.85)&&spot.distance<range*(who==='her'?1.3:1)&&
            (who==='her'?left>0:!wait))next='her'
        }
        if(!st.talking&&!st.eyesOn&&!st.startled&&st.friend)next='friend'
        if(!next&&sights.pip&&(who==='pip'?left>0:!wait)){
          spot=see(sights.pip,n,fwd,.1,mine)
          if(spot.distance<.95&&Math.abs(spot.yaw)<1.85)next='pip'
        }
      }
      if(next!==who){
        if(who&&who!=='friend')wait=Math.max(wait,again*(.7+.6*random()))
        who=next;age=0
        amount=!act||free.has(act)?1:.5
        left=(next==='pip'?1.3:hold*(st.move>.3?.65:1))*(.8+.4*random())*amount
      }
      age+=dt;left-=dt
      if(who){
        const at=who==='friend'?st.friend:sights[who]
        see(at,n,fwd,who==='pip'?.1:HER_EYES,mine)
        yaw=found.yaw;up=found.up
        near=Math.min(1,Math.max(0,(found.distance-.3)/.2)) // face to face: eyes only, no leaning in
      }
      weight=blocked&&!who?ease(weight,0,9,dt):ease(weight,who?1:0,who?7:3.2,dt)
      if(weight<.002&&!who)weight=0
      // The eyes land first. The head sets off a beat later and settles softly.
      const calm=reduced?.4:1
      if(who&&age>.13)integrate(head,clamp(yaw*HEAD*share*amount*calm,.95),8.5,.85,dt)
      else if(!who)integrate(head,0,5,1,dt)
      regard.w=ease(regard.w,who?1:0,who?18:4,dt)
      regard.x=clamp((yaw-head.x)/.55,1);regard.y=clamp(up/.4,1)
      regard.smile=smile;regard.wide=wide
    },
    // Before hand targets: free shoulders share a little of the turn.
    shoulders(B,st){
      if(weight&&!(st.move>.05)&&(!st.act||free.has(st.act))&&st.act!=='sit')B.chest.rotation.y+=.2*head.x*weight
    },
    // Last on the head, so a gait sway or a stock glance cannot pull it away.
    pose(B){
      if(!weight)return
      const h=B.head.rotation,u=(age-.45)/.85
      h.y+=(head.x-B.chest.rotation.y-h.y)*weight
      h.x-=clamp(up*.35,.12)*weight*near
      if(who!=='pip'&&u>0&&u<1)h.x+=nod*Math.sin(Math.PI*u)**2*weight
    },
  }
}
