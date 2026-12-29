import React,{useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Character, M, Merge, cel, spec, coreSDF } from '../../GhibliPerson.jsx'
import { reachHand } from '../../art/chibi/cartGrip.js'
import { makeFace } from '../../art/chibi/castFace.jsx'

const hair = '#342824', navy = '#364969', gold = '#efaf40', skin = '#f2bf96'
const shape = {
  headS:[.94,1.04,1], cheek:[0,-.022,.009,.048,.028,.034,.012,.021],
  chin:[-.045,.013,.026,.0155,.025,.014],
  midface:[[-.025,.045,.014,.008,.015,.005],[-.038,.024,.029,.017,.026,.008]],
}
const body = {...shape, head:1.35, headUp:.007, headStrict:.025, headInkScale:.55,
  girth:.86, bellyZ:.85, shoulder:.91, leg:1.23, torso:1.16, arm:1.33, armA:.26,
  legX:.80, legR:.86, hand:.94, handL:1.22, handMask:1.16, neckRadiusScale:.90, armStrict:true, ink:.0028}
const S = spec(body)
const Face = makeFace({kind:'shizuka',fy1:.023,shape,eyeS:1.10,blush:.4,featOff:{eyeDy:.0050,
  linerDown:.08,linerWing:true,eyeDx:.0007,browDy:.0065,brow:{color:'#51382b',span:1.28},mouthW:1.30,mouth:.006,glint:.85}})
const ball = new THREE.SphereGeometry(1,28,18)
const roundBox = new RoundedBoxGeometry(1,1,1,3,.12)
const tube = (pts,r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),20,r,6,false)
const lathe = pts => new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),64)
function Piece({geo=ball,color,...props}) {return <M geo={geo} mat={cel(color)} {...props}/>}

// The hairline opens above the brows and descends behind the ears. Curved ridges
// start at the part and wrap into the bun instead of radiating from the forehead.
function capPoint(a,t) {
  const side = Math.abs(Math.sin(a/2))
  const edge = .87+1.55*THREE.MathUtils.smoothstep(side,0,.88)+.045*Math.exp(-((side/.07)**2))
  const polar = .003+t*edge
  return new THREE.Vector3(.066*Math.sin(polar)*Math.sin(a),.003+.069*Math.cos(polar),
    -.003+.067*Math.sin(polar)*Math.cos(a))
}
function capGeometry(){
  const pts=[],ix=[]
  for(let j=0;j<=28;j++)for(let i=0;i<=84;i++){
    pts.push(...capPoint(i*2*Math.PI/84,j/28).toArray())
    const k=j*85+i
    if(i<84 && j<28)ix.push(k,k+85,k+1,k+1,k+85,k+86)
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
  return g
}
const cap=capGeometry()
const sweeps=[-1,1].flatMap(sign=>[0,1,2].map(lane=>{
  const pts=Array.from({length:21},(_,i)=>{
    const u=i/20,a=sign*(.025+u*(2.9-.18*lane))
    return capPoint(a,.84-.22*lane+.10*Math.sin(Math.PI*u)-.64*u**2).toArray()
  })
  return tube(pts,.00065)
}))
// Raised tapered sections gather from the nape and temples into the bun.
function gatheredSection(side,lane){
  const vertices=[],indices=[]
  for(let j=0;j<=28;j++)for(let k=0;k<=8;k++){
    const t=j/28,v=k/8
    const a=side*(.16+lane*.66+(2.80-lane*.66)*t)
    const mid=.97-.80*t+.06*Math.sin(Math.PI*t)
    const width=.12*Math.sin(Math.PI*t)
    const p=capPoint(a,mid+(v-.5)*width)
    const normal=new THREE.Vector3(p.x,p.y-.003,p.z+.003).normalize()
    p.addScaledVector(normal,.0002+.0023*Math.sin(Math.PI*v)*Math.sin(Math.PI*t))
    vertices.push(...p.toArray())
    if(j<28 && k<8){
      const n=j*9+k
      if(side>0)indices.push(n,n+1,n+9,n+1,n+10,n+9)
      else indices.push(n,n+9,n+1,n+1,n+9,n+10)
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
  return g
}
const sections=[-1,1].flatMap(side=>[0,1,2,3].map(lane=>gatheredSection(side,lane)))
function Hair({set}) {
  return <group ref={set('hair')} userData={{surfaceRole:'hair'}}><Merge>
    {[-1,1].map(d=><group key={d} position={[d*.057,-.016,.006]} rotation={[0,d*.4,0]}>
      <Piece color={skin} scale={[.009,.013,.008]}/>
      <Piece color="#da9d78" outline={false} position={[d*.003,0,.006]} scale={[.003,.006,.002]}/>
    </group>)}
    <Piece geo={cap} color={hair}/>
    {sections.map((geo,i)=><Piece key={i} geo={geo} color="#3d2e29" outline={false}/>)}
    {sweeps.map((geo,i)=><Piece key={i} geo={geo} color="#493831" outline={false}/>)}
    <Piece color={hair} position={[0,.060,-.039]} scale={[.035,.030,.030]} rotation={[-.28,0,0]}/>
    <Piece color="#40302b" position={[.004,.067,-.051]} scale={[.029,.021,.019]} rotation={[.25,.1,-.44]} outline={false}/>
  </Merge></group>
}
const waist=S.bellyY+.017, hem=.040
const robe=lathe([[0,hem],[.064,hem],[.065,hem+.003],[.063,waist-.027],[.059,waist+.006]])
const sash=lathe([[.060,waist-.012],[.064,waist-.011],[.0645,waist+.028],[.062,waist+.031],[.051,waist+.031]])
const cord=lathe([[.0645,waist+.006],[.066,waist+.0075],[.066,waist+.009],[.0645,waist+.010]])
const seam=tube([[-.041,hem+.002,.041],[-.038,.10,.043],[-.033,waist-.01,.044]],.0008)
const star = new THREE.Shape()
for(let i=0;i<16;i++){
  const a=i*Math.PI/8, r=i%2?.0014:.0072
  star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)
}
star.closePath()
const flower=new THREE.ShapeGeometry(star)
// Fit the crossover to the same torso surface used by the animated body.
function lapel(start,end,width,lift) {
  const vertices=[],indices=[]
  for(let row=0;row<=24;row++){
    const t=row/24, y=THREE.MathUtils.lerp(start[1],end[1],t)
    for(const side of [-1,1]){
      const x=THREE.MathUtils.lerp(start[0],end[0],t)+side*width/2
      let z=.085
      while(z>0 && coreSDF(S,x,y,z)>0)z-=.0004
      vertices.push(x,y-(S.bellyY+S.chestY)/2,z+lift)
    }
    const k=row*2
    if(row<24)indices.push(k,k+2,k+1,k+1,k+2,k+3)
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
  return g
}
const collarBands=[
  lapel([-.023,S.shY+.021],[.002,S.shY-.011],.008,.0015),
  lapel([.022,S.shY+.021],[-.027,waist+.027],.016,.0022),
  lapel([.017,S.shY+.021],[-.032,waist+.027],.0038,.0028),
]
function Collar(){return <>{collarBands.map((geo,i)=><Piece key={i} geo={geo} color={i===1?'#405373':'#f9ead3'} outline={false}/>)}</>}
function Robe({hipsY}) {
  return <group position={[0,-hipsY,0]}>
    <Piece geo={robe} color={navy} scale={[1,1,.88]}/>
    <Piece geo={seam} color="#283955" outline={false}/>
    {[[-.63,.070],[.54,.103],[-.21,.142],[1.65,.088],[2.52,.144],[-2.65,.091],[-1.46,.139]].map(([a,y])=>
      <Piece key={a} geo={flower} color="#66768c" outline={false} position={[.0665*Math.sin(a),y,.0587*Math.cos(a)]} rotation={[0,a,0]}/>)}
    <Piece geo={sash} color={gold} scale={[1,1,.91]}/>
    <Piece geo={cord} color="#b47b30" outline={false} scale={[1,1,.91]}/>
    <Piece color="#dda041" position={[0,waist+.008,.061]} scale={[.0048,.0048,.0028]}/>
    <Piece geo={roundBox} color="#cc8c33" position={[0,waist+.001,-.061]} scale={[.070,.038,.023]}/>
    <Piece geo={roundBox} color={gold} position={[0,waist+.013,-.066]} scale={[.078,.049,.030]}/>
  </group>
}
// A kimono cuff opens at the wrist. Its inner fold hangs below the hand.
function makeSleeve(side,trim=0){
  const cloth=trim ? lathe([[.0382,-.084],[.0406,-.080],[.0406-.0007*trim,-.080+.002*trim]]) : lathe([[.014,-.084],[.038,-.085],[.040,-.080],[.033,-.056],
    [.024,-.028],[.018,-.005],[.009,.008],[0,.009]])
  const positions=cloth.attributes.position
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i), y=positions.getY(i)
    const inner=THREE.MathUtils.smoothstep(-side*x,-.004,.036)
    const drop=.052*inner*THREE.MathUtils.smoothstep(-y,.032,.084)
    // Gather the hanging corner behind the wrist so it clears the obi.
    positions.setXYZ(i,x+side*.72*drop,Math.min(y,0)*1.15+Math.max(y,0)-drop,positions.getZ(i)-.55*drop)
  }
  cloth.computeVertexNormals()
  return cloth
}
const sleeves={L:makeSleeve(-1),R:makeSleeve(1)}
function Sleeve({side,trim}){
  const edging=React.useMemo(()=>trim ? makeSleeve(side==='L'?-1:1,trim) : null,[side,trim])
  return <Merge><Piece geo={sleeves[side]} color={navy} scale={[1,1,.94]}/>
    {edging && <Piece geo={edging} color="#62749a" outline={false} scale={[1,1,.94]}/>}
    <Piece geo={flower} color="#637591" outline={false} position={[0,-.071,.033]}/>
  </Merge>
}
const straps=[-1,1].map(d=>tube([[d*.016,-.016,.007],[d*.010,-.006,.014],[0,-.007,.027]],.0028))
function Sandal(){return <><Piece color="#654837" position={[0,-.029,.010]} scale={[.021,.005,.032]}/>
  {straps.map((geo,i)=><Piece key={i} geo={geo} color="#ac5141" outline={false}/>)}</>}
const paper=new THREE.Shape()
paper.absarc(0,0,.059,Math.PI*.18,Math.PI*.82,false)
paper.absarc(0,0,.021,Math.PI*.82,Math.PI*.18,true);paper.closePath()
const leaf=new THREE.ExtrudeGeometry(paper,{depth:.001,bevelEnabled:false,curveSegments:24})
const ribs=Array.from({length:11},(_,i)=>{
  const angle=Math.PI*(.18+.064*i)
  return tube([[0,0,0],[.021*Math.cos(angle),.021*Math.sin(angle),0],
    [.058*Math.cos(angle),.058*Math.sin(angle),0]],i===0||i===10?.0009:.00055)
})
const grass=[-.010,0,.009].flatMap(x=>[
  tube([[x,.034,.002],[x+.001,.042,.002],[x+.006,.049,.002]],.00045),
  tube([[x+.001,.041,.002],[x-.002,.044,.002],[x-.004,.047,.002]],.00055),
])
const fanFacing=new THREE.Quaternion(), fanParent=new THREE.Quaternion()
const fanTilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(.52,0,.10))
function Fan({st}) {
  const ref=useRef(),chest=useRef()
  useFrame(()=>{
    if(!ref.current)return
    ref.current.visible=st.act!=='teaPour' && !st.hobby
    const peek=st.act==='teaLaugh' ? pulse(teaPoseTime(st),0,.6,1.95,2.60) : 0
    ref.current.rotation.set(1.2,-.20,.13)
    if(peek>0){
      if(!chest.current){
        let joint=ref.current.parent
        while(joint && joint.name!=='chest')joint=joint.parent
        chest.current=joint
      }
      if(chest.current){
        ref.current.parent.getWorldQuaternion(fanParent).invert()
        chest.current.getWorldQuaternion(fanFacing).multiply(fanTilt).premultiply(fanParent)
        ref.current.quaternion.slerp(fanFacing,peek)
      }
    }
    ref.current.scale.x=st.act==='teaWelcome' ? .34 : 1.22
  })
  return st.studioBare ? null : <group ref={ref} userData={{surfaceRole:'prop'}} rotation={[1.2,-.20,.13]} position={[0,0,.005]} scale={1.22}><Merge>
  <Piece geo={leaf} color="#f6e6c5" outline={false}/>
  {grass.map((geo,i)=><Piece key={i} geo={geo} color="#ba9149" outline={false}/>)}
  {ribs.map((geo,i)=><Piece key={i} geo={geo} color={i%10?'#c49e6e':'#795637'} outline={false} position={[0,0,.0014]}/>)}
</Merge></group>}
const spout=lathe([[.008,0],[.006,.013],[.004,.028]])
const potHandle=new THREE.TorusGeometry(.015,.003,6,18,Math.PI)
const stream=new THREE.CylinderGeometry(.0016,.0011,1,6,1).translate(0,-.5,0)
const potQ=new THREE.Quaternion(), potParent=new THREE.Quaternion(), potEuler=new THREE.Euler(), spoutTip=new THREE.Vector3(), streamAt=new THREE.Vector3()
// The pot is held upright in her body's frame with the spout to the front, then tipped spout-down while she pours, so the
// pour reads from every side (a twist about the wrist barely moved it); a thin stream of tea falls from the spout at full tilt.
function Teapot({st}){
  const ref=useRef(),flow=useRef(),root=useRef()
  useFrame(()=>{
    const pot=ref.current
    pot.visible=st.act==='teaPour' && st.actW>.10
    flow.current.visible=false
    if(!pot.visible)return
    if(!root.current){let j=pot.parent;while(j && j.name!=='root')j=j.parent;root.current=j}
    const t=teaPoseTime(st), tip=pulse(t,1.0,1.7,2.9,3.6)
    if(root.current){
      pot.parent.getWorldQuaternion(potParent).invert()
      root.current.getWorldQuaternion(potQ).multiply(new THREE.Quaternion().setFromEuler(potEuler.set(.95*tip,Math.PI/2-.25,0,'XYZ'))).premultiply(potParent)
      pot.quaternion.copy(potQ)
    }
    const pouring=pulse(t,1.45,1.65,2.85,3.05)
    if(pouring>.05){
      pot.updateWorldMatrix(true,false)
      pot.localToWorld(spoutTip.set(-.031,.014,0))
      const f=flow.current, len=.065*pouring
      f.visible=true
      f.parent.worldToLocal(streamAt.copy(spoutTip))
      f.position.copy(streamAt)
      f.parent.getWorldQuaternion(f.quaternion).invert()
      f.scale.set(1,len/Math.max(f.parent.getWorldScale(spoutTip).y,1e-6),1)
    }
  })
  return <><group ref={ref} userData={{surfaceRole:'prop'}} visible={false} position={[-.012,.005,.015]}><Merge>
    <Piece color="#729486" scale={[.025,.020,.023]}/>
    <Piece color="#aec1a1" position={[0,.017,0]} scale={[.017,.005,.016]} outline={false}/>
    <Piece color="#6b8778" position={[0,.023,0]} scale={[.004,.004,.004]} outline={false}/>
    <Piece geo={spout} color="#729486" position={[-.018,.001,0]} rotation={[0,0,.9]}/>
    <Piece geo={potHandle} color="#785739" position={[.019,.004,0]} rotation={[0,0,-Math.PI/2]}/>
  </Merge></group>
  <group ref={flow} visible={false} userData={{live:true}}><Merge><Piece geo={stream} color="#c99a4a" outline={false}/></Merge></group></>
}
function pulse(t,a,b,c,d){
  return THREE.MathUtils.smoothstep(t,a,b)*(1-THREE.MathUtils.smoothstep(t,c,d))
}
function teaPoseTime(st){
  const t=st.teaTime||0
  return st.sampleWork?.(st.act,t)??t
}
function hostPose(action,B,mix,st,time){
  const t=teaPoseTime(st)
  if(action==='teaWelcome'){
    // "Irasshai!": the free right hand rises beside her face, palm out, and waves from the wrist (the fan stays folded at
    // the obi in the left), then a polite bow with both hands meeting in front of her thighs.
    const wave=pulse(t,0,.35,1.15,1.50), bow=pulse(t,1.25,1.75,2.15,2.75), flick=wave*Math.sin(10*t)
    mix(B.upR,'x',-.30-.62*wave-.12*bow);mix(B.foR,'x',-.70-1.10*wave+.10*bow)
    mix(B.upR,'z',.34*wave-.18*bow);mix(B.foR,'z',-.40*bow);mix(B.foR,'y',.35*flick)
    mix(B.upL,'x',-.42*(1-bow)-.12*bow);mix(B.foL,'x',-.94*(1-bow)-.60*bow);mix(B.foL,'z',.25+.15*bow);mix(B.upL,'z',.18*bow)
    mix(B.head,'z',-.10*wave);mix(B.head,'y',.06*wave)
    mix(B.chest,'x',.36*bow);mix(B.head,'x',.20*bow);mix(B.hips,'x',.06*bow)
  }else if(action==='teaPour'){
    const gather=pulse(t,0,.65,3.45,4.35),pour=pulse(t,.75,1.55,2.95,3.75)
    mix(B.chest,'x',.28*gather);mix(B.head,'x',.22*gather)
    mix(B.upR,'x',-.50-.57*pour);mix(B.foR,'x',-.65+.27*pour)
    mix(B.upL,'x',-.63*gather);mix(B.foL,'x',-1.30*gather)
    mix(B.foL,'z',.88*gather);mix(B.upL,'z',.64*gather);mix(B.upL,'y',.60*gather)
  }else if(action==='teaLaugh'){
    const lift=pulse(t,0,.6,1.95,2.60),giggle=lift*Math.cos(t*9)
    mix(B.upL,'x',-.52-.50*lift);mix(B.foL,'x',-1.08-.45*lift)
    mix(B.upL,'y',.57*lift);mix(B.foL,'z',.48*lift);mix(B.chest,'x',.06*giggle);mix(B.head,'z',.10*lift)
  }else if(action==='teaIdle'){
    // Holds the fan at the obi; every 11 s she lifts it to her collar and fans herself with small wrist flicks, glancing
    // aside, then a slow look round the room.
    const phase=time%11,fan=pulse(phase,1,1.6,3.6,4.3),flick=fan*Math.sin(phase*7.5)
    mix(B.upL,'x',-.42-.34*fan);mix(B.foL,'x',-.94-.55*fan)
    mix(B.foL,'z',.25+.10*fan+.16*flick);mix(B.foL,'y',.30*flick)
    mix(B.head,'y',.14*Math.sin(time*.52)-.10*fan);mix(B.head,'x',-.05*fan);mix(B.chest,'z',.035*Math.sin(time*.78))
  }else return false
  return true
}
const sleeveTarget=new THREE.Vector3(), handPosition=new THREE.Vector3()
export const SHIZUKA={name:'Shizuka',age:'adult',body,hair:{style:'chibi',c:hair},
  outfit:{type:'shirt',skin,top:navy,bottom:navy,acc:gold,acc2:'#fff0d9',bare:true,shoe:skin,shoeY:.023,legHem:hem,sleeve:'kimono'},
  walk:{rate:9.5,stride:.3,arm:.2,bounce:.004,sway:.02},
  ext:{Face,Hair,Sleeve,Coat:Collar,HipCloth:Robe,Boot:Sandal,HandL:Fan,HandR:Teapot,act:hostPose,
    life(bones,st){
      if(st.act==='teaPour'){
        const gather=pulse(teaPoseTime(st),0,.65,3.45,4.35)*(st.actW||0)
        if(gather>0){
          // Reach for the forward edge of the moving pouring sleeve.
          bones.upR.localToWorld(sleeveTarget.set(-.012,-.073,.024))
          bones.foL.localToWorld(handPosition.copy(S.hdL).sub(S.elL))
          reachHand(bones,S,'L',handPosition.lerp(sleeveTarget,gather))
        }
        return
      }
      if(st.studioBare || st.act?.startsWith('tea'))return
      const weight=1-(st.actW||0)
      bones.upL.rotation.x-=.42*weight
      bones.foL.rotation.x-=.94*weight
      bones.foL.rotation.z+=.35*weight
    }}}
export default function Shizuka(props){return <Character cfg={SHIZUKA} res={90} {...props}/>}
