// Harbour review styles. All fittings bake with the house, including the net.
import * as THREE from 'three'
import { EXTRAS, registerHouseStyle } from './buildHouse.js'
import { HOUSE_STYLES } from './styles.js'

const cream='#ffecc3', red='#e35339', brass='#e6aa50', navy='#244959', pine='#458782'
const box=new THREE.BoxGeometry()
function bar(k,x,y,z,w,h,d,c,angle=0){
  k.add(box,[x,y,z],c,{scale:[w,h,d],out:false,rot:[0,0,angle]})
}
function line(k,x,y,u,v,z,w,c){
  bar(k,(x+u)/2,(y+v)/2,z,Math.hypot(x-u,y-v),w,w,c,Math.atan2(v-y,u-x))
}
function ring(k,x,y,z,r,t,c){
  k.add(new THREE.TorusGeometry(r,t,6,20),[x,y,z],c,{out:false})
}
export function lifebuoy(k){
  ring(k,0,0,.026,.081,.005,'wood')
  ring(k,0,0,.033,.064,.019,red)
  for(let i=0;i<4;i++){
    k.add(new THREE.TorusGeometry(.064,.0205,7,5,.52),[0,0,.033],cream,
      {rot:[0,0,i*Math.PI/2-.26],out:false})
  }
}
export function anchor(k){
  ring(k,0,.049,.029,.013,.005,cream)
  bar(k,0,-.005,.029,.012,.089,.009,cream)
  bar(k,0,.024,.029,.067,.011,.009,cream)
  for(const sign of [-1,1]){
    line(k,0,-.05,.041*sign,-.027,.029,.012,cream)
    line(k,.041*sign,-.027,.045*sign,-.008,.029,.012,cream)
  }
}
function net(k){
  // Diamond mesh drapes from a weathered spar. Both ends sit above the plinth.
  bar(k,0,.108,.03,.465,.023,.035,'wood2')
  const point=(i,j)=>{
    const u=i/10-1,v=j/8
    return [.205*u*(1-.12*v),.092-.16*v-(1-u*u)*(.045+.022*v)]
  }
  for(let j=0;j<=8;j++)for(let i=j%2;i<=20;i+=2){
    const [x,y]=point(i,j)
    if(j<8)for(const s of [-1,1])if(i+s>=0&&i+s<=20){
      line(k,x,y,...point(i+s,j+1),.032,.005,'#457778')
    }
    if(!j){
      if(i<20)line(k,x,y,...point(i+2,0),.035,.009,'wood')
      k.ball([.014,.022,.015],[x,y,.044],i%4?cream:red,{lo:[7,4],out:false})
    }
  }
}
function loadingDoors(k){
  bar(k,0,0,.012,.55,.412,.025,'timberDark')
  for(const side of [-1,1]){
    const x=.127*side
    for(let i=-2;i<=2;i++)bar(k,x+i*.049,-.004,.029,.046,.363,.018,i%2?'#a05c37':'#b47343')
    // Sun-bleached grain and darker damp ends on the individual door boards.
    for(let i=-2;i<=2;i++){
      const u=x+i*.049
      bar(k,u,-.133,.0386,.044,.023+.011*Math.sin(i*3+side),.002,'#875135')
      for(let j=0;j<3;j++){
        const a=i*4.73+j*1.81+side
        bar(k,u+.015*Math.sin(a),.091*Math.cos(a),.039,.0035,.044+.027*Math.sin(a*3),.002,j===1?'#8b4c2e':'#cf9458')
      }
    }
    for(const y of [-.165,.156]){
      bar(k,x,y,.047,.241,.029,.02,'wood2')
      bar(k,.211*side,y,.062,.086,.018,.012,navy)
      for(const a of [.186,.228])k.ball(.0055,[side*a,y,.071],brass,{lo:[5,3],out:false})
    }
    line(k,.236*side,-.15,.02*side,.14,.045,.026,'wood2')
    bar(k,.012*side,0,.052,.017,.38,.016,'timberDark')
    ring(k,.048*side,-.012,.072,.016,.005,brass)
  }
  bar(k,0,.209,.04,.623,.04,.073,'timber')
  for(let i=0;i<5;i++)bar(k,-.224+i*.093,.21+.009*Math.cos(i),.077,.041+.017*Math.sin(i),.004,.003,'#b87c4e')
  bar(k,0,-.224,.044,.57,.046,.086,'stone')
}
EXTRAS.harbourFitting=({k,face,B},{wall='front',u=0,y,part})=>{
  k.within(face(wall,u,B+y,.003),()=>{
    if(part==='buoy')lifebuoy(k)
    if(part==='net')net(k)
    if(part==='doors')loadingDoors(k)
    if(part==='sign'){
      k.box([.146,.165,.03],[0,0,.01],navy,{r:.012,seg:1})
      anchor(k)
    }
    if(part==='hatch'){
      bar(k,0,0,.01,.31,.248,.025,'timberDark')
      for(let i=-2;i<=2;i++)bar(k,i*.054,0,.03,.05,.2,.022,i%2?pine:'#579889')
      bar(k,0,-.119,.043,.357,.033,.081,'wood')
      for(const y of [-.081,.081]) bar(k,0,y,.046,.269,.018,.012,'timber')
      line(k,-.123,-.071,.123,.071,.045,.019,'timber')
    }
  })
}
const fitting=(part,u,y,wall='front')=>({type:'harbourFitting',part,u,y,wall})
const lamp=(u,y)=>({type:'lantern',u,y,glow:true})
const port=(face,u,y,r)=>({face,u,y,r,shape:'round',warm:true})
const windowBox=(face,u,y,w,h,box=false)=>({face,u,y,w,h,box,shape:'square',warm:true,shutters:true,curtains:true})
const fisher=HOUSE_STYLES['teal-flowerbox']
const keeper=HOUSE_STYLES['terracotta-lantern']
const store=HOUSE_STYLES['mill-cottage']
export const harbourStyles=[
  {...fisher,id:'harbour-fisher',name:'Fisher’s cottage',
   body:{...fisher.body,rise:.36},
   colors:{...fisher.colors,roof:'#48799b',roof2:'#638fb1',roof3:'#3b7087',roofEdge:'#335c76',door:'#a74936',wall:'#ffefcf',pane:'#ffce78',shutter:'#597c93'},
   roof:{...fisher.roof,rows:6},timber:{...fisher.timber,gable:false,posts:[]},
   door:{...fisher.door,u:-.193},
   windows:[port('front',.137,.30,.061),port('right',0,.53,.061),windowBox('left',0,.24,.21,.14,true),port('back',0,.235,.07)],
   extras:[lamp(-.35,.30),fitting('net',0,.20,'right'),fitting('buoy',.235,.122)]},
  {...keeper,id:'harbour-keeper',name:'Lightkeeper’s cottage',
   body:{...keeper.body,rise:.36},
   colors:{...keeper.colors,roof:'#be5745',roof2:'#d77257',roof3:'#aa4b3b',roofEdge:'#963b31',door:'#307573',wall:'#fff0ce',pane:'#ffd37a',shutter:'#498c86'},
   roof:{...keeper.roof,rows:4},door:{...keeper.door,u:.125,window:true},
   windows:[port('front',0,.56,.06),windowBox('front',-.155,.24,.116,.13,true),port('left',-.19,.23,.056),port('left',.19,.23,.056),windowBox('right',-.156,.244,.18,.155,true)],
   extras:[lamp(.265,.33),fitting('buoy',.19,.218,'right')]},
  {...store,id:'harbour-store',name:'Quayside storehouse',
   body:{...store.body,ridge:'z',h:.52,rise:.413},
   colors:{...store.colors,roof:'#347c7a',roof2:'#619d92',roof3:'#346961',roofEdge:'#2e5c5a',wall:'#f4d5a1',pane:'#ffbf69',shutter:pine,wood2:'#71442f'},
   timber:{frame:true,gable:false,posts:[]},roof:{...store.roof,rows:6},
   chimney:null,door:null,
   windows:[port('front',0,.672,.077),port('left',-.18,.31,.068),port('right',.18,.31,.068),windowBox('back',0,.27,.26,.15)],
   extras:[fitting('doors',0,.21),fitting('sign',.349,.253),lamp(-.347,.343),fitting('hatch',-.115,.232,'right'),fitting('hatch',.115,.232,'left')]}
]
for(const style of harbourStyles)registerHouseStyle(style)
