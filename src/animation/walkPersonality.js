import {NPCS} from '../talk/state.js'
import {R} from '../world.js'

// Reviewed upper-body variants. Independent of the approved gait selections.
export const walkAccents=Object.freeze({
  Aiko:'A',Ren:'A',Ume:'A',
  Koharu:'B',Mitsuki:'B',Yui:'B',Kenta:'B',Mina:'B',Jiro:'B',Tanabe:'B',Hoshino:'B',
  Masaru:'B',Mio:'B',Nagi:'B',Tetsuo:'B',Sachi:'B',Gonta:'B',Genji:'B',Kiko:'B',Shizuka:'B',Fuku:'B',
  Sota:'C',Suzu:'C',
  Hana:'B',Daikichi:'C',Natsu:'B',Momo:'C',Oharu:'B',Ishi:'B',
})
const strengths={A:1,B:2,C:3}
const sides=['L','R']

const socialLooks=new Set(['Natsu','Oharu','Daikichi','Fuku','Gonta','Shizuka','Ume'])
function available(name,st){
  if(st.greeting||st.idleTime||st.life?.fid||st.talking||st.familyLink||
     st.cartGrips||st.holdBale||st.fishAction||st.sisterAct)return false
  if(st.act==='millWalk'){
    return (name==='Genji'&&st.millCarry==='sack')||(name==='Suzu'&&st.millCarry==='can')
  }
  return !st.act&&!st.millCarry&&name!=='Genji'
}

function direction(name,st,n,right){
  if(name==='Hana')return st.life?.props?.basket?.visible?1:0
  if(!socialLooks.has(name))return 1
  const key=name==='Natsu'?'toddler':name==='Oharu'?'fisherman':null
  let nearest=(1.65/R)**2, sign=0
  for(const other of NPCS){
    if(!other.ready||!other.n||other.st===st||(key&&other.key!==key))continue
    const d=other.n.distanceToSquared(n)
    if(d<nearest){
      nearest=d
      sign=other.n.dot(right)>n.dot(right)?-1:1
    }
  }
  return sign
}

export function walkingPersonality(name,reduced,random=Math.random){
  const strength=strengths[walkAccents[name]]
  if(!strength||reduced)return null
  let wait=2+random()*7, t=0, sign=1, weight=0
  const cooldown=()=>12+random()*18
  return {
    step(st,dt,active,n,right){
      wait-=dt
      if(!active||!available(name,st)||!(st.move>.05)){
        if(t)wait=cooldown()
        t=weight=0
        return
      }
      weight=Math.min(weight+dt*4,smooth((st.move-.05)/.7))
      if(t){
        t+=dt
        if(t>=4){t=0;wait=cooldown()}
      }else if(wait<=0&&st.move>.55){
        sign=direction(name,st,n,right)
        if(sign)t=dt
        else wait=.6
      }
    },
    pose(B,st){
      if(!weight||!available(name,st))return
      // Life can start a skip after the controller step. Let its envelope
      // take over so two gestures never spread the arms at full strength.
      const free=1-Math.max(st.life?.skip||0,st.life?.skid||0)
      if(free>0)accent(name,B,st,strength*weight*free,t,sign)
    },
  }
}

const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
const beat=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
const deg=Math.PI/180
function accent(name,B,st,k,t,sign){
 const s=Math.sin(st.phase),h=B.head.rotation,c=B.chest.rotation
 const glance=beat(t,.83,1.65,2.32,3.23), follow=beat(t,.97,1.8,2.46,3.38)
 const strength=k*deg
 if(name==='Hana'){
  c.z+=strength*Math.cos(st.phase-.4);h.z+=strength*(.8*s+3*glance)
  h.x+=strength*(9*glance-1);h.y-=strength*9*glance
  const basket=st.life?.props?.basket
  if(basket)basket.rotation.z-=strength*Math.cos(st.phase-.4)
  if(!st.life?.props?.hand?.visible)B.upR.rotation.x*=1+.05*k
 }else if(name==='Daikichi'){
  c.x-=strength;c.y-=strength*s;h.x+=strength*(.5+5*beat(t,1.38,1.65,1.7,2.05))
  h.y-=strength*sign*11*glance;c.y-=strength*sign*3*follow
  if(st.tool==='spatula'||st.life?.carryW>.01)return
  for(const side of sides){B['up'+side].rotation.x*=1+.05*k;B['up'+side].rotation.z+=strength*(side==='L'?-1:1)*1.5}
 }else if(name==='Natsu'){
  c.x-=strength*.8;h.x+=strength*(.6+4.7*glance);h.y-=strength*sign*16*glance
  h.z+=strength*sign*2.3*glance;c.y-=strength*sign*4.6*follow
  B.upR.rotation.x*=1-.05*k;B.upL.rotation.x*=1-.05*k
 }else if(name==='Momo'){
  const fly=beat(t,.85,1.52,2.39,3.12)
  c.x+=strength;c.z+=strength*(Math.cos(st.phase)+fly*3*Math.sin(4*t));h.x-=strength*(1+3*fly)
  for(const side of sides){
   const arm=B['up'+side].rotation,sg=side==='L'?-1:1
   arm.x*=1+.05*k
   arm.z+=sg*strength*24*fly;arm.x*=1-k*.28*fly
   B['fo'+side].rotation.x*=1-k*.27*fly
  }
 }else if(name==='Oharu'){
  if(!st.catchProp?.visible){
   B.upL.rotation.x*=1-.05*k
   B.upR.rotation.x*=1-.05*k
   c.x-=strength*.7
   B.upL.rotation.z+=strength*.85
   B.upR.rotation.z-=strength*.85
  }
  h.y-=strength*sign*9*glance;h.z-=strength*sign*3.2*glance
  h.x+=strength*(1+4*beat(t,1.55,1.94,2.05,2.5))
 }else if(name==='Ishi'){
  const look=beat(t,.45,1.8,2.39,3.8)
  h.x+=strength*(1-8.2*look);h.y-=strength*9*look;h.z+=strength*1.6*look
 }else contextualGesture(name,B,st,k,t,sign)
}

function gaze(h,r,sign,yaw,pitch,tip,weight){
  h.y+=r*sign*yaw*weight
  h.x+=r*pitch*weight
  h.z+=r*sign*tip*weight
}

function contextualGesture(name,B,st,k,t,sign){
 const h=B.head.rotation,c=B.chest.rotation,r=k*deg
 const cue=beat(t,.68,1.54,2.24,3.31),trail=beat(t,.94,1.82,2.36,3.49)
 const nod=beat(t,1.36,1.8,1.87,2.35),step=Math.sin(st.phase)
 switch(name){
 case 'Yui': // follows a ripple
   gaze(h,r,sign,-8,9,-3,cue);h.y-=r*4*trail;c.x+=r*1.4*trail;B.upL.rotation.x*=1-.05*k;B.upR.rotation.x*=1-.05*k;break
 case 'Kenta': // spots a splash and peeks over
   gaze(h,r,sign,-12,5.5,3,beat(t,.72,1.18,2.15,2.95));h.x+=r*3.5*nod
   B.upR.rotation.x*=1+.05*k;break
 case 'Sota': // quick double take without disturbing the ball
   gaze(h,r,sign,-11,-4,2.3,beat(t,.69,1.08,1.21,1.67)+1.32*beat(t,1.46,1.86,2.26,2.95));break
 case 'Aiko': // a calm scan of the quay
   gaze(h,r,sign,-13,1.6,-1.8,beat(t,.44,1.85,2.44,3.67));B.upR.rotation.x*=1-.05*k;break
 case 'Mina': // follows the horizon
   gaze(h,r,sign,-14,-5,1,beat(t,.55,1.85,2.1,3.41));h.y+=r*3*beat(t,2.2,2.88,3.04,3.65);break
 case 'Jiro': // glance along the rod, then down to water
   gaze(h,r,sign,6,-3,1,beat(t,.55,1.45,1.68,2.33));gaze(h,r,sign,7,6,1,beat(t,1.62,2.32,2.54,3.57));break
 case 'Ren': // check basket
   gaze(h,r,sign,-3,9,1.4,beat(t,.99,1.77,2.05,2.99));break
 case 'Tanabe': // brisk address check, free left arm
   gaze(h,r,sign,-13,1,1,beat(t,.92,1.37,1.89,2.55));h.x-=r*1.4
   B.upL.rotation.x*=1+.05*k;break
 case 'Hoshino': // a thought occurs
   gaze(h,r,sign,-7,-8,4,beat(t,.58,1.75,2.56,3.52));h.x+=r*3.5*beat(t,2.82,3.2,3.25,3.66);break
 case 'Gonta': // slow dockside acknowledgement
   gaze(h,r,sign,-10,1,2,cue);h.x+=r*5*nod
   if(!st.catchProp?.visible)B.upL.rotation.x*=1-.05*k
   if(!st.gRod?.visible&&!st.catchProp?.visible)c.z+=r*Math.cos(st.phase-.55);break
 case 'Koharu':
   gaze(h,r,sign,-12,-7,3,cue);h.x-=r*3*trail;break
 case 'Mitsuki':
   gaze(h,r,sign,-8,5,2,cue);h.x+=r*2*nod;break
 case 'Masaru':
   gaze(h,r,sign,-9,4,2,cue);h.x+=r*4*nod;c.z+=r*.6*step;break
 case 'Mio':
   gaze(h,r,sign,-11,2,3,cue);h.x+=r*4*nod;break
 case 'Nagi':
   gaze(h,r,sign,-8,-3,1,trail);c.y-=r*1.5*trail;break
 case 'Tetsuo': // take in the fields
   gaze(h,r,sign,-14,-1.8,-1,beat(t,.5,1.65,2.38,3.54));c.y-=r*2*trail
   h.x+=r*2*beat(t,1.92,2.5,2.65,3.15);break
 case 'Sachi': // checking along the row
   gaze(h,r,sign,-9,6.4,2.8,cue);c.x+=r*1.5*trail;h.y+=r*4*beat(t,2,2.66,2.78,3.41);break
 case 'Genji': // sack stays anchored
   gaze(h,r,sign,-5,2,-1.4,trail);h.x+=r*4.4*beat(t,.86,1.56,1.8,2.36);h.z+=r*.5*step;break
 case 'Suzu': // turns into the wind
   gaze(h,r,sign,-12,-4.6,4,cue);h.z+=r*.85*step;B.upL.rotation.x*=1+.05*k;break
 case 'Kiko': // brisk glance back to counter
   gaze(h,r,sign,-12,4,-2,beat(t,.79,1.26,1.84,2.67));c.y-=r*3*beat(t,.94,1.51,1.96,2.82)
   c.x+=r*.8;B.upL.rotation.x*=1+.05*k;B.upR.rotation.x*=1+.05*k;break
 case 'Shizuka': // composed passing bow
   gaze(h,r,sign,-9,1,-2,cue);h.x+=r*5.8*nod;c.x+=r*2.6*beat(t,1.23,1.8,1.9,2.5);break
 case 'Fuku': // warm nod towards a passing child
   gaze(h,r,sign,-11,4.4,3.2,cue);h.x+=r*3.8*nod;break
 case 'Ume': // slow acknowledgement
   gaze(h,r,sign,-6,0,-1.5,beat(t,.52,1.49,2.58,3.64));h.x+=r*6*beat(t,1.12,2,2.17,3.16);break
 }
}
