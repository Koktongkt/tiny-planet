import {CylinderGeometry} from 'three'
import {defineProp,makeProp,mkOutline} from '../props/kit.js'

// Studio studies in thousandths of one scene unit. Origins sit on the support surface.
const ink=mkOutline(.0021,'#4a3a35')
const detail={out:false,lo:true}
const {sin,cos,PI}=Math
const lime='#a8c954',green='#558c55',cream='#fff1c6',ochre='#d38232'
export const studies={
 mushroom:['05','Camphor Forest','Woodland mushroom','A rolled coral cap with cream flecks and a fluted underside.',.099],
 wood:['05','Camphor Forest','Fallen branch','A forked limb with broken ends, growth rings and soft moss.',.157],
 berries:['05','Camphor Forest','Wild berries','A ripe cluster comes away. The leafy bush stays behind.',.065],
 flower:['06','Golden Meadow','Meadow cosmos','Blush petals curl around a saffron centre, with a smaller bud.',.113],
 rice:['06','Rice terraces','Golden rice','Bent heads of grain tied together with a ribbon of straw.',.15],
 honey:['06','Bee farm','Capped honeycomb','Amber cells and pale wax lift from a wooden hive frame.',.086],
 shell:['07','Lighthouse coast','Sunrise scallop','A fluted apricot fan with a rose hinge and a pearl edge.',.098],
 crystal:['08','Keeper’s Peak','Dawn crystal','Faceted blue points with pale tips rise from a mineral seam.',.112]
}
function bloom(k,x,y,z,r,n,colour){
 for(let i=0;i<n;i++){
  const a=i*PI*2/n
  k.ball([r*.25,r*.49,r*.145],[x+r*.53*sin(a),y+r*.53*cos(a),z-.16*r*cos(a)],i%2?colour:'#ffccbb',{rot:[-.29,0,-a],lo:true,taper:.2})
 }
 k.ball([.36*r,.36*r,.22*r],[x,y,z+.12*r],'#ea9227')
 for(let i=0;i<7;i++)k.ball(r*.08,[x+.23*r*sin(i*.898),y+.23*r*cos(i*.898),z+r*.29],'#ffdf70',detail)
}
function fruit(k,x,y,z){
 for(const [a,b,c,t] of [[-10,4,0,'#c42e4c'],[10,6,-3,'#ed5260'],[2,-8,5,'#ab2351'],[-1,6,10,'#e43c53']]){
  k.ball(10,[x+a,y+b,z+c],t,{lo:true,shade:.26})
  k.ball([3,2,2],[x+a-3,y+b+5,z+c+8],'#ffb28a',detail)
 }
 k.leaf([x,y+12,z],25,-1.3,.42,lime)
 k.leaf([x,y+12,z],21,1.5,.8,green)
}
const models={
 mushroom(k){
  k.ball([18,29,17],[0,26,0],'#f4d7a6',{taper:-.28,rot:[0,0,-.09]})
  k.pill([18,6],[1,39,0],cream,{taper:-.18})
  k.ball([42,10,41],[2,54,0],'#edae77')
  for(let i=0;i<20;i++){
   const a=i*PI/10
   k.ball([2.5,3.4,14],[2+sin(a)*28,48,cos(a)*28],cream,{...detail,rot:[0,a,0]})
  }
  k.ball([44,9,43],[2,57,0],cream)
  k.dome([45,37,44],[2,58,0],'#dc5039',{shade:.19,hi:.27})
  for(let i=0;i<12;i++){
   const a=i*2.4,b=i===0?.11:i<5?.66:1.16,r=[7,5,3.5,6][i%4]
   k.ball([r,1.8,r],[2+45*sin(b)*sin(a),58+37*cos(b),44*sin(b)*cos(a)],cream,{...detail,rot:[b,a,0],order:'YXZ'})
  }
 },
 flower(k){
  k.stick([3,82],[0,40,0],green,{rot:[0,0,.11]})
  k.leaf([0,26,0],39,-1.35,.58,lime)
  k.leaf([0,39,0],32,1.4,.5,green)
  k.stick([2,39],[10,55,-4],green,{rot:[-.2,0,-.64]})
  k.ball([8,11,8],[23,72,-8],'#e57771',{rot:[0,0,-.45]})
  k.clump([21,64,-8],4,12)
  bloom(k,-5,79,1,29,8,'#fa9292')
 },
 wood(k){
  for(const [x,y,z,len,r,a] of [[0,39,0,148,22,1.36],[24,61,-1,55,12,.49]]){
   const rot=[0,0,-a]
   k.pill([r,len],[x,y,z],'#865033',{rot,bevel:.09,seg:14})
   for(const sign of [-1,1]){
    for(const [j,c] of [cream,'#bd7740','#f4bb71','#ad5c2e'].entries()){
     const h=sign*(len/2+j*.42)
     k.pill([r*(.81-j*.19),1.5],[x+h*sin(a),y+h*cos(a),z],c,{rot,seg:12,out:false})
    }
   }
  }
  for(let i=0;i<8;i++){
   const x=-57+i*15
   k.ball([10,2,2],[x,39+x*.21+sin(i*2)*9,20],i%2?'#633926':'#aa6941',{...detail,rot:[0,0,.21]})
  }
  for(let i=0;i<6;i++)k.ball([11,6+i%3,14],[-49+i*9,48+i*2,3],i%2?green:'#84aa49',{lo:true})
  k.leaf([-32,56,0],27,-1.7,1,lime)
  k.leaf([-32,56,0],22,.8,.7,green)
 },
 berries(k){fruit(k,0,85,0)},
 shell(k){
  for(let i=-5;i<=5;i++){
   const a=i*.20,r=43-Math.abs(i)*1.1
   k.ball([8,8+2*cos(a),r],[r*sin(a),9+4*cos(a),r*cos(a)-36],i%2?'#f89c80':'#ffbe91',{rot:[-.08,a,0],order:'YXZ',lo:true})
   k.ball([7,4,7],[(2*r-5)*sin(a),14,(2*r-5)*cos(a)-36],cream,detail)
  }
  k.box([40,12,14],[0,9,-34],'#ca6d62',{r:5})
 },
 rice(k){
  for(let i=-2;i<=2;i++){
   const x=i*8,h=121-7*Math.abs(i),z=i%2*7
   k.stick([2,h],[x*.5,h/2,z/2],i%2?'#c79537':'#94a740',{rot:[z/h,0,-x/h]})
   for(let n=0;n<7;n++){
    const u=n/6
    k.ball([3.6,6,3.2],[x+(i<0?-1:1)*u*13+(n%2?2:-2),h+10*sin(u*PI)-8*u,z+9*u],n%2?'#f8b53e':'#ffdc75',{...detail,rot:[0,0,(i<0?1:-1)*(.55+u)]})
   }
  }
  for(const d of [-1,1])k.leaf([0,27,0],75,d*1.4,1.15,'#9fab3c',{w:.43})
  k.pill([14,10],[0,52,0],ochre)
  k.pill([15,4],[0,53,0],cream,detail)
 },
 honey(k){
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   if(Math.abs(i)+Math.abs(j)===4||i===-1&&j===-2)continue
   const x=13*i,y=38+j*15+Math.abs(i%2)*7.5
   for(const [r,d,c] of [[8.65,15,'#ffce60'],[6.4,16,(i+j)%3?'#df8120':'#ffec9b'],[4.8,17,(i+j)%3?'#f5a427':cream]]){
    const g=new CylinderGeometry(r,r,d,6)
    k.add(g,[x,y,0],c,{rot:[PI/2,0,PI/2],order:'ZXY',out:d===15})
    g.dispose()
   }
  }
  k.ball([4,9,4],[1,9,6],'#ed9625',{taper:.22})
 },
 crystal(k){
  for(const [x,z,h,r,a] of [[0,-4,101,19,.13],[20,3,63,13,-.36],[-19,6,48,12,.5],[3,13,36,10,-.2]]){
   const g=new CylinderGeometry(r,r*.81,h*.72,6)
   k.add(g,[x,h*.36,z],'#609ac7',{rot:[0,0,a]})
   g.dispose()
   const tip=new CylinderGeometry(.6,r,h*.29,6)
   k.add(tip,[x-sin(a)*h*.5,h*(.36+.5*cos(a)),z],'#ace9ea',{rot:[0,0,a]})
   tip.dispose()
   k.ball([1.6,h*.26,1.5],[x-3,h*.38,z+r*.93],'#dffff9',{...detail,rot:[0,0,a]})
  }
 }
}
// Separate reusable source geometry remains when the movable piece is removed.
function habitat(k,id){
 const sand=id==='shell',rock=id==='crystal',hive=id==='honey'
 const base=sand?'#eac38c':rock?'#7a8294':hive?'#ae6036':'#789d4d'
 const top=sand?'#ffe1ae':rock?'#a1acb5':hive?'#ebad57':'#a6bf60'
 k.pill([75,81],[0,-51,0],base,{taper:-.12,seg:16})
 k.pill([74,22],[0,-12,0],top,{seg:16})
 if(hive){
  for(const x of [-49,49])k.box([9,100,17],[x,40,0],'wood')
  k.box([120,9,18],[0,91,0],'woodLight')
  for(let j=0;j<3;j++)k.box([113,12,68],[0,-13-j*14,0],j%2?'woodLight':'wood')
  return
 }
 for(let i=0;i<14;i++){
  const a=i*2.4,x=sin(a)*60,z=cos(a)*60
  k.ball([10+i%4,6+i%3,11],[x,-4,z],i%3?base:top,{lo:true})
  if(i%3===0&&!sand&&!rock)k.clump([x,-2,z],5,17+i,{name:green,alt:lime})
  if(sand||rock)k.ball([6+i%3,4+i%4,6],[x*.76,1,z*.76],i%3?cream:'#b69076',{lo:true})
 }
 if(id==='berries'){
  for(let i=0;i<8;i++){
   const a=i*2.4,x=sin(a)*42,z=cos(a)*37,y=37+i%3*11
   k.ball([33,34,32],[x,y,z],i%3?'#588f4d':'#89ab42',{lo:true})
   k.clump([x,y+18,z],5,25,{name:green,alt:lime})
  }
  fruit(k,-43,62,54);fruit(k,43,48,58)
 }else if(id==='rice'){
  for(let i=0;i<13;i++)k.stick([2,20+i%5*4],[sin(i*2.4)*17,9,cos(i*2.4)*14],'#c7ab50',{out:false})
 }else if(id==='mushroom'){
  k.pill([15,116],[0,5,51],'#845230',{rot:[.12,.22,1.5],seg:12})
  k.clump([-38,12,45],6,27)
 }else if(id==='crystal'){
  for(let i=0;i<7;i++)k.ball([17,12,15],[sin(i)*33,0,cos(i)*21],i%2?'#57617c':'#8794aa',{lo:true})
 }
}
for(const id of Object.keys(studies)){
 defineProp('find-'+id,{},models[id])
 defineProp('site-'+id,{},k=>habitat(k,id))
}
export function makeFind(id,site=false){
 const g=makeProp((site?'site-':'find-')+id,{shadow:false,outlineMaterial:ink})
 g.scale.setScalar(.001)
 return g
}
