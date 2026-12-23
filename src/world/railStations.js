// Open country halts for the no-save railway review. Local +z faces the train.
import * as T from 'three'
import {deckRise,stationPlatforms} from './stationFloor.js'
import {composeStatic as compose} from '../props/kit.js'
import {R} from '../world.js'
import {halts} from './railReview.js'
import {railBehind,railPoint,railHeight,railTangent,padOffset} from './railway.js'

const roofs=['#ae4e38','#47847e','#47728b','#537358','#bb6036']
const tones=['#853c30','#2f6866','#30586d','#3f5c42','#93452b']

export function openStations(){
  const group=new T.Group()
  halts.forEach(({lon,side,access},i)=>{
    const station=compose(k=>{
      function at(distance){
        const l=railBehind(lon,-side*distance)
        const n=railPoint(l,side*padOffset)
        const x=new T.Vector3().copy(railTangent(l)).projectOnPlane(n).normalize().multiplyScalar(side)
        return new T.Matrix4().makeBasis(x,n,x.clone().cross(n)).setPosition(n.multiplyScalar(R+railHeight(lon)+deckRise))
      }
      const frame=at(access===0?-.31:.162)
      const roof=roofs[i],shade=tones[i],wood='#955b38',oak='#d29e59',dark='#704329'
      const box=(a,b,c,w,h,d,col,options={})=>k.box([w,h,d],[a,b,c],col,{seg:1,r:.004,...options})
      const slab=(a,b,c,w,h,d,col,options={})=>k.add(new T.BoxGeometry(w,h,d),[a,b,c],col,{out:false,...options})
      for(const b of stationPlatforms()[i].boards){
        if(!b.run)continue
        const step=new T.Matrix4().makeBasis(b.across,b.n,b.f).setPosition(b.n.clone().multiplyScalar(R+b.y))
        k.within(step,()=>{
          const rear=b.run===2, dir=rear?side:b.run
          const width=rear?b.d:b.w, depth=rear?b.w:b.d
          const tread=(z,y,h,d,col)=>slab(rear?dir*z:0,y,rear?0:dir*z,rear?d:width,h,rear?width:d,col)
          tread(0,-.009,.018,depth,b.index%2?'#bf8753':'#ce985f')
          tread(depth/2-.005,-.006,.013,.012,'#edbe79')
        })
      }
      // Fit the rim to each curved platform board, including the end grain.
      for(let j=0;j<16;j++)k.within(at((j-7.5)*.08),()=>{
        slab(0,.003,.138,.074,.009,.018,'#f4d28a')
        for(const s of [-1,1]){
          slab(0,-.074,s*.158,.081,.035,.031,dark)
          slab(0,-.033,s*.167,.0795,.049,.012,j%2?'#b87b48':'#c68b58')
        }
        if(j===0||j===15)slab(j===0?-.037:.037,-.052,0,.01,.077,.345,wood)
        if(j%4===1){
          slab(0,-.103,.166,.042,.144,.018,dark)
          slab(0,-.068,.176,.015,.015,.004,'#d3a456')
        }
      })
      k.within(frame,()=>{
        for(const s of [-1,1]){
          const a=s*.229
          box(a,.344,-.132,.039,.702,.04,wood)
          box(a,.048,-.129,.065,.093,.066,'#ada394')
          slab(a,.107,-.129,.052,.022,.054,shade)
          slab(a,.642,-.129,.051,.024,.053,oak)
          box(a-s*.045,.632,-.133,.025,.15,.03,wood,{rot:[0,0,s*.71]})
          box(a,.702,-.018,.042,.036,.335,dark)
          box(a,.63,-.088,.027,.15,.029,wood,{rot:[.64,0,0]})
          // Slatted waiting bench.
          box(s*.15,.065,-.078,.032,.135,.124,dark)
          slab(s*.15,.176,-.128,.023,.158,.023,dark)
          box(0,.197+s*.026,-.12,.402,.041,.018,oak)
          const wing=.108*s
          box(0,.766,wing-.069,.674,.026,.245,dark,{rot:[s*.38,0,0]})
          for(let j=-6;j<=6;j++){
            const tile=j%3===0?shade:roof
            slab(j*.052,.788,wing-.069,.051,.029,.247,tile,{rot:[s*.38,0,0],out:false})
          }
          box(0,.725,s*.221-.069,.687,.026,.028,shade)
        }
        box(0,.84,-.069,.71,.043,.053,roof,{r:.016})
        for(let j=0;j<3;j++)box(0,.136,-.112+j*.04,.427,.024,.037,j===1?'#c3844b':oak)
        slab(0,.70,.138,.645,.024,.026,dark)
        // Both fixtures sit on the rear posts, outside the passenger aisle.
        const cx=.229
        for(const [radius,z,col] of [[.055,-.105,shade],[.047,-.091,'brass'],[.041,-.08,'cream']]){
          k.pill([radius,.014],[cx,.521,z],col,{rot:[Math.PI/2,0,0],seg:20,out:false})
        }
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6
          slab(cx+.034*Math.sin(a),.521+.034*Math.cos(a),-.072,.003,.007,.003,dark,{rot:[0,0,-a]})
        }
        slab(cx-.009,.527,-.069,.005,.024,.004,dark,{rot:[0,0,1]})
        slab(cx+.01,.532,-.069,.005,.032,.004,dark,{rot:[0,0,-.7]})
        k.ball(.005,[cx,.521,-.066],'brass',{lo:true,out:false})
        slab(-.229,.575,-.101,.015,.013,.078,'iron')
        k.pill([.029,.054],[-.229,.522,-.081],'glow',{seg:10,glow:true,out:false})
        k.halo([-.229,.522,-.066],.169,'#ffb250')
        k.cone([.04,.033],[-.229,.565,-.081],shade,{n:10})
        k.pill([.028,.011],[-.229,.49,-.081],'iron',{seg:10})
        // Tie the timetable into the rear uprights and frame the front fascia.
        for(const y of [.303,.396])slab(0,y,-.157,.455,.018,.018,dark)
        // A pinned timetable behind the bench, with open views on either side.
        box(-.086,.35,-.14,.193,.151,.02,wood)
        slab(-.086,.35,-.128,.168,.127,.006,'cream')
        slab(-.086,.398,-.123,.14,.015,.004,shade)
        for(let j=0;j<4;j++)for(const a of [-.123,-.051])
          slab(a,.374-.021*j,-.123,.055,.005,.003,'#956b4d')
      })
    })
    group.add(...station.children.slice())
  })
  // The lantern bloom has no solid surface and must never catch a ground ray.
  for(const mesh of group.children)if(mesh.isSprite)mesh.raycast=()=>{}
  group.dispose=()=>{
    for(const mesh of group.children)if(!mesh.isSprite)mesh.geometry.dispose()
  }
  return group
}
