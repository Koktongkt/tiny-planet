import {Builder,MAT,mkOutline} from '../props/kit.js'
import {Group,Mesh,Vector3,Quaternion} from 'three'
import {reachHand} from '../art/chibi/cartGrip.js'
import {smooth} from './animalVisits.js'
const ink=mkOutline(.001)
function prop(draw){
  const k=new Builder({})
  draw(k)
  const {body,outline}=k.geos(),o=new Group()
  o.add(new Mesh(body,MAT))
  if(outline)o.add(new Mesh(outline,ink))
  o.visible=false
  return o
}
export function careProps(){
  const brush=prop(k=>{
    k.ball([.021,.008,.034],[0,0,0],'#b87342')
    k.ball([.009,.009,.029],[0,.006,.027],'#884b32')
    k.ball([.018,.009,.029],[0,-.008,0],'#ecd6a1')
  })
  const grass=prop(k=>{
    for(let i=-2;i<=2;i++)k.ball([.003,.021,.002],[i*.005,.008,0],i%2?'#84a537':'#9db947',{taper:-.8,rot:[-.65,0,-i*.27],out:false})
  })
  const tuft=prop(k=>{
    for(let i=-1;i<=1;i++)k.ball([.014,.014,.014],[i*.012,i===0?.007:0,0],'#fff8e8')
  })
  return {brush,grass,tuft}
}
export function hideProps(props){
  for(const o of Object.values(props)){o.visible=false;o.removeFromParent()}
}
const initialArm=new Quaternion(),initialForearm=new Quaternion(),wrist=new Vector3(),delta=new Vector3(),goal=new Vector3(),oldShoulder=new Quaternion(),oldElbow=new Quaternion()
function touch(B,S,side,weight){
  oldShoulder.copy(B['up'+side].quaternion)
  oldElbow.copy(B['fo'+side].quaternion)
  reachHand(B,S,side,goal)
  B['up'+side].quaternion.slerp(oldShoulder,1-weight)
  B['fo'+side].quaternion.slerp(oldElbow,1-weight)
}
export function playerPose(B,mix,st,t,w){
  const feed=st.actItem==='feed',brush=st.actItem==='brush'
  const depth=feed?.84:brush?.48:.54
  B.root.position.y-=.075*depth*w
  mix(B.root,'x',(brush?.11:.23)*depth);mix(B.chest,'x',(brush?.12:.26)*depth)
  mix(B.chest,'y',brush?-.48:-.32);mix(B.head,'y',brush?.41:.28)
  mix(B.head,'x',.12)
  for(const side of ['L','R']){
    mix(B['th'+side],'x',-depth*(side==='L'?1.22:.62))
    mix(B['sh'+side+'n'],'x',1.46*depth)
    mix(B['ft'+side],'x',-.24*depth)
  }
  mix(B.upR,'x',feed?-.95:-1.26);mix(B.foR,'x',-.27)
  mix(B.upL,'x',-.29);mix(B.foL,'x',-.48)
  st.actMood='calm'
}
// Contact points follow the actual animated skull or fleece, even on a slope.
export function careAnimation(job,model,props){
  const t=job.t, kind=job.kind, feed=kind==='feed',brush=kind==='brush'
  const w=smooth(t,0,.5)*(1-smooth(t,job.dur-.58,job.dur))
  const phase=t*6.5, stroke=Math.sin(phase), squeeze=w*(.5+.5*Math.cos(phase))
  const head=model.getObjectByName('head'),coat=model.getObjectByName('coat')
  head.rotation.y=head.rotation.y*(1-w)-(brush?0:.48)*w
  head.rotation.x+=w*(feed?.24+.025*Math.sin(t*14):-.085)
  head.rotation.z+=w*(feed?-.17:.07*stroke)
  head.position.z+=w*(feed?.009+.004*Math.sin(t*4):.003)
  head.position.y-=feed?.006*w:.004*squeeze
  for(const side of [-1,1]){
    const eye=head.getObjectByName('eye'+side)
    eye.scale.y*=1-(feed?.16:.92)*w
    head.getObjectByName('ear'+side).rotation.z+=side*.1*w*Math.sin(phase+side)
  }
  model.getObjectByName('tail').rotation.y+=.39*w*Math.sin(phase*2)
  coat.scale.y*=1-.034*squeeze
  if(feed){
    const lip=head.getObjectByName('mouth')
    lip.position.x+=.003*w*Math.sin(t*13)
    lip.scale.y+=.2*w*Math.cos(t*13)
    const jaw=head.getObjectByName('call')
    jaw.visible=w>.2
    jaw.scale.set(.003,.003*w*(.55+.45*Math.sin(t*13)),.002)
  }
  const anchor=brush?coat:head
  const p=job.contact
  if(brush)p.set(.132+.004*stroke,.078+.009*stroke,.022+.05*stroke)
  else if(feed)p.set(-.003,-.021,.065)
  else p.set(-.02+.022*stroke,.083-.005*squeeze,.039)
  const tool=brush?props.brush:feed?props.grass:null
  if(tool){
    if(tool.parent!==anchor)anchor.add(tool)
    tool.position.copy(p);tool.rotation.set(brush?.53:0,0,brush?-.94:0)
    tool.visible=w>.01
    tool.scale.setScalar(w*(feed?1-smooth(t,.9,job.dur-.52):1))
  }
  if(brush){
    job.tuft=props.tuft
    const u=smooth(t,job.dur-.94,job.dur-.16)
    job.transfer=u
    tool.scale.multiplyScalar(1-smooth(t,job.dur-1.1,job.dur-.87))
    props.tuft.visible=u>0&&u<1
    props.tuft.scale.setScalar(smooth(u,0,.17)*(1-smooth(u,.72,1)))

  }
  job.anchor=anchor
  job.weight=w
}
export function reachCare(job,B,S,w){
  if(!job?.anchor)return
  goal.copy(job.contact)
  if(job.kind==='brush'){goal.y+=.01;goal.x+=.012}
  job.anchor.localToWorld(goal)
  const brushReach=job.kind==='brush'
  const passing=job.transfer>0 && job.bag
  if(passing){
    job.bag.localToWorld(delta.set(.003,.038,.008))
    goal.lerp(delta,job.transfer)
    goal.y+=.022*Math.sin(Math.PI*job.transfer)
  }
  // Shift weight toward the front foot until the arm can reach without stretching.
  const strength=passing?1-smooth(job.t,job.dur-.16,job.dur):Math.min(w,job.weight)
  initialArm.copy(B.upR.quaternion);initialForearm.copy(B.foR.quaternion)
  for(let i=0;i<3;i++){
    touch(B,S,'R',1)
    B.foR.localToWorld(wrist.copy(S.hdR).sub(S.elR))
    const diff=delta.copy(goal).sub(wrist)
    if(diff.length()<.009)break
    const parent=B.root.parent
    diff.applyQuaternion(parent.getWorldQuaternion(oldShoulder).invert())
    const lean=Math.min(brushReach?.017:.12,Math.max(0,diff.z*3.4))*strength
    B.root.rotation.x+=lean
    B.root.position.y+=Math.max(-.013,Math.min(.009,diff.y*.7))*strength
    B.head.rotation.x-=lean*.72
  }
  touch(B,S,'R',1)
  B.upR.quaternion.slerp(initialArm,1-strength)
  B.foR.quaternion.slerp(initialForearm,1-strength)
  if(passing){
    if(job.tuft.parent!==B.foR)B.foR.add(job.tuft)
    job.tuft.position.subVectors(S.hdR,S.elR)
    if(job.transfer>.94&&B.foR.localToWorld(wrist.copy(job.tuft.position)).distanceTo(goal)<.065)job.stored=true
  }
  if(window.careTest){
    const tip=new Vector3().copy(S.hdR).sub(S.elR)
    B.foR.localToWorld(tip)
    window.careGap=tip.distanceTo(goal)
  }
  if(job.nudge){
    goal.set(0,.149,.089);job.nudge.localToWorld(goal)
    touch(B,S,'L',job.weight*.7)
  }
}

// A meadow has no bench edge for dangling feet. Keep heels out front.
export function sitInGrass(B,t,w){
  for(const [k,sign] of [['L',-1],['R',1]]){
    B['th'+k].rotation.x-=.26*w
    B['th'+k].rotation.z+=sign*.16*w
    B['sh'+k+'n'].rotation.x-=1.03*w
    B['ft'+k].rotation.x+=.69*w
  }
  B.head.rotation.y+=w*(.4+.12*Math.sin(t*.8))
  B.head.rotation.x+=w*.16
}
