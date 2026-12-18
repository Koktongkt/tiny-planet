// Time in seconds, travel in world units. The gait follows distance even on slow frames.
const {sin,cos,PI,max,min}=Math
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const ramp=(x,a,b)=>ease((x-a)/(b-a))
const pulse=(x,a,b,c,d)=>ramp(x,a,b)*(1-ramp(x,c,d))
export const duration={idle:3,look:2.5,eat:5.6,walk:3,trot:2,hop:1.1,sit:1.3,sleep:5,rest:4,rise:1.3,stretch:2.2,shake:1.6,bleat:1.5,greet:2.4}
export function bindSheep(root,index=0){
  const nodes={}
  root.traverse(o=>{if(o.name)nodes[o.name]=o})
  const {torso,coat,tail,head,mouth,call}=nodes
  const eyes=[nodes['eye-1'],nodes.eye1], ears=[nodes['ear-1'],nodes.ear1]
  const legs=[nodes['leg-1:-1'],nodes['leg-1:1'],nodes['leg1:-1'],nodes['leg1:1']]
  const offset=index*2.717
  return function pose(action,t,clock,travel=0,speed=0,wind=0,shorn=false){
    const time=clock+offset, a=action, span=duration[a], w=pulse(t,0,.32,span-.33,span)
    const sleeping=a==='sleep'?w:0
    const sit=a==='sit'?ease(t/span):a==='rise'?1-ease(t/span):a==='rest'||a==='sleep'?1:0
    const stretch=a==='stretch'?pulse(t,0,.8,1.3,2.2):0
    const hop=a==='hop'?pulse(t,0,.2,.78,1.1):0
    const u=min(1,max(0,(t-.21)/.54)), air=a==='hop'?4*u*(1-u):0
    const squash=hop*(1-air)
    // Tilt into the standing meadow grass. Keep the head anchored in the fleece.
    const eating=a==='eat', down=eating?pulse(t,.28,1.13,2.23,2.98):0
    const nibble=eating?pulse(t,1.03,1.24,2.14,2.37):0
    const chew=eating?pulse(t,2.12,2.54,4.86,5.36):0
    const jaw=t*11.4+.55*sin(t*3.2)+offset, bite=nibble*sin(16*t+offset)
    const look=a==='look'?w*sin(t*2.25):0
    const greet=a==='greet'?w:0
    const shake=a==='shake'?w:0, bleat=a==='bleat'?w:0
    const stride=travel*2*PI/.159, gait=min(1,speed/.12), trot=ramp(speed,.16,.31)
    const lift=gait*(.003+.004*trot)*(.5-.5*cos(2*stride))
    const breath=sin(time*2.72)*.009*(1-sleeping)+sleeping*.014*sin(time*1.65)
    const bounce=air*.078+lift
    torso.position.y=bounce-.043*sit
    torso.rotation.set(.07*down+.12*stretch-.04*air,shake*.09*sin(t*21),gait*.026*sin(stride))
    coat.scale.set(1+.07*squash+.06*sit+breath*.5,1+breath-.1*squash-.06*sit+.04*air,1+breath*.4)
    if(shorn)coat.scale.multiplyScalar(.975)
    coat.rotation.set(0,.095*shake*sin(t*21-1),.036*shake*cos(t*21))
    coat.position.y=.145-.013*squash+.006*sit
    head.position.set(.006*look,.145-.018*down-.017*sleeping-.006*stretch+.004*bleat+.0025*bite+.002*sin(time*2.72)+.0016*chew*cos(jaw),.143+.021*greet+.009*stretch)
    head.rotation.set(-.18+.55*down+.37*sleeping+.28*stretch-.18*bleat+.034*bite+.022*chew*cos(jaw)+.024*gait*sin(stride*2-.6),
      .18*(1-down)+.46*look+.31*shake*sin(t*21+.8)-.18*greet,
      .25*(1-.7*down)+.13*look+.07*shake*cos(t*21)-.12*bleat+.06*sin(time*1.3)*chew)
    const blink=pulse((time+1.9+.48*sin(time*.83))%3.95,0,.085,.12,.225)
    for(let i=0;i<2;i++){
      eyes[i].scale.y=1-.92*max(blink,sleeping)
      const flick=pulse((time+1.1+i*2.73)%5.83,0,.11,.15,.4)
      ears[i].rotation.z=(i?1:-1)*(.35*flick+.12*bleat+.16*down-.21*sleeping+.15*air+.09*gait*sin(stride*2-1)+.27*shake*sin(t*21-1.3)+wind*.075*sin(time*7+i))
    }
    tail.rotation.y=.48*sin(time*14)*pulse(time%4.4,0,.25,1,1.34)+.23*gait*sin(stride-.9)+.28*shake*sin(t*21-2)
    tail.rotation.x=.12*gait*cos(stride)+.23*air
    const open=chew*(.5-.5*cos(jaw))+nibble*(.5-.5*sin(t*16+offset))
    mouth.position.x=.003*chew*sin(jaw)+.001*bite
    mouth.position.y=-.012-.0023*open
    mouth.scale.set(1-.16*open,1+.12*open,1)
    mouth.rotation.z=.115*chew*sin(jaw)
    call.visible=bleat>.01||open>.12
    call.scale.set(.005*bleat+.0037*open,.006*bleat+.0025*open,.002)
    call.position.set(0,-.006*bleat-.001*open,.001*open)
    for(let i=0;i<4;i++){
      const front=i%2, side=i<2?-1:1
      const angle=stride+PI*(i>=2?1:0)+front*PI*(.56+.44*trot)
      const swing=sin(angle)*gait, foot=max(0,cos(angle))*gait
      const leg=legs[i]
      leg.position.z=(front?1:-1)*(.083-.044*sit)
      leg.position.y=.072+bounce-.043*sit-.008*squash
      leg.rotation.x=-swing*.37+(front?-1:1)*(.95*sit+.46*air)-front*stretch*.59
      leg.rotation.z=side*.13*sit
      leg.scale.y=(.072+lift-.015*foot-.043*sit-.008*squash)/(.072*cos(leg.rotation.x))
    }
  }
}
