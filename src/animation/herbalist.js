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
  const can=compose(k=>{
    k.pill([.034,.052],[0,-.018,0],'#639888',{seg:10})
    k.ring(.025,.004,[0,.01,0],'#db9b51',{rot:[0,Math.PI/2,0],out:false})
    k.stick([.008,.068],[0,-.009,.05],'#669487',{rot:[1.18,0,0],out:false})
    k.ball([.014,.014,.009],[0,.004,.082],'#d6af61',{lo:true,out:false})
  })
  const drops=compose(k=>{
    for(let j=0;j<4;j++)k.ball([.004,.008,.004],[.008*Math.sin(j*4),-j*.019,0],'#a0e3ef',{lo:true,out:false})
  })
  const vial=compose(k=>{
    k.pill([.02,.047],[0,.008,0],'#b36439',{seg:10})
    k.pill([.012,.017],[0,.037,0],'#f1bc75',{seg:8,out:false})
    k.pill([.021,.018],[0,.007,0],'cream',{seg:10,out:false})
  })
  const lens=compose(k=>{
    k.stick([.005,.05],[0,.015,0],'#8b502a')
    k.ring(.035,.004,[0,.073,0],'#e5ad58',{out:false})
    k.ball([.029,.029,.002],[0,.073,0],'#a1d6cd',{out:false})
    k.ball([.004,.012,.002],[-.017,.08,.003],'cream',{out:false})
  })
  cane.add(lens,sprig,cup,can,vial,drops)
  const hand=S.hdR.clone().sub(S.elR),target=new Vector3()
  return (B,st)=>{
    lens.visible=sprig.visible=cup.visible=can.visible=vial.visible=drops.visible=false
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
      case 'lens':
        c.x+=.63*hold;h.x+=.31*hold
        y-=.05*hold;z+=.125*hold;x+=.029*sweep*lift
        break
      case 'dry':
        leaf=hold
        h.x-=.12*lift
        y+=.126*lift;z+=.118*hold;x+=.043*sweep*lift
        break
      case 'water':
        c.x+=.48*hold
        h.x+=.31*hold
        x+=.038*sweep*lift
        z+=.113*hold
        y-=.028*hold
        break
      case 'mix': case 'dispense':
        c.x+=.22*hold
        h.x+=.25*hold
        x+=(a==='mix'?.032*sweep:-.04)*lift
        y+=(a==='mix'?.07+.018*Math.cos(2.8*t):.04)*hold
        z+=.102*hold
        break
      case 'serve':
        drink=hold
        c.x+=.21*hold
        z+=.103*hold
        x-=.052*lift
        y+=.041*hold
        break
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
    const prop=a==='lens'?lens:leaf?sprig:drink?cup:a==='water'?can:a==='mix'||a==='dispense'?vial:null
    if(prop && hold){
      prop.visible=true
      prop.scale.setScalar(leaf||drink||hold)
      B.foR.localToWorld(target.copy(hand))
      prop.position.copy(cane.worldToLocal(target))
      prop.position.z+=.018
      prop.position.y+=.015*lift
      prop.rotation.x=prop===lens?.84*hold:leaf?.21:a==='tea'?-.53*lift:a==='water'?.81*lift:a==='mix'?.42*sweep*lift:0
      if(prop===can && lift>.55){
        drops.visible=true
        can.localToWorld(target.set(0,.004,.084))
        drops.position.copy(cane.worldToLocal(target))
        drops.position.y-=.011+(t* .12)%.019
        drops.scale.setScalar(lift)
      }
    }
  }
}
