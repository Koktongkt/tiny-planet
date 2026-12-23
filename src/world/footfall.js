// When and where a boot lands, from the walk cycle each rig already runs.
// Units: world lengths, radians. side is -1 for the left boot (the rig's -X).
const {PI,floor}=Math
// Her contact solver plants the left boot a little before phase zero. The
// fitted villagers plant it a quarter cycle after.
export const HER_LAND=-.75, FITTED_LAND=PI/2
export function footfall(memory,phase,land){
  const step=floor((phase-land)/PI),last=memory.step
  memory.step=step
  // The first sample and a jump in phase (a warp, a woken villager) print nothing.
  if(last===undefined||step<=last||step>last+2)return 0
  return step%2?1:-1
}

// The nearest walkers in the grass, nearest first, without allocating.
// slots: Vector4s in planet space, w the weight. Returns how many are used.
export function fillWalkers(slots,near,list,reach,place,ok=()=>true){
  let used=0
  const far=reach*reach
  for(const o of list){
    if(!o.n||!ok(o))continue
    const d=o.n.distanceToSquared(near)
    if(d>far)continue
    let i=used<slots.length?used++:-1
    if(i<0){
      let worst=-1
      for(let j=0;j<slots.length;j++)if(slots[j].d>(worst<0?d:slots[worst].d))worst=j
      if(worst<0)continue
      i=worst
    }
    slots[i].d=d
    place(slots[i],o)
  }
  return used
}

// How strongly a print shows when it is made: damp ground after rain, less in
// the downpour itself, which washes it away.
export const printStrength=(wet,rain)=>{
  const w=Math.min(1,Math.max(0,(wet-.12)/.45))
  return w*(1-.65*Math.min(1,rain*1.3))
}
