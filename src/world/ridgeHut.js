import * as THREE from 'three'
import { compose } from '../props/kit.js'
import { mulberry32 } from './scatter.js'

export function ridgeHut(){
  const rng=mulberry32(3921)
  return compose(k=>{
    const board=(size,pos,col,rot=[0,0,0],out=true)=>k.box(size,pos,col,{rot,r:.006,seg:1,out})
    // Plank deck, shaded rear wall and two low side rails leave the path-facing bay open.
    for(let i=0;i<9;i++){
      board([.088,.043,.58],[(i-4)*.091,.033,0],i%3?'plank':'light')
      board([.088,.39,.027],[(i-4)*.091,.25,-.246],i%3?'back':'plank')
    }
    board([.38,.04,.12],[0,.013,.33],'light')
    for(const x of [-.387,.387]){
      for(const z of [-.244,.244]){
        board([.047,.51,.047],[x,.235,z],'wood')
        board([.12,.045,.045],[x-Math.sign(x)*.037,.427,z],'wood',[0,0,-Math.sign(x)*.65])
      }
      for(const y of [.16,.28]) board([.027,.042,.46],[x,y,0],'plank')
    }
    for(const z of [-.249,.249]){
      board([.86,.052,.045],[0,.473,z],'wood')
      for(const side of [-1,1]) board([.526,.04,.045],[side*.205,.605,z],'wood',[0,0,-side*.60])
      board([.026,.20,.031],[0,.583,z],'light')
    }
    board([.47,.028,.135],[.09,.19,-.16],'light')
    for(const x of [-.11,.28]) board([.026,.15,.09],[x,.115,-.16],'wood')
    // Overlap courses from eave to ridge. Short reeds and an uneven fringe break up their faces.
    const sheaf=new THREE.CylinderGeometry(1,.83,1,6).rotateZ(Math.PI/2)
    for(const side of [-1,1]){
      for(let course=0;course<4;course++){
        const x=.396-.108*course, y=.764-.66*x+.008*course
        const rot=[0,0,-side*.58]
        board([.184,.048,.70-.013*course],[side*x,y,0],['ochre','honey','straw','cap'][course],rot)
        for(let j=0;j<24;j++){
          const z=(j-11.5)*.0295
          const length=.14+.05*rng()
          const shift=.03+.014*rng()
          k.add(sheaf,[side*(x+shift),y+.029-shift*.65,z*(1.04-.019*course)],j%5===0?'honey':(j+course)%3?'straw':'cap',
            {scale:[length,.017+rng()*.006,.019],rot,out:false})
        }
      }
    }
    board([.10,.074,.74],[0,.796,0],'honey')
    for(const z of [-.31,-.09,.12,.31])board([.105,.025,.019],[0,.829,z],'binding')
    // Stored grain gives the open bay depth at walking distance.
    for(const [x,z] of [[-.25,.125],[-.235,-.015]]){
      k.pill([.072,.128],[x,.12,z],'basket',{seg:12})
      for(const y of [.085,.148])k.pill([.074,.009],[x,y,z],'binding',{seg:12,out:false})
      k.ball([.062,.021,.06],[x,.182,z],'cap',{out:false})
    }
  },{wood:'#875b3b',light:'#c69561',plank:'#ac7a4c',back:'#94663f',basket:'#bf9760',binding:'#946e45',ochre:'#b78a50',honey:'#d3a45c',straw:'#e8bc73',cap:'#ebcc8b'})
}
