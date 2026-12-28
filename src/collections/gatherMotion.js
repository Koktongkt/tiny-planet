import {satchelPlan} from './contact.js'
import {smooth} from './stance.js'

// Profile names describe the contact, not the inventory category. Use the same
// semantics with the small legacy props and the new field models.
const groups = {
  twist:['mushroom','mushroom chanterelle moon_fungus bonnet shelf_mushroom'],
  stem:['flower','flower sunflower blue_bloom snowdrop lavender sunpetal medicinal_bloom heather white_heather sea_holly'],
  brush:['shell','shell spiral_shell rare_shell ancient_shell clam glass rare_glass pearl eggshell sand_dollar'],
  herb:['flower','herbs bamboo_shoot gold_shoot tea spring_tea camphor clover four_leaf moonleaf moss glowmoss catkin'],
  berry:['berries','berries strawberry skyberry cloudberry'],
  fruit:['mushroom','persimmon apricot prize_fruit yuzu chestnut'],
  pull:['flower','ginger carrot onion turnip lotus_root'],
  gather:['rice','bamboo flax seaweed hay beach_grass'],
  cut:['rice','rice fragrant_rice wheat gold_wheat reed'],
  branch:['wood','wood driftwood'],
  weight:['wood','stone river_stone mineral relic_bowl'],
  excavate:['shell','relic_tile relic_lens relic_mask relic_bell inscription ceramic'],
  fill:['shell','water'],
  chip:['crystal','crystal moon_crystal shard'],
  scoop:['shell','clay salt'],
  skim:['shell','lotus blue_lotus water_nut'],
  cup:['flower','firefly fluff feather sakura maple_leaf silver_leaf ring_dust'],
  hive:['honey','honey wild_honey gold_comb wax nectar'],
  fleece:['shell','wool soft_fleece']
}
const lookup = new Map()
for (const [kind,[pose,keys]] of Object.entries(groups)) {
  for (const id of keys.split(' ')) lookup.set(id,{kind,pose})
}
const implementsByKind = {cut:'sickle',chip:'pick',scoop:'trowel',excavate:'trowel'}
const twoHands = new Set(['branch','weight','gather','hive','cup','skim','fill'])
// Heavy finds keep both hands, but a second log or stone in a row goes quicker.
const quick = new Set(['branch','weight'])
// Every pickup plays its reviewed motion in 70% of the authored time (30% faster).
export const GATHER_PACE = 1/.7
export function gatherPlan(id, fallback, {first=false,repeat=false,baseline=false}={}) {
  const profile = lookup.get(id)
  const plan = satchelPlan(baseline ? fallback : profile?.pose || fallback || 'mushroom')
  plan.kind = baseline ? 'baseline' : profile?.kind || 'pinch'
  plan.tool = implementsByKind[plan.kind]
  if (plan.tool) plan.hand='L'
  else if (twoHands.has(plan.kind)) plan.hand='both'
  else if (plan.kind!=='baseline') plan.hand='R'
  if(plan.kind==='excavate')plan.contact=.43
  if (plan.kind==='chip') plan.contact=.51
  if (plan.kind==='cut' || plan.kind==='scoop') plan.contact=.45
  if (plan.kind==='weight' || plan.kind==='branch') plan.contact=.41
  plan.first = first && !baseline
  plan.repeat = repeat && !first && !baseline && !plan.tool && (!twoHands.has(plan.kind) || quick.has(plan.kind))
  if (!baseline) {
    plan.carry = Math.min(plan.contact+.215,.765)
    plan.stow = Math.max(plan.first?.74:.65,plan.carry+.065)
    const effort = plan.kind==='weight'?1.18:plan.tool?1.09:1
    plan.duration *= plan.first?Math.max(1.14,effort):effort*(plan.repeat?.75:1)
  }
  return plan
}
// Any find picked soon after the last one, close by, counts as part of the same round.
export function repeatNearby(previous,spot,now) {
  return !!previous && now>=previous.time && now-previous.time<4200 &&
    previous.pos.distanceToSquared(spot.pos)<1.4**2
}
// Signed motion in the player's hand frame, sampled afresh even when rewinding.
export function shapeGather(p,f,m) {
  const t=f.t, c=p.contact
  const reach=smooth(t/c), lift=smooth((t-c)/(p.carry-c))
  const free=1-f.store, hold=lift*free
  const work=smooth((t-c+.15)/.15)*(1-smooth((t-c)/.17))
  const rub=Math.sin(2*Math.PI*smooth((t-c+.18)/.28))
  const inspect=p.first?hold:0
  m.lift=lift
  m.work=work
  m.x=0;m.y=.019*inspect;m.z=.014*inspect
  m.pitch=0;m.yaw=0;m.roll=0;m.press=0;m.support=0
  m.bend=0;m.stroke=0;m.load=0
  switch(p.kind){
    case 'twist':
      m.yaw=.78*work-.14*hold;m.roll=.19*rub*work;m.x=.015*work;break
    case 'stem':
      m.roll=-.26*work+.18*hold;m.bend=.25*work;m.y+=.017*hold;m.z+=.023*hold;m.pitch=.21*hold;break
    case 'brush':
      m.pitch=.64*hold;m.yaw=.25*hold;m.support=hold;m.stroke=.045*Math.sin(2*Math.PI*lift);break
    case 'herb':
    case 'berry':
      m.bend=.27*work;m.support=reach*(1-lift);m.x=.029*hold
      m.yaw=(p.kind==='berry'?.46:-.23)*work;break
    case 'fruit':
      m.pitch=-.43*hold;m.yaw=.42*work;m.x=-.024*hold;break
    case 'pull':
      m.roll=.23*rub*work;m.y+=.04*Math.sin(Math.PI*lift);m.press=.012*work;break
    case 'cut':
    case 'gather':
      m.bend=.19*work;m.roll=.39*hold;m.pitch=.39*hold;m.z+=.04*hold;m.y-=.019*hold;break
    case 'branch':
      m.roll=-.34*work+.12*hold;m.yaw=.33*hold;m.z+=.035*hold;break
    case 'weight':
      m.load=hold;m.y-=.032*hold;m.z+=.032*hold;m.pitch=.14*hold;break
    case 'chip':
      m.pitch=.24*hold;m.roll=.12*Math.sin(7*Math.PI*lift)*work;break
    case 'fill':
      m.pitch=.86*work;m.press=.014*work;m.z+=.024*hold;break
    case 'excavate':
      m.pitch=.46*hold;m.yaw=.25*work;m.support=hold;m.stroke=.049*Math.sin(2*Math.PI*lift);break
    case 'scoop':
    case 'skim':
      m.pitch=-.31*work+.22*hold;m.z+=.026*hold;break
    case 'cup':
      m.y+=.034*hold;m.x=.012*Math.sin(t*5)*hold;break
    case 'hive':
      m.z+=.02*hold;m.y+=.017*hold;m.yaw=.42*hold;break
    case 'fleece':
      m.y+=.017*hold;m.roll=.4*work;break
    case 'pinch':
      m.roll=-.16*work;m.x=-.018*hold;break
  }
  if(p.kind!=='baseline')m.pitch+=.17*inspect
  return m
}
