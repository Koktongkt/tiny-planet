// Seconds in the existing action clock. Retiming stays inside each contact
// window so authored holds, props, events and end times stay synchronised.
const jobs={
  labelCheck:{duration:4,repeat:false,windows:[[0,1,.35],[1,2.7,-.22],[2.7,4,.26]],
    accents:[[.25,1.3,2.1,.13,.08,.02],[2.1,2.65,3.4,.08,-.08,-.02]]},
  hoe:{duration:2.6, repeat:true, windows:[
    [0,.94,-.30],[.94,1.404,-.68],[1.404,2.24,.38],[2.24,2.6,.25]
  ], accents:[
    // anticipation, peak, release, head pitch, head turn, shoulder roll
    [.35,1.07,1.47,.22,-.12,-.07],
    [1.404,1.58,2.27,.09,.09,.055],
  ]},
  plant:{duration:5.6,repeat:true,windows:[
    [.5,1.2,.42],[1.2,1.6,-.24],[1.9,2.3,-.45],
    [2.3,3,.42],[3,3.4,-.24],[3.7,4.1,-.45],[4.1,5.6,.32]
  ],accents:[
    [.3,.82,1.28,.06,-.18,.04],[.97,1.48,2.27,.07,.19,-.085],
    [2.16,2.69,3.1,.06,-.17,.04],[2.91,3.46,4.17,.08,-.21,.085],
    [4.2,5.06,5.58,-.21,.12,0],
  ]},
  teaPour:{duration:4.4,repeat:false,windows:[
    [0,.65,.32],[.75,1.45,-.4],[3.05,3.75,.32],[3.75,4.35,-.3]
  ],accents:[
    [0,.56,1.38,.095,.13,0],[.7,1.62,3.48,.11,.035,0],
    [3.16,3.96,4.4,-.075,-.21,0],
  ]},
}
function ease(x){return x*x*(3-2*x)}
export function workTime(action,time,strength=1){
  const job=jobs[action]
  if(!job||time<=0)return time
  const t=job.repeat?time%job.duration:time
  for(let i=0;i<job.windows.length;i++){
    const [a,b,bias]=job.windows[i]
    if(t>a&&t<b){
      const x=(t-a)/(b-a)
      return time+strength*(b-a)*bias*4*x*x*(1-x)*(1-x)
    }
  }
  return time
}
export function workPose(B,st){
  const job=jobs[st.act]
  if(!job||!st.actW||st.move>.05||st.talking)return
  const time=st.workTime??(st.act==='teaPour'?st.teaTime:st.farmTime)??0
  const t=job.repeat?time%job.duration:time
  for(let i=0;i<job.accents.length;i++){
    const [a,b,c,pitch,yaw,roll]=job.accents[i]
    if(t<=a||t>=c)continue
    const amount=st.actW*(st.workStrength??1)*ease(t<b?(t-a)/(b-a):(c-t)/(c-b))*(st.lessMotion?.25:1)
    B.head.rotation.x+=amount*pitch
    B.head.rotation.y+=amount*yaw
    B.chest.rotation.z+=amount*roll
  }
}

// Keep the simulation clock raw. Both the rig and its props sample that clock.
const approved={Mitsuki:['labelCheck',.75],Koharu:['labelCheck',.75],Tetsuo:['hoe',1],Sachi:['plant',.75],Shizuka:['teaPour',.75]}
export function installWork(st,name,reduced){
  if(st.contextual&&(name==='Mio'||name==='Nagi'||name==='Masaru')){
    st.lessMotion=reduced
    return ()=>{delete st.lessMotion}
  }
  const profile=approved[name]
  if(!st.contextual||!profile)return
  const [action,strength]=profile
  st.workStrength=strength
  st.lessMotion=reduced
  st.workPose=(B,state)=>{
    if(state.act===action)workPose(B,state)
  }
  st.sampleWork=(act,t)=>act===action?workTime(act,t,strength):t
  return ()=>{
    delete st.workPose
    delete st.workStrength
    delete st.sampleWork
    delete st.lessMotion
  }
}
