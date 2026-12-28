// Keep the room's own rounded corners and wall limits. At a flat face the
// normal push-out can erase the entire stride. Try the nearer tangent first.
export function roomWalk(resolve){
  const probe={x:0,z:0}
  let side=1
  return (p,stride,manual)=>{
    const x=p.x,z=p.z,dx=Math.sin(p.yaw)*stride,dz=Math.cos(p.yaw)*stride
    p.x+=dx;p.z+=dz
    resolve(p,.09)
    if(!manual||Math.abs(stride)<1e-7){side=1;return}
    const along=((p.x-x)*dz-(p.z-z)*dx)/(stride*stride)
    if(Math.abs(along)>.02)side=Math.sign(along)
    if(Math.hypot(p.x-x,p.z-z)>=Math.abs(stride)*.6)return
    for(let i=0;i<2;i++){
      const s=(i?-side:side)*.6
      probe.x=x+s*dz;probe.z=z-s*dx
      resolve(probe,.09)
      if(Math.hypot(probe.x-x,probe.z-z)<Math.abs(stride)*.42)continue
      p.x=probe.x;p.z=probe.z;side=Math.sign(s)
      return
    }
  }
}
