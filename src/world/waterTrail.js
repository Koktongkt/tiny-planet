// Planet-local unit normals. Trail samples own copies so steering cannot rotate old water.
import {Sphere, Vector3, BufferGeometry, BufferAttribute, DynamicDrawUsage} from 'three'

const count=40, tau=2*Math.PI
// The same 24 directions close every ring. Keep the final 2π sample too.
const circle=Array.from({length:25},(_,i)=>{
  const angle=tau*i/24
  return {angle,cos:Math.cos(angle),sin:Math.sin(angle)}
})
const tapers=Array.from({length:15},(_,i)=>Math.sin(Math.PI*(i/14)))
const point=()=>({n:new Vector3(),side:new Vector3(),t:-Infinity,life:1,power:0})
export function track(width,length,life,spread){
  return {width,length,life,spread,history:Array.from({length:count},point),
    head:0,last:-Infinity,lastMotion:-Infinity,tip:point(),forward:new Vector3(),temp:new Vector3(),beat:0,wet:false}
}

export function field(radius,level=null){
  const rings=Array.from({length:24},point)
  let cursor=0
  const trails=new Set()
  function impact(n,t,size,power=.55,life=1,splash=0){
    if(!Number.isFinite(n.lengthSq())||n.lengthSq()<.99)return
    const r=rings[cursor]
    cursor=(cursor+1)%rings.length
    r.n.copy(n)
    r.side.set(Math.abs(n.y)>.9?1:0,Math.abs(n.y)>.9?0:1,0).cross(n).normalize()
    r.t=t;r.size=size;r.power=power;r.life=life;r.splash=splash
    r.spin=0;r.drops=0;r.fan=false
    return r
  }
  // A paddle displaces a crescent of water. Keep the world-space tangent
  // at contact so the curl drifts away independently of the next stroke.
  function sweep(n,forward,sign,t,size,strength,life,drift,splash=0,drops=0){
    const r=impact(n,t,size,strength,life,splash)
    if(!r)return
    r.side.crossVectors(n,forward).normalize()
    r.spin=sign
    r.drift=drift;r.drops=drops
    return r
  }
  function move(a,n,f,t,power=1){
    if(!Number.isFinite(n.lengthSq()+f.lengthSq()))return
    const dt=t-a.last,tip=a.tip
    const distance=tip.n.distanceTo(n)*radius
    if(dt<0||dt>.32||distance>.45){
      for(const p of a.history)p.t=-Infinity
      tip.power=0
      a.lastMotion=-Infinity
    }else if(dt>0){
      const speed=distance/dt
      tip.power+=(Math.min(1,speed/(a.width*2))*power-tip.power)*(1-Math.exp(-dt*13))
    }
    if(tip.power>.014)a.lastMotion=t
    a.last=tip.t=t
    tip.n.copy(n)
    tip.side.crossVectors(n,f).normalize()
    const old=a.history[a.head]
    if(t-old.t>a.life/32||old.n.distanceTo(n)*radius>a.width*.48){
      a.head=(a.head+1)%count
      const p=a.history[a.head]
      p.t=t;p.n.copy(n);p.side.copy(tip.side);p.power=tip.power
    }
  }
  function lift(n,t,self){
    let height=0
    for(const a of trails){
      if(a===self||t-a.lastMotion>a.life)continue
      for(let i=0;i<count;i++){
        const p=a.history[i],u=(t-p.t)/a.life
        if(u<0||u>1||p.power<.05)continue
        const d=Math.abs(p.n.distanceTo(n)*radius-a.width-u*a.spread)
        height+=.00135*p.power*(1-u)*Math.max(0,1-d/.13)
      }
    }
    return Math.min(.018,height)
  }
  return {radius,level,rings,trails,impact,sweep,move,lift}
}

// One indexed batch per region. The CPU only updates the live portion.
// Each strip is a thin highlight with a wider translucent shoulder.
export function surface(w,capacity){
  const geo=new BufferGeometry()
  // Horizon culling may inspect the empty buffer before the first impact.
  geo.boundingSphere=new Sphere(new Vector3(),w.radius+.25)
  const pos=new BufferAttribute(new Float32Array(capacity*3),3).setUsage(DynamicDrawUsage)
  const ink=new BufferAttribute(new Float32Array(capacity*4),4).setUsage(DynamicDrawUsage)
  const indices=new BufferAttribute(new Uint16Array(capacity*3),1).setUsage(DynamicDrawUsage)
  geo.setAttribute('position',pos);geo.setAttribute('color',ink);geo.setIndex(indices)
  geo.setDrawRange(0,0)
  const v=new Vector3(),axis=new Vector3(),along=new Vector3(),base=new Vector3()
  const posRange={start:0,count:0},inkRange={start:0,count:0},indexRange={start:0,count:0}
  let k=0,m=0,firstIndex,lastIndex
  function upload(buffer,range,start,end){
    // A culled draw can leave an earlier write pending. Keep it until Three
    // consumes the range, including a tail that may be reused on a later draw.
    if(buffer.updateRanges.length){
      start=Math.min(start,range.start)
      end=Math.max(end,range.start+range.count)
    }else buffer.updateRanges.push(range)
    range.start=start
    range.count=end-start
    buffer.needsUpdate=true
  }
  function pair(n,d,r,width,alpha,start,lift=0){
    if(k+2>capacity)return
    const x=n.x*w.radius,y=n.y*w.radius,z=n.z*w.radius
    for(let j=0;j<2;j++){
      v.set(x,y,z).addScaledVector(d,r+j*width).normalize()
      v.multiplyScalar(w.radius+.005+lift+(w.level?w.level(v):0))
      pos.setXYZ(k,v.x,v.y,v.z)
      ink.setXYZW(k,w.level?.68:.98,.98,w.level?1:.81,alpha*(j?.28:1))
      k++
    }
    if(!start){
      const j=m*3,b=indices.array
      // Each six-index quad is determined by its last vertex, which is
      // always nonzero. Only a shift in strip boundaries can change it.
      if(b[j+5]!==k-1){
        b[j]=k-4;b[j+1]=k-3;b[j+2]=k-2
        b[j+3]=k-2;b[j+4]=k-3;b[j+5]=k-1
        if(firstIndex<0)firstIndex=j
        lastIndex=j+6
      }
      m+=2
    }
  }
  // Both sides of a wake share one centreline and age. The inner echo
  // reuses the current side's grain. Scratch is private to this batch.
  const samples=Array.from({length:count+1},()=>({
    bow:new Vector3(),wash:new Vector3(),fade:0,pulse:0,grain:0
  }))
  function ribbon(a,t,sign,echo){
    const {width,length,life,spread,history,tip}=a
    let start=true
    for(let i=-1;i<count;i++){
      const p=i<0?tip:history[(a.head-i+count)%count]
      const u=(t-p.t)/life
      if(u>=1||u<0)break
      const sample=samples[i+1]
      if(!echo){
        if(sign<0){
          sample.fade=p.power*(1-u)**1.45
          along.crossVectors(p.side,p.n)
          sample.bow.copy(p.n).multiplyScalar(w.radius).addScaledVector(along,length*.21).normalize()
          if(width>.12)sample.wash.copy(p.n).multiplyScalar(w.radius).addScaledVector(along,length*-.84).normalize()
        }
        sample.pulse=Math.sin(14*p.t+sign*1.4)
        sample.grain=Math.sin(p.t*11+sign*2+u*3)*.29+Math.sin(p.t*6.2-sign+u*5)*.34
      }
      const {pulse,grain}=sample
      // A broken inner wash contrasts with the longer, smoother bow crest.
      const wash=echo?Math.max(0,.33+grain):Math.min(1,Math.max(0,.88+grain*(.4+u*1.7)))
      const opacity=sample.fade*(echo?.45:.75)*wash*(.88+.12*pulse)
      const r=width*(echo?.58:1)+spread*(echo?.66:1)*u+width*(.029*pulse+.19*grain*u)
      pair(echo?sample.wash:sample.bow,p.side,sign*r,sign*(.006+width*(echo?.22:.099))*(1-.52*u)*(.9+.4*grain),opacity,start)
      start=false
    }
    if(echo||tip.power<.025||tip.t!==t)return
    // Taper the front crest around the waterline.
    along.crossVectors(tip.side,tip.n)
    for(let i=0;i<=8;i++){
      const u=i/8
      base.copy(tip.n).multiplyScalar(w.radius).addScaledVector(along,length*(.21+.79*u)).normalize()
      pair(base,tip.side,sign*width*Math.sqrt(1-u*u),sign*(.006+.07*width),tip.power*.74*(1-u*u),i===0)
    }
  }
  function curl(r,u){
    // Two open, tapered arcs. The smaller one lags and diffuses sooner.
    const fade=Math.min(1,u*11)*(1-u)**1.48*r.power
    base.copy(r.n).multiplyScalar(w.radius).addScaledVector(along,-r.drift*u)
      .addScaledVector(r.side,r.spin*.24*r.size*u).normalize()
    const twist=.24*Math.sin(7*r.t)
    for(let j=0;j<2;j++){
      if(j&&u<.12)continue
      const h=j?(u-.12)/.88:u
      const extent=r.size*(.18+.82*(1-(1-h)**1.7))*(j?.68:1)
      for(let i=0;i<=14;i++){
        const x=i/14,taper=tapers[i]
        const angle=-1.22+x*(j?2.17:3.54)+twist+h*1.05+j*2.72
        axis.copy(r.side).multiplyScalar(r.spin*Math.sin(angle))
          .addScaledVector(along,-Math.cos(angle)*(.6+.26*h))
        const wobble=1+.082*Math.sin(3*angle+4*h)+.21*(x-.5)
        const width=(.008+.058*r.size)*(.28+taper)*(1-.46*h)
        pair(base,axis,extent*wobble,width,fade*taper*(j?.54:1),i===0)
      }
    }
  }
  function draw(t){
    k=m=0
    firstIndex=-1
    for(const a of w.trails){
      if(t-a.lastMotion>=a.life)continue
      for(let s=-1;s<=1;s+=2){
        ribbon(a,t,s,false)
        if(a.width>.12)ribbon(a,t,s,true)
      }
    }
    for(const r of w.rings){
      const u=(t-r.t)/r.life
      if(u<0||u>=1)continue
      along.crossVectors(r.side,r.n)
      if(r.spin)curl(r,u)
      else for(let j=0;j<2;j++){
        const h=u-j*.19
        if(h<0)continue
        for(let i=0;i<=24;i++){
          const {angle,cos,sin}=circle[i]
          axis.copy(r.side).multiplyScalar(cos).addScaledVector(along,sin)
          const grain=Math.sin(angle*3+r.t+u*4)
          const breakup=w.level?.54+.46*Math.sin(angle*5+r.t*3+u*7):1
          pair(r.n,axis,r.size*(.13+Math.sqrt(h)*.87+(w.level?.074:.018)*grain),.005+.02*r.size,
            r.power*breakup*(1-u)*(j?.56:1)*(.82+.18*grain),i===0)
        }
      }
      // Short ballistic arcs at the blade. Their flight time is independent
      // of how long the underlying curl stays visible.
      if(r.fan){
        // A low, outward fan. Taller drops land later, away from the hull.
        for(let i=0;i<r.drops;i++){
          const angle=2.4*i+5*r.t
          const height=r.splash*(.69+.31*Math.cos(angle))
          const h=(t-r.t-.009*i)/Math.sqrt(1.1*height)
          if(h<0||h>=1)continue
          const lift=height*4*h*(1-h)
          base.copy(r.n).multiplyScalar(w.radius)
            .addScaledVector(r.side,r.spin*(.01+h*(.053+height)))
            .addScaledVector(along,Math.sin(angle)*(.04+.09*h)).normalize()
          const width=.011*(1-.5*h),opacity=(.5+.6*r.power)*(1-h*h)
          pair(base,along,-width,2*width,opacity,true,lift)
          pair(base,along,-width*.56,1.12*width,opacity*.78,false,lift+width*2.4)
        }
      }else if(r.drops){
        for(let i=0;i<r.drops;i++){
          const h=(t-r.t)/(.165+.028*i)
          if(h>=1)continue
          const angle=.34+i*1.48+.22*Math.sin(4*r.t)
          axis.copy(r.side).multiplyScalar(r.spin*Math.sin(angle)).addScaledVector(along,-Math.cos(angle))
          const lift=r.splash*(1-.14*i)*4*h*(1-h)
          base.copy(r.n).multiplyScalar(w.radius).addScaledVector(axis,(.022+.055*h))
            .addScaledVector(along,-.034*h).normalize()
          const width=.006*(1-.42*h),opacity=.84*(1-h*h)
          pair(base,r.side,-width,2*width,opacity,true,lift)
          pair(base,r.side,-width*.65,1.3*width,opacity*.66,false,lift+width*2.25)
        }
      }else if(r.splash&&u<.32){
        const h=u/.32
        for(let i=0;i<6;i++){
          axis.copy(r.side).multiplyScalar(Math.cos(i*2.4)).addScaledVector(along,Math.sin(i*2.4))
          const lift=r.splash*h*(1-h)*(2+i%3)
          base.copy(r.n).multiplyScalar(w.radius).addScaledVector(axis,r.size*h*.6).normalize()
          pair(base,along,-.005,.01,.84,true,lift)
          pair(base,along,-.003,.006,.57,false,lift+.016)
        }
      }
    }
    geo.setDrawRange(0,m*3)
    if(m){
      upload(pos,posRange,0,k*3)
      upload(ink,inkRange,0,k*4)
      if(firstIndex>=0)upload(indices,indexRange,firstIndex,lastIndex)
    }
    return m
  }
  return {geo,draw}
}
