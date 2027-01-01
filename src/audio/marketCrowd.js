import { spatial } from './spatial.js'

// Only occupied stalls can attract a crowd. Use simulation state rather
// than camera visibility, so turning away cannot empty the market.
const selling = new Set(['sell','knead','cook','tout','fishCounter','catchExchange','counter','ledger','stock','wrap'])
const visiting = new Set(['browse','chat','greet','eat','play','laugh'])
const empty = { market: 0, marketPan: 0 }
export function marketCrowd(listener, world, centre, radius, proximity, night, rain) {
  if (!proximity || listener.inside || listener.mode === 'orbit' || listener.loc === 'train') return empty
  const edge = Math.cos(3.15/radius)
  let workers = 0, people = 0, side = 0, weight = 0
  function count(actor) {
    const { n, st } = actor
    const stage = actor.stage ?? st?.stage
    if (!n || !st || actor.ready === false || actor.inMuseum || st.millHidden || st.quayHidden ||
        st.forestHidden || st.shopClosed || stage === 'inside' || stage === 'rest' || st.act === 'nap') return
    if (n.x*centre.x + n.y*centre.y + n.z*centre.z < edge) return
    // A stage may name a future destination while its owner is still on the road.
    if (st.move > .18) return
    if (selling.has(stage || st.act)) workers++
    else if (!visiting.has(stage) && !visiting.has(st.act) && !st.company && !st.service) return
    const p = spatial(listener.n,n,listener.right,radius,5)
    people++
    side += p.pan*p.gain
    weight += p.gain
  }
  for (const actor of world.__npcs || []) count(actor)
  for (const actor of world.__talk?.locals || []) count(actor)
  if (world.__talk?.keeper) count(world.__talk.keeper)
  // A lone late-night cook keeps the local sound of his wok.
  if (!workers || people < 2 || !weight) return empty
  const activity = Math.min(1,(people-1)/5) * (1-.7*night) * (1-.5*rain)
  return { market: proximity * activity, marketPan: side/weight }
}
