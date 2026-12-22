import {socialClips,observe,releaseIdle} from './playerSocial.js'
import {reach} from './playerPlay.js'
import {HER_MOTION,motionProfile} from '../characters/motion.js'

export const clips=[
 ['look','Look around',4],['stretch','Morning stretch',3.5],['satchel','Settle satchel',2.9],
 ['hum','Hum a tune',4.4],['pebble','Kick a pebble',3.2],['hands','Inspect hands',3.6],
 ['catch','Feel the rain',3.8],['shiver','Little shiver',2.5],['yawn','Sleepy yawn',3.9],['tummy','Rub tummy',3.3],
 ['growl','Stomach rumble',2.7],['peek','Snack search',3.7],
 ['hair','Tidy her hair',3.5],['dust','Brush off dust',3.7],['boot','Check a boot',3.8],['dream','Daydream',5.2],
 ['dance','Two-step dance',4],['butterfly','Butterfly visitor',5.4],['leaf','Catch a leaf',4.5],
 ['shadow','Shadow play',3.9],['scarf','Straighten scarf',3.4],
 ['cloudRest','Meadow · Cloud watch',11],['ridge','Lookout · Breeze',7],['canopy','Forest · Birdsong',6.8],
 ['ducks','Lake · Follow ducks',6.4],['quay','Harbour · Passing sail',7],['beacon','Lighthouse · Horizon',6.5],
 ['square','Square · People watching',6],['cosy','Home · Slow stretch',6.6],['peak','Peak · Shrine lights',7.4],
 ['drizzle','Light rain · Droplets',4.6],['storm','Downpour · Shelter',4.2],['windy','Gust · Hold scarf',4.8],
 ['glare','Sun · Shade eyes',5.1],['amber','Golden hour · Sunset',6.6],['motes','Night · Follow lights',6.4],
 ['stalks','Meadow · Brush grass',5.2]
]
const sets=Object.fromEntries(Object.entries(HER_MOTION.sets).map(([key,list])=>[key,list.filter(id=>id!=='rock'&&id!=='tiptoe')]))
const simple=['hair','dust','boot','dream','dance','scarf']
export const playerIdles=motionProfile(HER_MOTION,{
 observe,releaseIdle,playerPose:pose,chooseContext, fidgets:Object.fromEntries([...clips,...socialClips].map(([id,,d])=>[id,d])),
 sets:{...sets,day:[...sets.day,...simple,'butterfly','leaf','shadow'],indoor:[...sets.indoor,...simple],
 night:[...sets.night,'dream'],rain:[...sets.rain,'scarf']}
})
delete playerIdles.fidgets.rock
delete playerIdles.fidgets.tiptoe
export function ease(x){
 x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)
}
const band=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
const pi=Math.PI
// All tracks share a normalized clock. Gaze leads the torso and each hand
// releases separately. Targets are in the fitted rig's chest space.
function pose(B,L,k,gain){
 const id=L.fid,h=B.head.rotation,c=B.chest.rotation
 const a=B.upL.rotation,b=B.upR.rotation,l=B.foL.rotation,r=B.foR.rotation
 const e=gain*band(k,0,.24,.73,1),late=gain*band(k,.12,.37,.78,1)
 const first=gain*band(k,.08,.28,.34,.55),second=gain*band(k,.5,.68,.71,.94)
 const wave=Math.sin(4*pi*k)*e
 h.y*=1-.85*e
 L.idleX=L.idleY=0
 switch(id){
 case 'catchUp':
 case 'helloPip':
 case 'curious':
 case 'sitPip':
 case 'dashPast':
 case 'reply':
 case 'yieldStep':{
   const s=L.socialSide||-1,turn=s*e
   L.idleX=turn*.8
   if(id==='catchUp'){
     h.y+=.78*turn-.3*s*second;c.y+=.4*s*late;h.x+=.26*late
     h.z-=.13*turn;L.fsq=.68*second;L.idleY=-.72*late
     a.x+=.22*late;b.x-=.26*late
   }else if(id==='helloPip'){
     const dip=late*(.85+.15*Math.sin(13*k))
     c.x+=.34*dip;c.y+=.34*turn;h.y+=.38*turn;h.x-=.06*dip
     B.root.position.y-=.014*dip
     B.thL.rotation.x-=.47*dip;B.thR.rotation.x-=.42*dip
     B.shLn.rotation.x+=.88*dip;B.shRn.rotation.x+=.76*dip
     B.ftL.rotation.x-=.41*dip;B.ftR.rotation.x-=.34*dip
     reach(B,s<0?'L':'R',s*.119,-.012+.016*wave,.056,dip)
     L.fsq=.76*second;L.idleY=-late
   }else if(id==='curious'){
     h.y+=.5*turn;h.x+=.23*e;h.z+=s*(.29*first-.14*second)
     c.z+=.084*s*first;L.idleY=-.85*e;L.fsq=.43*second
   }else if(id==='sitPip'){
     h.y+=s*(.61*first+.47*second);h.x+=.17*first-.15*late+.26*second
     c.y+=.16*turn;h.z-=.11*turn;L.fsq=.64*late;L.idleY=-.65*first
     a.z+=.3*e;b.z-=.28*e
   }else if(id==='dashPast'){
     const pan=turn*(1-2*ease((k-.31)/.34))
     L.idleX=pan;h.y+=.73*pan;h.x+=.22*e;c.y+=.32*pan
     c.x-=.085*first;a.z-=.37*first;b.z+=.4*first;L.fsq=.67*second
   }else if(id==='reply'){
     const w=gain*band(k,.18,.37,.73,.94),swing=Math.sin((k-.29)*pi*9)*w
     h.y+=.51*turn;c.y+=.23*turn;h.x+=.12*first;h.z-=.14*turn
     a.z-=1.48*w+.12*swing;l.z-=.62*w+.41*swing;a.x-=.56*w;L.fsq=.72*late
   }else{
     const away=-s*late,step=gain*(band(k,.12,.22,.25,.36)+band(k,.7,.8,.83,.95))
     h.y+=.56*turn*(1-2*ease((k-.32)/.38));c.y+=.38*turn
     B.hips.position.x+=.024*away;c.z-=.15*away
     const leg=s<0?'R':'L'
     B['th'+leg].rotation.z+=.3*away;B['sh'+leg+'n'].rotation.x+=.74*step
     B['th'+leg].rotation.x-=.41*step
     h.x+=.14*second;a.x-=.28*e;r.x-=.65*late
   }
   break}
 case 'cloudRest':
   h.y+=.26*wave;h.x-=.1*late;L.idleY=.65*e
   a.z-=.29*late;b.z+=.29*late;L.fsq=.35*second;break
 case 'ridge':
   c.x-=.08*late;h.x-=.24*e;h.y-=.32*late;h.z+=.075*wave
   a.z-=.6*late+.075*wave;b.z+=.49*e;l.x+=.17*e;r.x+=.13*e
   L.fsq=e;break
 case 'canopy':
   L.idleY=e;L.idleX=first-second
   h.x-=.35*e;h.y+=.51*(first-second);h.z+=.17*second;c.y+=.19*(first-second)
   reach(B,'L',-.133,.103,.022,second);break
 case 'ducks':{
   const glide=e*(2*ease((k-.2)/.54)-1)
   c.x+=.15*late;h.x+=.13*e;h.y+=.56*glide;c.y+=.19*glide
   L.idleX=glide;L.idleY=-.76*e;L.fsq=.44*second
   a.x+=.3*late;b.x+=.29*late;break}
 case 'quay':
   L.idleX=e-2*second;L.idleY=second
   c.y+=.33*(e-second*1.6);h.y+=.51*(e-1.76*second);h.x-=.32*second
   h.z-=.13*second;reach(B,'R',.036,.046,.068,late);break
 case 'beacon':
   h.y+=.46*(first-second);c.y+=.27*(first-second);h.x-=.095*e
   L.idleX=first-second;L.fsq=.36*e
   reach(B,'L',-.099,.134,.073,e);b.z+=.25*late;r.x-=.62*late;break
 case 'square':
   h.y+=.52*(second-first);h.z+=.1*first;c.y+=.15*(second-first)
   h.x+=.18*gain*band(k,.57,.65,.67,.78);L.idleX=second-first;L.fsq=.73*second
   B.hips.position.x+=.006*(second-first);break
 case 'cosy':
   a.z-=1.49*first;a.x-=.72*first;b.x-=1.18*first;r.x-=.35*first
   c.z-=.15*first;h.x+=.28*second-.1*first;h.y-=.54*second
   L.idleY=-second;L.fsq=.89*first+.43*second
   reach(B,'L',-.116,-.015,.049,second);break
 case 'peak':
   L.idleX=.45*wave;L.idleY=.79*late
   h.x-=.29*late;h.y+=.27*wave;h.z-=.11*e;c.x-=.06*late
   reach(B,'L',-.018,.05,.069,e);reach(B,'R',.02,.044,.071,late);break
 case 'drizzle':
   reach(B,'L',-.134,.045+.018*first,.072,e)
   h.y-=.45*e;h.x+=.18*first-.27*second;L.idleY=second-first
   l.y+=.14*wave;L.fsq=.55*second;break
 case 'storm':
   c.x+=.22*late;h.x+=.12*e;h.z-=.12*late;L.fsq=.83*e
   reach(B,'L',-.071,.138,.086,e);reach(B,'R',.03,.017,.077,late)
   c.z+=.038*wave;break
 case 'windy':
   c.z+=.14*e+.05*wave;h.z-=.16*late;h.y-=.3*e;L.fsq=.85*first
   reach(B,'R',.024,.064,.072,e);reach(B,'L',-.115,.127,.036,late);break
 case 'glare':
   L.idleY=.77*e;L.fsq=.72*first+.29*second
   h.x+=.031*e;h.y+=.22*late;c.x-=.055*late
   reach(B,'R',.095,.143,.078,late);break
 case 'amber':
   L.idleX=-.62*late;L.idleY=.4*late
   h.y-=.55*late;h.x-=.125*e;h.z+=.13*late;c.y-=.19*late
   L.fsq=.83*second;reach(B,'L',-.029,.047,.07,second);break
 case 'motes':
   L.idleX=.8*wave;L.idleY=e-1.47*second
   h.y+=.42*wave;h.x-=.32*first-.1*second;h.z-=.11*second
   reach(B,'L',-.119,.059+.022*wave,.071,second);break
 case 'stalks':
   c.z+=.26*late;c.x+=.12*late;h.y-=.48*e;h.x+=.22*late;L.idleY=-.92*e
   reach(B,'L',-.136,-.012,.054*wave,late);b.z+=.34*late;L.fsq=.38*second;break
 case 'look':{
   const scan=band(k,.06,.26,.39,.59)-.8*band(k,.44,.63,.75,.98)
   L.idleX=gain*(band(k,0,.12,.32,.47)-band(k,.4,.52,.74,.93))
   h.y+=.57*scan*gain;c.y+=.14*(first-second);h.z-=.095*second;h.x-=.08*first
   break}
 case 'stretch':
   c.x-=.105*e;h.x-=.09*late
   a.x-=1.56*e;b.x-=1.53*late;a.z-=.52*late;b.z+=.52*late
   l.x-=.27*first;r.x-=.21*first;L.fsq=.8*late;B.chest.scale.y+=.04*e
   break
 case 'satchel':case 'peek':{
   const snack=id==='peek'
   h.x+=(snack?.32:.2)*e;h.y+=.31*e;c.y+=.105*late;L.idleY=-e
   L.idleGrip??={}
   Object.assign(L.idleGrip,{id:snack?'hold':'strap',duration:1,time:k,fade:gain})
   L.gripping=true
   if(snack){c.x+=.1*first;h.z+=.13*second;L.bagKick=.12*wave;L.fsq=.58*second;B.chest.scale.y-=.045*second}
   break}
 case 'hum':
   h.z+=.18*wave;h.x+=.08*Math.abs(wave);c.z-=.09*wave
   a.x-=.32*first;b.x-=.36*second;l.x-=.46*e;r.x-=.42*e;L.fsq=.86*e
   break
 case 'pebble':{
   const kick=gain*(band(k,.29,.4,.41,.61)+.48*band(k,.64,.73,.74,.89))
   h.x+=.26*e;h.y+=.28*second;L.idleY=-e;c.z+=.09*e
   B.thR.rotation.x-=.94*kick;B.shRn.rotation.x+=.46*first+.32*second;B.ftR.rotation.x-=.32*kick
   a.z-=.25*kick;b.x+=.38*kick;break}
 case 'hands':
   h.x+=.24*late;h.y+=.3*(second-first);L.idleY=-late
   reach(B,'L',-.052,.044+.028*first,.089,e)
   reach(B,'R',.051,.044+.026*second,.089,late)
   l.y+=.32*wave;r.y-=.32*wave;break
 case 'catch':
   reach(B,'L',-.123,.04+.025*second,.078,late)
   h.y-=.37*e;h.x+=.17*first-.29*second;L.idleY=second-first;c.y-=.13*late;break
 case 'shiver':{
   const chill=e*Math.sin(k*43)*(1-k)
   c.z+=.08*chill;h.z-=.055*chill;c.x+=.115*e;h.x+=.12*e;L.fsq=.88*e
   reach(B,'L',-.008,.052+.008*chill,.065,e);reach(B,'R',.014,.012,.071,late);break}
 case 'yawn':
   a.z-=1.4*e;b.z+=1.38*late;a.x-=.54*e;b.x-=.55*late
   l.z-=.28*e;r.z+=.27*late;h.x-=.22*late-.1*second;c.x-=.08*e
   L.shut=L.yawn=band(k,.13,.36,.62,.86)*gain;break
 case 'tummy':case 'growl':{
   const rumble=id==='growl',j=rumble?e*Math.sin(37*k)*Math.exp(-5*Math.max(0,k-.25)):0
   reach(B,'L',-.026+(rumble?0:.015*wave),.008+.012*Math.cos(4*pi*k),.058,e)
   if(rumble)reach(B,'R',.024,.039,.069,late)
   c.x+=.11*e+.067*j;h.x+=.19*e+.055*j;h.z-=.12*second
   L.idleY=-e;L.fsq=rumble?.9*first:.26*late;break}
 case 'hair':
   h.z+=.1*e;h.x+=.1*e;h.y-=.13*first;c.z+=.045*e
   reach(B,'L',-.126-.019*second,.106,.055-.041*second,e)
   L.fsq=.65*second;break
 case 'dust':
   h.x+=.24*e;h.y+=.26*(second-first);L.idleY=-e
   reach(B,'L',-.046,.064-.076*first,.063,gain*band(k,.04,.19,.39,.59))
   b.z+=.4*second;reach(B,'R',.037,.061-.048*second,.073,gain*band(k,.42,.55,.78,.94));break
 case 'boot':
   c.z-=.11*e;c.x+=.13*late;h.x+=.28*e;h.y-=.25*e;L.idleY=-e
   B.thL.rotation.x-=1.14*late;B.shLn.rotation.x+=.95*late
   B.ftL.rotation.x-=.37*late;B.thL.rotation.y+=.53*second
   a.z-=.43*late;b.z+=.27*late;break
 case 'dream':
   L.idleX=.68*e;L.idleY=.61*late;h.y+=.47*late;h.z-=.19*late;h.x-=.22*e
   c.y+=.105*late;L.fsq=.42*second;reach(B,'L',-.034,.075,.079,late);break
 case 'dance':{
   const beat=first-second
   B.hips.position.x+=.017*beat;c.z+=.17*beat;h.z-=.22*beat
   B.thL.rotation.z-=.32*first;B.thR.rotation.z+=.32*second
   B.thL.rotation.x-=.43*first;B.thR.rotation.x-=.43*second
   B.shLn.rotation.x+=.95*first;B.shRn.rotation.x+=.95*second
   a.z-=.98*first;b.z+=.98*second;l.x-=.91*e;r.x-=.91*e;L.fsq=.8*e;break}
 case 'butterfly':case 'leaf':{
   const leaf=id==='leaf',down=band(k,.28,.58,.72,.96)*gain
   L.idleX=-.83*e;L.idleY=e-1.7*down
   h.y-=.47*e;h.x+=.45*down-.26*e;h.z+=.09*second;c.y-=.09*e
   reach(B,'L',-.128,.062-.019*second,.069,late)
   if(leaf)reach(B,'R',.018,.046,.086,second)
   break}
 case 'shadow':
   h.x+=.32*e;h.y-=.29*e;L.idleY=-e;c.x+=.13*e
   B.thL.rotation.z-=.59*first;B.thL.rotation.x-=.56*second;B.ftL.rotation.x-=.36*second
   a.z-=.82*second;b.z+=.54*first;break
 case 'scarf':
   h.x+=.15*e;L.idleY=-e;c.y+=.07*wave
   reach(B,'L',-.023-.018*first,.069-.016*first,.067,e)
   reach(B,'R',.024+.02*second,.068-.015*second,.068,late);break
 }
}

// Sample the environment only at an existing idle opportunity.
export function chooseContext(st,L,T,inside){
 if(st.act||st.talking||st.fishing||st.furniture?.k>.01||L.sit>.01||L.hungry||st.titlePose)return null
 if(inside)return L.idle>7&&L.rnd()<.45?'cosy':null
 if(st.blockPlay||st.intent>.05||st.bridge||st.air>.002||!st.idleSite)return null
 const site=st.idleSite()
 if(site==='blocked')return null
 if(T.rain>.05)return T.rain>.56?'storm':'drizzle'
 const weather=st.gust?'windy':T.night>.58?'motes':T.dusk>.64&&Math.sin(T.phase)>0?'amber':
   site==='grass'?'stalks':T.day>.9&&Math.sin(T.phase)>0?'glare':null
 if(weather&&L.rnd()<.5)return weather
 if(L.idle<8||!site)return null
 if(site==='grass')return (T.wet||0)<.3&&(T.night||0)<.5&&st.safePlay()?'cloudRest':null
 return site
}
