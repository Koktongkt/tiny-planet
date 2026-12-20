import {DodecahedronGeometry,SphereGeometry} from 'three'

// Large basking stones retain the rounded shoulders and irregular moss edge.
// The small stones at their feet continue the garden's faceted shoreline.
export function shoreStone(k,stone,w,dark=false,ledge=false){
 const moss=dark?'#859947':'#9eac5d'
 if(!ledge){
   k.add(stone,[0,0,0],'#938e7e',{scale:[w,.73*w,w*.84]})
   k.add(stone,[.012,.51*w,0],moss,{scale:[w*.77,.27*w,.63*w]})
   return
 }
 const shoulder=new DodecahedronGeometry(1,1)
 const cap=new SphereGeometry(1,16,9)
 k.add(shoulder,[0,-.045*w,0],'#a19b89',{scale:[w,.53*w,.97*w]})
 k.add(cap,[0,.314*w,0],moss,{scale:[.785*w,.187*w,.755*w],out:false})
 for(let j=0;j<7;j++){
   const a=2.4*j
   k.add(cap,[.682*w*Math.sin(a),.303*w,.667*w*Math.cos(a)],j%3?moss:'#afbd68',
     {scale:[w*.205,w*.077,w*.15],rot:[0,a,0],out:false})
 }
}
