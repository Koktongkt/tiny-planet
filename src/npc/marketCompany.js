// Select a mutual partner so two customers cannot both claim the same shopkeeper.
const visitors = new Set(['basket girl','farm wife','postman','grandpa','scholar','toddler'])
function nearest(person, villagers, reachSq) {
  let best=null, distance=reachSq
  for(const other of villagers){
    if(other===person || !other.availableForChat || !other.n) continue
    const customer=person.visitHost===other.key || other.visitHost===person.key
    const neighbors=(person.visitHost || other.visitHost) && visitors.has(person.key) && visitors.has(other.key)
    if(!customer && !neighbors) continue
    const d=person.n.distanceToSquared(other.n)
    if(d<distance){best=other;distance=d}
  }
  return best
}
export function marketPartner(person, villagers, reachSq){
  if(!person.availableForChat) return null
  const other=nearest(person,villagers,reachSq)
  return other && nearest(other,villagers,reachSq)===person ? other : null
}
