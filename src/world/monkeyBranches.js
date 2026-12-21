// Local branch coordinates in world units. The forest supplies clear
// landing intervals after checking neighbouring trunks and obstacles.
export function branchRoute(){
  const occupied=new Map()
  function reserve(id,perch){
    if(occupied.has(perch)&&occupied.get(perch)!==id)return false
    for(const [n,owner] of occupied)if(owner!==id&&n.distanceToSquared(perch)<.22**2)return false
    occupied.set(perch,id)
    return true
  }
  function release(id,perch){
    if(occupied.get(perch)===id)occupied.delete(perch)
  }
  function leap(id,from,to,height=.14,duration=.68){
    if(occupied.get(from)!==id||from===to||from.distanceTo(to)>.46||
      Math.abs(from.y-to.y)>.14||!reserve(id,to))return null
    let done=false
    return {
      sample(elapsed,out){
        const u=Math.min(1,Math.max(0,elapsed/duration))
        out.lerpVectors(from,to,u)
        out.y+=4*height*u*(1-u)
        if(u===1&&!done){release(id,from);done=true}
        return u
      },
      cancel(){if(!done){release(id,to);done=true}},
    }
  }
  return {reserve,release,leap}
}
