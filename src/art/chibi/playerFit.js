import { fitArms } from './batches.js'

// Keep the player's authored motion and hand targets. Only the outer shape changes.
export function playerBody(body) {
  const fit = fitArms('Player',body,'youth')
  return {...fit, hand:1.2, handMask:1.48, armStrict:'surface', armK:[.012,.002], thumbDetail:2, handStrict:1.10,
    shoeStrict:true, headStrict:.03, legRs:[1,1.025,1.04], bellyZ:.89}
}

// One shell, two unequal centre locks. The cheek locks stay clear of the ears.
export function playerBob(strength) {
  const s=strength
  return {
    locks:[
      [-1.42,-0.976,-.043,.016,.012,.004],
      [-1.13,-.40,.010,.014,.036,.011],
      [-.45,.095,.018-.002*s,.014,.04+.018*s,-.003],
      [.075,.46,.018-.002*s,.011,.049,.004],
      [.40,1.13,.010,.014,.036,-.011],
      [0.976,1.42,-.043,.016,.012,-.004],
    ],
    NT:26,lip:.0021,tuck:.42,hug:[.78,1.38,.005,1.09,.89],fl:.34-.055*s,flBack:.25-.035*s,
    baseY:t=>.039-.044*smooth(.86,1.12,t)-.058*smooth(1.3,1.66,t)
  }
}
function smooth(a,b,x){
  const f=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return f*f*(3-2*f)
}

// Round each scallop into the nape, keeping the crown and forehead continuous.
export function curlHem(g,strength){
  const {position:p,aSkin:skin}=g.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)+.005
    const az=Math.atan2(x,-z)
    const w=smooth(.005,-.05,y)*smooth(1.78,1.41,Math.abs(az))*strength
    if(!w)continue
    const valley=(1-Math.cos(10*az))*.5
    const k=1+w*(.034-.078*valley)
    p.setXYZ(i,x*k,y+w*(.005*valley-.002),z*k-.005)
    skin.setX(i,Math.min(.44,skin.getX(i)+.29*w*valley**3))
  }
  g.computeVertexNormals()
  return g
}
