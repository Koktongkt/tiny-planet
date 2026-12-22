// In game key, studio name, standing height, occupied arms. Cumulative previews.
export const batches = [
  [
    ['mother','Aiko',.549,'L'], ['dock boy','Kenta',.458,'L'],
    ['big sister','Natsu',.505,''], ['toddler','Momo',.422,''],
    ['yui','Yui',.486,''], ['basket girl','Hana',.478,'LR'],
  ],
  [
    ['fishwife','Oharu',.553,'LR'], ['fisherman','Gonta',.589,'R'],
    ['farmer','Tetsuo',.658,'LR'], ['farm wife','Sachi',.598,'LR'],
    ['genji','Genji',.588,'LR'], ['miller girl','Suzu',.474,'LR'],
  ],
  [
    ['baker','Kiko',.523,'LR'], ['cook','Daikichi',.547,'LR'],
    ['postman','Tanabe',.582,'R'], ['scholar','Hoshino',.541,'LR'],
    ['grandma','Fuku',.496,'LR'], ['grandpa','Ishi',.498,'LR'],
  ],
]
export function migrationRoster(value) {
  const count = value == null ? batches.length : Number(value)
  if (![1,2,3].includes(count)) return null
  return new Map(batches.slice(0,count).flat().map(row => [row[0],row]))
}

// Preserve all sleeve lengths, grip centres and tailored shoe/waist/skirt geometry.
// Use the pilot taper at quarter strength within the existing cuff clearance.
// Older children use Yui's compact palm and working adults keep room for tools.
const profiles = {
  small: ['Momo','Koharu'], olderChild: ['Yui','Hana','Suzu','Kenta'],
  youth: ['Natsu'], slender: ['Aiko','Tanabe','Hoshino'],
  medium: ['Mitsuki','Tetsuo','Sachi','Oharu','Kiko'], sturdy: ['Gonta','Genji','Daikichi'],
  elder: ['Fuku','Ishi'],
}
export const silhouettes = Object.fromEntries(Object.entries(profiles).flatMap(([key,names])=>names.map(name=>[name,key])))
const palms = { small:1.24,olderChild:1.21,youth:1.22,slender:1.23,medium:1.22,sturdy:1.23,elder:1.2 }
export function fitArms(name,body,profile=silhouettes[name]) {
  if(name==='Masaru'||name==='Mio'||name==='Nagi')return body // Custom sleeves and palms
  // These rigs have sculpted hands or articulated fingers on top of the base mesh.
  if (['Ishi','Fuku','Genji','Suzu'].includes(name)) return body
  const [upper,elbow,wrist] = body.armR ?? [1,1,1]
  const blend = (old,target) => old + Math.max(-.035*old, Math.min(.035*old, .25*(target-old)))
  const radius = .017 * upper
  const palm = radius * .72 * (.85+.15*(body.girth??1)) * palms[profile]
  return {...body, armR:[upper,blend(elbow,radius*.89/.0145),blend(wrist,radius*.72/.0115)],
    hand:blend(body.hand??1,palm/(.013*(body.foot??1)))}
}

// Chest and belly multipliers fit the approved garments without moving a joint.
// The third value selects the pilot thumb treatment.
const firstCuts = {
  Aiko:[.985,.98,1], Kenta:[1.02,.99,2], Natsu:[.98,.985,1],
  Momo:[1.024,1.028,2], Yui:[.99,1,1], Hana:[1.015,.985,1],
}
export function firstBody(name,body) {
  const [chest,belly,thumbDetail]=firstCuts[name]
  return {
    ...fitArms(name,body),
    chestW:(body.chestW??1)*chest, bellyZ:(body.bellyZ??1)*belly,
    thumbDetail,handStrict:body.handStrict??1.12,
  }
}

// Read visible attachments after the character's own activity pose each frame.
// During pick-up and release the basket arm is still settling.
export function handMask(name,base,bare,group,st){
  if(name==='Genji'||name==='Suzu'){
    // Match millPose's one-handed pinwheel, watering can and shoulder sack.
    return ()=>!st.millCarry?'':['pin','can','sack'].includes(st.millCarry)?'R':'LR'
  }
  if(name==='Gonta'||name==='Oharu'){
    return ()=>st.fishAction || st.catchProp?.visible ? 'LR' : st.gRod?.visible?'R':''
  }
  if(name==='Tetsuo'||name==='Sachi'){
    const attached=keys=>keys.map(k=>group.getObjectByName(k)).filter(Boolean)
    const left=attached(['farm-sheaf','farm-seedlings','lesson-seedling','scarecrow-tie'])
    const right=attached(['farm-hoe','farm-kama','farm-bale'])
    const present=o=>o.visible
    return ()=>st.holdBale?'LR':(left.some(present)?'L':'')+(right.some(present)?'R':'')
  }
  if(name==='Hana'){
    const basket=group.getObjectByName('hanaBasket'), flower=group.getObjectByName('hanaHandFlower')
    return ()=>((basket?.visible || st.life?.basketW>.02)?'L':'')+(flower?.visible?'R':'')
  }
  if(name==='Yui'){
    const seed=group.getObjectByName('lesson-seedling'), tie=group.getObjectByName('scarecrow-tie')
    return ()=>seed?.visible||tie?.visible?'R':''
  }
  return ()=>bare?'':base
}

// Vertical scale below the neck, absolute head multiplier, chest, belly, thumb.
export const secondCuts = {
  Oharu:[1,1,.99,.985,1], Gonta:[1,1,1.01,1.015,2],
  Tetsuo:[1,1,1.025,1.02,2], Sachi:[1,1,.985,.99,1],
  Genji:[.958,1.08,1.015,1,2], Suzu:[.905,1.21,.99,1,1],
}
export function secondBody(name,body){
  const [,,chest,belly,thumbDetail]=secondCuts[name]
  const fitted=fitArms(name,body)
  // Limit arm ownership to the surface. The farmer's boot can be closer
  // to a hand than to the torso when the legs extend past the body.
  return {...fitted,armStrict:'surface',shoeStrict:true,chestW:(body.chestW??1)*chest,bellyZ:(body.bellyZ??1)*belly,
    hand:name==='Suzu'?1.13:name==='Genji'?1.19:fitted.hand,
    thumbDetail,handStrict:body.handStrict??1.12}
}
