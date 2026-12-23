// How a routed character turns, sets off and stops. Pure state and maths: the
// walker still owns routes, collisions and the wanted facing.
// Angles are radians about the planet normal, positive toward the character's +X.
const clamp=(x,r)=>Math.max(-r,Math.min(r,x))
const smooth=u=>u*u*(3-2*u)

// Top turning speed for a neutral walk of 2.15 steps a second, radians/s. KT picked 220 degrees/s.
export const TURN_RATE=220*Math.PI/180
const personal=pace=>Math.min(1.25,Math.max(.75,(pace||2.15)/2.15))

// Signed angle from one tangent to another about n.
export function headingGap(from,to,n){
  const x=from.y*to.z-from.z*to.y,y=from.z*to.x-from.x*to.z,z=from.x*to.y-from.y*to.x
  return Math.atan2(x*n.x+y*n.y+z*n.z,from.x*to.x+from.y*to.y+from.z*to.z)
}

// Turn state.facing toward want. Gather speed over about 0.12 s, then slow
// into the final angle without passing it. Returns the angle turned.
export function turnToward(state,want,n,dt,pace){
  const f=state.facing
  f.addScaledVector(n,-f.dot(n))
  if(f.lengthSq()<1e-8)f.copy(want)
  f.normalize()
  let gap=headingGap(f,want,n)
  // Finish a half turn the way it began instead of dithering at 180 degrees.
  if(Math.abs(gap)>2.9&&state.spin&&gap*state.spin<0)gap+=gap<0?2*Math.PI:-2*Math.PI
  const top=TURN_RATE*personal(pace)
  const goal=clamp(gap*9,top),spin=state.spin||0,gain=top/.12*dt
  state.spin=goal*spin>=0&&Math.abs(goal)<=Math.abs(spin)?goal:spin+clamp(goal-spin,gain)
  const step=clamp(state.spin*dt,Math.abs(gap))
  f.applyAxisAngle(n,step)
  state.gap=gap-step
  return step
}

// Face the way before walking it: hold for a turn over about 100 degrees,
// slow through a corner, full pace within 35.
export const aligned=gap=>{
  const a=Math.abs(gap)
  return a<.6?1:a>1.8?0:1-smooth((a-.6)/1.2)
}

// Speed as a share of the walk. Set off over one step, stop within most of one.
export function easePace(state,want,dt,pace=2.15){
  const now=state.pace||0
  state.pace=want>now?Math.min(want,now+dt*pace):Math.max(want,now-dt*pace*1.5)
  return state.pace
}
// Slow into the mark, with enough speed left to reach it.
export const arrival=(left,speed,pace=2.15)=>
  Math.min(1,Math.max(.25,Math.sqrt(3*pace*Math.max(0,left)/Math.max(.01,speed))))

// Small steps for turning on the spot. A planted foot keeps its world heading
// while the body turns over it; the other lifts, leads the turn and lands.
export function makePivot(){
  const feet=[{side:'L',x:-1,yaw:0,lift:0},{side:'R',x:1,yaw:0,lift:0}]
  let swing=null,from=0,u=0,last=null,weight=0
  return {
    feet,
    get weight(){return weight},
    step(dt,turned,gap,spin,still){
      if(!(dt>0))return
      if(!still){
        weight=Math.max(0,weight-dt*8)
        if(!weight){swing=last=null;for(const f of feet)f.yaw=f.lift=0}
      }else weight=Math.min(1,weight+dt*12)
      for(const f of feet)if(f!==swing)f.yaw=clamp(f.yaw-turned,.75)
      if(!swing&&still){
        const away=feet.reduce((a,b)=>Math.abs(b.yaw)>Math.abs(a.yaw)+(b===last?.001:0)?b:a)
        if(Math.abs(away.yaw)>(Math.abs(gap)>.15?.2:.06)){swing=away;from=swing.yaw;u=0}
      }
      if(swing){
        u=Math.min(1,u+dt/.2)
        const lead=clamp(gap,Math.min(.42,Math.abs(spin)*.1))
        swing.yaw=from+(lead-from)*smooth(u)
        swing.lift=Math.sin(Math.PI*u)**2
        if(u>=1){swing.lift=0;last=swing;swing=null}
      }
    },
    // Attention arrives first, then the shoulders, then the feet. Runs before
    // hand targets, so a basket or cane stays where the grip solver puts it.
    look(B,gap,amount=1){
      const k=weight*amount
      B.head.rotation.y+=clamp(gap*.45,.5)*k
      B.chest.rotation.y+=clamp(gap*.16,.18)*k
    },
    // Added after every other pose, so standing, listening and greeting all step.
    pose(B,S){
      if(!weight)return
      const k=weight,hip=Math.abs(S.hpL.x),leg=S.hipY-S.anY
      for(const f of feet){
        const th=B['th'+f.side].rotation,sh=B['sh'+f.side+'n'].rotation,ft=B['ft'+f.side].rotation
        // Twisting under a fixed foot also carries the hip forward or back.
        const reach=clamp(f.x*hip*Math.sin(-f.yaw)/leg,.3)*k
        const bend=.42*f.lift*k
        th.y+=f.yaw*k
        th.x-=bend+reach
        sh.x+=2*bend
        ft.x+=reach-bend
      }
    },
  }
}
