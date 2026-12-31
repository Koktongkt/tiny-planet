import {integrate,SPR} from '../physics/springs.js'
// How the ground pushes back on her: slopes and jumps. Posture only.
// Speed, jump height, collisions and input stay with the controller.
// KT picked these angles from .6, 1 and 1.4 times their size.
const clamp=(x,r)=>Math.max(-r,Math.min(r,x))
const ease=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt))
const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}

// Knees give fast and straighten slowly. Seconds since touchdown, 0 to 1.
export const absorb=t=>t<0||t>.42?0:t<.08?smooth(t/.08):(1-smooth((t-.08)/.34))
export function makeFooting(reduced=false){
  const slope=SPR(),amount=reduced?.4:1
  let last=0,peak=0,since=9,force=0,float=0,rise=0
  return {
    get grade(){return slope.x},
    get landing(){return absorb(since)*force},
    get aloft(){return float},
    step(st,dt){
      if(!(dt>0))return
      const ground=st.footGround,air=st.air||0
      // Rise over run across a quarter of a unit, so pebbles don't rock her.
      const seen=ground&&st.move>.05?clamp((ground.height(.13)-ground.height(-.13))/.26,.7):0
      integrate(slope,seen||0,7,.9,dt) // no height yet counts as flat
      st.grade=ground?slope.x:0
      since+=dt
      if(air>.015){
        peak=Math.max(peak,air)
        rise=ease(rise,air>last?1:0,16,dt)
      }else if(peak){
        // A kerb is nothing. Her full jump is about .26 units.
        if(peak>.05){since=0;force=Math.min(1.25,.25+peak/.35)}
        peak=0
      }
      float=ease(float,air>.05&&!st.act?1:0,air>.05?14:22,dt)
      last=air
    },
    // Before foot contact: the solver keeps both boots on the slope.
    lean(B,st,flow){
      const s=amount,m=Math.min(1,st.move||0)*(1-float)
      const up=Math.max(0,slope.x)*m,down=Math.max(0,-slope.x)*m
      const tip=Math.min(.24,.46*up*s)-Math.min(.17,.36*down*s)
      B.chest.rotation.x+=tip;B.head.rotation.x-=.6*tip
      if(up>.02)for(const k of ['L','R'])B['up'+k].rotation.x*=1+.6*up*s
      if(down>.02){
        B.upL.rotation.z-=.42*down*s;B.upR.rotation.z+=.42*down*s
        B.foL.rotation.x-=.3*down*s;B.foR.rotation.x-=.3*down*s
      }
      if(flow)flow.sink+=Math.min(.02,.012*down*s+.004*up*s+.022*this.landing*s)
      return tip
    },
    // After contact: everything the solver does not own.
    pose(B,st,L,solved){
      const s=amount
      if(float>.01){
        const k=float*s,tuck=rise,open=1-rise
        for(const [c,sign] of [['L',-1],['R',1]]){
          B['th'+c].rotation.x-=k*((c==='L'?.62:.34)*tuck+.2*open)
          B['sh'+c+'n'].rotation.x+=k*((c==='L'?.95:.7)*tuck+.32*open)
          B['ft'+c].rotation.x+=k*(.28*tuck-.16*open)
          B['up'+c].rotation.z+=sign*k*(.42*tuck+.78*open)
          B['up'+c].rotation.x-=k*.3*tuck
          B['fo'+c].rotation.x-=k*.35
        }
        B.chest.rotation.x+=k*(.09*tuck-.05*open)
        B.head.rotation.x+=k*(-.06*tuck+.14*open) // eyes to the landing spot
      }
      const land=this.landing*s
      if(land>.005){
        B.chest.rotation.x+=.2*land;B.head.rotation.x-=.1*land
        B.upL.rotation.z-=.4*land;B.upR.rotation.z+=.4*land
        B.foL.rotation.x-=.3*land;B.foR.rotation.x-=.3*land
        if(!solved){
          const leg=-B.shLn.position.y-B.ftL.position.y,drop=Math.min(.03,.024*land)
          const a=Math.acos(1-drop/leg)
          B.root.position.y-=drop
          for(const c of ['L','R']){B['th'+c].rotation.x-=a;B['sh'+c+'n'].rotation.x+=2*a;B['ft'+c].rotation.x-=a}
        }
      }
      if(L&&since<.05&&force>.6){L.dust=1;L.dustSide=since<.025?'L':'R'}
    },
  }
}
