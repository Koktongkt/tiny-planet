import {Builder} from '../props/kit.js'

// Local +Z runs from the grip to the working edge.
export function toolRack(){
  const rack=new Map()
  return {
    get(kind){
      if(rack.has(kind))return rack.get(kind)
      const k=new Builder({},{lo:true})
      const steel='#849ba0',edge='#d9e6dc'
      if(kind==='flask'){
        k.ball([.033,.041,.033],[0,.042,0],'#81cdd9')
        k.stick([.017,.031],[0,.081,0],'#c0e6dc')
        k.stick([.018,.015],[0,.1,0],'#c58142')
        k.ball([.007,.015,.004],[.012,.053,.029],'#effff6')
      }else{
        k.stick([.007,.109],[0,0,.027],'#965833',{rot:[Math.PI/2,0,0]})
        for(const z of [-.019,.013,.068])k.stick([.008,.008],[0,0,z],'#e1b667',{rot:[Math.PI/2,0,0]})
        if(kind==='trowel'){
          k.ball([.027,.006,.044],[0,0,.095],steel)
          k.ball([.005,.006,.028],[0,.004,.085],edge)
        }else if(kind==='pick'){
          k.ball([.061,.012,.013],[0,0,.081],steel)
          for(const s of [-1,1])k.ball([.024,.008,.009],[s*.047,0,.09],edge,{rot:[0,-s*.55,0]})
        }else{
          for(let i=0;i<7;i++){
            const a=i*.36
            k.ball([.007,.005,.015],[.047*(Math.cos(a)-1),0,.078+.047*Math.sin(a)],i<4?steel:edge,{rot:[0,-a,0]})
          }
        }
      }
      const model=k.bake(null,{shadow:false})
      rack.set(kind,model)
      return model
    },
    dispose(){
      for(const model of rack.values()){
        model.removeFromParent()
        model.traverse(m=>m.geometry?.dispose())
      }
      rack.clear()
    }
  }
}
