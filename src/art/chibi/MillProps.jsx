import { BUTTERFLY_SPAN } from '../../butterflies.js'
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, BoxGeometry, CylinderGeometry, SphereGeometry, Group, TorusGeometry, Matrix4 } from 'three'
import { batch } from './ChibiNatsu.jsx'
import { scoopCycle, delivery, ease, pinwheelAngle } from './millPose.js'
const wood = '#a36339',
  dark = '#74482e',
  red = '#bf4529',
  linen = '#ffdda1',
  gold = '#e5a842',
  flour = '#fff8dc',
  blue = '#589a99'
const box = (x, y, z, w, h, d, c) => [new BoxGeometry(w, h, d).translate(x, y, z), c]
const oval = (x, y, z, w, h, d, c) => [new SphereGeometry(1, 14, 10).scale(w, h, d).translate(x, y, z), c]
const drum = (x, y, z, r, h, c, s = r) => [new CylinderGeometry(r, s, h, 14).translate(x, y, z), c]
// Ring profile in the original grip frame. The flat bottom rests at y=0.
// Fold the linen inward at the tie and flare its loose edge above the cord.
function sack(x=0,y=0,z=0,k=1){
  const profile=[
    [0,0,0,0],[0,.052,.041,0],[.009,.065,.051,.018],[.032,.068,.056,.014],
    [.074,.065,.055,.012],[.101,.058,.048,.033],[.122,.036,.03,.115],
    [.138,.021,.018,.07],[.149,.028,.024,.135],[.17,.037,.029,.16],
    [.166,.026,.019,.13],[.146,0,0,0],
  ]
  const n=16, cloth=new CylinderGeometry(1,1,1,n,profile.length-1,true)
  const p=cloth.attributes.position
  for(const [j,[h,w,d,crease]] of profile.entries()){
    for(let i=0;i<=n;i++){
      const a=i*Math.PI*2/n, fold=1+crease*Math.cos(a*7+.32+j*.12)
      const edge=j>=9?.005*Math.sin(a*4+.9):0
      p.setXYZ((profile.length-1-j)*(n+1)+i,w*Math.sin(a)*fold+.005*(h/.17)**3,h+edge,d*Math.cos(a)*fold)
    }
  }
  cloth.computeVertexNormals()
  const parts=[[cloth,'#f5dfb6'],
    drum(.002,.139,0,.025,.01,'#a95632'),drum(.002,.142,0,.0255,.003,'#ebac60')]
  for(const s of [-1,1]){
    parts.push([new BoxGeometry(.004,.027,.004).rotateZ(s*.4).translate(.003+s*.006,.126,.032),'#b76838',false])
  }
  parts.push([new SphereGeometry(1,7,4).scale(.008,.007,.006).translate(.003,.139,.025),'#a95632',false])
  // Small ochre ear of wheat on the face of the bag.
  const ink='#a26426'
  parts.push([new BoxGeometry(.003,.056,.003).translate(0,.059,.056),ink,false])
  for(let i=0;i<3;i++)for(const s of [-1,1]){
    parts.push([new SphereGeometry(1,6,3).scale(.0055,.012,.0025).rotateZ(-s*.77)
      .translate(.01*s,.054+.013*i,.056-i*.0008),ink,false])
  }
  parts.push([new SphereGeometry(1,6,3).scale(.005,.011,.0025).translate(0,.094,.052),ink,false])
  for(const [g] of parts)g.scale(k,k,k).translate(x,y,z)
  return parts
}
// Keep the handle ends at the existing two-hand grip. Both parked and
// delivery carts use the same body, load and iron-bound wheels.
function deliveryCart(wheels) {
  const cart = [box(0,.127,.37,.28,.034,.29,dark)]
  for(let j=0;j<5;j++)cart.push(box(0,.14,.257+j*.056,.264,.01,.054,j%2?wood:'#bc824b'))
  for(const s of [-1,1]){
    cart.push(box(.098*s,.216,.193,.02,.02,.26,dark),
      box(.098*s,.216,.101,.024,.024,.076,'#d39a5c'),
      ...sack(s*.065,.145,.37,.93),
      box(0,.162,.37+s*.135,.263,.039,.016,wood))
    for(const z of [.25,.49]){
      cart.push(box(.133*s,.177,z,.022,.117,.021,dark),
        [new CylinderGeometry(.007,.007,.009,8).rotateZ(Math.PI/2).translate(.145*s,.207,z),gold,false])
    }
    for(const y of [.163,.208])cart.push(box(.129*s,y,.37,.016,.036,.282,wood))
    wheels.push([new TorusGeometry(.078,.01,6,20).rotateY(Math.PI/2).translate(.162*s,0,0),'#504138'],
      [new TorusGeometry(.069,.009,5,20).rotateY(Math.PI/2).translate(.162*s,0,0),'#c6884d'],
      [new CylinderGeometry(.025,.025,.039,12).rotateZ(Math.PI/2).translate(.16*s,0,0),dark],
      [new CylinderGeometry(.012,.012,.01,10).rotateZ(Math.PI/2).translate(.181*s,0,0),gold,false])
    for(let j=0;j<4;j++)wheels.push([new BoxGeometry(.012,.135,.011).rotateX(j*Math.PI/4).translate(.162*s,0,0),'#bd8046',false])
  }
  return cart
}

// Keep the top at .19 and leave the back edge clear for the scoop and stamp.
// Dress the customer-facing side and use the space under the counter.
function packingBench(){
  const parts=[box(0,.163,0,.59,.027,.27,dark)]
  for(let i=0;i<4;i++)parts.push(box(0,.182,(i-1.5)*.07,.61,.016,.068,i%2?'#b67643':'#c68951'))
  for(const x of [-.245,.245]){
    for(const z of [-.092,.092])parts.push(box(x,.078,z,.053,.156,.053,dark),box(x,.021,z,.058,.032,.058,'#583c2e'))
    parts.push(box(x,.05,0,.046,.028,.237,wood))
  }
  parts.push(box(0,.034,0,.491,.018,.192,wood))
  for(const x of [-.115,.115]){
    parts.push(box(x,.128,.09,.224,.048,.063,dark),box(x,.129,.126,.211,.039,.014,'#bd7944'),
      [new CylinderGeometry(.011,.011,.014,9).rotateX(Math.PI/2).translate(x,.13,.14),gold])
  }
  for(let i=0;i<3;i++)parts.push(box(-.117,.051+.016*i,.014,.144,.014,.146,i%2?'#b87253':linen))
  for(const x of [.046,.147]){
    parts.push(drum(x,.064,.033,.044,.041,wood),hoop(x,.08,.033,.043,.004,dark))
  }
  // Stamping pad, delivery ledger with red binding, ink pot and brass pen.
  parts.push(box(-.123,.196,-.102,.135,.012,.092,linen),
    box(-.134,.195,.059,.155,.009,.109,'#853e29'),box(-.134,.204,.059,.147,.011,.1,'#fff0ca'),
    box(-.134,.211,.059,.004,.002,.102,'#b37548'),
    drum(-.251,.205,.029,.019,.031,'#394b52'),hoop(-.251,.222,.029,.014,.004,gold),
    [new CylinderGeometry(.003,.003,.081,6).rotateZ(.34).translate(-.262,.254,.029),gold,false])
  for(let i=0;i<4;i++) for(const x of [-.169,-.098])parts.push(box(x,.211,.033+.017*i,.046-.006*(i%2),.002,.003,'#936645'))
  // A bound flour measure, twine spool and a sheaf kept at the end.
  parts.push(drum(.142,.219,-.005,.069,.054,dark,.052),hoop(.142,.243,-.005,.068,.005,'#d6a569'),
    oval(.142,.246,-.005,.063,.016,.063,flour),...sack(.25,.19,.006,.718),
    drum(-.009,.211,.087,.027,.043,linen),drum(-.009,.234,.087,.031,.005,wood),
    drum(-.009,.24,.087,.009,.01,dark),drum(.342,.081,.03,.043,.157,wood),
    ...wheat(.342,.126,.03,.84))
  for(const y of [.029,.142])parts.push(hoop(.342,y,.03,.043,.005,dark))
  // A full sack sits under the counter lip, inside the collision footprint.
  parts.push(...sack(-.324,.002,.073,.813))
  return parts
}

export function MillTable() {
  const table = useMemo(() => batch(packingBench()), [])
  return <primitive object={table} />
}

function equipment(child, held) {
  const root = new Group()
  function add(key, parts, parent = root) {
    const obj = batch(parts)
    obj.name = key
    parent.add(obj)
    return obj
  }
  if (held && child) {
    const pin = add('pin', [drum(0, 0.054, 0, 0.005, 0.19, wood)])
    const sails = add(
      'sails',
      ['#eb6954', '#96bd53', '#ffcc59', '#6caed5']
        .map((c, i) => [
          new CylinderGeometry(0.029, 0.004, 0.069, 3)
            .rotateZ(0.32)
            .translate(0, 0.04, 0)
            .rotateZ((i * Math.PI) / 2),
          c,
        ])
        .concat([oval(0, 0, 0.013, 0.014, 0.014, 0.014, gold)]),
      pin,
    )
    sails.position.set(0, 0.14, 0.012)
    pin.rotation.x = 0.16
    add('stamp', [drum(0, -0.011, 0, 0.012, 0.042, wood), box(0, -0.027, 0, 0.046, 0.012, 0.042, red)])
    add('can', [
      drum(0, -0.065, 0, 0.047, 0.071, blue),
      box(0, -0.027, 0, 0.009, 0.056, 0.01, blue),
      [new CylinderGeometry(0.013, 0.009, 0.092, 9).rotateX(0.97).translate(0, -0.05, 0.069), blue],
    ])
  } else if (held) {
    const scoop = add('scoop', [box(0, 0, 0.029, 0.014, 0.016, 0.103, wood), drum(0, 0, 0.093, 0.04, 0.03, wood, 0.024)])
    add('flour', [oval(0, 0.015, 0.093, 0.036, 0.012, 0.036, flour)], scoop)
  } else {
    add('small', sack(0, 0, 0, 0.68))
    if (child) {
      add(
        'butterfly',
        [-1, 1].map((i) => oval(i * BUTTERFLY_SPAN / 4, 0, 0, BUTTERFLY_SPAN / 4, 0.005, 0.018, gold)),
      )
    } else {
      add('sack', sack(0, 0, 0, 1.13))
      const wheels=[]
      const cart=add('cart', deliveryCart(wheels))
      add('axle',wheels,cart).position.set(0,.088,.37)
    }
  }
  return root
}
// Keep the drops anchored to the moving spout. The destination is measured
// in Suzu's ground frame, so the water falls towards the bed as the can tips.
function Watering({root,st}){
  const drops=useRef()
  const tip=useMemo(()=>new Vector3(),[])
  const transform=useMemo(()=>new Matrix4(),[])
  useFrame(()=>{
    const water=drops.current, t=st.millTime||0
    water.visible=!st.hobby && st.act==='sprinkle' && st.millCarry==='can' && t>.24 && t<5.8
    if(!water.visible)return
    const can=root.parent?.parent?.getObjectByName('can')
    if(!can?.visible){water.visible=false;return}
    root.worldToLocal(can.localToWorld(tip.set(0,-.024,.107)))
    for(let i=0;i<10;i++){
      const u=(t*2.35+i/10)%1
      const x=tip.x+(.088*Math.sin(t*2.9)+.029*Math.sin(17*i)-tip.x)*u
      const y=tip.y+(.085-tip.y)*u*u+.056*u*(1-u)
      const z=tip.z+(.343+.023*Math.cos(i*3)-tip.z)*u
      transform.makeTranslation(x,y,z)
      water.setMatrixAt(i,transform)
    }
    water.instanceMatrix.needsUpdate=true
  })
  return <instancedMesh ref={drops} args={[null,null,10]} frustumCulled={false}>
    <sphereGeometry args={[.0053,5,4]}/><meshBasicMaterial color="#bfe9ed"/>
  </instancedMesh>
}
export function Tools({ held, child, st }) {
  const ref = useRef()
  const contact = useMemo(() => new Vector3(), [])
  const root = useMemo(() => equipment(child, held), [held, child])
  useFrame((_, dt) => {
    const t = st.millTime || 0,
      a = st.act,
      lift = a === 'lift'
    for (const o of root.children) {
      const key = o.name
      o.visible = !st.hobby && ( // hands busy with something else (rig/moment.js)
        key === st.millCarry ||
        key === a ||
        (lift && (key === 'sack' || (key === 'small' && (child ? t >= 4 : t < 4)))) ||
        (key === 'butterfly' && a === 'chase'))
      if (!o.visible) continue
      if (key === 'cart') {
        // Travel is accumulated after navigation so the wheels stop at the baker.
        o.children.at(-1).rotation.x = (st.travel || 0) / .088
      }
      if (key === 'pin') {
        const sails = o.children.at(-1)
        if (a === 'wind') sails.rotation.z = -pinwheelAngle(t)
        else sails.rotation.z -= dt * 6
      }
      if (key === 'can') o.rotation.x = a === 'sprinkle' ? 0.82 + 0.12 * Math.sin(t * 3) : 0
      if (key === 'scoop') {
        const { tip, full } = scoopCycle(t)
        o.rotation.z = tip * 1.86
        o.children.at(-1).scale.y = full
        o.children.at(-1).visible = full > 0.05
      }
      if (key === 'butterfly') o.position.set(0.15 * Math.sin(3 * t), 0.34 + 0.07 * Math.cos(t * 4), 0.21)
      if (key === 'sack' || key === 'small') {
        // Keep the stitched mark facing the same way through the handoff.
        o.rotation.y = ((child ? -1 : 1) * Math.PI) / 2
        const { effort, moveAside, offer, receive, shoulder } = delivery(lift ? t : 6)
        if (key === 'sack')
          o.position.set(
            0.14 * moveAside - 0.013 * shoulder,
            0.004 + 0.009 * effort + 0.286 * shoulder,
            0.186 - 0.078 * moveAside - 0.071 * shoulder,
          )
        else if (child) o.position.set(0, 0.138 - 0.027 * receive, 0.16 - 0.033 * receive)
        else {
          o.position.set(-0.145 * (1 - offer), 0.004 + 0.119 * offer, 0.104 + 0.073 * offer)
          // Follow the lifting hand between the floor and the shared transfer point.
          if (t > 2.39 && t < 3.96) {
            const grip = ref.current.parent.getObjectByName('left-hand')
            if (grip) {
              root.worldToLocal(grip.getWorldPosition(contact))
              contact.y -= 0.097
              o.position.lerp(contact, ease(t, 2.39, 2.67) - ease(t, 3.59, 3.96))
            }
          }
        }
      }
    }
  })
  return (
    <group ref={ref} name={held ? 'mill-grip' : 'mill-cargo'}>
      <primitive object={root} />
      {child && !held && <Watering root={root} st={st}/>}
    </group>
  )
}

// World-space batch for the four pieces beside the mill. Share the millers'
// flour bags and delivery cart, but leave a sheaf in the parked grain cart.
const hoop = (x,y,z,r,t,c) => [new TorusGeometry(r,t,5,18).rotateX(Math.PI/2).translate(x,y,z),c]
function wheat(x,y,z,scale=1) {
  const parts = []
  for(let i=-3;i<=3;i++){
    const dx=i*.009, top=y+.175+.018*Math.cos(i*2)
    parts.push([new CylinderGeometry(.004,.004,top-y,5).rotateZ(-dx*3).translate(x+dx*.68,(y+top)/2,z+.01*(i%2)),gold,false],
      [new SphereGeometry(1,6,4).scale(.011,.036,.011).rotateZ(-dx*5).translate(x+dx,top,z+.01*(i%2)),i%2?'#f8cd69':gold,false])
  }
  parts.push(drum(x,y+.082,z,.032,.015,red))
  if (scale !== 1) for (const [g] of parts) g.translate(0,-y,0).scale(1,scale,1).translate(0,y,0)
  return parts
}
function flourRack(){
  const parts=[]
  for (const y of [.041,.245]) parts.push(box(0,y,0,.55,.021,.216,wood))
  for (const x of [-.245,.245]) for(const z of [-.084,.084]) parts.push(box(x,.129,z,.024,.26,.024,dark))
  for(const x of [-.174,-.023,.13]) parts.push(...sack(x,.052,.01,.91))
  parts.push(...wheat(-.176,.25,0,.94), ...sack(.165,.256,.02,.84))
  // Shallow wooden sieve and inset woven screen on the top shelf.
  parts.push(drum(-.012,.268,0,.079,.018,linen),hoop(-.012,.282,0,.078,.01,dark))
  for(let i=-2;i<=2;i++){
    const w=2*Math.sqrt(.074**2-(i*.024)**2)
    parts.push([new BoxGeometry(w,.002,.003).translate(-.012,.278,i*.024),wood,false],
      [new BoxGeometry(.003,.002,w).translate(-.012+i*.024,.278,0),wood,false])
  }
  // Bound straw broom leans against the right upright.
  parts.push([new CylinderGeometry(.007,.007,.395,7).rotateZ(-.17).translate(.302,.289,.211),dark],
    [new CylinderGeometry(.02,.044,.117,9).translate(.263,.058,.211),gold],drum(.27,.099,.211,.028,.017,red))
  for(const [g] of parts)g.translate(0,0,.042)
  return parts
}
function grainCart(){
  const wheels=[]
  const parts=deliveryCart(wheels)
  for(const [g] of wheels)g.translate(0,.088,.37)
  parts.push(...wheels)
  // Turn the parked sacks out towards the path. Leave the handles facing
  // the workbench and support the cart on its two parking feet.
  for(const [g] of parts)g.translate(0,0,-.289)
  for(const x of [-.098,.098])parts.push(box(x,.104,-.06,.018,.208,.018,dark))
  return parts
}
function grainBarrel(){
  const parts=[drum(0,.119,0,.109,.24,wood,.102),drum(0,.242,0,.097,.01,linen),...wheat(0,.216,0)]
  for (let i=0;i<12;i++) parts.push([new BoxGeometry(.004,.196,.007).translate(0,.124,.104).rotateY(i*Math.PI/6),dark,false])
  for (const y of [.035,.19,.237])parts.push(hoop(0,y,0,.102+.029*y,.009,dark))
  return parts
}
function millstone(){
  // Concentric stone courses with a dark spindle socket and radial grooves.
  const parts=[drum(0,.051,0,.137,.107,'#ada593'),drum(0,.108,0,.127,.012,'#cdc3ad'),
    drum(0,.116,0,.026,.004,'#706553'),hoop(0,.116,0,.031,.006,'#b4aa96')]
  for(let i=0;i<12;i++) parts.push([new BoxGeometry(.006,.002,.076).translate(.018,.115,.078).rotateY(i*Math.PI/6),'#988e7d',false])
  for(const [g] of parts)g.translate(0,-.055,0).rotateZ(-1.36).rotateY(-.48).translate(0,.14,0)
  return parts
}
const recipes={flourRack,grainCart,grainBarrel,millstone}
export function buildYardEquipment(sites, frame) {
  const entries=[]
  for(const site of sites){
    const {position,quaternion}=frame(site,0)
    const transform=new Matrix4().makeRotationFromQuaternion(quaternion).setPosition(position)
    for(const part of recipes[site.what]()){
      part[0].applyMatrix4(transform)
      entries.push(part)
    }
  }
  return batch(entries)
}
