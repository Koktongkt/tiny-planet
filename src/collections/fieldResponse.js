// Cosmetic only. Stable by source and day, independent of world RNG and loot rolls.
const palettes={
  petal:['#ffc0a0','#fff5bb','#f1aab0'],
  chaff:['#f7df92','#dfba63','#fff2af'],
  leaf:['#b1d868','#85b567','#d4e69c'],
  grit:['#dcbb87','#b89476','#eed8ac'],
  dew:['#c3f0f8','#96d9ea','#f2fffa'],
  glow:['#fff8ad','#f9d163','#fff4a4'],
  wings:['#91d9ee','#5297ce','#503a45']
}
export function rareSource(day,id){
  let seed=0
  for(const c of String(id))seed=(seed*31+c.charCodeAt(0))>>>0
  return (seed+day*7)%19===0
}
export function fieldResponse(sp,plan,{day,rain,night,rareDay,calm}){
  if(calm||plan.repeat||['baseline','pinch','cup','fleece','hive'].includes(plan.kind))return null
  let type
  switch(plan.kind){
    case 'skim':case 'fill':type='dew';break
    case 'weight':case 'chip':case 'excavate':case 'brush':case 'scoop':case 'pull':type='grit';break
    case 'stem':type='petal';break
    case 'cut':case 'gather':type='chaff';break
    default:type='leaf'
  }
  const wet=rain>.08
  const rare=!wet&&rareDay!==day&&sp.id!=null&&['leaf','petal','chaff'].includes(type)&&rareSource(day,sp.id)
  if(rare)type=night>.52?'glow':'wings'
  else if(wet&&type!=='grit')type='dew'
  else if(wet)return null
  return {type,rare,palette:palettes[type],count:type==='wings'?5:rare?3:4}
}

export function poseResponse(part,fx,i,u,size=Math.min(1,u*8,(1-u)*5)){
  const theta=i*2.4,side=i%2?1:-1
  part.rotation.set(0,0,0)
  if(fx.type==='wings'){
    const beat=Math.sin(u*24)*.78
    const span=i===4?0:(i<2?.015:.010)
    part.position.set(.18*u+side*span*Math.cos(beat),.08+.26*u+Math.sin(u*9)*.026+span*Math.sin(beat),.07*Math.sin(4*u)+(i<2?.011:0))
    part.rotation.z=side*beat
    part.scale.set(span||.003,.004,i===4?.019:span*.88)
  }else if(fx.type==='glow'){
    part.position.set(Math.cos(theta+u*2)*(.04+.12*u),.07+.19*u+.03*Math.sin(theta+u*7),Math.sin(theta+u*2)*.09)
    part.scale.setScalar(.006+.002*Math.sin(theta+u*11))
  }else{
    const grit=fx.type==='grit',water=fx.type==='dew'
    const radius=(.014+u*(.084+.014*i))*(grit?.65:1)
    const y=.01+u*(1-u)*(grit?.16:water?.32:.39)+.04*(1-u)
    part.position.set(radius*Math.cos(theta)+(water||grit?0:.055*u),y,radius*Math.sin(theta))
    part.rotation.set(theta+u*3,theta,u*4)
    if(water||grit)part.scale.setScalar(grit?.004:.005)
    else part.scale.set(.006,.002,fx.type==='chaff'?.014:.009)
  }
  part.scale.multiplyScalar(size)
}
