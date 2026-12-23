// Review draft only: "now" beside "new" for each ground action.
const ACTS=[['Walk',4],['Dash',2.6],['Forage',4.4],['Eat',4.4],['Scratch',3.8],['Look out',3.9],['Wave',3.9],['Stretch',4.2],['Nap',2.6]]
export const starts=ACTS.map((_,i)=>ACTS.slice(0,i).reduce((s,a)=>s+a[1],0)),total=ACTS.reduce((s,a)=>s+a[1],0),names=ACTS.map(a=>a[0]),lengths=ACTS.map(a=>a[1])
// now, then the new set at two tempos (1 = the speed of the last clip)
const TEMPO=[.55,.75]
export function cmp({M,FM,TH,V,sc,w,H}){
  const n=V(0,1,0),X=V(1,0,0),ground=new TH.Mesh(new TH.CircleGeometry(14,60).rotateX(-Math.PI/2),new TH.MeshToonMaterial({color:'#8fbf62'}));sc.add(ground)
  const old=FM.forestMonkey('capuchin');sc.add(old.root);const cast=TEMPO.map(()=>M.agile(sc)),acts=M.groundActs(n),mv=M.moveSet({n,x:X,side:V(0,0,1),wood:[]})
  const dots=new TH.InstancedMesh(new TH.CircleGeometry(.012,8).rotateX(-Math.PI/2),new TH.MeshBasicMaterial({color:'#7bab52'}),900),m=new TH.Matrix4();for(let i=0;i<900;i++)dots.setMatrixAt(i,m.makeTranslation(-7+14*((i*.618)%1),.002,Math.cos(i*3.7)*.9));sc.add(dots)
  const shade=[0,1,2].map(()=>{const s=new TH.Mesh(new TH.CircleGeometry(.075,24).rotateX(-Math.PI/2),new TH.MeshBasicMaterial({color:'#3d5a2b',transparent:true,opacity:.3}));sc.add(s);return s})
  const base=[-5,0,5],cam=base.map(()=>new TH.PerspectiveCamera(30,(w/3)/H,.02,20));let clock=0,last=-1
  const oldName={Forage:'forage',Eat:'eat',Scratch:'scratch','Look out':'look',Wave:'wave',Stretch:'stretch',Nap:'nap'}
  function tick(t,dt){
    let i=ACTS.length-1;while(i&&t<starts[i])i--;const u=t-starts[i],[name,len]=ACTS[i];if(i!==last){last=i;for(const a of cast)a.S.fresh=true}
    const move=name==='Walk'||name==='Dash',yaw=.5,f=move?X:V(Math.sin(yaw),0,Math.cos(yaw)),speed=name==='Walk'?.3:.52,cx=[...base]
    old.root.position.set(base[0]+(move?u*speed-.5:0),.002,0);old.root.quaternion.setFromUnitVectors(V(0,0,1),f);if(move)cx[0]=old.root.position.x
    if(move)old.move(t,{mode:name==='Walk'?'walk':'run',distance:u*speed*1000});else old.activity(t,oldName[name],Math.min(.99,u/len),1)
    cast.forEach((A,k)=>{const v=u*TEMPO[k],o=V(base[k+1],0,0);if(move){const P=mv.bound(M.groundLane(V(base[k+1]-.7,0,0),X,4,n),0,1,v+.4,name==='Walk'?.4:1.0,name==='Walk'?M.WALK:M.DASH);if(name==='Walk')P.look=X.clone().applyAxisAngle(n,.4*Math.sin(v*2));A.set(P,dt,t);cx[k+1]=A.S.p.x}
      else A.set({Forage:acts.forage,Eat:acts.eat,Scratch:acts.scratch,'Look out':acts.lookout,Wave:acts.wave,Stretch:acts.stretch,Nap:acts.nap}[name]({o,f},v),dt,t)})
    cam.forEach((c,k)=>{shade[k].position.set(cx[k],.003,0);c.position.set(cx[k]+.04,.25,.8);c.lookAt(cx[k],.108,0)})
  }
  return {at(t){if(last<0)tick(0,1/60);while(clock<t-1e-6){const dt=Math.min(1/60,t-clock);clock+=dt;tick(clock,dt)}return cam.map((c,k)=>[c,Math.round(k*w/3),0,Math.round(w/3),H])}}
}

// One monkey from the path to the bough while three others carry on around him. Every pose comes from the same rig.
export async function flow({M,C,TH,V,sc,w,H}){
  const K=await import('../src/art/trees/kit.js'),n=V(0,1,0),X=V(1,0,0),Z=V(0,0,1),lerp=TH.MathUtils.lerp
  sc.background=new TH.Color('#cfe3ea');sc.add(new TH.Mesh(new TH.CircleGeometry(8,60).rotateX(-Math.PI/2),new TH.MeshToonMaterial({color:'#6fa84e'})))
  const F=new TH.Group();F.position.set(.78,0,0);F.rotation.y=Math.PI;F.scale.setScalar(1.08);sc.add(F);F.updateMatrix();const G=K.treeGeo('treeCamphor',0,{grove:true}),m=K.worldTreeMaterials('treeCamphor');F.add(new TH.Mesh(G.body,m.body),new TH.Mesh(G.outline,m.outline))
  const back=new TH.Group();back.position.set(-1.25,0,-1.1);back.rotation.y=2;back.add(new TH.Mesh(G.body,m.body),new TH.Mesh(G.outline,m.outline));sc.add(back)
  const bg=C.boughs(2,3,.5,true),mesh=C.boughMesh(bg.k);F.add(mesh);const curve=bg.curves[0],L=curve.getLength()*1.08,bough={L,at:(u,h=0)=>{const q=curve.getPointAt(Math.min(1,Math.max(0,u)));q.y+=lerp(.047,.021,u**.85)*h;return q.applyMatrix4(F.matrix)}}
  const wood=C.bark().wood,mv=M.moveSet({n,x:X,side:Z,wood}),act=M.groundActs(n),[a,b,c,d]=[0,1,2,3].map(()=>M.agile(sc)),st={},flat=(o,L=2)=>M.groundLane(o,X,L,n)
  const shade=[0,1,2,3].map(()=>{const s=new TH.Mesh(new TH.CircleGeometry(.072,24).rotateX(-Math.PI/2),new TH.MeshBasicMaterial({color:'#2f4a22',transparent:true,opacity:.28}));sc.add(s);return s})
  const cam=new TH.PerspectiveCamera(36,w/H,.02,30);let clock=0,started=false
  const land=(p,u)=>{const r=n.clone().cross(X);return {p:p.clone().addScaledVector(n,.058-.016*Math.sin(Math.PI*u)),q:a.S.q.clone().slerp(new TH.Quaternion().setFromAxisAngle(r,.75).multiply(new TH.Quaternion().setFromUnitVectors(Z,X)),.5),look:X,lookUp:n,squash:.12*Math.sin(Math.PI*u),plant:[1,1,1,1],hand:[-1,1].map(i=>p.clone().add(V(.06,.0125,0)).addScaledVector(r,i*.022)),foot:[-1,1].map(i=>p.clone().add(V(-.012,.0125,0)).addScaledVector(r,i*.026))}}
  function lead(t,dt){
    if(t<.7)a.set(mv.bound(flat(V(-1.3,0,.12)),0,1,t,1.0,M.DASH),dt,t)
    else if(t<1.2)a.set(act.roll({o:V(-.6,0,.12),f:X},t-.7,.3,.5),dt,t)
    else if(t<1.32)a.set(land(V(-.28,0,.12),(t-1.2)/.12),dt,t)
    else if(t<1.66){st.from??=a.S.p.clone();a.set(mv.leap(st.from,V(.02,.058,.12),.11,(t-1.32)/.34,X),dt,t)}
    else if(t<1.82)a.set(land(V(.03,0,.12),(t-1.66)/.16),dt,t)
    else if(t<3.5)a.set(act.forage({o:V(.05,0,.12),f:V(.75,0,.65)},t-1.82,1),dt,t)
    else if(t<4.6)a.set(act.lookout({o:V(.05,0,.12),f:V(.6,0,.8)},t-3.5,2),dt,t)
    else if(t<5.06)a.set(mv.bound(M.groundLane(V(.03,0,.12),V(1,0,.16).normalize(),2,n),0,1,t-4.6,1.0,M.DASH),dt,t)
    else {const ang=-1.2;if(!st.top){if(t<5.24){st.jump??=a.S.p.clone();const P=mv.scramble(F,ang,.17,.6,0);const Q=mv.leap(st.jump,P.p,.05,(t-5.06)/.18,X);a.set(Q,dt,t)}
        else {const P=mv.scramble(F,ang,.17,.6,t-5.24,6.2);if(P.done){st.top=t;st.off=a.S.p.clone()}else a.set(P,dt,t)}}
      if(st.top){const r=t-st.top,x=V(-1,0,0),spot=bough.at(.62,.96);if(r<.3)a.set(mv.leap(st.off,spot.clone().addScaledVector(n,.055),.06,r/.3,x),dt,t);else if(r<.46)a.set(mv.crouch(bough,.62,x,Math.sin(Math.PI*(r-.3)/.16)),dt,t);else a.set(act.wave({o:bough.at(.62,.62),f:V(-.45,0,.9)},Math.min(2.2,r-.46)),dt,t)}}
  }
  function tick(t,dt){
    lead(t,dt)
    b.set(t<3.1?act.eat({o:V(-.86,0,.36),f:V(.3,0,.95)},t+.4,3):t<5.2?act.scratch({o:V(-.86,0,.36),f:V(.3,0,.95)},t-3.1):t<7.2?act.lookout({o:V(-.86,0,.36),f:V(.85,0,.5)},(t-5.2)*.95,5):act.eat({o:V(-.86,0,.36),f:V(.3,0,.95)},t,3),dt,t)
    c.set(t<5.8?act.nap({o:V(-.06,0,-.5),f:V(.85,0,.5)},t+.8):act.stretch({o:V(-.06,0,-.5),f:V(.85,0,.5)},Math.min(2.3,t-5.8)),dt,t+1)
    d.set(t<5.8?act.groom({o:V(-.27,0,-.57),f:V(.95,0,.35)},t,2):act.lookout({o:V(-.27,0,-.57),f:V(.9,0,.5)},Math.min(2.1,t-5.8),1),dt,t+2);[a,b,c,d].forEach((k,i)=>{shade[i].position.set(k.S.p.x,.003+i*.0003,k.S.p.z);shade[i].material.opacity=.28*Math.max(.12,1-k.S.p.y*2)})
    const cx=lerp(-.36,.14,TH.MathUtils.smoothstep(t,3.6,5.4)),cy=lerp(.2,.49,TH.MathUtils.smoothstep(t,4.6,6.1));cam.position.set(cx,cy+.22,lerp(1.5,1.8,TH.MathUtils.smoothstep(t,4.4,6)));cam.lookAt(cx,cy,0)
  }
  return {at(t){if(!started){started=true;tick(0,1/60)}while(clock<t-1e-6){const dt=Math.min(1/60,t-clock);clock+=dt;tick(clock,dt)}return [[cam,0,0,w,H]]}}
}

// Silver: now beside new. The same moves at an older, heavier tempo.
const ELDER=[['Walk',4.4],['Forage',4.6],['Groom',4],['Rest',5.6],['Moon leaf',5.4],['Stretch',4.6]]
export function silver({M,FM,TH,V,sc,w,H}){
  const n=V(0,1,0),X=V(1,0,0);sc.add(new TH.Mesh(new TH.CircleGeometry(14,60).rotateX(-Math.PI/2),new TH.MeshToonMaterial({color:'#7fae58'})))
  const old=FM.forestMonkey('silver');sc.add(old.root);const A=M.agile(sc,'silver'),acts=M.groundActs(n),mv=M.moveSet({n,x:X,side:V(0,0,1),wood:[]}),from=ELDER.map((_,i)=>ELDER.slice(0,i).reduce((q,a)=>q+a[1],0))
  const dots=new TH.InstancedMesh(new TH.CircleGeometry(.012,8).rotateX(-Math.PI/2),new TH.MeshBasicMaterial({color:'#6b9a49'}),700),m=new TH.Matrix4();for(let i=0;i<700;i++)dots.setMatrixAt(i,m.makeTranslation(-5+10*((i*.618)%1),.002,Math.cos(i*3.7)*.9));sc.add(dots)
  const shade=[0,1].map(()=>{const s=new TH.Mesh(new TH.CircleGeometry(.078,24).rotateX(-Math.PI/2),new TH.MeshBasicMaterial({color:'#34502a',transparent:true,opacity:.3}));sc.add(s);return s})
  const cam=[0,1].map(()=>new TH.PerspectiveCamera(30,(w/2)/H,.02,20)),oldName={Forage:'forage',Groom:'groom',Rest:'contemplate','Moon leaf':'moonleaf',Stretch:'stretch'};let clock=0,last=-1
  function tick(t,dt){let i=ELDER.length-1;while(i&&t<from[i])i--;const u=t-from[i],[name,len]=ELDER[i];if(i!==last){last=i;A.S.fresh=true}
    const move=name==='Walk',f=move?X:V(Math.sin(.45),0,Math.cos(.45)),cx=[-3,3];old.root.position.set(-3+(move?u*.21-.45:0),.002,0);old.root.quaternion.setFromUnitVectors(V(0,0,1),f)
    if(move){cx[0]=old.root.position.x;old.move(t,{mode:'walk',distance:u*210});const P=mv.bound(M.groundLane(V(2.5,0,0),X,4,n),0,1,u*.48+.4,.4,{...M.WALK,bob:.005,lift:.018,wide:.03});P.look=X.clone().applyAxisAngle(n,.35*Math.sin(u*.8));A.set(P,dt,t);cx[1]=A.S.p.x}
    else {old.activity(t,oldName[name],Math.min(.99,u/len),4);const s={o:V(3,0,0),f};A.set({Forage:()=>acts.forage(s,u*.42),Groom:()=>acts.groom(s,u*.45),Rest:()=>acts.contemplate(s,u),'Moon leaf':()=>acts.moonleaf(s,u*.85),Stretch:()=>acts.stretch(s,u*.5)}[name](),dt,t)}
    cam.forEach((c,k)=>{shade[k].position.set(cx[k],.003,0);c.position.set(cx[k]+.04,.27,.86);c.lookAt(cx[k],.118,0)})}
  return {at(t){if(last<0)tick(0,1/60);while(clock<t-1e-6){const dt=Math.min(1/60,t-clock);clock+=dt;tick(clock,dt)}return cam.map((c,k)=>[c,k*w/2,0,w/2,H])}}
}
