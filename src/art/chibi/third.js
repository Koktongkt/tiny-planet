import { fitArms } from './batches.js'

// Fit the original bone lengths to the common silhouette. The two elders
// already have full-size heads and bespoke, permanently occupied hand rigs.
export const thirdCuts = {
  Kiko:     {y:.985,head:1.025,chest:.984,belly:.99,hand:1.15,thumb:1},
  Daikichi: {y:.957,head:1.055,chest:1,belly:1,hand:1.23,thumb:2},
  Tanabe:   {y:.982,head:1.03,chest:1.025,belly:1,hand:1.24,thumb:1},
  Hoshino:  {y:.964,head:1.025,chest:1.04,belly:1.025,hand:1.12,thumb:1},
  Fuku:     {y:1,head:1},
  Ishi:     {y:1,head:1,hand:1.18,thumb:2},
}
export function thirdBody(name,body){
  const cut=thirdCuts[name]
  const fit={...fitArms(name,body),shoeStrict:true}
  if(name==='Fuku') return fit
  return {...fit,chestW:(body.chestW??1)*(cut.chest??1),bellyZ:(body.bellyZ??1)*(cut.belly??1),
    hand:cut.hand,thumbDetail:cut.thumb,handStrict:1.16,armStrict:'surface',
    handMask:Math.max(body.handMask??0,cut.hand*(body.foot??1)*(body.handL??1)),
    // Let the chef's mitts clear the coat while retaining his tool pivots.
    ...(name==='Hoshino'?{armA:.55,shX:1.09,headStrict:.022,headUp:-.006,armK:[.015,.001]}:{}),
    ...(name==='Kiko'?{armK:[.018,.002]}:{}),
    ...(name==='Daikichi'?{armA:(body.armA??.29)+.075}:{}),
  }
}
export function thirdHands(name,st){
  switch(name){
    case 'Kiko': return ()=>st.act==='sell'||st.act==='knead'?'LR':''
    case 'Daikichi': return ()=>st.life?.station?'LR':st.tool==='spatula'||st.life?.carryW>.01?'R':''
    case 'Tanabe': return ()=>st.life?.watch>.01||st.life?.post>.01?'R':''
    case 'Hoshino': return ()=>st.teaGuest||st.life?.book>.01?'LR':''
    default: return ()=>'LR'
  }
}

// Revision of the three elders. Width and depth are relative to the fitted
// rig. Cancel the coat scale at the neck so face and glasses move together.
export const portraitFits = {
  Fuku: {width:1.115,depth:1.075,headX:.99,headZ:1.025,headY:.972,y:1.021},
  Hoshino: {width:1,depth:1,headX:.955,headZ:1,headY:1,y:1.036},
  Ishi: {width:1,depth:1,headX:1.11,headZ:1.035,headY:1,y:1},
}
export function portraitScale(name,amount){
  const row=portraitFits[name]
  if(!row || !amount) return [1,1,1,1,1,1]
  const mix=v=>1+(v-1)*amount
  const width=mix(row.width), depth=mix(row.depth)
  return [width,mix(row.y),depth,mix(row.headX)/width,mix(row.headY),mix(row.headZ)/depth]
}
