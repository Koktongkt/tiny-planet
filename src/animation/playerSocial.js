// Player only. Partners supply observations. Never change a partner's path or clock.
export const socialClips=[
 ['catchUp','Pip catches up',4.2],['helloPip','Bend to greet Pip',4.5],
 ['curious','Curious head tilt',4],['sitPip','Quiet moment with Pip',8.4],
 ['dashPast','Pip runs past',3.5],['reply','Return a wave',3.8],
 ['yieldStep','Step aside',3.6]
]
const socialIds=new Set(socialClips.map(c=>c[0]))
export const isSocial=id=>socialIds.has(id)
export function owner(st,L){
 if(st.talking||st.titlePose||st.greeting||st.blockPlay||st.collision)return 'Control'
 if(st.act||st.carryYarn||st.cartGrips||st.fishing||st.furniture?.k>.001||st.meadowMoment||L.ww>.05)return 'Hands busy'
 if(st.intent>.05||st.move>.05||st.groundSpeed>.05||Math.abs(st.turn)>.45)return 'Moving'
 if(st.air>.002||L.play?.id||L.skip>.01||L.skid>.01||L.waveU<1.9||L.dodgeU<.7)return 'Recovery'
 if(L.sit>.01&&L.fid!=='sitPip'&&L.fid!=='cloudRest')return 'Seated'
 return ''
}
export function requestSocial(st,L,id,now){
 const priority=owner(st,L)
 if(priority)return priority
 if(L.fid)return 'Already reacting'
 if(now<(L.socialUntil||0))return 'Cooldown'
 if(id===L.lastSocial)return 'Repeat skipped'
 if(!isSocial(id))return 'No cue'
 L.lastSocial=L.fidPrev=L.fid=id;L.fu=0
 L.socialUntil=now+24+12*L.rnd()
 L.fidN=8+L.rnd()*5
 return 'Accepted'
}
export function observe(st,L,dt,T){
 L.socialTime=(L.socialTime||0)+dt
 const block=owner(st,L)
 if(isSocial(L.fid)){
   if(block||st.bridge||st.partnerGone?.(L.fid)||L.fid==='sitPip'&&(T.rain>.05||T.wet>.3)){
     if(block==='Moving'||!block)L.release??=1
     else L.fid=null
   }
   return
 }
 if(!st.socialCue||block||L.fid||st.bridge||L.idle<.35||L.socialTime<(L.socialUntil||0))return
 L.checkIn=(L.checkIn||0)-dt
 if(L.checkIn>0)return
 L.checkIn=.19
 const cue=st.socialCue(L,T)
 if(!cue){L.seenCue=null;return}
 if(cue===L.seenCue)return
 L.seenCue=cue
 if(L.rnd()<(cue==='reply'?.78:.34))requestSocial(st,L,cue,L.socialTime)
}

export function releaseIdle(st,L,dt){
 if(L.fid&&(st.move>.05||st.intent>.05||Math.abs(st.turn)>.45))L.release??=1
 if(L.release!=null){
   L.release=Math.max(0,L.release-dt*5.5)
   if(!L.release)L.fid=null
 }
 if(!L.fid)L.release=null
}
