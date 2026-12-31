// Use the Lakeside pier palette, rope-bound piles, board spacing and fasteners.
// Each end of a plank follows the deck's actual spherical surface.
import * as T from 'three'
import {R} from '../world.js'
import {compose} from '../props/kit.js'
import {composeShadowRanges} from './shadowRanges.js'
import {east,west,crossing,firstBoard,lastBoard,shoulders,half,deckProfile,coastPosts,apron,apronHeight} from './harbourPlan.js'
const worn=['#c39560','#ba8955','#be915f','#cb9b64','#c19461']
const oak='#ad6d39',dark='#8f5736',rope='#dfbb7e'
const plank=['#cc8a45','#bf803f','#c58a50','#d69851','#c68a4b']
const point=(n,h)=>n.clone().multiplyScalar(R+h)
const up=new T.Vector3(0,1,0)
function beam(k,a,b,w,h,col){
 const mid=a.clone().lerp(b,.5),forward=b.clone().sub(a).normalize()
 const side=mid.clone().normalize().cross(forward).normalize()
 const m=new T.Matrix4().makeBasis(side,forward.clone().cross(side),forward).setPosition(mid)
 k.within(m,()=>k.add(new T.BoxGeometry(w,h,a.distanceTo(b)+.003),[0,0,0],col))
}
function post(k,n,h,lamp=false){
 const m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up,n)).setPosition(point(n,h))
 k.within(m,()=>{
 const pole=(r,y,len,c)=>k.add(new T.CylinderGeometry(r,r*1.03,len,10),[0,y,0],c)
 pole(.045,-.255,.795,oak);pole(.039,.144,.005,rope)
 pole(.048,.035,.019,'#536062')
 for(const r of [.017,.029])k.add(new T.TorusGeometry(r,.0016,3,12),[0,.147,0],oak,{rot:[Math.PI/2,0,0],out:false})
 for(let j=0;j<3;j++)k.add(new T.TorusGeometry(.046,.008,5,12),[0,.066+j*.016,0],rope,{rot:[Math.PI/2,0,0],out:false})
 if(lamp){
 pole(.027,.296,.316,dark);pole(.068,.462,.026,dark);k.add(new T.CylinderGeometry(.055,.055,.105,10),[0,.527,0],'#ffdc91',{glow:true});pole(.074,.59,.026,dark);pole(.026,.612,.024,oak)
 }
 })
}
function board(k,a,b,c,d,i,palette=plank){
 const g=new T.BoxGeometry(1,1,1),pos=g.attributes.position
 for(let j=0;j<pos.count;j++){
 const corner=pos.getZ(j)<0?(pos.getX(j)<0?a:b):(pos.getX(j)<0?c:d)
 const v=corner.clone().setLength(corner.length()-(pos.getY(j)<0?.043:0))
 pos.setXYZ(j,v.x,v.y,v.z)
 }
 g.computeVertexNormals();k.add(g,[0,0,0],palette[i%palette.length])
}
function landing(k){
 for(const {dock,left,right,run} of shoulders){
   const p=(x,t)=>point(dock.at(dock.start-t*run,x),dock.level)
   for(let i=0;i<2;i++){
     const a=i*.5+.008,b=a+.484
     board(k,p(left,b),p(right,b),p(left,a),p(right,a),i+1,worn)
     for(const x of [left+.056,right-.056])k.ball(.007,p(x,a+.24).toArray(),dark,{lo:[6,4],out:false})
   }
 }
 const {left,right,run}=apron
 const pt=(x,t)=>point(east.at(east.start-t*run,x),apronHeight(x,t))
 for(let j=0;j<5;j++){
   const a=j/5+.006,b=(j+1)/5-.006
   board(k,pt(left,b),pt(right,b),pt(left,a),pt(right,a),j,worn)
   for(const x of [left+.049,right-.049])k.ball(.006,pt(x,(a+b)/2).toArray(),dark,{lo:[6,4],out:false})
 }
}
// Recess the ladder frame under the outer rail. The two treads sit between
// the hull ends, below walking height and inside the open mooring gap.
function boarding(k,pt){
 for(const z of [.205,.419])beam(k,pt(z,-.517,-.035),pt(z,-.538,-.312),.023,.028,dark)
 for(const [i,x] of [[0,-.535],[1,-.557]]){
   const y=-.112-.114*i
   beam(k,pt(.18,x,y),pt(.443,x,y),.078,.031,plank[i])
   for(const z of [.202,.418])k.ball(.007,pt(z,x,y+.016).toArray(),dark,{lo:[6,4],out:false})
 }
}
export function coastalWood(dusk={value:0}){
 const lights=[]
 const deck=composeShadowRanges(compose,k=>{
 landing(k)
 for(const dock of [west,east]){
 const {len,minX:x0,maxX:x1,at,level}=dock
 const pt=(z,x,h=0)=>point(at(z,x),level+h)
 const supports=coastPosts.filter(p=>p.n.angleTo(dock.n)<.24)
 const outer=dock===east?x0+.048:x1-.048
 for(let j=1;j<supports.length;j++){
   const z=p=>p.n.dot(dock.fwd)*R/p.n.dot(dock.n)
   const a=z(supports[j-1]),b=z(supports[j])
   if(dock===east && Math.abs(a)<.01)continue
   for(const s of [-1,1]){
     const x=outer+s*.014
     beam(k,pt(a,x,s<0?-.078:-.302),pt(b,x,s<0?-.302:-.078),.025,.037,oak)
   }
 }
 if(dock===east)boarding(k,pt)
 const count=Math.round(len/.10),step=len/count
 for(let i=0;i<count;i++){
 const z=dock.start+i*step, a=z+.0017,b=z+step-.0017
 const {end,levelAt,edge,sign}=deckProfile(dock,z+step*.5)
 const surface=(t,x)=>point(at(t,x),levelAt(x))
 const split=dock===east?[x0,i%3===0?.22:i%3===1?.62:.93,edge-.135,end]:[end,edge+.135,x1]
 for(let j=1;j<split.length;j++){
 const l=split[j-1]+.001,r=split[j]-.001
 board(k,surface(a,l),surface(a,r),surface(b,l),surface(b,r),i+Math.min(j,2)*2,worn)
 }
 // Flecks of darker grain within individual boards, clear of the seams.
 for(let j=0;j<2;j++){
   const start=x0+.047+(i*17+j*13)%29/30*(x1-x0-.32)
   const stop=start+.063+.024*((i*7+j*3)%8)
   const zz=z+step*(.24+.49*j+.07*Math.sin(i))
   const grain=(dx,dz)=>pt(zz+dz,dx,.0016)
   const mid=grain((start+stop)/2,.004)
   const tint=i%3?'#ac7a49':'#d4a26b'
   beam(k,grain(start,0),mid,.004,.001,tint)
   beam(k,mid,grain(stop,-.001),.003,.001,tint)
 }
 for(const x of [end-sign*.068,dock===east?x0+.09:x1-.09]) k.ball(.008,surface(z+step*.5,x).toArray(),dark,{lo:[6,4],out:false})
 }
 for(let i=0;i<4;i++){
 const a=dock.start+len*i/4,b=a+len/4
 for(const x of [x0+.025,x1-.025])beam(k,pt(a,x,-.078),pt(b,x,-.078),.054,.094,dark)
 }
 for(const z of [dock.start,dock.finish])beam(k,pt(z,x0,-.065),pt(z,x1,-.065),.044,.083,dark)
 }
 for(const p of coastPosts)post(k,p.n,p.n.dot(east.n)>.99?east.level:west.level,p.lamp)
 // End the deck at a straight butt joint on each quay. The outer two
 // courses splay to meet the extra planks beside the grass entrance.
 const pt=(i,x,y=0)=>{
   if(i===firstBoard)return point(west.at(-.544-1.19*x,west.maxX),west.level+y)
   if(i===lastBoard)return point(east.at(-1.116-1.19*x,east.minX),east.level+y)
   const {n,side,level}=crossing[i]
   const width=1+Math.max(0,3-Math.min(i-firstBoard,lastBoard-i))*.058
   return point(n,level+y).addScaledVector(side,x*width).setLength(R+level+y)
 }
 for(let i=firstBoard;i<lastBoard;i++){
   const p=(x,t)=>pt(i,x).lerp(pt(i+1,x),t)
   board(k,p(-half,.013),p(half,.013),p(-half,.987),p(half,.987),i,worn)
   const grain=.25+.45*(.5+.5*Math.sin(i*3.18))
   beam(k,p(-.126,grain).addScaledVector(crossing[i].n,.003),p(.064,grain+.045).addScaledVector(crossing[i].n,.003),.004,.001,'#b07d4b')
   for(const s of [-1,1]){
     const x=s*(half-.019)
     beam(k,pt(i,x,-.077),pt(i+1,x,-.077),.051,.074,dark)
     beam(k,pt(i,x,.164),pt(i+1,x,.164),.035,.034,oak)
     k.ball(.006,p(s*.169,.5).addScaledVector(crossing[i].n,.003).toArray(),dark,{lo:[6,4],out:false})
   }
 }
 for(const i of [firstBoard,8,12,16,20,24,28,32,lastBoard])for(const s of [-1,1]){
   const x=s*(half-.019),v=pt(i,x)
   const end=i===firstBoard||i===lastBoard
   const support=end||i%8===0
   const frame=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up,v.clone().normalize())).setPosition(v)
   k.within(frame,()=>{
     const r=end?.042:.026
     const pole=(rad,y,h,c)=>k.add(new T.CylinderGeometry(rad,rad*1.04,h,10),[0,y,0],c)
     pole(r,support?-.114:.02,support?.645:.376,oak)
     pole(r*.86,.211,.009,rope)
     if(end){
       if(s===1){
         // A hooded marker on the inland post leaves the ocean sightline clear.
         const bronze='#465356'
         pole(.052,.225,.023,bronze)
         k.add(new T.CylinderGeometry(.041,.041,.079,10),[0,.274,0],'#f9d48a',{out:false})
         for(const dx of [-.03,.03])for(const dz of [-.03,.03])
           k.add(new T.BoxGeometry(.007,.081,.007),[dx,.274,dz],bronze,{out:false})
         k.add(new T.CylinderGeometry(.024,.063,.033,10),[0,.329,0],bronze)
         pole(.016,.35,.016,'#bd914d')
         lights.push(v.clone().setLength(v.length()+.274))
       }
       pole(.045,.035,.019,'#536062')
       for(let j=0;j<3;j++)k.add(new T.TorusGeometry(.043,.007,5,12),[0,.069+j*.016,0],rope,{rot:[Math.PI/2,0,0],out:false})
     }
   })
 }
 })
 // Shade only the merged timber batch. No dynamic scene lights or extra passes.
 const body=deck.children[0], shade=body.material.clone()
 shade.onBeforeCompile=shader=>{
   shader.uniforms.uPierDusk=dusk
   shader.uniforms.uPierLights={value:lights}
   shader.vertexShader='varying vec3 vPier;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPier=position;')
   shader.fragmentShader='uniform float uPierDusk; uniform vec3 uPierLights[2]; varying vec3 vPier;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float d=min(distance(vPier,uPierLights[0]),distance(vPier,uPierLights[1]));
     float lens=1.-smoothstep(.045,.061,d);
     float pool=1.-smoothstep(.12,.61,d);
     totalEmissiveRadiance+=uPierDusk*(lens*vec3(1.15,.65,.19)+pool*pool*vec3(.36,.15,.035));
   `)
 }
 body.material=shade
 return deck
}
