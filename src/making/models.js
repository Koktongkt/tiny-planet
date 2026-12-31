// Shared workshop and placed goods. Painted with the field kit, in thousandths of one unit.
import {Builder,mkOutline} from '../props/kit.js'
import {rolledBale} from '../props/items/hay.js'
import {paint,fieldAsset} from '../collections/fieldSet.js'
import {Box3,Matrix4,Vector3} from 'three'
const rim=mkOutline(.00155,'#49362d')
const [milk,rice,tan,wood,dark,toast,red,pink,rose,orange,gold,green,lime,mint,sea,blue,navy,lilac,plum]=
  'fff9e8 ffecc0 e2a95d 975433 542e25 c87a37 cd3946 ffafae e96672 f48a33 f8c341 357253 99c944 7bd7b8 47a7a8 6094da 344f72 b098e9 794784'.split(' ').map(x=>'#'+x)
const bark='#f3ebdc',streak='#6b5548' // birch
const heaths=['#dd8fc4','#efb3d8','#b48ad4','#c777b0']
const {cos,sin,PI}=Math
const each=(n,f)=>{for(let j=0;j<n;j++)f(j,j*PI*2/n)}
const sides=fn=>[-1,1].forEach(fn)
export function product(id){
 if(id==='birch_board')return product('board')
 if(id==='packet')return fieldAsset('seedpack')
 if(id==='fish')return fieldAsset('minnow')
 const k=new Builder({},{lo:true})
 const {oval:o,dot:d,disc,box:b,axis:a,lathe,ring,rosette:flower,gem}=paint(k)
 const is=keys=>keys.split(' ').includes(id)
 const band=(y,r,c,t=2)=>ring(0,y,0,r,t,c)
 const wheel=(x,y,z,r,t,c)=>ring(x,y,z,r,t,c,true)
 const bar=(x,y,u,v,r,c,z=0)=>a([x,y,z],[u,v,z],r,c)
 function sprig(x,y,z,l=10){
   o(x-l*.5,y+l*.3,z,l*.37,l*.8,2,green,.95)
   o(x+l*.4,y+l*.6,z,l*.38,l*.85,2,lime,-.7)
 }
 function fruit(x,y,z,c,r=10){
   o(x,y,z,r,r*.95,r,c)
   d(x-r*.35,y+r*.44,z+r*.8,r*.19,milk)
   sprig(x,y+r*.85,z,r*.66)
 }
 function apple(x,y,z,s,c){
   k.within(new Matrix4().makeScale(s,s,s).setPosition(x,y,z),()=>{lathe([[0,3],[8,0],[17,3],[23,9],[28,18],[31,27],[32,35],[31,43],[28,49],[23,54],[14,57],[6,54],[0,48]],c);o(-15,42,25,4.4,8.5,2.4,milk,-.45,-.35,false);a([0,48,0],[5,68,0],3.4,wood);k.leaf([2,56,0],32,1.25,.42,green,{w:.6})})
 }
 // a lilac bonnet's cap (radius r, base at y = 0), and one on its stem
 function hood(r,c){
   lathe([[r*.92,-.5],[r*1.03,r*.05],[r*.97,r*.22],[r*.8,r*.64],[r*.58,r*1.09],[r*.32,r*1.44],[r*.1,r*1.6],[0,r*1.61]],c);ring(0,r*.07,0,r,r*.06,'#efe2fb')
   for(const [t,u,q] of [[.25,.3,.13],[-.7,.42,.12],[1.15,.36,.11],[-.1,.75,.1],[.75,.8,.08],[2.4,.4,.12],[-2.1,.6,.11]])o(r*(1.02-.42*u)*sin(t),r*u,r*(1.02-.42*u)*cos(t),r*q,r*q*1.1,r*.05,'#f6edff',0,-.4,false)
 }
 function bonnet(x,y,z,s,lean,c,lit){
   k.within(new Matrix4().makeRotationZ(lean).multiply(new Matrix4().makeScale(s,s,s)).setPosition(x,y,z),()=>{lathe([[7,0],[7,4],[4.4,18],[4.4,34]],lit?'#ffe3a0':milk);k.within(new Matrix4().makeTranslation(0,29,0),()=>{disc(0,1.5,0,20,2,'#ffdf95');hood(23,c);if(lit){o(0,-1,0,15,9,15,'#ffe9a6',0,0,false);ring(0,1.6,0,23,2.6,'#ffd36b')}})})
 }
 // a sprig of heather, l tall, leaning to one side
 function heath(x,y,z,l,lean,c){
   const u=t=>x+l*t*sin(lean),v=t=>y+l*t*cos(lean);bar(x,y,u(1),v(1),l*.03+.4,'#8a6a4a',z)
   for(let i=0;i<9;i++){const t=.34+i*.082,q=(i%2?1:-1)*l*.085*(1.25-t),r=l*.085*(1.35-t*.7);o(u(t)+q*cos(lean),v(t)-q*sin(lean),z+1+i%3,r,r*1.1,r,c[i%c.length])}
   o(u(.18)-l*.09,v(.2),z+2,l*.035,l*.11,1.6,lime,.6,0,false);o(u(.18)+l*.09,v(.24),z+2,l*.035,l*.11,1.6,green,-.6,0,false)
 }
 // a cloudberry of fat round beads, radius r
 function cloud(x,y,z,r){
   for(const [n,q,h] of [[7,.7,0],[5,.5,.55],[1,0,.85]])each(n,(i,t)=>d(x+r*q*sin(t+h),y+r*h,z+r*q*cos(t+h),r*.46,['#f6a93d','#fbc05c','#ee9430'][(i+n)%3]))
   each(5,(_,t)=>o(x+r*.75*sin(t),y-r*.45,z+r*.75*cos(t),r*.32,r*.14,r*.5,lime,0,0,false))
 }
 // ---- the sandy coast ----
 // an open clam, tilted; a pinecone, a sand dollar with its star, and a sea holly head
 function clam(x,y,z,s,t){k.within(new Matrix4().makeRotationZ(t).multiply(new Matrix4().makeScale(s,s,s)).setPosition(x,y,z),()=>{for(let i=-2;i<=2;i++)o(i*4,10-i*i*.7,-3,3.3,11-i*i*.6,3,i%2?'#d9b39a':'#f0d5c2',-i*.2);o(0,8,0,8,7,2.4,'#fff6ea',0,0,false);o(0,5,2,5.6,4,3,'#f4a878')})}
 function cone(x,y,z,s,t){k.within(new Matrix4().makeRotationZ(t).multiply(new Matrix4().makeScale(s,s,s)).setPosition(x,y,z),()=>{o(0,17,0,10,17,10,'#7d5236');for(let j=0;j<5;j++)each(7,(i,u)=>o([10,12.4,11.6,8.6,4.6][j]*sin(u+j*.45),6+j*6.4,[10,12.4,11.6,8.6,4.6][j]*cos(u+j*.45),4,2.6,4,j%2?'#a8744a':'#b98656',0,-.5))})}
 function dollar(x,y,z,s){k.within(new Matrix4().makeScale(s,s,s).setPosition(x,y,z),()=>{k.pill([20,7],[0,0,0],'#fbeedd',{rot:[PI/2,0,0],seg:24});each(5,(_,t)=>{o(8.4*sin(t),8.4*cos(t),4,2.8,6.6,1.6,'#e2b79f',-t,0,false);o(8.4*sin(t),8.4*cos(t),4.8,1.4,4.8,1.4,'#fff4e6',-t,0,false)});d(0,0,4.4,1.9,'#e2b79f')})}
 function thistle(x,y,z,s){each(9,(i,t)=>o(x+9*s*sin(t),y+9*s*cos(t),z+i%2,2.7*s,8*s,1.4*s,i%2?'#cfe3ea':'#a5c6d6',-t));o(x,y,z+4*s,6.4*s,6.4*s,8*s,'#6f86d8');for(let r=0;r<2;r++)each(r?4:7,(_,t)=>d(x+(r?2.6:5)*s*sin(t),y+(r?2.6:5)*s*cos(t),z+(r?11.4:8)*s,1.7*s,r?'#b3c2f6':'#8fa2ee'))}
 function bowl(c,food,deep=true){
   lathe([[0,0],[18,0],[19,5],[26,8],[35,16],[39,27],[40,32],[36,32],[33,23],[0,17]],c)
   band(5,18,gold);band(31,39,rice,2.3);band(24,37.5,deep?gold:sea,1.2)
   o(0,30,0,36,deep?3:9,36,food)
   each(8,(_,t)=>o(33*sin(t),16,33*cos(t),3,4,3,rice,0,0,false))
 }
 function plate(c=sea){
   lathe([[0,0],[26,0],[43,6],[44,11],[41,12],[31,7],[0,6]],c)
   band(11,43,rice);disc(0,7,0,34,3,milk)
 }
 function fillet(x,y,z,c,whole=true){
   o(x,y,z,27,11,10,c)
   if(whole){
     for(const t of [-1,1])o(x-27,y+t*5,z,5,10,3,toast,t*.47)
     d(x+18,y+3,z+7,3,dark);d(x+19,y+4,z+9,1,milk)
   }
   for(let i=-1;i<=1;i++)o(x+i*9-2,y+5,z+7,1.8,6,1.5,rice,-.56)
 }
 function shroom(x,y,z,c=toast){
   o(x,y,z,5,7,5,rice);o(x,y+6,z,10,6,9,c);d(x-3,y+9,z+6,2,milk)
 }
 function jar(c,top,label){
   lathe([[0,0],[22,0],[27,5],[27,35],[20,42],[20,50],[0,50]],c)
   band(6,26,top,1.5);band(42,21,rice);disc(0,51,0,25,9,top)
   each(12,(_,t)=>o(23*sin(t),46,23*cos(t),4,4,4,top))
   o(1,22,26,14,13,2,milk);flower(1,22,27,5,8,label,label,gold)
   o(-17,29,21,2,6,1,milk,-.12)
 }
 function cup(c,drink,ice=false){
   const h=ice?57:39
   lathe([[0,0],[18,0],[20,6],[26,h-8],[26,h],[23,h],[22,h-6],[0,h-6]],c)
   band(h,25,rice);band(6,19,gold);disc(0,h-2,0,23,2,drink)
   if(!ice)wheel(25,21,0,12,3,c)
   else {
     bar(5,h-3,16,h+22,2.6,rose,-5)
     for(const x of [-10,4])b(x,h+1,5,10,6,11,milk,.15)
     disc(-17,h+2,7,11,3,gold,PI/2);wheel(-17,h+2,9,10,1.5,rice)
   }
   if(id==='pine')sprig(0,17,24,14)
   else if(is('berrycup skyjuice redcup'))fruit(0,25,26,id==='skyjuice'?plum:red,8)
   else if(is('matcha springcup'))sprig(0,14,25,13)
   else if(id==='applecup')apple(0,8,27,.4,'#ffd766')
   else if(id==='yuzucup'){disc(0,19,24,10,3,orange,PI/2);wheel(0,19,26,9,1.5,milk)}
   else if(id==='catkintea'){sprig(-9,h+1,14,9);for(const [x,l] of [[2,15],[11,12]]){bar(x,h+2,x+1,h-5,1.2,green,25);o(x+1,h-6-l*.6,27,4.6,l*.72,4.6,'#e2cf6a');for(let i=0;i<3;i++)wheel(x+1,h-3-l*.6-i*5+3,27.5,3.6,1,'#b9a24a')}}
   else if(id==='heather_tea'){heath(2,h-7,24,31,.32,heaths);heath(-1,h-8,25,25,-.38,heaths);flower(1,19,24,5,9,'#efb3d8','#c777b0',gold)}
   else if(id==='gingercup')b(0,19,24,16,9,4,tan,.45)
   else flower(1,h*.49,24,5,9,ice?milk:gold,ice?rice:gold,ice?gold:orange)
   if(!ice)sprig(-13,h,6,9)
 }
 function lamp(c,frame){
   disc(0,3,0,24,7,frame);disc(0,10,0,20,6,gold)
   o(0,32,0,22,24,22,c);disc(0,56,0,23,7,frame)
   disc(0,62,0,13,6,gold);wheel(0,69,0,10,3,frame)
   for(let i=0;i<3;i++)band(23+i*9,21,frame,1.2)
   sides(t=>bar(t*18,10,t*18,55,2,frame,10))
 }
 function roll(c,trim){
   b(0,10,0,68,17,38,c);b(0,26,-2,66,15,38,c)
   b(0,35,0,18,3,39,trim);b(0,18,20,18,34,3,trim)
   for(const y of [9,25])b(0,y,20,63,2,2,rice)
   flower(0,20,22,6,8,milk,rice)
 }
 function pot(c){
   a([0,0,0],[0,29,0],19,c,28,20);band(28,27,rice,4);disc(0,30,0,24,3,wood);band(10,22,gold)
 }
 function stem(x,y,z,c,r=11){bar(x*.5,25,x,y,2,green,z);sprig(x*.66,y-15,z,9);flower(x,y,z,r>10?7:5,r,c,c)}
 function panel(c){
   b(0,35,0,68,68,8,wood);b(0,35,5,58,58,4,c)
   sides(t=>{b(t*32,35,6,6,68,6,tan);b(0,35+t*31,7,67,6,6,tan)})
 }
 function parcel(c,trim){
   b(0,24,0,67,47,25,c);b(0,36,11,68,23,9,trim)
   sides(t=>{b(t*18,28,16,7,32,3,wood);b(t*18,20,19,10,8,3,gold)})
   wheel(0,46,0,13,3,wood)
 }
 function meal(){
   if(id==='ball'){
     plate(navy);o(0,26,0,26,19,18,milk);o(0,42,0,17,14,14,milk)
     sides(t=>o(t*12,33,0,12,22,16,milk,t*.6))
     b(0,21,17,19,26,5,'#25443d');o(0,49,11,8,6,4,red);sprig(22,12,19)
   }else if(is('jam skyjam')){
     jar(id==='jam'?red:plum,id==='jam'?rose:lilac,green)
   }else if(is('grill ayuplate charplate smoked')){
     plate(id==='grill'?navy:green)
     fillet(3,20,0,({grill:orange,ayuplate:tan,charplate:rose,smoked:wood})[id])
     sprig(-16,11,15,12);disc(14,12,17,9,4,gold)
     if(id==='charplate')sprig(5,28,0)
     if(id==='ayuplate')bar(-41,18,41,18,1.6,tan)
     if(id==='smoked')for(let j=-1;j<=1;j++)bar(j*10-4,16,j*10+3,27,2,wood,9)
   }else if(is('cookie bread loaf bun mochi fritter dumpling')){
     plate(id==='mochi'?green:sea)
     if(is('bread loaf')){
       b(0,24,0,56,29,38,toast);o(0,34,0,30,15,22,id==='loaf'?gold:tan)
       for(const x of [-16,0,16])o(x,42,8,3,9,9,rice,-.48)
       if(id==='bread')b(2,49,2,16,4,14,gold)
       else {bar(-22,14,20,33,1.3,wood,21);for(let j=-2;j<=2;j++)o(j*7,28+j*3,21,2.5,5,2,rice,-.2)}
     }else if(id==='cookie'){
       for(const [x,y,z,t] of [[-11,18,0,0],[6,24,1,-.3],[4,33,9,.1]]){
         k.pill([21,8],[x,y,z],tan,{rot:[.73,0,t],seg:16})
         each(6,(_,q)=>d(x+14*sin(q),y+4+10*cos(q),z+4-9*cos(q),2.4,wood))
         o(x,y+4,z+4,5,6,5,toast);o(x,y+8,z+1,6,3,5,dark)
       }
     }else{
       for(const [x,z] of [[0,-12],[-15,10],[15,10]]){
         const c=({bun:tan,mochi:pink,dumpling:milk,fritter:orange})[id]
         o(x,21,z,16,14,15,c)
         if(id==='mochi')sprig(x,26,z+10)
         if(id==='bun')d(x,34,z,5,plum)
         if(id==='dumpling')each(6,(_,t)=>o(x+4*sin(t),33,z+4*cos(t),3,5,3,rice))
         if(id==='fritter')each(7,(_,t)=>d(x+10*sin(t),30,z+9*cos(t),3,gold))
       }
     }
   }else if(is('tart toast cake')){
     plate(rose)
     if(id==='toast'){b(0,14,0,56,13,42,toast);b(0,21,0,49,5,37,rice);o(0,25,0,21,3,14,red)}
     else {
       disc(0,18,0,32,20,tan);disc(0,26,0,33,8,milk)
       if(id==='cake'){disc(0,33,0,32,9,pink);disc(0,40,0,33,7,milk)}
     }
     each(id==='toast'?3:6,(_,t)=>fruit(18*sin(t),id==='cake'?48:id==='tart'?34:29,14*cos(t),id==='tart'?orange:red,7))
   }else if(id==='hp'){plate(wood);fruit(-10,23,3,orange,18);fruit(15,25,-7,red,15);o(-12,32,13,16,5,8,gold);d(-9,26,19,5,gold)}
   else{
     const soup=is('soup veg hotpot carp porridge noodles harbourbowl')
     const c=({soup:sea,veg:green,carp:rose,hotpot:dark,noodles:red,porridge:navy,pearice:green,chestbowl:wood,goldbowl:orange,ricepot:wood,mack:blue,bream:red,stir:mint,harbourbowl:sea})[id]
     bowl(c,soup?(id==='porridge'?rice:id==='hotpot'?red:orange):milk,soup)
     if(is('mack bream carp hotpot porridge'))fillet(0,42,0,id==='mack'?navy:id==='bream'?rose:id==='hotpot'?dark:tan,id!=='porridge')
     if(id==='bream')flower(15,46,16,5,8,rose,pink)
     if(id==='carp')for(let i=-1;i<=1;i++)b(i*9,37,19,7,4,7,gold)
     if(id==='hotpot')sides(t=>wheel(t*39,23,0,8,3,dark))
     if(id==='noodles'){for(let j=0;j<4;j++)ring(0,34+j*2,0,24-j*3,2,rice);sides(t=>bar(0,35,28+t*4,72,2,wood))}
     if(id==='harbourbowl'){for(let j=0;j<3;j++)ring(0,34+j*2,0,24-j*4,2,rice);fillet(-6,41,2,rose);o(14,38,-10,11,4,11,milk);o(14,41,-10,5,3,5,gold);b(16,41,14,15,22,2,'#25443d',-.2)}
     if(is('soup ricepot noodles')){shroom(-11,40,-2,id==='soup'?red:toast);shroom(9,38,8,orange)}
     if(is('pearice goldbowl chestbowl veg stir'))each(7,(j,t)=>{
       const x=20*sin(t),z=18*cos(t)
       if(id==='stir')ring(x,38,z,7,3,tan)
       else if(id==='veg')b(x,36,z,9,8,10,j%2?orange:rice,.2)
       else d(x,41,z,id==='chestbowl'?8:6,id==='pearice'?lime:id==='chestbowl'?wood:gold)
     })
     sprig(-18,36,13);sprig(18,38,-7,8)
   }
 }
 const cups={cup:[mint,green],pine:[green,toast],springcup:[rice,lime],iced:[orange,tan],yuzucup:[gold,orange],berrycup:[plum,red],apricup:[orange,gold],gingercup:[toast,tan],skyjuice:[blue,lilac],matcha:[navy,green],catkintea:[milk,'#e9c766'],applecup:[red,'#f2b545'],heather_tea:[milk,'#d98fb4'],wildcup:[pink,gold],redcup:[rose,red]}
 if(cups[id])cup(...cups[id],is('iced berrycup apricup skyjuice redcup applecup'))
 else if(is('ball soup jam grill cookie hp skyjam veg bread toast bun tart loaf cake mochi ricepot pearice goldbowl chestbowl noodles dumpling stir fritter carp hotpot ayuplate charplate porridge mack bream smoked harbourbowl'))meal()
 else if(is('flour riceflour pouch')){
   const c=id==='flour'?tan:id==='pouch'?green:rice
   o(0,23,0,28,24,22,c);a([0,42,0],[0,60,0],11,c,20);band(43,13,wood,3)
   if(id==='pouch')flower(0,22,22,6,10,pink,milk)
   else {bar(0,10,0,30,1,wood,23);for(let i=0;i<3;i++)sides(t=>o(5*t,17+i*6,23,3,5,2,id==='flour'?rice:green,-t*.8))}
 }else if(id==='birch_paper'){
   for(let i=0;i<4;i++)k.box([66,3,48],[i%2*3-1,2+i*4,i%3*2-2],i%2?'#e9dcc4':bark,{r:1,rot:[0,(i-1.5)*.09,0]})
   each(7,(i,t)=>b(22*sin(t*2+1),16.6,16*cos(t),8+i%3*3,1,1.6,streak))
   a([-29,25,4],[29,25,4],8.5,bark,8.5,14)
   sides(t=>{a([t*29,25,4],[t*30.2,25,4],7,'#d9b98c',7,14);a([t*30,25,4],[t*30.8,25,4],3.6,'#a9835c',3.6,10)})
   for(const x of [-19,-11,13,20])k.ball([4,1,2.4],[x,31.5,10],streak,{rot:[.8,0,0],lo:true,out:false})
   k.ring(9,2,[0,25,4],red,{rot:[0,PI/2,0],out:false});o(-5,36,5,7,4,3,red,.5);o(6,36,5,7,4,3,red,-.5);d(0,35,6,3,rose)
 }else if(id==='paper_lantern'){
   disc(0,4,0,17,7,wood);o(0,35,0,29,27,29,'#ffe6ae');o(0,33,12,17,17,18,'#fff3cf',0,0,false)
   for(let i=0;i<3;i++){const y=20+i*15;band(y,29.4*Math.sqrt(1-((y-35)/27)**2),tan,1.3)}
   disc(0,63,0,14,7,wood);wheel(0,74,0,9,2.4,wood)
   bar(0,24,0,45,1.3,green,30);sides(t=>{o(t*6,33,30,4,7,2,green,-t*.8);o(t*5,41,29.5,3.4,6,2,lime,-t*.7)});o(0,48,28,3.4,6,2,lime)
   for(const [t,y] of [[-.9,44],[1,27],[1.1,46],[-1.05,26]])k.ball([5,1,1.4],[28.4*sin(t)*(y>40?.95:.96),y,28.4*cos(t)*(y>40?.95:.96)],streak,{rot:[0,t,0],lo:true,out:false})
 }else if(id==='birch_syrup'){
   lathe([[0,0],[20,0],[24,5],[24,38],[19,47],[9,55],[8,66],[0,66]],'#c9772e')
   o(-15,28,17,2.4,13,1.4,'#ffd9a0',-.1);disc(0,69,0,9.5,8,tan);band(58,9.6,rice,2.4)
   a([0,12,0],[0,33,0],24.6,bark,24.6,24)
   for(const [t,y] of [[-.7,18],[-.95,28],[.85,17],[.7,30]])k.ball([4.6,1,1.2],[24.6*sin(t),y,24.6*cos(t)],streak,{rot:[0,t,0],lo:true,out:false})
   bar(0,15,0,27,1.2,green,25.4);sides(t=>o(t*4.4,21,25.6,3.2,5.6,1.6,t>0?lime:green,-t*.8));o(0,29,25.4,3,5.4,1.6,lime)
 }else if(id==='pancakes'){
   plate(sea)
   for(const [x,y,z,r] of [[1,13,0,30],[-2,22,1,29],[1,31,-1,28]]){disc(x,y,z,r,8.6,tan);disc(x,y+3.6,z,r-2.4,2.6,toast)}
   disc(0,36.4,0,21,2.6,'#d98a35');for(const [t,l] of [[.15,17],[.95,11],[-.75,13],[2.6,12],[-2.3,16]])o(26.5*sin(t),35-l*.55,26.5*cos(t),4.6,l*.7,4.2,'#d98a35',0,0,false)
   b(-5,41,3,14,7,12,'#ffe58a',.08);d(-9,44,8,1.6,milk);fruit(12,43,6,red,6.4);fruit(8,42,-10,plum,5.6);sprig(17,38,-4,7)
 }else if(id==='log_stool'){
   a([0,0,0],[0,42,0],29,bark,27,22);disc(0,43,0,27,4,'#e8bd80');band(43,24,'#c99a66',1.2)
   for(const [t,y,w] of [[-.35,12,9],[.5,20,7],[-.8,27,8],[.15,33,6],[1.05,9,7],[1.2,31,8],[-1.3,14,7]])k.ball([w,1.5,1.6],[28.2*sin(t),y,28.2*cos(t)],streak,{rot:[0,t,0],lo:true,out:false})
   sides(t=>o(t*21,3,16,10,6,9,'#d9cbb6'));o(0,48,0,25,9,25,green);each(8,(i,t)=>o(17*sin(t),51,17*cos(t),9,6,9,i%2?lime:'#5b8f4a',0,0,false));o(0,55,0,11,5,11,lime,0,0,false)
   flower(13,57,15,6,6,milk,rice)
 }else if(id==='baked_apple'){
   plate(mint);disc(0,12,0,27,6,'#e0a04a');apple(0,13,0,1.02,'#cf5a35');disc(0,66,0,25,6,'#ffc95c')
   for(const [t,l] of [[.1,24],[1.1,14],[-.8,18],[2.4,18],[-2.2,14]]){const q=31.5;o(q*.9*sin(t),66-l*.4,q*.9*cos(t),4.6,l*.5,4.6,'#ffc95c',-sin(t)*.35);d(q*1.04*sin(t),62-l*.8,q*1.04*cos(t),4.4,'#ffc95c')}
   bar(4,60,13,86,3,toast,-3);bar(-2,60,-3,82,2.6,wood,-6);sprig(-10,66,10,8);o(-17,38,24,3,7,2,rose,-.4,0,false)
 }else if(id==='apple_pie'){
   plate(sea);lathe([[0,8],[27,8],[36,24],[33,26],[0,26]],tan);disc(0,25,0,31,5,'#dd7a3a')
   for(let j=-2;j<=2;j++){const l=2*Math.sqrt(31**2-(j*12)**2);b(j*12,30,0,7,3.4,l,toast);b(0,31.6,j*12,l,3.4,7,'#e9b566')}
   each(16,(_,t)=>o(33.5*sin(t),27,33.5*cos(t),6.6,5,6.6,'#e9b566'))
   apple(2,31,2,.4,red);sprig(14,33,13,6)
 }else if(id==='apple_jam'){
   jar('#e58b3a',red,milk);apple(1,11,29,.38,red)
 }else if(id==='gold_tart'){
   plate(navy);lathe([[0,8],[28,8],[36,22],[33,24],[0,24]],tan);disc(0,23,0,31,4,milk)
   for(const [n,r,y] of [[11,24,28],[7,13,31]])each(n,(i,t)=>{o(r*sin(t),y,r*cos(t),9.5,3.4,6,i%2?'#ffd766':'#f6bd3a',0,.5*cos(t));o(r*1.22*sin(t),y-.5,r*1.22*cos(t),4.6,2.8,4.6,'#ffe9a8',0,0,false)})
   each(14,(_,t)=>o(33.5*sin(t),24,33.5*cos(t),6.4,4.6,6.4,toast));apple(0,31,0,.44,'#f6bd3a')
 }else if(id==='hay_seat'){
   k.within(new Matrix4().makeScale(168,168,168).setPosition(0,28,0),()=>rolledBale(k,0)) // the planet's one hay bale
   for(let i=0;i<9;i++)bar(-34+i*8.2,1.4,-40+i*9.4,3+i%2*2,1.1,i%2?'#ffea9d':'#daa047',i%3*12-8)
   k.box([39,11,44],[0,54,0],red,{r:5});for(const x of [-9,9])b(x,59.4,0,4,.8,42,milk);for(const z of [-12,0,12])b(0,59.6,z,37,.8,4,rose)
   flower(23,44,25,6,7,milk,rice)
 }else if(id==='shelf_grill'){
   plate(navy);for(const [x,y,z,r,c] of [[-13,12,6,21,'#d98a3f'],[15,14,-3,20,'#e39a4a'],[0,22,-12,18,'#eeb060']]){
     o(x,y,z,r,r*.38,r*.8,c);o(x,y-3,z,r*.96,r*.2,r*.77,'#fbe6bd',0,0,false)
     for(let i=-1;i<=1;i++)b(x+i*r*.42,y+r*.35-Math.abs(i)*1.5,z,2.4,1.6,r*1.1,'#8f4f28',-i*.3)
   }
   sprig(-3,30,-2,10);sprig(24,15,17,7);for(const [x,z] of [[-22,22],[5,25],[26,8]])d(x,9.5,z,1.8,lime)
 }else if(id==='mushroom_pie'){
   plate(green);lathe([[0,8],[27,8],[36,24],[33,26],[0,26]],tan);disc(0,25,0,31,5,'#f3dcb0')
   each(16,(_,t)=>o(33.5*sin(t),27,33.5*cos(t),6.6,5,6.6,'#e9b566'))
   for(let j=-1;j<=1;j++){const l=2*Math.sqrt(31**2-(j*17)**2);b(j*17,29.5,0,6,3,l,toast);b(0,31,j*17,l,3,6,'#e9b566')}
   for(const [x,z,r,c] of [[-9,8,12,'#e99a4c'],[10,10,10,'#f0ad5c'],[3,-10,13,'#e0913f'],[-14,-9,8,'#f6bf72']]){o(x,37,z,r,r*.5,r*.85,c,0,.3);o(x,34.6,z,r*.97,r*.24,r*.84,milk,0,.3,false)}
   shroom(18,33,-9,red);sprig(-1,35,1,8)
 }else if(id==='toad_stool'){
   disc(0,3,0,25,6,wood);band(6,24,tan,1.4)
   lathe([[17,6],[18,9],[14,18],[12,27],[13,36]],milk);band(27,13.4,rice,2)
   lathe([[8,38],[33,33]],'#d9c3e6');lathe([[33,33],[36,36],[36.5,40],[33,47],[25,52.5],[13,55.5],[0,56]],lilac);band(35.4,36,'#efe2fb',1.6)
   for(const [t,r,y,q] of [[.2,27,51,5],[1.2,31,48,4],[-.75,30,48.6,4.6],[2.3,27,51,5],[-2,29,49.4,4.2],[3.3,24,52.6,4],[.7,14,55.2,3.6],[-1.5,13,55.4,4],[2.9,8,56,3.2]])o(r*sin(t),y,r*cos(t),q,1.6,q,milk,-r/50*sin(t),r/50*cos(t),false)
   sprig(-20,7,17,8);d(-23,8,20,2,gold)
 }else if(id==='toad_lamp'){
   pot('#c9835a');disc(0,31,0,22,3,green);each(7,(i,t)=>o(17*sin(t),33,17*cos(t),7,4,7,i%2?lime:green,0,0,false))
   bonnet(-3,30,0,1,.06,'#b99bea',true);bonnet(17,30,7,.5,-.25,'#cdb2ef',true)
   for(const [x,y,z,r] of [[-25,60,12,2.4],[24,72,6,2],[-19,82,6,1.7],[6,96,4,2],[29,54,8,1.6]])d(x,y,z,r,'#b4f3dd')
 }else if(id==='toad_garland'){
   sides(t=>{disc(t*37,2,0,9,4,wood);a([t*37,0,0],[t*37,70,0],2.6,tan,2.2);d(t*37,72,0,4,gold)})
   const hang=x=>67-19*(1-(x/37)**2);for(let i=0;i<12;i++){const x=-37+i*74/12,q=x+74/12;bar(x,hang(x),q,hang(q),1.1,'#e2cf9a')}
   for(let i=0;i<5;i++){const x=-25+i*12.5,y=hang(x),r=i%2?7.5:9.5;bar(x,y,x,y-6,.8,'#e2cf9a');k.within(new Matrix4().makeTranslation(x,y-6-r*1.7,0),()=>hood(r,i%2?'#c3a2e6':lilac));a([x,y-7-r*2.2,0],[x,y-5-r*1.6,0],r*.2,milk)}
   for(const x of [-31,-18.7,-6.2,6.2,18.7,31]){o(x,hang(x)-4,1,2.6,5,1.4,x%2?green:lime,.35)}
 }else if(id==='fairy_jar'){
   lathe([[0,0],[24,0],[29,5],[29,40],[22,50],[16,53],[16,60]],'#cfe6e0');lathe([[0,-.6],[24.4,-.6],[29.7,4.6],[29.7,13],[28,16],[0,18]],'#7fdfc6')
   disc(0,63,0,15,9,'#c08a5b');ring(0,55,0,17,2.2,lilac);bar(-16,55,-20,72,1.6,tan);bar(-20,72,0,83,1.6,tan);bar(0,83,20,72,1.6,tan);bar(20,72,16,55,1.6,tan)
   for(let i=0;i<15;i++){const t=(i*.77%1-.5)*2.1,y=17+i*2.1;d(29.4*sin(t),Math.min(y,42),29.4*cos(t),1.5+i%3*.8,i%3?'#f1fff9':'#b4f3dd')}
   sprig(11,53,14,7);for(const [x,y,q] of [[34,62,7],[-33,50,5.5]])for(const r of [0,PI/2])o(x,y,8,q*.24,q,q*.24,'#9aeed3',r,0,false)
 }else if(id==='cloud_jam'){
   jar('#f2a03a',lime,milk);cloud(1,21,29,11);sprig(1,33,28,6)
 }else if(id==='heather_broom'){
   a([0,44,0],[0,92,0],3,tan);d(0,93,0,4,wood);wheel(0,99,0,4.6,1.4,red)
   a([0,40,0],[0,50,0],9.5,'#8a6a4a',5);for(const y of [42,47])ring(0,y,0,10.4-(y-42)*.45,2.2,red)
   for(let i=0;i<13;i++)a([(i-6)*1.1,41,i%3*2-2],[(i-6)*3.3,17,i%3*5-5],2.3,i%2?'#a5794e':'#8a6a4a',1.8)
   for(const [n,z,l] of [[7,-6,36],[6,1,38],[7,8,36]])for(let i=0;i<n;i++){const u=(i-(n-1)/2)/(n/2);heath(u*7,42,z,l-Math.abs(u)*5,PI-u*.62,heaths)}
   o(-8,37,14,7.5,4.4,3,red,.5,0,false);o(8,37,14,7.5,4.4,3,red,-.5,0,false);d(0,37,16,3.2,rose)
 }else if(id==='cloud_shortcake'){
   plate(sea);disc(0,17,0,31,15,'#efb968');o(0,26,0,33,6,33,milk);each(9,(_,t)=>o(30*sin(t),24,30*cos(t),8,6,8,milk,0,0,false))
   each(8,(_,t)=>d(31*sin(t+.4),24,31*cos(t+.4),4.2,'#f6a93d'));disc(0,36,0,28,14,'#f4c67a');o(0,43,0,25,5,25,milk);each(7,(_,t)=>o(20*sin(t),43,20*cos(t),8,5,8,milk,0,0,false))
   cloud(-9,51,6,9);cloud(10,51,3,9);cloud(0,51,-10,9);sprig(1,57,12,7)
 }else if(id==='heather_blanket'){
   for(const [y,w,c] of [[9,66,'#b48ad4'],[24,64,'#c9a4e0'],[38,61,'#b48ad4']]){k.box([w,15,44],[0,y,0],c,{r:6.5});for(const x of [-19,0,19])k.box([4.4,15.4,44.4],[x,y,0],milk,{r:6.6,out:false});k.box([w+.6,3,44.6],[0,y,0],'#8c65ad',{r:1,out:false})}
   for(let i=0;i<11;i++)o(-28+i*5.6,3,23,1.7,5.4,1.7,milk,(i%3-1)*.15)
   heath(-13,47,12,26,1.2,heaths);heath(-10,48,18,22,1.45,heaths);b(-9,48,14,5,4,12,red,.2)
 }else if(id==='clam_chowder'){
   bowl('#5f9fc4','#fff1cf',true);each(5,(i,t)=>b(21*sin(t+.5),35,17*cos(t+.5),8,6,8,i%2?'#ffd98a':'#f6b56a',t))
   for(const [x,z,s,t] of [[-13,4,1,.25],[13,9,.92,-.3],[1,-12,.95,0]])clam(x,37,z,s,t)
   sprig(-1,35,19,8);for(const [x,z] of [[-25,8],[24,-6],[8,22],[-8,-22]])o(x,34,z,3,1.6,3,lime,0,0,false)
   k.within(new Matrix4().makeRotationZ(-.34).setPosition(31,38,-8),()=>{b(0,9,0,24,24,5,'#efb968');for(const [x,y] of [[-6,3],[6,3],[0,9],[-6,15],[6,15]])d(x,y,3,1.5,tan)})
 }else if(id==='pine_nuts'){
   a([0,0,0],[0,50,0],5,'#fff1d2',27);for(let i=0;i<4;i++)band(13+i*10.5,9.5+i*4.7,i%2?sea:'#8fd0cb',2.6);ring(0,50,0,26,2.4,milk)
   for(const [n,r,y] of [[9,19,51],[6,11,57],[1,0,62]])each(n,(i,t)=>o(r*sin(t),y+i%2*2,r*cos(t),5.4,8.4,5.4,['#f3cf8c','#e8b86a','#f8dca4'][(i+n)%3],sin(t*2)*.9,cos(t)*.6))
   for(const [x,y,z] of [[-12,61,10],[6,66,8],[14,58,14],[-3,60,17],[-18,55,14]])b(x,y,z,2.6,2.6,2.6,'#ffffff',.5)
   cone(34,0,10,.86,-.25)
 }else if(id==='beach_mat'){
   const c=['#c9cf86','#e6d9a0','#b4bd6c'];for(let i=0;i<9;i++)b(-32+i*8,3,16,8.4,5,58,i%4===2?sea:c[i%3])
   for(let j=0;j<6;j++)k.box([70,1.2,1.6],[0,6.2,-6+j*10],'#aeb166',{seg:1,out:false});for(let i=0;i<13;i++)o(-33+i*5.5,2,48,1.6,1.6,6,'#efe2b0',0,0,false)
   for(let i=0;i<9;i++)a([-36+i*8,17,-14],[-27.6+i*8,17,-14],17,i%4===2?sea:c[i%3],17);sides(t=>{for(const r of [12,7,2.5])k.ring(r,1.3,[t*36.6,17,-14],'#a39a55',{rot:[0,PI/2,0],out:false})})
   sides(t=>a([t*19,17,-14],[t*19+3.4,17,-14],18.4,red,18.4));flower(1,24,3,5,9,'#fff4e6',rose,gold)
 }else if(id==='dollar_mobile'){
   bar(0,96,-24,79,1.1,tan);bar(0,96,25,82,1.1,tan);wheel(0,98,0,4,1.4,tan)
   a([-38,77,0],[8,82,2],5,'#cdb08c',4.4);a([8,82,2],[38,79,-1],4.4,'#cdb08c',2.8);a([16,82,0],[25,92,3],2.6,'#bb9c77',1.4);for(const x of [-26,-6,20])o(x,81,4.6,3,1,1,'#a5835d',.1,0,false)
   bar(0,80,0,50,1,tan,3);dollar(0,33,4,1)
   sides(t=>{bar(t*27,78,t*27,26,1,tan);d(t*27,66,0,4,t<0?'#8fd6cf':'#a9d9ec');bar(t*27,59,t*27,43,3.2,'#c9cf86');for(const y of [47,54])wheel(t*27,y,0,.1,3.6,'#a39a55')
     for(let i=-2;i<=2;i++)o(t*27+i*3,33-Math.abs(i)*1.2,1,2.7,8,3,i%2?pink:'#fdeee2',-i*.28);d(t*27,24,2,3,t<0?'#a9d9ec':'#8fd6cf')})
 }else if(id==='holly_wreath'){
   for(let j=0;j<3;j++)each(12,(i,t)=>{const q=t+j*.18,r=27+(j-1)*2.6;a([r*sin(q),36+r*cos(q),(j-1)*3],[(r+(i%2?3:-2))*sin(q+.62),36+(r+(i%2?3:-2))*cos(q+.62),(j-1)*3+2],3,['#a9bd6c','#d3d594','#8fae62'][(i+j)%3],2)})
   for(const [t,s] of [[-2.5,.8],[-2,.95],[-1.45,.8],[1.45,.8],[2,.95],[2.5,.8],[PI,1.05]])thistle(27*sin(t),36+27*cos(t),7,s)
   for(const t of [-.75,.75,0])o(27*sin(t),36+27*cos(t)+6,6,3,9,3,'#ead7a0',-t*.8)
   o(-10,62,9,10,6,4,milk,.4);o(10,62,9,10,6,4,milk,-.4);sides(t=>b(t*6,51,8,5,17,2.4,milk,t*.35));d(0,61,12,4.4,'#fdeee2')
 }else if(id==='glass_lantern'){
   const c=['#8fd6cf','#a9d9ec','#c8e6b4','#6fbccb','#e4f3ee'];disc(0,4,0,28,8,'#cdb08c');disc(0,62,0,27,7,'#cdb08c');disc(0,68,0,17,6,'#bb9c77')
   lathe([[0,8],[21,8],[21,59],[0,59]],'#ffeebb');for(const t of [.62,-.62,2.2,-2.2])a([25*sin(t),7,25*cos(t)],[25*sin(t),60,25*cos(t)],2.8,'#bb9c77')
   for(const t of [PI/2,-PI/2,1.25,-1.25,1.9,-1.9,PI])for(let j=0;j<4;j++)k.within(new Matrix4().makeRotationY(t).setPosition(21*sin(t),15+j*12.6,21*cos(t)),()=>o(0,0,0,7.4,6.2,2.4,c[Math.abs(Math.round(t*3)+j*2)%5]))
   for(const [x,y,w,h,j] of [[-9,14,5,4.4,0],[1,13,4.6,3.8,1],[10,15,5,5,2],[-10,54,4.8,4,3],[0,55.5,5,3,4],[10,53,4.6,4.6,0]])o(x,y,21.5,w,h,2,c[j],x*.03)
   b(0,24,20,10,15,4,milk);o(0,38,22,4.6,8.4,2.6,'#ffb84d');o(0,36.4,24.6,2.2,4.4,1,'#fff3b8',0,0,false)
   for(let i=0;i<8;i++){const t=(i/8-.5)*PI,u=((i+1)/8-.5)*PI;bar(15*sin(t),69+22*cos(t),15*sin(u),69+22*cos(u),1.9,i%2?'#d3d594':'#a9bd6c')}
   dollar(0,62,28,.26)
 }else if(id==='white_frame'){
   b(0,42,0,62,78,7,wood);b(0,42,3.4,52,68,3,'#cfe0ee');b(0,42,4.2,46,62,3,'#7d94b8')
   sides(t=>{b(t*29,42,4,7,82,7,tan);b(0,42+t*38,4,65,7,7,tan)});sides(t=>sides(u=>d(t*29,42+u*38,8,3.2,gold)))
   for(const [l,q] of [[50,0],[41,-.36],[41,.36]])heath(q*6,17,8,l,q,['#fffaf4','#f3e9ee','#ffffff'])
   o(-6,20,13,7,4,3,red,.5);o(6,20,13,7,4,3,red,-.5);d(0,20,14,3,rose);o(-15,66,7,1.8,8,1,milk,-.6,0,false)
 }else if(id==='noodle'){
   for(let i=-5;i<=5;i++)bar(i*4,0,i*4,63,2.4,rice,i%2*3)
   b(0,32,0,47,19,15,red);flower(0,32,9,6,7,milk,rice)
 }else if(is('broth syrup blue yellow glaze blend')){
   const c=({broth:toast,syrup:gold,blue:blue,yellow:orange,glaze:sea,blend:green})[id]
   jar(c,id==='blend'?pink:rice,c)
 }else if(id==='dried'){plate(green);each(7,(_,t)=>o(19*sin(t),16+4*cos(t),19*cos(t),10,8,10,orange,t))}
 else if(id==='yarn'){
   o(0,22,0,25,24,23,pink);for(let j=-2;j<=2;j++)k.ring(23,2,[0,22+j*5,0],rose,{rot:[1.3,0,.6],out:false})
   sides(t=>{bar(0,30,t*21,62,2,wood);d(t*21,62,0,4,tan)})
 }else if(is('linen quilt pillow rug scarf sash koiwrap blanket')){
   const c=({linen:rice,quilt:mint,pillow:milk,rug:navy,scarf:red,sash:plum,koiwrap:orange,blanket:green})[id]
   if(id==='pillow'){k.box([66,46,21],[0,25,0],milk,{r:10});flower(0,26,12,8,13,gold,rice)}
   else if(is('scarf koiwrap sash')){
     sides(t=>{b(t*11,33,t*4,18,56,8,c,t*.34);for(let j=0;j<4;j++)b(t*20+j*4-6,5,t*4,2,10,4,gold)})
     o(0,54,3,33,14,15,c);o(0,59,5,31,10,15,c);flower(13,52,18,6,9,rice,milk)
     if(id==='koiwrap'){each(5,(_,t)=>d(9*sin(t),49+5*cos(t),19,3,milk));sides(t=>o(t*20,11,6,7,14,3,milk,t*.41))}
   }else roll(c,id==='blanket'?gold:rose)
 }else if(is('board copper')){
   for(let i=0;i<3;i++)b(i===2?0:(i?15:-15),i===2?24:8,0,29,15,61,id==='board'?tan:orange)
   if(id==='board')for(let j=-1;j<=1;j++)wheel(j*15,j?8:24,31,4,1,wood)
 }else if(id==='rod'){
   bar(-27,0,25,76,2,tan);bar(-27,0,-12,22,4,wood);disc(-9,15,1,9,6,sea,PI/2);wheel(-9,15,5,7,2,gold)
   bar(25,76,25,21,.9,dark);o(25,26,0,6,10,6,red);o(25,30,0,6,5,6,milk)
 }else if(id==='can'){
   disc(0,20,0,25,40,sea);band(38,25,rice);band(4,25,navy)
   wheel(-24,23,0,18,4,sea);wheel(0,41,0,17,3,wood)
   a([16,10,0],[49,45,0],8,mint,4);a([46,42,0],[54,50,0],5,gold,12);flower(0,21,26,6,10,rice,milk)
 }else if(id==='lantern')lamp(gold,wood)
 else if(id==='bike'){
   sides(t=>{wheel(t*30,20,0,19,3,dark);each(6,(_,q)=>bar(t*30,20,t*30+19*sin(q),20+19*cos(q),.75,tan))})
   for(const l of [[-30,20,0,17],[0,17,23,43],[23,43,-13,39],[-13,39,-30,20],[0,17,-17,50],[30,20,21,56]])bar(...l,2.5,red)
   b(-17,51,0,20,6,10,wood);b(24,56,0,15,4,5,wood);wheel(0,17,3,7,2,gold)
 }else if(is('pick sickle trowel net lens')){
   bar(-24,0,10,45,4,wood);bar(-24,0,-12,16,5,red)
   if(id==='lens'||id==='net'){
     const r=id==='net'?24:18
     wheel(19,57,0,r,4,id==='net'?wood:gold)
     if(id==='lens'){disc(19,57,0,16,4,mint,PI/2);o(12,61,3,3,7,2,milk,-.4)}
     else for(let j=-2;j<=2;j++){bar(19+j*7,41,19+j*7,73,1,rice);bar(3,57+j*7,35,57+j*7,1,rice)}
   }else if(id==='trowel')o(16,54,0,13,22,5,blue,-.66)
   else if(id==='pick')b(9,45,0,59,11,12,navy,-.57)
   else for(let i=0;i<10;i++){
     const x=10+20*sin(i*.38),y=65-20*cos(i*.38)
     bar(x,y,10+20*sin((i+1)*.38),65-20*cos((i+1)*.38),4,sea)
     d(x,y,0,4,sea)
   }
 }else if(id==='lure'){
   wheel(0,16,0,12,3,gold);bar(11,16,11,50,2,wood)
   sides(t=>o(11+t*9,54,0,7,22,3,t>0?rose:mint,-t*.42));d(11,38,0,8,red)
 }else if(id==='basket'){
   a([0,0,0],[0,32,0],25,tan,33,20);wheel(0,29,0,27,4,wood)
   for(let j=0;j<5;j++)band(3+j*7,26+j*1.65,j%2?wood:toast)
   each(14,(_,t)=>a([25*sin(t),0,25*cos(t)],[33*sin(t),32,33*cos(t)],1.6,rice))
   band(32,33,wood,3);sprig(7,29,4,15);flower(-9,33,12,6,11,rose,pink)
 }else if(id==='wreath'){
   wheel(0,32,0,27,7,green)
   each(9,(i,t)=>flower(27*sin(t),32+27*cos(t),6,5,10,i%2?pink:milk,i%2?rose:rice))
   sides(t=>b(t*7,6,6,8,21,3,red,t*.5))
 }else if(is('mosslamp crylamp terrarium')){
   disc(0,6,0,30,12,wood);band(11,30,gold)
   if(id==='crylamp'){for(let i=-1;i<=1;i++)gem(i*9,11,0,12,i?38:60,i*12,blue,mint)}
   else{
     o(0,18,0,28,12,25,lime);shroom(0,39,0,mint);shroom(14,29,6,gold);sprig(-12,27,13)
     if(id==='terrarium'){wheel(0,28,0,33,3,sea);disc(0,61,0,12,7,wood)}
   }
 }else if(is('chime bell wind')){
   wheel(0,75,0,8,2,wood);bar(0,68,0,57,2,wood)
   if(id==='wind'){
     a([0,58,0],[0,12,0],18,rose,11)
     for(const y of [22,34,46])band(y,11+(y-12)*.15,gold)
     sides(t=>b(8*t,7,0,5,24,4,orange,t*.3))
   }else if(id==='chime'){
     bar(-28,55,28,55,4,wood)
     for(let j=-1;j<=1;j++){
       bar(j*21,55,j*21,j?22:9,1.3,tan);d(j*21,41,0,4,sea)
       for(let i=-2;i<=2;i++)o(j*21+i*3,j?23:10,0,3,9,4,i%2?pink:rice,-i*.4)
     }
   }else{a([0,20,0],[0,52,0],24,toast,14);o(0,51,0,14,8,14,gold);band(22,24,gold);d(0,15,0,7,wood)}
 }else if(is('bench table chair shelf case trellis feeder pier lookout arch')){
   const w=id==='chair'?36:66
   sides(t=>{for(const z of [-12,12])b(t*(w/2-5),is('shelf case trellis arch')?32:13,z,6,is('shelf case trellis arch')?64:26,6,wood)})
   if(id==='arch'){b(0,62,0,83,10,33,red);b(0,73,0,91,12,39,navy);b(0,55,14,15,18,5,gold)}
   else if(id==='trellis'){for(let i=0;i<4;i++)b(0,10+15*i,12,w,4,4,tan);stem(-14,56,17,lilac);stem(12,40,18,pink)}
   else{
     b(0,27,0,w+6,7,37,tan)
     if(id==='pier'){for(let i=-3;i<=3;i++)b(i*10,31,0,9,3,37,i%2?wood:tan);wheel(-22,22,21,9,3,red)}
     if(is('bench chair'))for(const y of [39,53])b(0,y,-14,w,11,6,tan)
     if(is('bench chair'))sides(t=>b(t*(w/2-5),39,-15,5,34,5,wood))
     if(is('shelf case')){b(0,5,0,w,6,33,tan);b(0,65,0,w+5,8,36,tan);b(0,32,-13,w,56,4,id==='case'?mint:wood);if(id==='case')gem(0,31,0,11,26,5,blue,mint)}
     if(id==='table'){disc(0,39,0,12,17,mint);band(47,12,rice);wheel(13,39,0,5,2,sea)}
     if(is('pier lookout feeder')){sides(t=>b(28*t,44,-9,5,39,6,wood));b(0,56,-8,64,5,5,tan)
       if(id!=='pier'){sides(t=>b(t*18,69,0,45,8,40,id==='feeder'?red:sea,-t*.4));if(id==='feeder')fruit(0,39,0,red)}
     }
   }
 }else if(is('pane curtain tile print press album')){
   panel(({pane:blue,curtain:mint,tile:sea,print:navy,press:green,album:rose})[id])
   if(id==='tile'){
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)b(i*19,35+j*19,10,13,13,3,(i+j)%2?rice:mint,.785)
   }else if(is('pane curtain')){
     for(const i of [-1,0,1]){b(i*18,35,10,2,56,2,rice);b(0,35+i*18,10,57,2,2,rice)}
     if(id==='curtain')sides(t=>o(t*23,35,14,12,33,5,blue))
   }else if(id==='print')fillet(0,35,13,orange)
   else flower(0,35,12,7,19,pink,milk)
 }else if(is('dish lotuslamp shellamp night')){
   plate(id==='night'?navy:mint)
   if(id==='night'){o(0,36,0,26,26,9,gold);o(9,41,7,20,20,6,navy);flower(17,31,16,5,9,milk,rice)}
   else{
     each(9,(_,t)=>o(21*sin(t),17,21*cos(t),9,16,9,id==='lotuslamp'?pink:id==='dish'?rice:lilac,-sin(t)*.8,.6*cos(t)))
     if(id==='dish')b(0,20,0,34,18,24,milk);else o(0,34,0,13,19,13,gold)
   }
 }else if(is('vase teaset')){
   o(0,24,0,27,25,26,mint);disc(0,48,0,14,13,sea);band(54,14,gold);flower(0,26,27,6,10,milk,rice)
   if(id==='teaset'){wheel(27,28,0,15,4,sea);bar(-17,20,-41,44,6,mint);d(0,59,0,6,gold)}
 }else if(is('pin pendant charm brooch bookmark')){
   if(id==='pin'){bar(-24,0,14,54,3,gold);d(14,54,0,14,milk);flower(3,42,13,6,9,pink,rose)}
   if(id==='brooch'){each(4,(_,t)=>o(15*sin(t),30+15*cos(t),0,12,16,5,lime,-t));d(0,30,6,6,gold)}
   if(id==='bookmark'){b(0,31,0,26,62,5,plum);o(0,33,5,8,20,3,mint,-.4);wheel(0,64,0,6,2,gold)}
   if(is('pendant charm')){wheel(0,49,0,24,2,wood);if(id==='charm'){b(0,14,2,26,27,6,navy,.6);flower(0,16,7,5,9,mint,sea)}else{d(0,15,0,18,pink);wheel(0,15,16,8,2,rice)}}
 }else if(id==='satchel')parcel(wood,toast)
 else if(is('mask badge puffer')){
   const c=id==='mask'?milk:id==='badge'?wood:gold
   if(id==='puffer'){b(0,52,0,35,7,18,orange);wheel(0,55,0,10,3,tan);each(8,(_,t)=>d(30*sin(t),30+28*cos(t),0,5,orange))}
   sides(t=>o(24*t,id==='mask'?51:37,0,11,id==='mask'?19:11,9,c,-t*.4))
   if(id==='mask')sides(t=>o(26*t,55,6,5,10,4,rose,-t*.4))
   o(0,28,0,31,28,19,c);o(0,25,8,25,20,13,id==='mask'?rice:milk)
   sides(t=>{d(t*11,29,20,4,dark);d(t*17,21,18,3,rose)})
   d(0,20,21,4,id==='mask'?red:toast)
   if(id==='mask')sides(t=>{o(t*12,36,19,3,7,3,red,-t*.91);o(t*19,28,17,2,6,3,red,-t*.89)})
   if(id==='puffer')wheel(0,19,22,6,2,orange)
 }else if(is('sapling pot bee winter')){
   if(is('bee winter')){b(0,13,0,72,26,33,wood);b(0,25,0,76,6,37,rice)}
   else pot(id==='pot'?sea:toast)
   if(id==='sapling'){bar(0,26,0,61,4,wood);for(let i=-1;i<=1;i++)o(i*12,i?52:66,0,17,16,15,i?green:lime)}
   if(id==='pot')each(10,(_,t)=>d(23*sin(t),17,23*cos(t),4,gold))
   if(is('bee winter'))for(let i=-1;i<=1;i++)stem(i*22,i?45:56,0,id==='bee'?gold:milk)
 }else if(id==='path'){for(let i=-1;i<=1;i++)o(i*18,10+i*6,-i*19,21,8,16,i?sea:mint)}
 else if(id==='post'){
   b(0,24,0,9,48,9,wood);b(0,52,0,52,34,32,red);b(0,68,0,57,7,37,navy)
   b(0,55,17,35,5,3,dark);b(0,43,18,17,8,3,rice);b(20,78,0,6,22,5,tan);b(26,86,0,14,9,6,gold)
 }else throw Error('Missing output '+id)
 const g=k.bake(null,{shadow:false,outlineMaterial:rim})
 const bounds=new Box3().setFromObject(g),v=bounds.getSize(new Vector3())
 if(!Number.isFinite(v.length())||!v.length())throw Error('Invalid output '+id)
 g.scale.setScalar(.001)
 return g
}
