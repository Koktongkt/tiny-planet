// Review only. Catalogue keys are never written to inventory here.
import {Shape,ExtrudeGeometry,Box3,CylinderGeometry,Vector3,LatheGeometry,Vector2,SplineCurve,Matrix4,TubeGeometry,CatmullRomCurve3,BufferGeometry,Float32BufferAttribute} from 'three'
import {Builder,mkOutline,SHADOW} from '../props/kit.js'
import {indexPaintedBatch} from '../memory/paintedBatch.js'
const {PI,sin,cos}=Math, tau=PI*2
const leaf='#669842',lime='#aacb54',fir='#306b56',cream='#ffedbf',snow='#fff9e9',gold='#f8b439',bark='#8e5237',tan='#cc8c51',rose='#ed726a',pink='#ffb2ba',sky='#74cacc',navy='#355584',violet='#9674cc',ink='#50352e'
const rim=mkOutline(.0016,'#4a3a35')
export const fields={}
let phase,zone,ground
function area(p,z,g){phase=p;zone=z;ground=g}
function add(id,name,pose,draw,note=''){fields[id]={phase,zone,ground,name,pose,draw,note}}
const each=(n,f)=>{for(let i=0;i<n;i++)f(i,i*tau/n)}
export function paint(k){
 const oval=(x,y,z,a,b,c,col,rz=0,rx=0,out=true)=>k.ball([a,b,c],[x,y,z],col,{rot:[rx,0,rz],out,lo:true})
 const dot=(x,y,z,r,c)=>k.ball(r,[x,y,z],c,{lo:true,out:false})
 const disc=(x,y,z,r,h,c,rot=0)=>k.pill([r,h],[x,y,z],c,{rot:[rot,0,0],seg:16})
 const box=(x,y,z,w,h,d,c,a=0)=>k.box([w,h,d],[x,y,z],c,{seg:1,rot:[0,0,a]})
 function axis(a,b,r,c,r2=r,n=10){
  const d=new Vector3(...b).sub(new Vector3(...a)),len=d.length()
  const g=new CylinderGeometry(r2,r,len,n)
  g.rotateX(PI/2);g.lookAt(d)
  k.add(g,a.map((v,i)=>(v+b[i])/2),c)
  g.dispose()
 }
 function lathe(profile,c){
  const g=new LatheGeometry(profile.map(p=>new Vector2(...p)),24)
  k.add(g,[0,0,0],c);g.dispose()
 }
 const ring=(x,y,z,r,t,c,face=false)=>k.ring(r,t,[x,y,z],c,{rot:[face?0:PI/2,0,0],out:false})
 const leaves=(x,y,z,n,l,h=.7,c=leaf,d=lime)=>each(n,(i,a)=>k.leaf([x,y,z],l*(1-.12*(i%3)),a+.4,h+.15*(i%2),i%2?c:d,{w:.66}))
 function rosette(x,y,z,n,r,c,d,eye=gold){
  each(n,(i,a)=>oval(x+sin(a)*r*.56,y+cos(a)*r*.56,z,r*2.4/n,r*.49,r*.17,i%2?c:d,-a))
  oval(x,y,z+3,r*.34,r*.34,r*.2,eye)
  each(7,(i,a)=>dot(x+r*.24*sin(a),y+r*.24*cos(a),z+3+r*.17,r*.065,cream))
 }
 function flower(c,d,n=8,r=26,eye=gold){
  axis([0,0,0],[-4,66,0],2.5,fir)
  k.leaf([0,15,0],36,-1.25,.59,leaf);k.leaf([-1,23,0],32,1.22,.72,lime)
  rosette(-4,68,1,n,r,c,d,eye)
 }
 function flask(c,cap,fluid,tag=false){
  lathe([[0,0],[18,0],[23,6],[23,35],[21,42],[10,51],[10,63],[13,64],[13,70],[7,70],[7,54],[0,52]],c)
  disc(0,72,0,9,10,cap);ring(0,55,0,11,2,bark)
  lathe([[0,6],[23.7,6],[23.7,38],[0,38]],fluid);ring(0,38,0,23,1.4,cream);oval(-13,29,19,2,7,2,snow,-.12)
  if(tag){box(3,26,24,20,21,2,cream,.13);rosette(3,27,26,5,7,rose,pink)}
 }
 function gem(x,y,z,r,h,dx,c,d){
  const shoulder=[x+dx*.72,y+h*.72,z]
  axis([x,y,z],shoulder,r*.82,c,r,6);axis(shoulder,[x+dx,y+h,z],r,d,.6,6)
 }
 return {oval,dot,disc,box,axis,lathe,ring,leaves,rosette,flower,flask,gem,k}
}
area('05','Camphor Forest','forest')
add('acorn','Capped acorn','mushroom',({lathe,axis,oval,k})=>{
 lathe([[0,0],[6,6],[17,12],[23,28],[21,42],[0,45]],'#b96e34')
 lathe([[0,38],[23,37],[26,40],[24,48],[16,56],[0,59]],'#744028')
 each(13,(i,a)=>oval(23*sin(a),44,23*cos(a),3,4,3,'#975733',.35))
 axis([0,56,0],[7,69,0],4,bark,3);k.leaf([3,60,0],28,-1.4,.47,lime)
})
add('pinecone','Layered pinecone','mushroom',({oval,axis})=>{
 oval(0,31,0,17,32,17,'#75412a')
 each(5,i=>each(8,(j,a)=>{const t=a+i*.4,r=16+4*sin(i*.95)-i
 oval(r*sin(t),11+i*11,r*cos(t),8,12,8,(i+j)%3?'#9b5c37':tan,-.36*sin(t),.36*cos(t))}))
 axis([0,60,0],[3,73,1],4,bark,2)
})
function pad(c,d,glow=false){return ({oval,dot,axis})=>{
 oval(0,9,0,36,10,27,'#706555')
 each(10,(i,a)=>oval(21*sin(a),14+i%3*3,14*cos(a),16,10,13,i%2?c:d))
 each(6,(i,a)=>{let x=21*sin(a),z=14*cos(a),y=32+i%3*6;axis([x,18,z],[x+3,y,z],1.3,c);dot(x+3,y,z,glow?5:3,glow?'#caff94':gold)})
}}
add('moss','Cushion moss','shell',pad('#648544','#98b84c'))
function sprig(a,b,n=5){return ({oval,axis})=>{
 axis([0,0,0],[0,65,0],2.4,fir,1.2)
 each(n+1,i=>{
  const side=i===n?0:i%2?1:-1,x=side*(19-i),y=i===n?73:22+i*(41/n)
  const len=i===n?20:24-i
  oval(x,y,0,10,len,4,i%2?a:b,-side*.98)
  axis([x-14*side,y-(side?10:15),3],[x+12*side,y+(side?8:13),4],1.1,cream,.45)
 })
}}
add('camphor','Camphor sprig','flower',sprig(fir,leaf,3))
add('herbs','Woodland herbs','flower',sprig(leaf,lime,6))
add('silver_leaf','Silver leaf','flower',sprig('#79a69e','#c3e6d5',2))
function fungi(c,d,n){return ({axis,oval,dot})=>each(n,i=>{
 const x=i===0?0:i===1?-23:24,y=i===0?57:33,z=i===0?-5:11,r=i===0?29:18
 axis([x*.8,0,z],[x,y,z],7,cream,4);axis([x,y-18,z],[x,y,z],5,d,r)
 oval(x,y,z,r+1,6,r+1,c);each(9,(j,a)=>dot(x+r*.84*sin(a),y+1,z+r*.84*cos(a),r*.19,d))
})}
add('chanterelle','Golden chanterelles','mushroom',fungi('#f28a23',gold,3))
add('moon_fungus','Luminous fungus','mushroom',fungi('#68c8b7','#b4f6d6',2),'After dark')
function seed(c,d){return ({oval,leaves,ring,dot})=>{
 oval(0,27,0,21,28,20,c,.16);leaves(0,48,0,3,27,.62,d,cream)
 ring(0,29,19,9,2,d,true);dot(0,29,21,4,d)
}}
add('ancient_seed','Ancient seed','mushroom',seed(bark,gold))
add('monkey_cache','Monkey’s lost charm','mushroom',({ring,oval,dot})=>{
 ring(0,46,0,16,3,rose,true);oval(0,21,0,24,21,14,bark)
 for(const d of [-1,1]){dot(d*21,23,0,8,tan);oval(d*7,23,11,10,11,4,cream);dot(d*7,25,15,2,ink)}
 oval(0,16,14,10,6,3,'#f19d75');dot(0,18,17,2,ink)
})
area('05','Ume’s garden','forest')
add('moonleaf','Moonleaf','flower',sprig('#6981b3','#a1cde0',4))
add('sunpetal','Sunpetal','flower',t=>t.flower(rose,gold,7,23,bark))
add('medicinal_bloom','Medicinal bloom','flower',t=>t.flower(snow,'#d6aadd',5,29,'#974570'))
area('06','Golden Meadow','meadow')
function grain(c,d,n=3){return ({axis,oval,k})=>{
 each(n,i=>{const x=15*(i-1),h=70-Math.abs(x)*.85
 axis([x*.4,0,0],[x,h+38,0],2,c,1);for(const d of [-1,1])axis([x+d*5,h+12,0],[x+d*9,h+34,0],.85,d===1?gold:cream,.3)
 for(let j=0;j<9;j++){const s=j%2?1:-1;oval(x+s*4,h+j*3.6,0,4,8,4,j%3?c:d,-s*.48)}
 })
 k.leaf([0,17,0],54,1.4,1,d,{w:.28});k.leaf([0,12,0],62,-1.3,1,c,{w:.34})
}}
add('wheat','Meadow wheat','rice',grain('#d79939','#f7cc74'))
add('gold_wheat','Golden wheat','rice',grain('#ffc234','#ffe09a',4))
add('fluff','Dandelion clock','flower',({dot,axis,leaves})=>{
 leaves(0,0,0,5,24);axis([0,0,0],[3,61,0],2,leaf);dot(3,61,0,8,tan)
 each(32,i=>{const y=1-2*(i+.5)/32,r=Math.sqrt(1-y*y),a=i*2.4
 const p=[3+22*r*cos(a),61+22*y,22*r*sin(a)]
 axis([3,61,0],p,.65,cream,.6,5);dot(...p,5.5,snow)})
})
function clover(n){return ({axis,oval})=>{
 axis([-8,0,0],[0,40,0],2,fir)
 each(n,(i,a)=>{for(const d of [-1,1]){
 const t=a+d*.32
 oval(15*sin(t),41+15*cos(t),0,8,15,4,i%2?leaf:'#79b649',-t)
 oval(10*sin(t),41+10*cos(t),4,2,5,1,lime,-t)
 }})
}}
add('clover','Clover','flower',clover(3))
add('four_leaf','Four-leaf clover','flower',clover(4))
add('lavender','Lavender','flower',({axis,oval})=>{
 for(const d of [-1,0,1]){
  const y=80-Math.abs(d)*13
  axis([d*4,0,0],[d*19,y+12,0],1.8,fir)
  for(let i=0;i<11;i++)oval(d*(15+i*.5)+(i%2?3:-3),y-18+i*3,i%2*2,4,6,4,i%3?'#8864b1':'#bf97de',i%2?-.34:.34)
  oval(d*9,24,0,4,23,3,leaf,-d*.49)
 }
})
add('flax','Flax blossom','flower',t=>t.flower('#80a9ec','#a3c5fa',5,22))
add('blue_bloom','Blue meadow star','flower',t=>t.flower('#427baf','#7ad3e7',9,26,cream))
function fleece(c,d,n){return ({oval,dot,ring})=>{
 oval(0,21,0,28,20,22,c);each(n,(i,a)=>dot(23*sin(a),21+12*cos(a),i%2?9:-7,13,i%3?c:d))
 ring(0,22,22,10,2.3,d,true);dot(0,22,22,4,d)
}}
add('wool','Sheep fleece','shell',fleece('#f6dcaf','#d8b88a',11))
add('soft_fleece','Cloud fleece','shell',fleece(snow,'#e2d3bc',15))
add('strawberry','Wild strawberry','mushroom',({lathe,leaves,dot})=>{
 lathe([[0,1],[10,7],[18,18],[23,34],[20,44],[10,49],[0,49]],'#e54649');leaves(0,48,0,6,21,.19)
 each(3,j=>each(9,(i,a)=>dot([15,21,22][j]*sin(a+j),15+j*11,[15,21,22][j]*cos(a+j),1.8,cream)))
})
add('feather','Shed feather','flower',({axis,oval})=>{
 axis([0,0,0],[0,85,0],2.2,bark,.7)
 axis([0,8,3],[0,81,3],1,cream,.4);each(10,i=>{for(const s of [-1,1]){const r=8+8*sin(i*.34)
 oval(s*r*.58,21+i*6,0,5,r,3,i<3?tan:i<7?'#668b9d':cream,-s*.77)}})
})
add('firefly','Summer firefly','flower',({oval,dot})=>{
 oval(0,21,0,8,16,8,ink);dot(0,9,0,8,'#ecfa67');dot(0,36,0,8,ink);for(const d of [-1,1]){dot(3*d,37,7,1.6,snow);oval(5*d,46,0,1,6,1,ink,-d*.45)}
 for(const s of [-1,1])oval(s*13,21,3,7,19,4,'#a3cdad',s*.66)
},'Night study')
area('06','Bee farm','farm')
function fruit(c,d,tall=26,calyx=false){return ({oval,leaves,axis,k})=>{
 oval(0,tall,0,30,tall,28,c);axis([0,tall*2-5,0],[4,tall*2+9,0],3,bark,2)
 if(calyx)leaves(0,tall*2,0,4,24,.12,fir,leaf)
 else k.leaf([1,tall*2,0],31,-1.22,.42,leaf)
 oval(-13,tall*1.47,20,6,3,3,d,.63)
}}
add('persimmon','Ripe persimmon','mushroom',fruit('#e76723','#ffae50',23,true),'Autumn')
add('apricot','Apricot','mushroom',fruit('#ffa05f','#ffce7f',30))
add('prize_fruit','Sunblush apricot','mushroom',fruit(rose,'#ffd598',34))
add('wax','Beeswax cakes','shell',({disc,ring,box})=>{
 for(let i=0;i<3;i++){disc(i%2*5,7+i*13,0,28,12,i%2?gold:'#ffd27b');ring(i%2*5,12+i*13,0,22,1,cream)}
 box(0,21,0,7,43,58,bark)
})
add('nectar','Nectar vial','mushroom',t=>t.flask('#f3c696',bark,'#ed9060'))
add('wild_honey','Wildflower honey','mushroom',t=>t.flask('#edac52',tan,'#c46e1f',true))
add('gold_comb','Golden comb','mushroom',({axis,oval})=>{
 each(3,i=>each(3,j=>{const x=(i-1)*19,y=17+j*22+i%2*11
 axis([x,y,-8],[x,y,8],12.4,gold,12.4,6)
 axis([x,y,-9],[x,y,9],9,j===1?'#ed8421':cream,9,6)}))
 oval(-19,8,6,4,10,4,'#e89126')
})
area('06','Rice terraces','field')
add('tea','Tea tips','flower',sprig('#427b42',lime,3))
add('spring_tea','First spring tea','flower',sprig('#81aa43','#c9da5c',2),'Spring')
add('fragrant_rice','Fragrant rice','rice',grain('#d4aa54',cream))
// Retain the original inventory and journal keys for existing saves.
function peaPod(skin,seed){return ({axis,oval,k})=>{
 axis([0,0,0],[1,75,0],2.5,fir)
 for(const side of [-1,1]){
  const y=side===1?62:74
  k.leaf([0,y-4,0],34,side*1.48,.66,side===1?lime:leaf)
  axis([0,y,0],[side*15,y-5,2],1.8,leaf)
  oval(side*17,y-27,3,10,26,6,skin,side*.17)
  for(let i=-1;i<=1;i++)oval(side*(17-i*2),y-27+i*13,8,6.5,7,4,seed)
 }
}}
add('bamboo_shoot','Spring field peas','flower',peaPod('#559340','#c4e95d'),'Spring')
add('gold_shoot','Golden field peas','flower',peaPod('#db8d31','#ffe38a'))
add('bamboo','Rice straw','rice',({axis,ring})=>{
 each(13,(i,a)=>{
  const x=14*sin(a),z=14*cos(a)
  axis([x,1,z],[x*.62,34,z*.62],2.7,i%2?'#ddaa54':'#f3cd78')
  axis([x*.62,34,z*.62],[x*1.6,70+i%5*4,z*1.6],2.6,i%2?'#e4b555':'#ffdf86')
 })
 for(const h of [31,36])ring(0,h,0,12,2.4,'#94572d')
})
add('ginger','Fresh ginger','shell',({oval,ring})=>{
 oval(0,16,0,33,14,17,'#e0aa68',.15)
 each(3,i=>{const x=i*19-19;oval(x,25+i*6,0,11,16,13,'#efc78a',.18);ring(x,31+i*6,0,10,1.5,tan)})
})
add('onion','Spring onions','rice',({axis,oval})=>{
 for(const x of [-15,0,15]){
 oval(x*.5,14,0,6,13,6,snow);axis([x*.5,16,0],[x*.7,47,0],6,cream,5)
 axis([x*.7,47,0],[1.6*x,96+x*.5,0],5,leaf,3)
 }
})
add('yuzu','Winter yuzu','mushroom',fruit('#f4c632','#fff1a5',28),'Winter')
area('06','Cottage garden','field')
add('skyseed','Sky seed','mushroom',seed(navy,sky))
add('skyberry','Skyberry','mushroom',fruit('#7184d3','#d9ecff',29,true))
add('turnip','Turnip','mushroom',({oval,axis,leaves})=>{
 oval(0,28,0,27,23,26,snow);axis([0,0,0],[0,12,0],1,cream,10);leaves(0,48,0,5,37,.88)
})
add('carrot','Carrot','flower',({lathe,leaves,box})=>{
 lathe([[0,0],[6,6],[18,53],[17,62],[9,67],[0,67]],'#f58931');leaves(0,66,0,6,33,1)
 each(3,i=>box(i%2?5:-3,26+i*12,10+i*3,9,2,2,'#cb5f2a',.12))
})
add('seedpack','Seed packet','mushroom',({box,rosette})=>{
 box(0,32,0,47,64,12,'#e1b87f');box(0,57,6,48,12,6,cream);rosette(0,29,8,7,17,snow,cream)
})
area('07','Lake and river','lake')
add('reed','Cattail reeds','rice',({axis,k})=>{
 for(const x of [-18,0,18]){
 const y=80+x*.5;axis([x*.4,0,0],[x,y,0],2,leaf)
 axis([x,y-11,0],[x,y+15,0],5,bark);axis([x,y+14,0],[x,y+22,0],1,tan)
 }
 k.leaf([0,0,0],71,1.3,1,lime,{w:.24})
})
function lotus(c,d){return ({k,disc,dot})=>{
 disc(0,4,0,38,6,fir)
 for(let n=0;n<2;n++)each(9,(i,a)=>k.leaf([0,6,0],45-n*10,a+n*.34,.44+n*.54,i%2?c:d,{w:.72}))
 dot(0,23,0,12,gold)
}}
add('lotus','Lotus flower','shell',lotus(pink,snow))
add('blue_lotus','Blue lotus','shell',lotus('#7197db','#bce0ea'))
add('lotus_root','Lotus root','shell',({disc,dot})=>{
 disc(0,26,0,26,35,'#cf995c',PI/2);disc(0,26,18,24,3,cream,PI/2)
 each(8,(i,a)=>dot(15*sin(a),26+15*cos(a),19,4.3,bark));dot(0,26,19,4,tan)
})
add('water_nut','Water chestnut','shell',({oval,axis})=>{
 oval(0,18,0,27,17,24,'#673730');oval(0,30,0,14,8,14,bark);axis([0,32,0],[4,47,0],6,tan,2)
})
function stones(a,b,c){return ({oval,dot})=>{
 oval(-8,13,0,31,13,24,a,.08);oval(9,28,1,23,11,20,b,-.12);oval(-2,40,4,15,7,13,c)
 each(5,i=>dot(i*6-21,16+i%2*3,21,1.6,c))
}}
add('clay','River clay','shell',stones('#b46342','#dc875f','#f0b58d'))
add('pebble','Smooth pebbles','shell',stones('#84959d','#acb2ab','#cab392'))
add('river_stone','Striped river stone','shell',({oval,ring})=>{
 oval(0,21,0,29,21,28,'#547e81');ring(0,21,0,28,2,cream);ring(0,28,0,27,1,cream)
})
function spiral(c,d){return ({oval})=>{
 oval(0,30,0,31,30,19,c);oval(23,16,-2,20,16,17,d,.35)
 each(58,i=>{const a=i*.174,r=2+i*.39;oval(r*cos(a),30+r*sin(a),19.5-r*r*.011,2.4,3.3,2.3,d,a,0,false)})
}}
add('ancient_shell','Fossil shell','shell',spiral('#bfa481','#87594c'))
area('07','Harbour and lighthouse','coast')
add('spiral_shell','Spiral shell','shell',spiral(cream,'#df8754'))
add('rare_shell','Violet moon shell','shell',spiral('#a282bb','#efc6f1'))
add('clam','Littleneck clam','shell',({oval,ring})=>{
 oval(0,17,0,34,17,27,'#cc9f91');oval(0,8,0,33,9,26,cream)
 for(let i=0;i<4;i++)ring(0,30-i*3,0,15+i*4,1.3,'#ac7b6c')
})
add('driftwood','Tide-worn driftwood','wood',({axis,oval})=>{
 axis([-69,13,0],[65,34,0],13,'#b89774',19)
 axis([4,26,0],[39,61,1],11,'#ddc298',6)
 each(4,i=>oval(-43+i*24,14+i*4,15,12,1.8,2,'#947354',.12))
})
add('seaweed','Ribbon kelp','flower',({axis,oval})=>{
 for(const x of [-15,0,15]){
 let prev=[x*.5,3,0]
 each(8,j=>{const point=[x*(.55+j*.095)+5*sin(j*.84),j*9+8,2*sin(j)]
 axis(prev,point,5,j%2?'#398779':'#41764e',5);prev=point})
 oval(x-3,53,4,4,6,4,lime)
 }
})
function facets(a,b){return ({gem})=>{
 gem(-13,2,0,16,42,8,a,b);gem(11,0,4,12,31,12,b,a);gem(1,3,14,10,20,-5,a,b)
}}
add('glass','Sea glass','shell',facets('#5fc2ab','#98e0ca'))
add('rare_glass','Cobalt sea glass','shell',facets('#3662a4','#7da8ea'))
add('salt','Sea salt','shell',({oval,box})=>{
 oval(0,7,0,30,7,22,cream);each(15,(i,a)=>box(17*sin(a),11+i%4*4,14*cos(a),11,12,10,snow,a))
})
add('pearl','Tide pearl','shell',({oval,dot})=>{
 oval(0,24,0,24,24,24,'#efcfdf');dot(-8,35,18,6,snow);dot(2,39,17,2,snow)
})
add('message','Message in a bottle','mushroom',({flask,box})=>{
 flask('#9cd1bf',tan,'#70acac');box(0,26,23,28,16,4,cream,.3);box(0,26,26,4,19,2,rose,.3)
})
add('keepsake','Sailor’s compass','mushroom',({disc,ring,axis,dot})=>{
 disc(0,31,0,30,12,bark,PI/2);disc(0,31,7,28,4,cream,PI/2)
 ring(0,31,10,27,3,gold,true);ring(0,65,0,7,2,tan,true)
 axis([0,31,13],[9,53,13],5,rose,0);axis([0,31,13],[-9,9,13],5,navy,0);dot(0,31,14,4,gold)
})
const fishRows=[
 ['minnow','Minnow',sky,'#b8dddd',12],['crucian','Crucian carp','#a18f62','#c9b578',23],
 ['koi','Koi',snow,'#f66a32',20],['catfish','Catfish','#567078',tan,18],
 ['lake_lord','Lord of the Lake',navy,gold,26],['ayu','Ayu','#709583',gold,15],
 ['char','Mountain char','#5e857d',rose,16],['loach','Loach','#ac9059',bark,10],
 ['mackerel','Mackerel','#558eac',navy,16],['sea_bream','Red sea bream','#ec7e75',gold,27],
 ['flounder','Flounder','#a58761','#e7bb76',22],['pufferfish','Pufferfish','#d4af55',bark,33]
]
fishRows.forEach(([id,name,c,d,h],index)=>{
 area('07',index<8?'Lake and river':'Harbour and lighthouse',index<8?'lake':'coast')
 add(id,name,'wood',({oval,dot,axis})=>{
  const b=id==='pufferfish',flat=id==='flounder',r=b?31:42,z=flat?8:b?30:15,y=h+6
  for(const s of [-1,1])oval(r+4,y+s*h*.34,0,8,15,5,c,-s*.65)
  oval(0,y+h*.74,0,16,10,4,d,.23)
  if(id==='lake_lord'){
   for(const side of [-1,1]){
    oval(23,y-16,side*7,22,6,3,sky,-.34)
    axis([-33,y-6,side*6],[-47,y-21,side*18],1.6,gold,.4)
   }
   each(3,i=>oval(-18+i*10,y+24,0,4,11,3,gold,-.4))
  }
  oval(0,y,0,r,h,z,c);oval(-3,y-h*.42,0,r*.85,h*.62,z*.92,cream)
  for(const s of [-1,1]){
   oval(2,y-4,s*z,11,6,3,d,-.45)
   dot(-r*.58,y+3,s*z*.79,5,ink);dot(-r*.58-1,y+5,s*(z*.79+4),1.5,snow)
   each(id==='koi'?3:6,i=>{
    const x=i*(id==='koi'?13:6)-11
    oval(x,y+h*.39+(i%2)*2,s*z*Math.sqrt(.78-(x/r)**2),id==='koi'?8:2,id==='mackerel'?6:id==='koi'?7:2,2,d,.28)
   })
   if(id==='catfish'||id==='loach')axis([-r+2,y-3,0],[-r-9,y-13,16*s],1.5,bark,.6)
  }
  if(b)each(14,(i,a)=>axis([30*sin(a),y+31*cos(a),0],[34*sin(a),y+36*cos(a),0],2,tan,0))
  if(flat)dot(-17,y+10,7,4,ink)
 },'Catch model only')
})
area('08','Keeper’s Peak','peak')
add('stone','Mountain stone','wood',stones('#717782','#959799','#c6bab0'))
add('mineral','Copper seam','crystal',t=>{stones('#5e6071','#82746c','#95aaaa')(t);t.gem(-13,11,14,11,34,5,'#b86d4a','#dd9654')})
add('moon_crystal','Moon crystal','crystal',({gem,ring})=>{
 gem(0,0,0,18,89,4,'#8c80d4','#dfc8ff');gem(14,0,7,10,40,17,sky,snow)
 ring(0,41,0,29,2,gold,true)
})
add('water','Spring water','mushroom',t=>t.flask('#b3e5ea',tan,'#6ab8da'))
area('08','Keeper ruins','peak')
add('coin','Old coin','mushroom',({disc,ring,box})=>{
 disc(0,29,0,29,6,'#da902b',PI/2)
 for(const s of [-1,1]){
 ring(0,29,s*3,25,2,gold,true);box(0,29,s*3,16,16,2,bark)
 for(const d of [-1,1]){box(d*16,29,s*4,4,10,2,cream);box(0,29+d*16,s*4,10,4,2,cream)}
 }
})
add('glowmoss','Glowing moss','shell',pad('#218d82','#64dba3',true),'Night')
function tile(c,broken){return ({box,rosette})=>{
 box(0,29,0,broken?38:57,54,10,c,broken?.19:0)
 if(broken)box(17,21,0,18,30,10,c,-.26)
 box(0,46,6,broken?36:55,5,2,navy,broken?.19:0)
 rosette(0,24,6,6,broken?13:17,navy,'#518eaa')
}}
add('shard','Pottery shard','crystal',tile('#eaceab',true))
add('relic_tile','Glazed tile','shell',tile('#d0e6dc',false))
add('inscription','Inscribed tablet','wood',({box,ring})=>{
 box(0,33,0,55,66,15,'#707d81');ring(0,47,8,11,2,cream,true)
 each(3,i=>box(0,12+i*7,8,33-i*5,2,2,'#c8ceaa'))
})
add('relic_bell','Little bronze bell','mushroom',({lathe,ring,dot})=>{
 lathe([[0,6],[28,6],[29,11],[24,17],[20,44],[12,51],[0,53]],'#a47d47')
 ring(0,12,0,27,2,gold);ring(0,55,0,10,3,bark,true);dot(0,5,0,6,tan);ring(0,32,0,22,2,'#609381')
})
add('relic_lens','Old lens','mushroom',({ring,oval,axis})=>{
 ring(4,44,0,25,4,tan,true);oval(4,44,0,23,23,6,sky);oval(-6,53,6,8,3,1,snow,.67)
 axis([-8,23,0],[-24,1,0],5,bark,6)
})
add('relic_mask','Festival mask','shell',({oval,axis,dot})=>{
 oval(0,31,0,29,31,13,cream);for(const s of [-1,1]){
 axis([16*s,48,0],[26*s,72,0],12,cream,0);oval(s*12,33,12,9,3,2,ink,s*.21)
 oval(s*17,21,11,6,2,2,rose,s*.4);oval(s*9,46,11,3,7,2,rose,s*.46)}
 dot(0,21,14,4,bark)
})
add('relic_bowl','Tea bowl','shell',({lathe,ring,rosette})=>{
 lathe([[0,0],[16,0],[16,6],[26,11],[35,23],[37,39],[34,39],[30,24],[20,15],[0,13]],cream)
 ring(0,38,0,36,2,navy);ring(0,6,0,17,1.7,navy);rosette(0,25,34,5,10,navy,sky)
})
add('ceramic','Ancient vase','mushroom',({lathe,ring,rosette})=>{
 lathe([[0,0],[16,0],[27,14],[28,31],[14,52],[14,59],[18,62],[17,66],[11,66],[10,53],[0,42]],'#a3d4c4')
 ring(0,63,0,17,2,navy);ring(0,11,0,25,2,navy);rosette(0,27,28,7,13,cream,snow)
})
area('08','Spring','meadow')
add('sakura','Sakura petals','flower',({rosette,oval})=>{
 rosette(0,34,0,5,28,pink,'#ffd5dc');oval(-25,8,3,6,10,3,pink,.7)
},'Spring')
area('08','Summer','forest')
add('cicada_shell','Cicada shell','mushroom',({oval,dot,axis})=>{
 each(6,i=>oval(0,6+i*7,0,9+i*1.6,7,11,tan));oval(0,48,0,20,13,13,bark)
 for(const s of [-1,1]){dot(s*15,51,7,6,'#b8783c');each(3,i=>{axis([s*12,20+i*9,0],[s*25,15+i*12,1],2,bark);axis([s*25,15+i*12,1],[s*28,24+i*12,1],2,tan,1)})}
},'Summer')
add('sunflower','Sunflower','flower',t=>t.flower('#fac633','#ed982b',13,31,'#78442b'),'Summer')
area('08','Autumn','forest')
add('maple_leaf','Maple leaf','flower',({axis,k})=>{
 const edge=[[0,19],[23,15],[20,23],[40,39],[32,41],[36,52],[17,43],[23,68],[11,57],[0,83]]
 const path=new Shape()
 path.moveTo(0,19)
 for(const [x,y] of edge.slice(1))path.lineTo(x,y)
 for(const [x,y] of edge.slice(0,-1).reverse())path.lineTo(-x,y)
 const blade=new ExtrudeGeometry(path,{depth:2,bevelSize:1,bevelThickness:1,bevelSegments:2})
 k.add(blade,[0,0,-1],'#dc502b');blade.dispose()
 axis([1,0,0],[0,22,0],2,bark)
 for(const side of [-1,1])for(const [x,y] of [[0,76],[19,62],[32,44],[18,19]]){
  if(x===0&&side<0)continue
  axis([0,21,2],[side*x,y,2],1.3,gold,.45)
 }
},'Autumn')
add('chestnut','Chestnut','mushroom',({lathe,axis,oval,dot})=>{
 lathe([[0,0],[20,1],[28,14],[24,34],[12,43],[0,51]],'#974529')
 oval(0,7,0,26,9,26,tan);oval(-12,30,20,3,7,3,'#d68a4c',-.4);dot(-6,35,19,2,cream);axis([0,47,0],[3,55,0],3,bark,1)
},'Autumn')
area('08','Winter','snow')
add('snowdrop','Snowdrop','flower',({axis,oval,leaves})=>{
 leaves(0,0,0,4,44,1.1)
 axis([-8,0,0],[-8,78,0],2,leaf);axis([-8,78,0],[11,83,0],2,leaf);axis([11,83,0],[18,74,0],2,leaf)
 each(5,(i,a)=>oval(18+8*sin(a),60,8*cos(a),6,17,6,snow,.35*sin(a),-.35*cos(a)))
},'Winter')
// The birch grove (world/birchGrove.js). Bark, logs and sap come only from chopping a birch (world/BirchChop.jsx).
const birchBark='#f3ebdc',birchBand='#6b5548',catkinGold='#e2cf6a'
// a dark dash that lies on a round stem of radius r running along x
const birchDash=(k,x,y,z,r,a,w)=>k.ball([1.5,.8,w],[x,y+r*cos(a),z+r*sin(a)],birchBand,{rot:[a,0,0],lo:true,out:false})
area('09','Birch grove','forest')
add('birch_bark','Birch bark','mushroom',({k})=>{
 // one curling sheet, rolled up and tied with twine
 const sheet=new Shape(),points=[]
 for(let i=0;i<=30;i++){const a=i/30*9.2,r=9+a*1.75;points.push([cos(a)*r,sin(a)*r])}
 points.forEach(([x,y],i)=>i?sheet.lineTo(x,y):sheet.moveTo(x,y))
 for(const [x,y] of points.reverse()){const l=Math.hypot(x,y);sheet.lineTo(x*(l+3)/l,y*(l+3)/l)}
 const roll=new ExtrudeGeometry(sheet,{depth:74,bevelEnabled:false,curveSegments:1}).translate(0,0,-37).rotateY(1.15)
 k.add(roll,[0,26,0],'#f6eedf');roll.dispose()
 k.within(new Matrix4().makeRotationY(1.15),()=>{
  const at=(a,z,out=0)=>new Vector3(cos(a)*(11.8+a*1.75+out),26+sin(a)*(11.8+a*1.75+out),z)
  each(13,i=>{const a=6.9+i*.618%1*2.1,z=i*5.2-31;if(Math.abs(z-2)>=5)k.ball([3.6+i%3*1.7,.8,1.25],at(a,z).toArray(),birchBand,{rot:[0,0,a+PI/2],lo:true,out:false})})
  const wrap=[];for(let i=0;i<=26;i++)wrap.push(at(2.95+i/26*6.2,2,1))
  for(const dz of [0,4.4]){const twine=new TubeGeometry(new CatmullRomCurve3(wrap.map(v=>v.clone().setZ(v.z+dz))),26,1.9,6);k.add(twine,[0,0,0],tan,{out:false});twine.dispose()}
  k.ball([4.6,3,4.6],at(7.6,4,2).toArray(),'#b87440',{lo:true})
 })
},'A roll of white bark, tied with twine. Chop a birch to peel one.')
add('birch_log','Birch log','wood',({axis,ring,disc,oval,k})=>{
 axis([-62,25,0],[62,25,0],24,birchBark,24,16)
 for(const s of [-1,1]){axis([s*60,25,0],[s*64.5,25,0],20.5,'#e8bd80',20.5,16);k.ring(13,1.3,[s*64.8,25,0],tan,{rot:[0,PI/2,0],out:false});k.ring(6,1.2,[s*64.8,25,0],tan,{rot:[0,PI/2,0],out:false})}
 each(15,i=>birchDash(k,i*7.7-54,25,0,23.8,-.9+i*.618%1*3.6,5+i%3*3.4))
 axis([18,42,8],[27,62,16],7,birchBark,6);axis([26.4,60.6,15.4],[27.4,62.8,16.4],4.8,'#e8bd80',4.8)
 k.leaf([26,54,13],30,1.1,.6,'#a9cc52',{w:.66});k.leaf([24,50,13],25,-.4,.9,lime,{w:.66})
},'A short white log with pale rings. Chop a birch for one.')
add('birch_sap','Birch sap','mushroom',({lathe,disc,ring,oval,k})=>{
 lathe([[0,0],[21,0],[25,5],[25,38],[19,47],[14,51],[14,58],[17,60],[17,64],[11,64],[11,52],[0,48]],'#eaf4e4')
 lathe([[0,3],[25.6,4],[25.6,34],[0,34]],'#f3dda0');ring(0,34,0,25,1.3,'#fff6d8')
 disc(0,67,0,12,9,tan);ring(0,53,0,15,1.9,'#b87440')
 oval(-15,22,20.5,2.2,9,1.6,snow,0)
 k.leaf([4,44,21],24,.75,-.7,'#a9cc52',{w:.7});k.leaf([-1,45,21],19,-.8,-.6,'#90b944',{w:.7})
},'Clear, faintly sweet sap in a corked jar. It drips from a chopped birch.')
add('catkin','Birch catkins','flower',({axis,oval,k})=>{
 const twig=[[-36,58],[-14,70],[10,74],[34,68]]
 for(let i=0;i<3;i++)axis([...twig[i],0],[...twig[i+1],0],3.4-i*.5,bark)
 for(const [i,[x,y,z,l]] of [[-20,66,5,44],[2,72,-3,54],[22,71,5,40]].entries()){
  axis([x,y,0],[x,y-8,z],1.3,'#8aa646');oval(x+1,y-9-l*.5,z,5.6,l*.53,5.6,catkinGold,.03*(i-1))
  for(let j=0;j<22;j++){const u=(j+.5)/11-1,a=j*2.4,r=5.5*Math.sqrt(1-u*u*.94);k.ball([1.8,2.3,1.3],[x+1+sin(a)*r,y-9-l*.5-u*l*.5,z+cos(a)*r],j%3?'#c3a743':'#f3e59a',{rot:[0,a,.5],lo:true,out:false})}
 }
 k.leaf([-30,62,0],30,-1.3,.5,'#a9cc52',{w:.62});k.leaf([12,74,0],30,.5,1,'#c6dd74',{w:.62});k.leaf([33,68,0],32,1.5,.4,'#90b944',{w:.62})
},'Soft golden tassels that hang from the birches in spring.')
add('eggshell','Blue eggshell','shell',({k,dot})=>{
 // half a hatched shell with a zigzag rim, a dropped chip and a few straws of its nest
 const profile=[],pos=[],faces=[[],[]],N=18
 for(let i=0;i<=12;i++){const a=i/12*1.78;profile.push([sin(a)*27,34-cos(a)*34])}
 for(const inset of [0,2.2])for(let i=0;i<=12;i++)for(let j=0;j<N;j++){const a=j/N*tau,r=Math.max(0,profile[i][0]-inset);pos.push(r*sin(a),profile[i][1]+(i<3?inset:0)+(i===12?j%2?7:-3:0),r*cos(a))}
 const S=13*N
 for(const side of [0,1])for(let i=0;i<12;i++)for(let j=0;j<N;j++){const a=side*S+i*N+j,b=side*S+i*N+(j+1)%N,c=a+N,d=b+N;faces[side].push(...(side?[a,c,b,b,c,d]:[a,b,c,b,d,c]))}
 for(let j=0;j<N;j++){const a=12*N+j,b=12*N+(j+1)%N;faces[1].push(a,b,a+S,b,b+S,a+S)}
 k.within(new Matrix4().makeRotationZ(-.42).setPosition(-6,8,0),()=>{
  for(const side of [0,1]){const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(faces[side]);g.computeVertexNormals();k.add(g,[0,0,0],side?'#fff6e4':'#9ed6d4',{out:!side});g.dispose()}
  for(let i=0;i<16;i++){const q=.75+i*.618%1*.72,a=i*2.4;dot(sin(q)*26.6*sin(a),34-cos(q)*33.6,sin(q)*26.6*cos(a),1.1+i%3*.6,'#8a6a52')}
 })
 k.ball([13,4,10],[33,5,16],'#9ed6d4',{rot:[.25,.5,-.3]});k.ball([10,2,7.6],[33.6,7.6,16.6],'#fff6e4',{rot:[.25,.5,-.3],out:false})
 each(7,i=>k.leaf([-6,0,0],40,i*.9,.18,i%2?'#c9a15a':'#a8bb5a',{w:.3,out:false}))
},'A chick hatched and left this behind. The museum would love it.')
// The apple orchard (world/orchardLayout.js). Apples come from shaking its trees, hay from its bales (world/OrchardPlay.jsx).
const appleSide=new SplineCurve([[0,3],[8,0],[17,3],[27,16],[32,32],[31,44],[24,54],[14,57],[6,54],[0,48]].map(p=>new Vector2(...p)))
const apple=(skin,shine)=>({k,axis,oval})=>{
 const g=new LatheGeometry(appleSide.getPoints(26),32);k.add(g,[0,0,0],skin);g.dispose()
 oval(-15,42,25,4.4,8.5,2.4,shine,-.45,-.35,false)
 axis([0,48,0],[5,70,0],2.8,bark,3.6);k.leaf([2,58,0],31,1.25,.42,leaf,{w:.6})
}
const hays=['#e9b14c','#ffda79','#daa047'],twine='#a9653a' // the rolled bales' colours (props/items/hay.js)
area('10','Apple orchard','meadow')
add('apple','Apple','mushroom',apple('#e2513f','#ffc2ad'),'Crisp and red. Shake an apple tree and see what drops.')
add('gold_apple','Golden apple','mushroom',t=>{
 apple('#f6bd3a','#fff6cf')(t)
 for(const [x,y,s] of [[38,60,7],[-37,20,5]])for(const r of [0,PI/2])t.k.ball([s*.24,s,s*.24],[x,y,6],'#fff0b0',{rot:[0,0,r],out:false,lo:true})
},'Sweet as honey, and shy. One drops now and then from a shaken apple tree.')
add('hay','Meadow hay','mushroom',({k,axis,oval,dot})=>{
 for(let i=0;i<46;i++){
  const a=i*2.39996,q=Math.sqrt((i+.5)/46),t=q*(30+i%3*3),middle=[sin(a)*q*8.7,31,cos(a)*q*8.7],c=hays[i%3]
  axis([sin(a)*t*.7,1+i%4,cos(a)*t*.7],middle,1.9,c,1.9,6);axis(middle,[sin(a)*t,61+(1-q)*5+i*7%6,cos(a)*t],1.9,c,1.3,6)
 }
 k.ring(11,3.2,[0,31,0],twine,{rot:[PI/2,0,0]});oval(5,31,13,5,3.4,2.6,twine,.5);oval(-4,31,13,5,3.4,2.6,twine,-.5)
 for(const [x,y,c] of [[12,58,'#e8604c'],[-16,54,'#6f94d8']]){
  axis([x*.3,32,8],[x,y,32],1,'#7ea245');each(6,(i,a)=>oval(x+sin(a)*5,y+cos(a)*5,34,3.4,5,1.6,c,-a));dot(x,y,36,2.6,'#f7cc74')
 }
},'A tied bundle of sweet, dry grass. Pull it from the bales in the orchard.')
// The toadstool glade (world/gladeLayout.js). All three are picked by hand there (world/GladePlay.jsx).
const hood=[[0,1.04],[.14,.97],[.4,.8],[.68,.58],[.9,.32],[1,.1]] // a bonnet's cap: height, radius
const hoodAt=u=>{const i=Math.max(1,hood.findIndex(q=>u<=q[0])),[a,b]=hood[i-1],[c,d]=hood[i];return b+(d-b)*(u-a)/(c-a)}
const spin=(p,n)=>new LatheGeometry(p.map(q=>new Vector2(...q)),n)
function bonnet(k,x,z,h,r,H,lean,c,dots){k.within(new Matrix4().makeRotationZ(lean).setPosition(x,0,z),()=>{
 for(const [p,col,out,n] of [[[[r*.24,0],[r*.24,h*.1],[r*.15,h*.5],[r*.14,h+H*.3]],'#f6ead8',true,14],[[[r*.1,H*.3],[r*.88,0]],'#d9c3e6',false,22],[[[r*.92,-1],...hood.map(([y,q])=>[q*r,y*H]),[0,H*1.01]],c,true,26]]){const g=spin(p,n);k.add(g,[0,col==='#f6ead8'?0:h,0],col,{out});g.dispose()}
 k.ring(r*.99,r*.055,[0,h+H*.045,0],'#efe2fb',{rot:[PI/2,0,0],out:false})
 for(let i=0;i<dots;i++){const u=.2+.55*((i*.618)%1),a=i*2.4+.4,q=r*hoodAt(u),s=r*(.13-.05*u);k.ball([s,s*1.15,s*.35],[sin(a)*q,h+H*u,cos(a)*q],'#f6edff',{rot:[-.5,a,0],order:'YXZ',out:false,lo:true})}
})}
area('10','Toadstool glade','forest')
add('bonnet','Lilac bonnet','mushroom',({k})=>{bonnet(k,-8,0,38,25,40,.1,'#a98add',11);bonnet(k,18,8,20,16,25,-.22,'#c3a2e6',8);bonnet(k,-29,10,12,11,17,.3,'#c3a2e6',6)},'A tall lilac cap from the toadstool glade. Too pretty to eat, just right for crafts.')
add('shelf_mushroom','Shelf mushroom','mushroom',({k,axis})=>{
 axis([-6,0,-18],[-6,56,-20],8,'#8b5f45',6,12)
 for(const [x,y,z,s,c] of [[-4,6,0,34,'#e99a4c'],[12,25,-5,27,'#f0ad5c'],[-13,41,-9,21,'#f6bf72']]){
  const under=spin([[4,-7],[s*.6,-4],[s*.98,0]],26),cap=spin([[s,0],[s*.97,s*.08],[s*.8,s*.22],[s*.5,s*.32],[0,s*.36]],26)
  k.add(under,[x,y,z],'#fbe6bd',{scale:[1,1,.8]});k.add(cap,[x,y,z],c,{scale:[1,1,.8]});under.dispose();cap.dispose()
  k.ring(s*.72,s*.035,[x,y+s*.245,z],'#fbdc9c',{rot:[PI/2,0,0],out:false})
 }
},'Grows in little steps on old logs and stumps. Lovely in a hot pan.')
add('ring_dust','Fairy ring dust','mushroom',({k,dot})=>{
 for(const [p,y,c,out] of [[[[0,0],[24,0],[29,5],[29,34],[22,43],[15,46],[15,52]],0,'#cfe6e0',true],[[[0,-.6],[24.4,-.6],[29.7,4.6],[29.7,21],[29,23],[0,24]],0,'#7fdfc6',false],[[[0,0],[13,0],[15,3],[14,10],[0,11]],50,'#c08a5b',true]]){const g=spin(p,28);k.add(g,[0,y,0],c,{out});g.dispose()}
 k.ring(16,2.2,[0,47,0],'#e4574b',{rot:[PI/2,0,0]})
 for(let i=0;i<16;i++){const a=i*2.4,q=8+i%4*5;dot(sin(a)*q,8+i*2,29-q*.3,1.6+i%3*.7,i%3?'#f1fff9':'#b4f3dd')}
 for(const [x,y,s] of [[33,58,8],[-32,48,6],[24,72,4.5]])for(const r of [0,PI/2])k.ball([s*.24,s,s*.24],[x,y,8],'#9aeed3',{rot:[0,0,r],out:false,lo:true})
},'It settles inside the ring of toadstools after dark, and keeps its glow.')
// The heather rocks (world/heatherLayout.js). All three are picked by hand there (world/HeatherPlay.jsx).
const bellCup=[[0,1],[5.8,-.8],[4.7,1.4],[5.6,4],[4.8,6.8],[2.4,8.4],[0,8.8]]
// a bushy sprig: five woody twigs, each crowded with little round bells, tied with a ribbon
const heath=(cols,tie,lucky)=>({k,axis,oval})=>{
 const bell=spin(bellCup,12)
 for(const [x,y,z,n] of [[0,84,0,9],[-23,72,5,8],[23,70,4,8],[-38,50,10,6],[38,49,9,6]]){
  axis([x*.12,8,z*.3],[x,y-6,z],1.7,'#8a6a4a',1)
  for(let j=0;j<n;j++){const t=j/(n-1),s=j%2?1:-1,q=.42+.58*t,r=7.6*(1-.45*t)
   k.within(new Matrix4().makeRotationZ(-s*(.95-.5*t)-x*.012).setPosition(x*(.12+.88*q)+s*r*.85*(1-t*.6),8+(y-8)*q,z+3+j%3*2),()=>k.add(bell,[0,-3,0],cols[j%cols.length],{scale:[r/6.4,r/6,r/6.4]}))}
  k.ball([3.2,4.6,3.2],[x,y+1,z+2],cols[0],{lo:true})
 }
 bell.dispose()
 for(let i=0;i<9;i++){const a=(i-4)*.33;oval(sin(a)*22,20+cos(a)*9,9,2,8,1.6,i%2?'#7fa35a':'#98bb6b',-a,0,false)}
 k.ring(6.5,2.6,[0,15,1],tie,{rot:[PI/2,0,0]});oval(-7,15,9,6,3.6,2.4,tie,.5);oval(7,15,9,6,3.6,2.4,tie,-.5)
 if(lucky)for(const [x,y,s] of [[44,78,8],[-42,82,6]])for(const r of [0,PI/2])k.ball([s*.24,s,s*.24],[x,y,8],'#ffe7a0',{rot:[0,0,r],out:false,lo:true})
}
area('10','Heather rocks','forest')
add('heather','Heather','mushroom',heath(['#dd8fc4','#efb3d8','#c777b0'],'#8f7fd6'),'A springy sprig from the lawn by the stacked stones. It keeps its colour when it dries.')
add('white_heather','Lucky white heather','mushroom',heath(['#fffaf4','#f3e9ee','#ffffff'],'#e8604c',true),'Only one clump flowers white each day, and never in the same place. Finding it is said to bring luck.')
add('cloudberry','Cloudberry','mushroom',({k,axis,oval,dot})=>{
 axis([-4,0,-4],[0,40,0],2.6,'#8c6a45',2)
 for(const [x,y,s] of [[-27,24,1],[28,18,.9]])for(let i=-2;i<=2;i++)k.leaf([x*.25,y-6,-2],30*s*(1-.12*Math.abs(i)),(x<0?-1.35:1.35)+i*.42,.35,i%2?'#7faa52':'#6c9947',{w:.55})
 each(5,(i,a)=>oval(sin(a)*18,40,cos(a)*18,7,3.4,13,'#86b256',0,0))
 let c=0
 for(const [n,q,y] of [[1,0,77],[5,13,70.5],[8,20.5,60],[8,18.5,48.5]])for(let j=0;j<n;j++){const a=j/n*2*PI+y;k.ball([10,9.6,10],[sin(a)*q,y,cos(a)*q],['#fbc05c','#ee9430','#f6a93d'][c++%3],{hi:.35});dot(sin(a)*q*1.02-2.5,y+5,cos(a)*q+8,1.7,'#fff0c4')}
},'A soft amber berry that tastes of honey and sunshine. It grows low between the stones.')
// The sandy coast (world/coastFinds.js BEACH_PICKS). All three are picked by hand there (world/BeachPlay.jsx).
area('10','Sandy coast','coast')
// sea holly: a spiky silver-blue collar round each blue cone
add('sea_holly','Sea holly','flower',({k,axis,oval})=>{
 const head=(x,y,z,s)=>{
  axis([x*.15,0,0],[x,y,z],2.4,'#7f9fa6',2)
  for(let ring=0;ring<2;ring++)for(let i=0;i<9;i++){const a=i*2*PI/9+ring*.35;k.leaf([x+sin(a)*3*s,y-2,z+cos(a)*3*s],(ring?19:26)*s,a,ring?.75:.22,ring?'#cfe3ea':'#a5c6d6',{w:.34})}
  k.ball([9*s,14*s,9*s],[x,y+11*s,z],'#6f86d8')
  for(let r=0;r<4;r++)for(let i=0;i<7;i++){const a=i*2*PI/7+r*.45,q=[8.8,9,7,3.6][r]*s;k.ball([2.3*s,2.6*s,2.3*s],[x+sin(a)*q,y+(3+r*6.3)*s,z+cos(a)*q],r%2?'#9db0f0':'#8497e4',{lo:true,out:false})}
 }
 head(0,62,0,1.12);head(-31,38,6,.82);head(31,43,4,.86)
 for(const [a,l] of [[-1.1,30],[1.2,32],[.3,26],[-.35,24]])k.leaf([0,8,4],l,a,.45,'#9dbdb6',{w:.55})
},'A silver-blue thistle from the dunes. It looks sharp, but it dries beautifully.')
// a sheaf of beach grass tied with a twist, three pale ears over it
add('beach_grass','Beach grass','flower',({k,axis,oval})=>{
 for(let i=0;i<13;i++){const a=(i-6)*.085,l=62+17*Math.abs(sin(i*2.3)),c=['#a9bd6c','#c3cc82','#8fae62','#d3d594'][i%4],z=(i%3-1)*4
  axis([a*20,2,z],[sin(a*.8)*l*.6,l*.6,z],2.4,c,2);axis([sin(a*.8)*l*.6,l*.6,z],[sin(a*1.6)*l+a*8,l*(.98-.12*Math.abs(a)),z+2],2,c,.4)}
 for(const [x,y,t] of [[-17,86,-.2],[3,95,.03],[22,84,.25]]){axis([x*.1,20,3],[x,y-6,4],1.2,'#cfc27c',1);oval(x,y,4,4.2,13,4,'#ead7a0',-t);for(let j=0;j<4;j++)oval(x+(j%2?3:-3),y-6+j*4.5,6,2.4,4.4,2,'#f6e8bd',-t+(j%2?-.4:.4),0,false)}
 k.ring(8,2.6,[0,20,0],'#d98c5f',{rot:[PI/2,0,0]})
},'Long, tough blades that hold the dunes together. Good for weaving.')
// a sand dollar: a flat round test with a five-petal star
add('sand_dollar','Sand dollar','flower',({k,oval})=>{
 k.within(new Matrix4().makeRotationX(-.62).setPosition(0,34,0),()=>{
  k.pill([37,11],[0,0,0],'#fbeedd',{rot:[PI/2,0,0],seg:28});k.pill([27,4],[0,0,5],'#fff8ec',{rot:[PI/2,0,0],seg:26,out:false})
  for(let i=0;i<5;i++){const a=i*2*PI/5;k.ball([4.6,11.5,2],[sin(a)*15,cos(a)*15,6.6],'#e2b79f',{rot:[0,0,-a],out:false});k.ball([2.4,8.4,2],[sin(a)*15,cos(a)*15,7.6],'#fff4e6',{rot:[0,0,-a],out:false});k.ball([1.7,3.6,1.5],[sin(a+PI/5)*27,cos(a+PI/5)*27,6],'#c99c86',{rot:[0,0,-a-PI/5],out:false})}
  k.ball([3,3,2],[0,0,7.2],'#e2b79f',{out:false})
 })
 for(const [x,y,s] of [[40,62,8],[-40,66,6]])for(const r of [0,PI/2])k.ball([s*.24,s,s*.24],[x,y,8],'#ffe7a0',{rot:[0,0,r],out:false,lo:true})
},'One washes up each day, and never in the same place. The star on it is its own.')
const palette={
 forest:['#886141','#819e4b'],meadow:['#a5754c','#a7c45b'],field:['#946441','#c1a952'],
 farm:['#a06839','#e4ad65'],lake:['#427b91','#85cec6'],coast:['#c58e5b','#f4d397'],
 peak:['#666479','#96a0ac'],snow:['#98b4cb','#f1f7ff']
}
function patch(t,entry){
 const {ground}=entry,[base,top]=palette[ground],{disc,oval,leaves,dot,k}=t
 disc(0,-52,0,72,80,base);disc(0,-10,0,74,19,top)
 each(11,(i,a)=>{
  const x=58*sin(a),z=58*cos(a)
  if(ground==='lake'){
   if(i%2)oval(x,1,z,10,1.4,5,cream)
   else if(i%4===0)disc(x,1,z,12,2,leaf)
  }else if(ground==='peak'||ground==='coast'||ground==='snow'){
   oval(x,-1,z,10+i%3,3+i%4,9,i%2?base:top)
   dot(x*.81,1,z*.81,3,i%3?cream:base)
  }else if(ground==='farm'){
   k.box([15,4,11],[x,0,z],i%2?tan:gold,{seg:1,rot:[0,a,0]})
  }else if(i%2===0){
   leaves(x,0,z,4,16+i%5,.61,ground==='field'?gold:leaf,lime)
   if(ground==='meadow')k.daisy([x,12,z],7)
  }else oval(x,-1,z,10,4,7,ground==='forest'?fir:leaf)
 })
}
const span={mushroom:75,flower:99,shell:77,wood:126,crystal:80,rice:114}
// Retain indices through painting, then restore the exact first-use ordering
// of the flat builder for rendering and orbit. Shadow quads are already indexed.
export function bakeField(k,outlineMaterial){
 const g=k.bake(null,{shadow:false,outlineMaterial})
 if(k.keepIndices)for(const m of g.children)if(m.material!==SHADOW)indexPaintedBatch(m.geometry,true)
 return g
}
export function fieldAsset(id,site=false,compact=false){
 // Each side of the eggshell uses a subset of its source points. The original
 // paint bounds must exclude unused points on the opposite side.
 const e=fields[id],k=new Builder({},{lo:true,keepIndices:compact&&id!=='eggshell'}),t=paint(k)
 if(site)patch(t,e)
 else e.draw(t)
 const g=bakeField(k,rim)
 const b=new Box3().setFromObject(g),v=b.getSize(new Vector3())
 if(!Number.isFinite(v.length())||!v.length())throw Error('Invalid find '+id)
 const factor=site?1:span[e.pose]/Math.max(v.x,v.y,v.z)
 if(!site)for(const m of g.children){
  m.geometry.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2)
  m.geometry.scale(factor,factor,factor)
 }
 g.userData.h=v.y*factor*.001
 g.userData.w=span[e.pose]*.001
 g.scale.setScalar(.001)
 return g
}
