// Everything a monkey does in one place, on the agile rig: the same action works on the ground and on a bough.
// Glances are quick with long holds. `s` is seconds into the action at the action's own tempo, `len` its length.
import {Vector3,Quaternion,Euler,MathUtils} from 'three'
import {facing,clearPose} from './monkeyRig.js'
import {ease} from './monkeyMoves.js'

const {sin,cos,PI,max,min,abs,floor}=Math,MM=.001,lerp=MathUtils.lerp
const V=()=>new Vector3(),fw=V(),ri=V(),q=new Quaternion(),euler=new Euler()

export const personalities=['explorer','trickster','companion','shy','elder','daredevil','dawdler']
const days=[
  ['forage','look','leaf','eat','stretch','nap'],
  ['tail','leaf','scratch','eat','peek','nap'],
  ['groom','eat','stretch','look','yawn','nap'],
  ['peek','look','forage','groom','yawn','nap'],
  ['listen','leaf','groom','contemplate','stretch','nap'],
  ['lookout','roll','scratch','eat','tail','forage'],
  ['nap','yawn','eat','scratch','stretch','listen'],
]
export function monkeyDay(index,slot){const list=days[index];return list[slot%list.length]}

// Speeds, as shares of the first draft KT saw: calm for everyday things, lively for play and the trees.
const LIVELY=new Set(['roll','catch','distracted','bow','mischief','shake'])
export const tempo=(name,i,silver=i===4)=>(LIVELY.has(name)?.75:.55)*(silver?.82:1)*(1+.08*sin(i*2.4+1))
/** how fast this monkey travels compared with the approved lively pace */
export const pace=(i,silver=i===4)=>(silver?.7:1)*(1+.07*sin(i*3.1+.5))*(i===5?1.08:i===6?.92:1)

const bump=(u,a,b,k=.12)=>ease((u-a)/k)*ease((b-u)/k)
// hold a direction, then flick to the next
function glance(s,rate,seed){const p=s*rate+seed*1.7,i=floor(p),at=w=>sin(w*12.99+seed*7)*.72;return lerp(at(i-1),at(i),ease((p-i)/.14))}
/** F: { o: where it rests, f: facing, n: up, gaze: a direction to look, or null } */
export function act(P,name,F,s,len,seed=0,silver=false){
  clearPose(P);const {o,n}=F
  fw.copy(F.f).addScaledVector(n,-F.f.dot(n)).normalize();ri.crossVectors(n,fw)
  const at=(out,x,y,z)=>out.copy(o).addScaledVector(ri,x*MM).addScaledVector(n,y*MM).addScaledVector(fw,z*MM)
  // toward: a turn from the front (or from what it watches) and a rise
  const look=(yaw,rise=0)=>{
    P.look.copy(fw);if(F.gaze){const g=MathUtils.clamp(Math.atan2(F.gaze.dot(ri),F.gaze.dot(fw)),-1.15,1.15);yaw=MathUtils.clamp(yaw*.35+g,-1.25,1.25)}
    P.look.applyAxisAngle(n,yaw).addScaledVector(n,rise)}
  const hands=(x0,y0,z0,x1,y1,z1)=>{at(P.hand[0],x0,y0,z0);at(P.hand[1],x1,y1,z1)}
  const feet=(x0,y0,z0,x1,y1,z1)=>{at(P.foot[0],x0,y0,z0);at(P.foot[1],x1,y1,z1)}
  const body=(x,y,z,lean=0,yaw=0,roll=0)=>{at(P.p,x,y+1.2*sin(s*2.6+seed),z);facing(fw,n,P.q).multiply(q.setFromEuler(euler.set(lean,yaw,roll,'YXZ')))}
  P.up.copy(n);P.face.copy(fw);P.ground.copy(o);P.shade=1;P.wrap=silver
  P.trail=trail.set(.95,.42+.12*sin(s*2.3+seed),-.3+.25*sin(s*1.7+seed))
  // sitting is where everything starts and ends
  body(0,47,0,.05);hands(-24,24,46,24,24,46);feet(-36,13,40,36,13,40);P.plant[2]=P.plant[3]=true;look(glance(s,.8,seed))
  const all=ease(s/.35)*ease((len-s)/.35),g=glance(s,1.4,seed),wave=sin(s*15)
  switch(name){
    case 'forage':{
      const beat=s%1.7,rake=beat<1.05,nib=bump(beat,1.08,1.66,.1),w=s*4.6
      const dig=p=>{p%=1;return p<.6?[lerp(94,56,ease(p/.6)),0]:[56+38*ease((p-.6)/.4),26*sin(PI*(p-.6)/.4)]},[z1,y1]=dig(w),[z2,y2]=dig(w+.5)
      body(0,44+7*nib,-8+8*nib,.82-.62*nib,rake?.13*sin(w*PI):0)
      hands(rake?-18:-30,rake?13+y1:13,rake?z1:60,lerp(18,14,nib),lerp(rake?13+y2:13,92,nib),lerp(rake?z2:70,62,nib));P.plant[0]=!rake
      if(rake)P.look.copy(fw).applyAxisAngle(n,.16*sin(w*PI)).addScaledVector(n,-1.15);else look(g,.02)
      P.open=nib*(.35+.4*abs(sin(s*26)));break}
    case 'eat':{
      const beat=s%1.9,bite=bump(beat,.1,1.15),jaw=sin(s*21),y=lerp(48,88,bite),z=lerp(62,72,bite)
      body(0,47,0,.12+.08*bite,0,.05*sin(s*1.7));hands(-17,y+2*jaw,z,17,y-2*jaw,z);feet(-34,13+6*(1-bite)*max(0,sin(s*6)),42,34,13,42)
      if(bite>.4)P.look.copy(fw).addScaledVector(n,-.2-.05*abs(jaw));else look((1-bite)*g)
      P.open=bite*(.25+.6*abs(cos(s*21)));P.fruit.on=true;at(P.fruit.at,0,y+3,z+9);P.fruit.r[0]=s*2.4+sin(s*5);P.fruit.r[2]=.4
      P.fruit.s=max(.01,min(ease(s/.2),ease((len-s)/.2))*(1-.13*s/len));break}
    case 'scratch':{
      const k=bump(s%2.6,.08,2.3,.16),j=sin(s*46)
      body(-9*k,46,0,.1,.22*k,-.34*k);hands(-46,13,22,30,40,46);feet(-38,13,36,lerp(36,90,k)+4*j*k,lerp(13,94,k)+9*j*k,lerp(40,44,k)+7*j*k)
      P.plant[0]=true;P.plant[3]=false;look(.55*k,.1);P.shut=.9*k;P.open=.35*k;break}
    case 'groom':{
      const w=s*3.3+seed,pk=p=>{p%=1;return p<.5?[8*sin(p*2*PI),0,0]:[0,16*sin(PI*(p-.5)*2),-20*sin(PI*(p-.5)*2)]},A=pk(w),B=pk(w+.5),nib=bump(s%2.6,2.05,2.5,.1)
      body(0,47,0,.26,.06*sin(w*3));hands(-22+A[0],72+A[1],84+A[2],lerp(22+B[0],8,nib),lerp(64+B[1],92,nib),lerp(84+B[2],66,nib));look(.12*sin(w*2),-.2);P.open=.5*nib;break}
    case 'look':case 'idle':
      body(0,47,0,.06,.16*g);look(g*1.15,.05);P.open=.4*bump(s%3.4,.4,.8,.06);break
    case 'lookout':{ // up on the hind legs, a hand to the brow
      const up=bump(s,.12,len-.1,.13),spring=exp(s-.2),brow=up*ease((s-.45)*6)
      body(0,lerp(45,84+7*spring,up),4*up,lerp(.3,-.02,up),.35*g*up)
      hands(-34-6*up,lerp(24,70,up),lerp(46,20,up),lerp(24,62,up),lerp(24,lerp(66,152,brow),up),lerp(46,lerp(20,78,brow),up))
      feet(lerp(-36,-20,up),13,lerp(40,4,up),lerp(36,20,up),13,lerp(40,4,up));look(g*1.25*up,.12*up);P.squash=-.06*spring*up;P.wrap=silver&&up<.2;P.open=.5*bump(s,.5,1,.1);break}
    case 'listen':{ // one still, tilted head and a cupped ear
      const cup=all*ease((s-.3)/.25);body(4*cup,49,4*cup,.12*cup,0,-.09*cup)
      hands(-24,24,46,lerp(24,104,cup),lerp(24,136,cup),lerp(46,20,cup));look(.5*cup+.15*g,.08*cup);P.open=.35*bump(s,.4,.8,.08);break}
    case 'peek':{
      const lean=all*(.6+.4*sin(s*1.9));body(26*lean,48,6*lean,.1,0,-.3*lean);hands(-26,20,50,lerp(24,46,lean),13,40);P.plant[1]=lean>.3;look(-.25*lean,.02);P.open=.3*bump(s%2,.8,1.2,.08);break}
    case 'wave':{ // springs up, a whole-arm wave and little hops
      const up=bump(s,.08,len-.08),hop=max(0,sin(s*7.2))**2*up*(s<1.4?1:0)
      body(0,lerp(46,82,up)+26*hop,0,-.04*up,0,-.13*up+.05*wave*up);hands(-52,58+22*hop,18,lerp(30,124,up)+20*wave*up,lerp(30,168-7*abs(wave),up)+18*hop,20)
      feet(-20,13+22*hop,4,20,13+22*hop,6);P.plant[2]=P.plant[3]=hop<.05;look(0,.12);P.open=.95*up;P.wrap=silver&&up<.2;P.shade=1-.4*hop;break}
    case 'copycat':{ // the wave handed back, then the other hand joins in
      const up=all,two=ease((s-len*.45)/.2)*all,w=sin(s*9)
      body(0,lerp(47,60,up),0,-.03,0,.08*w*up);hands(lerp(-24,-116,two),lerp(24,150,two)+8*w*two,lerp(46,24,two),lerp(24,118,up)+12*w*up,lerp(24,154,up),lerp(46,24,up));look(.12*w,.1);P.open=.8*bump(s%1.6,.2,.9,.1);break}
    case 'stretch':case 'yawn':{
      const y=name==='yawn',k=ease(s/.45)*ease((len-s)/.3),fold=y?1:ease((s-len*.42)/.35),sh=bump(s,len-.75,len-.2,.08)*sin(s*48)
      const down=k*(1-fold),rise=y?k*bump(s,.2,len*.72,.35):0
      body(0,lerp(47,50,k)+6*rise,-14*down,lerp(.05,1.2,down)-.16*rise,0,.16*sh)
      if(y)hands(lerp(-24,-92,rise),lerp(24,128,rise),lerp(46,10,rise),lerp(24,96,rise),lerp(24,122,rise),lerp(46,6,rise))
      else{hands(-26,13+30*fold*k,lerp(46,112,down),26,13+30*fold*k,lerp(46,112,down));feet(-24,13,20-20*k,24,13,20-20*k);P.plant[0]=P.plant[1]=down>.5}
      look(.2*sh,.55*max(down,.7*rise));P.open=y?rise:bump(s,.35,1.15,.15);P.shut=y?rise:bump(s,.3,1.25,.15);P.squash=-.09*max(down,rise*.5);break}
    case 'nap':{ // chin on the hands, the slow breath of a real sleeper
      const k=ease(s/.7)*ease((len-s)/.6),br=sin(s*2.1);body(0,lerp(47,39,k)+1.6*br,-6*k,lerp(.05,.92,k),0,.2*k)
      hands(lerp(-24,-16,k),lerp(24,16,k),lerp(46,88,k),lerp(24,20,k),lerp(24,16,k),lerp(46,82,k));feet(-32,13,lerp(40,18,k),34,13,lerp(40,24,k));P.plant[0]=P.plant[1]=k>.6
      look(.35*k,-.25*k);P.shut=k;P.squash=.05*k+.02*br;P.trail=trail.set(1,-.1,.35);break}
    case 'contemplate':{
      const k=ease(s/.9)*ease((len-s)/.7),br=sin(s*1.3),up=bump(s%8,3.1,5.2,.5);body(0,46+2.2*br,0,-.02)
      hands(lerp(-24,-46,k),lerp(24,34,k)+br,lerp(46,36,k),lerp(24,46,k),lerp(24,34,k)+br,lerp(46,36,k));feet(-20,13,46,22,13,34);look(.25*up,-.12*k+.5*up);P.shut=k*(1-up);P.squash=.02*br;P.trail=trail.set(1,.05,.15);break}
    case 'tail':{ // catches its own tail tip and inspects it
      const hold=all*(.75+.25*sin(s*2.2));body(0,47,0,.12,.3*hold);hands(-20,30,50,lerp(24,58,hold),lerp(24,62,hold)+3*sin(s*9)*hold,lerp(46,48,hold));look(.75*hold,-.25*hold)
      if(!silver){at(P.p2,64,70,46);P.tail=P.p2}P.open=.3*bump(s%1.8,.5,.9,.08);break}
    case 'leaf':case 'mischief':case 'moonleaf':case 'inspect':{ // a leaf drifts down, is caught, studied and let go
      const prop=name==='moonleaf'?P.pale:P.leaf,found=name==='inspect',u=s/len*5,fall=ease(u/.9),grab=ease((u-.7)/.35),down=ease((u-(name==='mischief'?4.3:3.6))/.6),hold=grab*(1-down)
      const x=lerp(lerp(24,34,ease(u/.6)),lerp(10,18,down),grab),y=lerp(lerp(24,found?18:150,ease(u/.6)),lerp(84,22,down),grab),z=lerp(lerp(46,found?84:58,ease(u/.6)),lerp(76,92,down),grab)
      const jig=name==='mischief'?sin(s*11)*hold:0
      body(0,47+4*abs(jig),0,.06+.3*down+(found?.3*(1-grab):0),0,.05*jig);hands(lerp(-30,-14,hold),lerp(24,74,hold)+6*jig,lerp(44,72,hold),x+8*jig,y,z)
      prop.on=true;if(grab<.05)found?at(prop.at,30,16,88):at(prop.at,30+26*(1-fall)*sin(u*5),lerp(300,162,fall),62);else at(prop.at,x+4+8*jig,y+(down>.9?-8:12),z+7)
      prop.s=.9*ease(s/.2)*ease((len-s)/.25)+.001;prop.r[0]=found?1.3*(1-grab)-1.35*down:-1.35*down;prop.r[1]=.2*jig;prop.r[2]=(1-grab)*sin(u*5)*.8+.3*sin(s*1.4)*hold
      if(grab<.5)look(.1,found?-.8:.55);else look(.1*sin(s*1.1),lerp(-.28,-.7,down));P.open=name==='mischief'?.7*bump(u,1.4,3.4,.2):0;P.shut=.2*hold*(silver?1:0);break}
    case 'acorn':{ // reaches after something small, taps the ground, sits back pleased
      const k=all,tap=max(0,sin(s*9))*bump(s,.5,len*.6,.1);body(0,45,6*k,.5*k*(1-ease((s-len*.65)/.3)));hands(-26,13,54,lerp(24,22,k),13+22*tap,lerp(46,96,k));P.plant[0]=true;look(.05,-.75*k*(1-ease((s-len*.65)/.3)));P.open=.6*bump(s,len*.62,len*.8,.08);break}
    case 'catch':case 'distracted':case 'gust':{ // up and after it, a miss, and a look round
      const up=bump(s,len*.12,len*.62,.14),miss=bump(s,len*.62,len*.85,.1),side=sin(s*(name==='catch'?4.2:2.6)),blown=name==='gust'?all:0
      body(12*side*up,lerp(47,80,up)+14*max(0,sin(s*8))*up,8*up,.04-.12*up+.14*blown,.35*side*up,-.12*side*up)
      hands(lerp(-24,-46*(name==='distracted'?.6:1),up),lerp(24,120,up)+18*sin(s*8+1)*up,lerp(46,62,up),lerp(24,58+24*side,up),lerp(24,166,up)+12*sin(s*8)*up,lerp(46,60,up));feet(lerp(-36,-22,up),13,lerp(40,2,up),lerp(36,22,up),13,lerp(40,6,up))
      if(name==='gust')hands(-70,lerp(24,112,all),lerp(46,38,all),70,lerp(24,112,all),lerp(46,38,all))
      look(.6*side*all+.7*miss*sin(s*5),name==='gust'?-.1:.5*up);P.open=.8*up;P.shut=blown*.85+miss*.4;P.wrap=silver&&up<.2;break}
    case 'shake':{const k=all,j=sin(s*30)*k;body(3*j,47,0,.08,.16*j,.12*j);look(.55*j,-.05);P.shut=k;P.squash=.04*abs(j);break}
    case 'bow':{ // a play bow: chest down, rump up, tail going
      const k=all*(.75+.25*max(0,sin(s*5)));body(0,lerp(47,52,k),-12*k,lerp(.05,1.35,k));hands(-34,13,lerp(46,104,k),34,13,lerp(46,104,k));feet(-26,13,lerp(40,-10,k),26,13,lerp(40,-10,k));P.plant[0]=P.plant[1]=k>.4;look(.2*sin(s*3),.35*k);P.trail=trail.set(.6*sin(s*11)*k,.4,-1);P.wrap=false;P.open=.7*k;break}
    case 'companion':case 'friendship':{ // leans in, eyes half closed. Friendship also grooms
      const k=all,w=s*2.6,pick=name==='friendship'?max(0,sin(w*2)):0;body(10*k,47,0,.1*k,0,-.14*k)
      if(name==='friendship')hands(lerp(-24,-16,k),lerp(24,66,k)+6*pick,lerp(46,80,k),lerp(24,18,k),lerp(24,62,k)+10*pick,lerp(46,82,k))
      look(.22*k,-.08*k);P.shut=.7*k;break}
    default:break
  }
  return P
}
const trail=V(),exp=x=>x<=0?0:Math.exp(-7*x)*sin(20*x)
export const ACTIONS=['forage','eat','scratch','groom','look','idle','lookout','listen','peek','wave','copycat','stretch','yawn','nap','contemplate','tail','leaf','mischief','moonleaf','inspect','acorn','catch','distracted','gust','shake','bow','companion','friendship']
