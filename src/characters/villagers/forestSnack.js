// A little toasted rice cake. Each child uses their own rig and ink material.
export function riceCake(batch,ball,spec){
  const cake=batch([
    [ball.clone().scale(.021,.014,.018),'#ffdfa1'],
    [ball.clone().scale(.012,.006,.012).translate(0,.009,0),'#bf793d',false]
  ])
  cake.name='forestSnack'
  cake.position.copy(spec.hdR).sub(spec.elR)
  cake.position.y-=.016
  cake.position.z+=.012
  cake.visible=false
  return cake
}

export function snackPose(L,B,active,time){
  if(!L.cake && active)L.cake=B.root.getObjectByName('forestSnack')
  if(!L.cake)return
  L.cake.visible=!!active
  if(!active)return
  const t=time%8, lift=Math.sin(Math.PI*Math.min(1,t/5))**2
  B.upR.rotation.x-=.48+.47*lift
  B.foR.rotation.x-=.79+.65*lift
  B.upR.rotation.z-=.12*lift
  B.head.rotation.x+=.15*lift
}
