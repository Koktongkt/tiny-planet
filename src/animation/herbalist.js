import { Vector3 } from 'three'
import { compose } from '../props/kit.js'
import { reachHand } from '../art/chibi/cartGrip.js'

function smooth(x){return x<0?0:x>1?1:x*x*(3-2*x)}
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))

// Keep the original left-hand cane solver. The right hand carries the
// sprig or cup at its solved position even when the arm is near full reach.
export function herbalist(cane,S){
  const sprig=compose(k=>{
    k.stick([.002,.057],[0,.016,0],'leafDark')
    for(const s of [-1,1]) k.ball([.011,.022,.005],[s*.012,.026+s*.007,0],s===1?'leafLight':'leafDark',{rot:[0,0,-s*.69],out:false})
    k.ball([.008,.014,.008],[0,.048,0],'#bc92e9',{out:false})
  })
  const cup=compose(k=>{
    k.pill([.028,.041],[0,.008,0],'#71aca0')
    k.pill([.029,.006],[0,.028,0],'cream',{out:false})
    k.pill([.024,.002],[0,.031,0],'#a56129',{out:false})
  })
  cane.add(sprig,cup)
  const hand=S.hdR.clone().sub(S.elR),target=new Vector3()
  return (B,st)=>{
    sprig.visible=cup.visible=false
    const a=st.forestAct
    if(!a || st.move>.15 || st.act!=='look')return
    const t=st.forestTime%10, w=st.actW
    const hold=pulse(t,0,1.35,4.8,6.5)*w
    const lift=pulse(t,2,3.48,4.65,5.91)*w
    const sweep=Math.sin(t*2.8)
    let x=.065,y=.15,z=.05,leaf=0,drink=0
    const h=B.head.rotation,c=B.chest.rotation
    h.y*=1-hold
    switch(a){
      case 'gather': case 'teach': case 'sort': {
        const bend=pulse(t,0,1.25,1.9,3.3)*w*(a==='gather'?1:.48)
        c.x+=.79*bend
        h.x+=.28*bend+.09*lift
        h.z+=.12*lift
        leaf=pulse(t,1.49,1.87,5.16,5.9)*w
        x+=.031*bend-(a==='sort'?.035*sweep:.045)*lift
        y+=-.108*bend+(a==='gather'?.135:.055)*lift
        z+=.069*bend+.061*lift
        break
      }
      case 'tea':
        drink=hold
        x-=.048*lift
        y+=.045*hold+.098*lift
        z+=.042*hold+.008*lift
        h.x+=.18*hold+.03*lift
        break
      case 'brush': case 'trace': case 'story': case 'compare': case 'pat':
        c.x+=(a==='brush'?.38:.12)*hold
        h.x+=(a==='brush'?.27:.06)*hold
        c.y+=.13*sweep*hold
        x+=.05*sweep*hold
        y+=(a==='brush'?-.03:a==='pat'?.124+.012*sweep:.1+.03*Math.cos(t*2.8))*hold
        z+=.095*hold
        if(a==='story'){h.x-=.32*lift;h.y+=.67*lift;y+=.047*lift}
        break
      case 'listen': {
        const bow=pulse(t,0,1.2,1.94,3.35)*w
        h.x+=.32*bow-.32*lift
        c.x+=.34*bow
        h.z+=.19*lift
        break
      }
      case 'stretch': case 'relief':
        h.x-=.2*hold
        c.x-=.15*hold
        c.z-=.13*hold
        x+=.056*hold
        y+=(a==='stretch'?.158:.012)*hold
        z-=.085*hold
        break
      case 'rest':
        x-=.141*hold;y+=.054*hold;z+=.042*hold
        c.x+=.12*hold;h.x+=.16*lift
        break
      default:return
    }
    B.root.localToWorld(target.set(x,y,z))
    B.upR.rotation.set(-.25,0,.18)
    B.foR.rotation.set(-1,0,-.42)
    reachHand(B,S,'R',target)
    if(leaf || drink){
      const prop=leaf?sprig:cup
      prop.visible=true
      prop.scale.setScalar(leaf||drink)
      B.foR.localToWorld(target.copy(hand))
      prop.position.copy(cane.worldToLocal(target))
      prop.position.z+=.018
      prop.position.y+=.015*lift
      prop.rotation.x=leaf?.21:-.53*lift
    }
  }
}
