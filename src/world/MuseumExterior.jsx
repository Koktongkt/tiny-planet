import {weatherStone} from './keeperPatina.js'
import React,{useMemo} from 'react'
import * as T from 'three'
import {composeStatic as compose} from '../props/kit.js'
import {engravedDisc} from '../KeeperAssets.jsx'
import {Frame} from '../zones.jsx'
import {MUSEUM_DOOR as door} from '../world.js'
import {front,museumPoint,steps,fossilBed,fossilLevel} from './museumSite.js'

const stone='#ebd5ae',trim='#9d623d',dark='#75472e',glass='#ffce71'
function parts(k){
  const box=(w,h,d,x,y,z,c,rot)=>k.add(new T.BoxGeometry(w,h,d),[x,y,z],c,{rot})
  const drum=(a,b,h,y,c,depth=1,z=-.32,n=32)=>k.add(new T.CylinderGeometry(a,b,h,n),[0,y,z],c,{scale:[1,1,depth]})
  const tube=(points,r,c)=>k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),points.length*2,r,5),[0,0,0],c,{out:false})
  return {box,drum,tube}
}
function hall(k){
  const {box,tube}=parts(k)
  const stones=[stone,'#d8c49f','#e6cea5','#f0dfbd']
  function slab(points,z,d,c){
    const outline=new T.Shape(points.map(p=>new T.Vector2(...p)))
    outline.closePath()
    const geo=new T.ExtrudeGeometry(outline,{depth:d-.014,bevelSize:.007,bevelThickness:.007,bevelSegments:1})
    k.add(geo,[0,0,z-d+.007],c)
  }
  // Broken western shoulder, surviving eastern pier and the rear masonry.
  box(1.42,.975,.105,0,.255,-.536,stones[1])
  box(1.43,.31,.58,0,-.026,-.279,stones[1])
  box(.65,.714,.066,-.049,.413,-.031,stone)
  slab([[-.77,-.19],[-.269,-.19],[-.262,.711],[-.573,.71],[-.68,.628]],.042,.58,stones[2])
  slab([[-.662,.694],[-.274,.694],[-.199,.84],[-.29,.887],[-.6,.85]],.046,.38,stones[0])
  slab([[-.599,.865],[-.298,.891],[-.25,.984],[-.157,.997],[-.135,1.087],[-.408,1.052],[-.53,.994]],.035,.311,stones[3])
  slab([[.602,-.175],[.785,-.175],[.717,.631],[.662,.705],[.598,.674]],.04,.59,stones[2])
  for(const s of [-1,1]){
    const x=s*.705
    slab([[x-.098,-.143],[x+.105,-.143],[x+.061,.296],[x-.06,.312]],.128,.31,stones[1])
    box(.103,.464,.194,s*.232,.294,.023,stone)
    box(.14,.166,.23,s*.245,.12,.046,stones[2])
    box(.068,.098,.063,s*.232,.382,.159,glass)
    for(const y of [.324,.44])box(.081,.017,.084,s*.232,y,.16,dark)
    for(const dx of [-.03,.03])box(.007,.106,.008,s*.232+dx,.382,.193,dark)
    box(.022,.04,.098,s*.232,.464,.154,trim)
  }
  // The full-width rear gallery follows the masonry courses into the lake.
  for(let i=0;i<4;i++){
    box(1.58-.022*i,.172,.762-.016*i,0,-.447+i*.167,-.846,stones[(i+1)%4])
  }
  box(1.49,.591,.642,0,.402,-.853,stones[2])
  box(1.53,.046,.701,0,.695,-.856,stones[1])
  box(1.5,.127,.738,0,.658,-.843,stones[0],[-.112,0,0])
  box(1.642,.045,.803,0,.752,-.856,trim,[-.112,0,0])
  for(let i=-5;i<=5;i++)box(.023,.028,.81,i*.153,.779,-.856,dark,[-.112,0,0])
  box(1.64,.048,.045,0,.693,-1.25,dark)
  for(const y of [.142,.602])box(1.54,.031,.049,0,y,-1.181,stones[1])
  for(const x of [-.711,-.27,.27,.711]){
    box(.078,.757,.106,x,.274,-1.18,stones[1])
    box(.111,.044,.134,x,.641,-1.18,stone)
    box(.128,.324,.149,x,.013,-1.193,stones[0])
  }
  function windowBay(){
    box(.225,.315,.035,0,.393,.005,dark)
    box(.182,.268,.013,0,.393,.028,'#e7b561')
    box(.014,.271,.018,0,.393,.039,trim)
    box(.185,.014,.017,0,.42,.039,trim)
    box(.241,.039,.087,0,.223,.018,stone)
  }
  for(const x of [-.49,.49])k.within(new T.Matrix4().makeRotationY(Math.PI).setPosition(x,0,-1.174),windowBay)
  // Raised circular wave relief, visible from the boat.
  for(const [r,c,z] of [[.171,stones[1],-1.191],[.146,stone,-1.214]]){
    k.add(new T.CylinderGeometry(r,r,.031,24),[0,.387,z],c,{rot:[Math.PI/2,0,0]})
  }
  for(const y of [.363,.41])tube(Array.from({length:21},(_,i)=>[(i-10)*.012,y+.024*Math.sin(i*Math.PI/10),-1.232]),.009,'#927951')
  for(const s of [-1,1]){
    for(const z of [-.426,-1.13]){
      box(.108,.934,.129,s*.75,.165,z,stones[1])
      box(.14,.06,.164,s*.75,.643,z,stones[0])
    }
    for(const y of [.141,.6])box(.026,.024,.703,s*.756,y,-.85,stones[1])
    for(const z of [-.641,-.909])k.within(new T.Matrix4().makeRotationY(s*Math.PI/2).setPosition(s*.746,0,z),windowBay)
  }
  // Staggered bedding joints in the older wall. Leave the wave intact.
  for(const [x,end,y,z] of [[-.724,-.292,.261,.044],[-.678,-.28,.595,.044],[-.589,-.309,.718,.048],[.607,.739,.553,.042]]){
    tube([[x,y,z],[(x+end)/2,y+.005,z],[end,y-.003,z]],.0028,'#b6a384')
  }
  // Paired wave grooves continue across the repaired opening.
  for(const [x,w,z] of [[-.646,.348,.043],[.606,.112,.041]]){
    for(const y of [.476,.507])tube(Array.from({length:14},(_,i)=>{
      const u=x+w*i/13
      return [u,y+.015*Math.sin(33*u),z]
    }),.005,'#947b58')
  }
  for(const [x,y] of [[-.482,.731],[-.486,.35],[.667,.381]]){
    tube([[x-.018,y+.063,.048],[x+.005,y+.027,.048],[x,y,.048],[x+.012,y-.039,.048]],.002,'#968568')
    for(const s of [-1,1])slab([[x,y-.005],[x+s*.034,y-.012],[x+s*.034,y+.012],[x,y+.005]],.056,.012,'#675746')
  }
  // Tapered voussoirs, timber double doors and original Keeper seal.
  for(let i=0;i<7;i++){
    const a=i*Math.PI/7+.022,b=(i+1)*Math.PI/7-.022
    const xy=(r,t)=>[r*Math.cos(t),.493+r*Math.sin(t)]
    slab([xy(.19,a),xy(.293,a),xy(.293,(a+b)/2),xy(.293,b),xy(.19,b)],.128+(i===2?.009:0),.197,stones[i%4])
  }
  for(const [r,z,c] of [[.19,.062,dark],[.162,.078,'#ba7336']]){
    box(2*r,.398,.019,0,.298,z,c)
    k.add(new T.CircleGeometry(r,26,0,Math.PI),[0,.497,z+.0095],c)
  }
  for(let i=-2;i<=2;i++){
    const h=.393+Math.sqrt(.162**2-(i*.055)**2)
    box(i===0?.007:.003,h,.004,i*.055,.102+h/2,.089,i===0?dark:trim)
  }
  for(const s of [-1,1])box(.018,.066,.018,s*.031,.295,.103,dark)
  for(const {width,z,top} of steps)box(width,.119,.08,0,top-.0595,z,'#dfcaa6')
  // Salvaged gallery. The pitched glazing sits between the roof rafters.
  box(.9,.04,.67,.172,.704,-.258,trim,[.17,0,0])
  box(.351,.021,.431,.438,.701,-.173,'#a8c6c2',[.17,0,0])
  for(const x of [.27,.39,.51,.612])box(.018,.027,.452,x,.714,-.165,trim,[.17,0,0])
  box(.365,.483,.025,.437,.386,-.259,'#714736')
  for(const x of [.272,.445,.606])box(.027,.543,.044,x,.386,.022,dark)
  for(const y of [.16,.618])box(.367,.052,.055,.443,y,.025,trim)
  for(const y of [.19,.397])box(.329,.018,.218,.444,y,-.108,trim)
  for(const [x,y,r] of [[.349,.201,.054],[.38,.408,.062],[.522,.408,.049]]){
    const profile=[[.58,0],[.98,.68],[1,1.12],[.48,1.49],[.63,1.56],[.63,1.75],[.4,1.75],[.4,1.4]]
    k.add(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*r)),12),[x,y,-.093],'#d88747')
    k.add(new T.TorusGeometry(r,.006,4,12),[x,y+r,-.093],stone,{rot:[Math.PI/2,0,0]})
  }
  k.within(new T.Matrix4().makeScale(.47,.47,.47).setPosition(.523,.187,-.077),()=>fossil(k))
}
function fossil(k){
  const {box,tube}=parts(k)
  box(.253,.172,.185,0,.035,0,stone)
  box(.286,.036,.208,0,.122,0,'#cdb08c')
  k.add(new T.CylinderGeometry(.126,.126,.075,22),[0,.251,0],'#deb57a',{rot:[Math.PI/2,0,0]})
  tube(Array.from({length:38},(_,i)=>[.0032*i*Math.cos(i*.31),.251+.0032*i*Math.sin(i*.31),.042]),.009,trim)
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7
    box(.009,.04,.009,.099*Math.sin(a),.251+.099*Math.cos(a),.04,'#af804e',[0,0,-a])
  }
}
const downhill=.133
const board=[-.564,.246-downhill,.049]
function fieldKit(k){
  const {box,tube}=parts(k)
  // Survey level on splayed timber legs.
  const x=.593,z=-.127
  for(let i=0;i<3;i++){
    const a=i*2.094
    tube([[x,.246,z],[x+.052*Math.cos(a),.11,z+.052*Math.sin(a)],[x+.11*Math.cos(a),-.08,z+.11*Math.sin(a)]],.01,trim)
  }
  box(.084,.029,.074,x,.25,z,'brass')
  box(.046,.045,.045,x,.277,z,dark)
  for(const [dx,r,len,c] of [[0,.024,.148,'#38716c'],[-.073,.028,.024,'brass'],[.079,.017,.03,dark],[-.087,.021,.007,'#254455']]){
    k.add(new T.CylinderGeometry(r,r,len,12),[x+dx,.303,z],c,{rot:[0,0,Math.PI/2]})
  }
  // Numbered measuring staff and a banded specimen case.
  k.within(new T.Matrix4().makeTranslation(0,-downhill,0),()=>{
    box(.022,.44,.019,-.405,.152,-.162,'cream')
    for(let i=0;i<6;i++)box(.024,.024,.022,-.405,.034+i*.05,-.162,'#b64b30')
    box(.19,.212,.131,-.555,-.0245,-.13,'#48675b')
    box(.195,.022,.136,-.555,.093,-.13,'#657e64')
    for(const u of [-.06,.06])box(.015,.114,.14,-.555+u,.052,-.13,trim)
    box(.032,.035,.01,-.555,.075,-.059,'brass')
    for(const u of [-.1,.1])box(.027,.38,.027,board[0]+u,.048,board[2],trim)
  })
  box(.329,.205,.027,...board,dark)
  box(.352,.023,.065,board[0],.353-downhill,board[2],trim)
}
function fieldSign(){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=448
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#ffe6b3';ctx.fillRect(0,0,768,448)
  ctx.fillStyle='#375852';ctx.fillRect(0,0,768,137)
  ctx.fillStyle='#fff2cb';ctx.textAlign='center';ctx.font='bold 94px serif'
  ctx.fillText('FOSSIL SITE',384,104)
  ctx.strokeStyle='#89532b';ctx.lineWidth=13
  ctx.beginPath()
  for(let i=0;i<165;i++){
    const a=i*.088
    ctx.lineTo(166+.76*i*Math.cos(a),282+.76*i*Math.sin(a))
  }
  ctx.stroke()
  ctx.fillStyle='#784626';ctx.font='bold 69px sans-serif';ctx.fillText('DIG  05',517,264)
  ctx.fillRect(344,298,337,7)
  for(let i=0;i<15;i++)ctx.fillRect(348+i*23,303,7,i%2?29:57)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}
function trench(k){
  fieldKit(k)
  const {box,tube}=parts(k)
  const bone='#f7e0b0',amber='#dcbb87',rope='#e8be7f'
  function pebble(x,y,z,w,h,d,c,angle=0){
    k.add(new T.DodecahedronGeometry(1),[x,y,z],c,{scale:[w,h,d],rot:[0,angle,0]})
  }
  // Each course has its own chipped corners.
  for(const [i,c] of ['#876046','#ad734c','#c9905a','#9e6845','#ce9964'].entries()){
    const y=[-.339,-.15,-.088,-.044,-.017][i],h=[.191,.065,.048,.03,.019][i]
    const a=.39-i*.003,b=.178+i*.002
    const profile=new T.Shape([[-a+.044,-b],[a-.032,-b+.006],[a,-b+.04],[a,b-.028],[a-.041,b],[-a+.038,b],[-a,b-.033],[-a,-b+.042]].map(v=>new T.Vector2(...v)))
    k.add(new T.ExtrudeGeometry(profile,{depth:h,bevelEnabled:false}),[0,y,0],c,{rot:[-Math.PI/2,0,0]})
  }
  for(let i=0;i<37;i++){
    const x=.34*Math.sin(3.79*i),z=(i%2?1:-1)*(.137+.017*Math.cos(i*7))
    const r=.012+.014*(1+Math.sin(i*2.8))
    pebble(x,.003,z,r,.55*r,.66*r,['#ba8656','#e3bb7c','#986548'][i%3],i)
  }
  // A curved chain of vertebrae, paired ribs and flattened paddles.
  const spine=x=>.016*Math.sin(x*15)-.014
  for(let i=0;i<24;i++){
    const x=-.254+i*.024,r=.017-.011*Math.max(0,(i-13)/10)
    pebble(x,.024,spine(x),.016,r,r*1.18,i%3?bone:amber)
  }
  for(let i=0;i<8;i++){
    const x=-.122+i*.032,z=spine(x),span=.059+.039*Math.sin((i+.35)*Math.PI/8)
    tube(Array.from({length:11},(_,j)=>{
      const a=Math.PI*j/10
      return [x+.015*Math.abs(Math.cos(a)),.004+.049*Math.sin(a),z+span*Math.cos(a)]
    }),.0085,bone)
  }
  for(const sign of [-1,1]){
    for(const x of [-.151,.134]){
      const end=x+.047
      tube([[x,.016,spine(x)],[x-.007,.017,sign*.053],[end,.011,sign*.085]],.009,amber)
      for(let i=0;i<3;i++)pebble(end+.013*i,.014,sign*(.097-.012*i),.024,.008,.007,bone,-sign*.54)
    }
  }
  pebble(-.279,.028,.002,.055,.036,.049,bone)
  pebble(-.328,.019,-.003,.04,.021,.026,amber)
  for(const s of [-1,1])pebble(-.291,.052,.002+s*.024,.016,.009,.012,'#694c38')
  // Paired survey pegs and a sagging rope. Leave the museum-facing edge open.
  const posts=[[-.357,.149],[-.357,-.149],[0,-.157],[.357,-.149],[.357,.149]]
  posts.forEach(([x,z],i)=>{
    box(.022,.173,.022,x,.045,z,trim)
    box(.025,.012,.025,x,.103,z,rope)
    if(i){
      const [u,v]=posts[i-1]
      tube([[u,.102,v],[(u+x)/2,.066,(v+z)/2],[x,.102,z]],.0045,rope)
    }
  })
  for(const [x,z] of [[-.208,-.112],[.254,.101]]){
    box(.005,.087,.005,x,.046,z,dark)
    box(.043,.025,.005,x+.02,.078,z,'#cd5831')
  }
  // Shallow wooden sieve, sorted finds and a brush on the right.
  box(.176,.016,.151,.49,-.002,0,trim)
  box(.15,.007,.127,.49,.009,0,'#e4bb82')
  for(const s of [-1,1]){
    box(.012,.047,.15,.49+s*.082,.018,0,dark)
    box(.156,.047,.01,.49,.018,s*.07,trim)
    box(.022,.137,.022,.49+s*.066,-.075,0,dark)
  }
  for(let i=0;i<4;i++)pebble(.44+i*.029,.023,.016*Math.sin(i*5),.016,.012,.014,bone,i)
  box(.126,.011,.012,.484,.047,.047,trim,[0,.22,0])
  box(.033,.016,.021,.548,.047,.033,'#f0ce89',[0,.22,0])
}
export default function MuseumExterior(){
  const sign=useMemo(fieldSign,[])
  const seal=useMemo(engravedDisc,[])
  const groups=useMemo(()=>[weatherStone(compose(hall)),compose(fossil),compose(trench)],[])
  return [door,museumPoint(.89,-.07),fossilBed].map((n,i)=>
    <Frame key={i} n={n} fwd={front} rad={i===2?fossilLevel:undefined}><primitive object={groups[i]}/>
      {i===2 && <mesh position={[board[0],board[1],board[2]+.015]}>
        <planeGeometry args={[.303,.176]}/><meshBasicMaterial map={sign}/>
      </mesh>}
      {i===0 && <>
        <mesh geometry={seal} position={[0,.729,.144]}><meshStandardMaterial vertexColors/></mesh>
        <mesh position={[.443,.388,.025]}><planeGeometry args={[.322,.422]}/><meshBasicMaterial color="#f3e9bf" transparent opacity={.15} depthWrite={false}/></mesh>
      </>}</Frame>)
}
