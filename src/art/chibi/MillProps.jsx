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
function deliveryCart() {
  const cart = [box(0, 0.127, 0.37, 0.28, 0.034, 0.29, wood)]
  for (const i of [-1, 1]) {
    cart.push(
      box(0.09 * i, 0.207, 0.193, 0.02, 0.02, 0.26, dark),
      box(0.135 * i, 0.17, 0.37, 0.018, 0.09, 0.29, wood),
      ...sack(i * 0.065, 0.139, 0.37, 0.94),
      [new CylinderGeometry(0.088, 0.088, 0.03, 14).rotateZ(Math.PI / 2).translate(0.16 * i, 0.088, 0.37), dark],
    )
  }
  return cart
}

export function MillTable() {
  const table = useMemo(() => {
    const parts = [
      box(0, 0.171, 0, 0.6, 0.038, 0.28, wood),
      drum(0.105, 0.219, 0.03, 0.079, 0.054, dark, 0.053),
      oval(0.105, 0.246, 0.03, 0.073, 0.016, 0.073, flour),
      ...sack(0.219, 0.19, 0.012, 0.78),
      box(-0.123, 0.199, -0.094, 0.135, 0.018, 0.09, linen),
      ...sack(-0.275, 0.003, 0.145, 1.13),
    ]
    for (const x of [-0.245, 0.245]) for (const z of [-0.092, 0.092]) parts.push(box(x, 0.078, z, 0.053, 0.156, 0.053, dark))
    for (let i = -3; i <= 3; i++) {
      const x = 0.342 + i * 0.008
      parts.push(
        drum(x, 0.122, 0.042, 0.004, 0.235, gold),
        oval(x, 0.24 + 0.019 * Math.sin(i), 0.042, 0.009, 0.037, 0.009, gold),
      )
    }
    parts.push(drum(0.342, 0.09, 0.042, 0.046, 0.154, wood))
    return batch(parts)
  }, [])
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
        [-1, 1].map((i) => oval(i * 0.016, 0, 0, 0.015, 0.006, 0.023, gold)),
      )
    } else {
      add('sack', sack(0, 0, 0, 1.13))
      add('cart', deliveryCart())
    }
  }
  return root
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
      o.visible =
        key === st.millCarry ||
        key === a ||
        (lift && (key === 'sack' || (key === 'small' && (child ? t >= 4 : t < 4)))) ||
        (key === 'butterfly' && a === 'chase')
      if (!o.visible) continue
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
  const parts=deliveryCart()
  for(const [g] of parts)g.rotateY(Math.PI).translate(0,0,.289)
  parts.push(...wheat(.004,.148,-.024),box(0,.17,.052,.26,.052,.014,wood))
  for (const x of [-.09,.09]) parts.push(box(x,.208,.185,.026,.026,.088,'#be864d'))
  for(const s of [-1,1]){
    parts.push([new CylinderGeometry(.033,.033,.012,12).rotateZ(Math.PI/2).translate(s*.174,.088,-.081),gold],
      box(.09*s,.095,.061,.019,.194,.019,dark))
  }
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
