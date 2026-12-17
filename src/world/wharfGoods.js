import * as T from 'three'
import {defineProp} from '../props/kit.js'
import {block,rod,cylinder,frame,fish,prawn,wheel,tub,shape} from '../props/items/market.js'
import {anchor} from '../props/houses/harbour.js'

const straw='#deb072',oak='#a26236',edge='#77432b',teal='#398789',navy='#244759'
const plain={out:false,r:0}, horizontal={rot:[Math.PI/2,0,0],out:false}
function basket(k,x,y,z,s,turn,prawns=false){
  k.within(frame(x,y,z,turn).scale(new T.Vector3(s,s,s)),()=>{
    cylinder(k,[.142,.132],[0,.068,0],oak,{tapered:true})
    for(let j=0;j<6;j++)k.ring(.115+j*.0056,.01,[0,.016+j*.021,0],j%2?'#ce8a4a':straw,horizontal)
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,pt=(r,h)=>[Math.cos(a)*r,h,Math.sin(a)*r]
      rod(k,pt(.123,.008),pt(.153,.135),.01,edge)
    }
    k.ring(.146,.013,[0,.135,0],straw,horizontal)
    for(const d of [-1,1])k.ring(.033,.007,[d*.14,.145,0],oak,{rot:[0,Math.PI/2,0],out:false})
    cylinder(k,[.133,.013],[0,.137,0],'#bbdce1')
    for(let i=0;i<17;i++){
      const a=i*2.4,r=.106*Math.sqrt(i/17)
      k.ball([.023,.017,.021],[r*Math.cos(a),.148,r*Math.sin(a)],i%2?'#eafafa':'#a6d7e6',{lo:[5,3],out:false})
    }
    if(prawns){
      prawn(k,-.028,-.021,-.45)
      prawn(k,.077,-.04,.69)
      prawn(k,.042,.068,2.86)
      return
    }
    for(const j of [-1,0,1]){
      k.within(frame(-.018,.169,j*.071,j*.18).multiply(new T.Matrix4().makeRotationX(-.89)),()=>{
        fish(k,0,0,0,j===0?1.06:.91,j===0?'#eb745c':'#5183a3')
      })
    }
  })
}
defineProp('quay-baskets',{name:'Morning catch',size:[.52,.23,.34]},k=>{
  basket(k,-.103,0,-.03,.93,-.15)
  basket(k,.142,0,.07,.73,.41,true)
})
defineProp('quay-cart',{name:'Harbour handcart',size:[.91,.47,.46]},k=>{
  for(const s of [-1,1]){
    wheel(k,-.111,.132,s*.194)
    k.ring(.124,.011,[-.111,.132,s*.194],navy,{out:false})
    const axle={rot:[Math.PI/2,0,0]}
    cylinder(k,[.036,.021],[-.111,.132,s*.209],teal,axle)
    cylinder(k,[.022,.015],[-.111,.132,s*.223],'#e7b761',axle)
    cylinder(k,[.009,.009],[-.111,.132,s*.234],navy,axle)
    for(let j=0;j<5;j++){
      const x=-.319+.067*j,h=.223+.018*(j%3)
      rod(k,[x,h,s*.163],[x+.061,h+.004,s*.163],.004,j%2?oak:straw)
    }
    rod(k,[-.415,.172,s*.124],[.455,.211,s*.124],.033,oak)
    block(k,[.127,.045,.044],[.395,.209,s*.124],teal,{rot:[0,0,.045]})
    block(k,[.034,.18,.031],[.11,.092,s*.123],edge)
  }
  tub(k,-.131,.191,0,.555,.323,.132)
  for(const s of [-1,1])for(const x of [-.356,.092])block(k,[.031,.152,.34],[x,.257,0],teal)
  basket(k,-.237,.211,0,.86,-.35)
  k.use('market-mooring',frame(.002,.216,0,1.65).scale(new T.Vector3(.6,.6,.6)),{shadow:false,counter:true})
})
function pot(k,x,y,z,turn){
  k.within(frame(x,y,z,turn),()=>{
    const arch=(i,z)=>[.129*Math.cos(i*Math.PI/10),.03+.129*Math.sin(i*Math.PI/10),z]
    for(const s of [-1,1]){
      block(k,[.028,.037,.403],[s*.124,.018,0],edge)
      block(k,[.253,.026,.027],[0,.022,s*.18],oak)
      for(let i=1;i<10;i++){
        const a=arch(i,.18*s),b=[a[0]*.31,.077+(a[1]-.09)*.31,.083*s]
        rod(k,a,b,.005,teal)
      }
      k.ring(.041,.007,[0,.076,s*.083],navy)
    }
    for(let i=0;i<=10;i++){
      rod(k,arch(i,-.19),arch(i,.19),.013,i%3?straw:oak)
      if(i<10)for(const j of [-.18,-.09,0,.09,.18])rod(k,arch(i,j),arch(i+1,j),.014,j===0?teal:edge)
    }
    // Diagonal binding alternates beneath the lengthwise ribs.
    for(let i=0;i<10;i++)for(let row=0;row<4;row++){
      const z=-.18+.09*row
      for(const sign of [-1,1]){
        const a=arch(i,z+(sign<0?.09:0)),b=arch(i+1,z+(sign>0?.09:0))
        rod(k,a,b,.0045,sign<0?'#396d6a':'#58918b')
      }
    }
    for(let i=-1;i<2;i++)k.ball([.024,.025,.031],[.101,.133,i*.059],i?'#f26940':'#fff0cf')
  })
}
defineProp('quay-pots',{name:'Bentwood lobster traps',size:[.64,.34,.49]},k=>{
  pot(k,-.149,0,.012,.09)
  pot(k,.145,0,-.01,-.06)
  pot(k,0,.148,0,.19)
})
export function hangingSign(k){
  block(k,[.33,.023,.04],[0,.137,0],edge)
  for(const s of [-1,1]){
    rod(k,[s*.085,.133,0],[s*.085,.071,0],.011,'#cc934d')
    block(k,[.022,.026,.15],[s*.14,.137,-.065],oak)
  }
  block(k,[.281,.155,.03],[0,0,0],straw,{r:.014})
  block(k,[.259,.137,.017],[0,0,.015],navy)
  k.within(frame(0,0,.001),()=>anchor(k))
  for(const s of [-1,1])for(let i=0;i<2;i++)block(k,[.044,.007,.006],[s*.09,.009-i*.019,.025],teal,plain)
}
export function pennants(k){
  const pt=x=>[x,.674+.31*x*x,.41]
  for(let i=-3;i<=3;i++){
    const x=i*.12
    rod(k,pt(x-.06),pt(x+.06),.009,edge)
    k.add(shape([[-.046,0],[.046,0],[0,-.086]],.006),pt(x),['#e25d44','#ffdf9f',teal,'#e7a03e'][(i+3)%4],{rot:[0,0,.62*x],out:false})
  }
  for(const s of [-1,1])rod(k,pt(.42*s),[s*.42,.75,.25],.012,edge)
}
