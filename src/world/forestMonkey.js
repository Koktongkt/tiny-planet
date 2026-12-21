// Seated forest studies. +Z faces forward, soles at y=0, units in thousandths.
import {MathUtils, BufferGeometry, CatmullRomCurve3, TubeGeometry, Vector3, Color, BufferAttribute} from 'three'
import {wildlifeTemplate} from '../memory/wildlife.js'
import {group, oval, eye, finish, ink, headInk, part, line} from '../meadow/meadowWildlife.js'
import {monkeyActivities} from './monkeyActivities.js'
import {monkeyMotion} from './monkeyMotion.js'
import {forestAwake} from '../animals/encounters.js'

function tailTube(parent,points,r,c){
  const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
  const geo=new TubeGeometry(path,40,r,12,false)
  const rgb=new Float32Array(geo.attributes.position.count*3), tint=new Color(c)
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i)
  geo.setAttribute('color',new BufferAttribute(rgb,3))
  part(parent,geo)
  oval(parent,points.at(-1),[r,r,r],c,null,true,12)
}

// Draw the mask from its contour onto the domed head, with a shallow
// muzzle. Both halves share the same centre seam and brow notch.
function faceMask(head,face,silver){
  const half=silver
    ? [[0,25],[14,35],[28,38],[42,33],[52,20],[57,4],[60,-11],[57,-26],[48,-40],[35,-50],[18,-56],[0,-58]]
    : [[0,22],[15,35],[32,39],[48,33],[59,19],[64,1],[68,-12],[65,-26],[55,-39],[39,-49],[20,-55],[0,-57]]
  // Mirror the controls before sampling so the chin tangent is horizontal.
  const controls=[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
  const curve=new CatmullRomCurve3(controls.map(([x,y])=>new Vector3(x,y,0)))
  const ring=curve.getPoints(88).slice(0,-1)
  const pos=[0,-10,71],rgb=[],indices=[],n=ring.length
  const coat=new Color(face)
  coat.toArray(rgb)
  for(let i=1;i<=12;i++){
    const t=i/12
    for(let j=0;j<n;j++){
      const x=ring[j].x*t,y=(ring[j].y+10)*t-10
      const z=65*Math.sqrt(1-(x/(81*(1-.11*y/68)))**2-(y/68)**2)
      pos.push(x,y,z+1.1+5.6*(1-t*t))
      coat.toArray(rgb,rgb.length)
      const a=1+(i-1)*n+j,b=1+(i-1)*n+(j+1)%n
      if(i===1)indices.push(0,b,a)
      else indices.push(a-n,b,a,a-n,b-n,b)
    }
  }
  if(silver){
    // Grow a cream band from each brow into the three outer locks.
    const widths=[0,0,0,10,19,23,23,21,14,0,0,0]
    const white=new Color('#fff1df')
    for(const side of [-1,1]){
      for(let j=8;j<=36;j++){
        const k=Math.floor(j/4),u=j/4-k
        const width=widths[k]*(1-u)+widths[k+1]*u
        const {x,y}=ring[j]
        for(let l=0;l<=6;l++){
          const f=l/6,yy=y+width*f*(.47-.022*(j-8))
          const limit=81*(1-.11*yy/68)*Math.sqrt(1-(yy/68)**2)
          const xx=x+Math.min(width,limit-x-.5)*f
          const z=65*Math.sqrt(Math.max(0,1-(xx/(81*(1-.11*yy/68)))**2-(yy/68)**2))
          const a=pos.length/3
          pos.push(side*xx,yy,z+1.1+Math.sin(f*Math.PI)*width*.12)
          white.toArray(rgb,rgb.length)
          if(j>8&&l)indices.push(...(side>0?[a-8,a-1,a,a-8,a,a-7]:[a-8,a,a-1,a-8,a-7,a]))
        }
      }
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new BufferAttribute(new Float32Array(pos),3))
  geo.setAttribute('color',new BufferAttribute(new Float32Array(rgb),3))
  geo.setAttribute('uv',new BufferAttribute(new Float32Array(pos.length/3*2),2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  part(head,geo,false)
}

function build(silver){
  const fur=silver?'#625e69':'#824425', face=silver?'#b6a2a0':'#ffe0ae'
  const cream=silver?'#fff1df':'#ffe3b6', dark='#48261d'
  const root=group(null,'forestMonkey'),body=group(root,'body',0,49,0)
  oval(body,[0,0,0],[44,49,39],fur,(x,y,z)=>[x*(1-.14*y),y,z],true,24)
  oval(body,[0,-6,20],[27,36,24],cream,null,false,22)
  const tail=group(root,'tail',0,20,-19)
  if(silver)tailTube(tail,[[0,0,0],[56,6,-6],[79,7,27],[77,1,67],[50,-6,88],[12,-8,98],[-33,-8,95]],12,'#96858a')
  else tailTube(tail,[[0,0,0],[59,4,-19],[114,23,-10],[146,63,2],[135,94,8],[105,92,12],[98,71,12],[112,60,12],[121,68,12]],7.5,fur)
  const travel=group(root,'travel')
  const brush=group(travel,'brush')
  tailTube(brush,silver?[[0,0,0],[0,6,-39],[6,18,-82],[9,44,-123],[6,48,-159],[0,36,-178]]:
    [[0,0,0],[0,11,-38],[0,45,-75],[0,85,-91],[0,97,-119],[0,81,-141],[0,59,-131],[0,62,-115]],
    silver?11:7.5,silver?'#96858a':fur)
  const seat=group(root,'seat')
  const head=group(body,'head',0,105,4)
  oval(head,[0,0,0],[81,68,65],fur,(x,y,z)=>[x*(1-.11*y),y,z],true,40)
  faceMask(head,face,silver)
  for(const s of [-1,1]){
    const ear=group(head,'ear'+s,s*79,silver?1:-4,-4)
    ear.rotation.y=s*.37
    ear.scale.setScalar(silver?.8:1)
    oval(ear,[0,0,0],[33,34,17],silver?fur:cream,null,true,28)
    oval(ear,[s*2,0,7],[24,25,12],'#f5a47d',
      (x,y,z)=>[x,y,z-.11*Math.max(0,z)**5],false,24)
    if(silver){
      // Stagger the sweeps in depth so they read from the side too.
      for(let i=0;i<3;i++){
        oval(head,[s*(74-5*i),-17-13*i,10-i*4],[39+2*i,20,25],cream,
          (x,y,z)=>{
            const u=s*x
            return [x,y*(1-.64*u)+.83*u*u*u+(.18-.43*i)*u,z*(1-.48*u)-.24*u]
          },true,24)
      }
    }else{
      for(let i=0;i<3;i++){
        oval(body,[s*(7+13*i),28+i*4,29-i*6],[12,18-i*2,13],cream,
          (x,y,z)=>[x-s*y*(.2+i*.45),y,z],true,14)
      }
    }
    eye(head,s,26,-7,67.9,7.7,11.6,.275)
    oval(head,[s*41,-23,57.9],[10.7,5.5,1.9],silver?'#f69986':'#ffa47c',
      (x,y,z)=>[x,y,z-3.05*s*x+1.12*y-.45*x*x],false,24)
    for(const end of ['hand','foot']){
      const hand=end==='hand'
      for(const bone of ['upper','lower']){
        oval(group(travel,end+bone+s),[0,0,0],hand?[12,1,12]:[16,1,16],fur,null,true,12)
      }
      oval(group(travel,end+s),[0,0,0],hand?[13,12,14]:[15,13,17],cream,null,true,14)
    }
    oval(seat,[s*37,25,8],[24,23,26],fur)
    oval(seat,[s*36,20,37],[20,20,16],cream,null,true,20)
    const arm=group(body,'arm'+s,s*32,18,12)
    oval(arm,[0,-12,11],[13,27,14],fur,(x,y,z)=>[x+.34*s*y,y,z-.5*y])
    oval(arm,[-s*7,-19,33],[12.5,12.5,12],cream)
  }
  for(let i=0;i<2;i++){
    const dir=silver?-1:1
    oval(head,[dir*(i*21-7),62-i*5,5],[18,23-i*2,18],fur,
      (x,y,z)=>[x*(1-.54*y)+dir*(.3*y+1.08*y*y),y,z*(1-.55*y)+.23*y],true,24)
  }
  oval(head,[0,-16,70.2],[4.4,2.6,1.9],dark,null,false)
  const smile=group(head,'smile')
  line(smile,[[-11,-24,67.5],[-7,-28,65.9],[0,-29.7,65.3],[7,-28,65.9],[11,-24,67.5]],1.36,dark)
  const mouth=group(head,'mouth',0,-29,65.4)
  {
    oval(mouth,[0,0,0],[12,9.5,2.5],dark,(x,y,z)=>[x*(1+.24*y),y+.32*x*x,z+2.0*y],false,28)
    oval(mouth,[0,-3.2,.9],[6.9,3.45,1.45],'#ff9377',(x,y,z)=>[x,y,z+1.6*y],false,20)
  }
  const fruit=group(root,'persimmon')
  oval(fruit,[0,0,0],[20,17,20],'#f78432')
  oval(fruit,[0,16,0],[11,3,10],'#71934b',null,false,12)
  oval(fruit,[0,19,0],[2.5,4,2.5],'#755035',null,false,8)
  const leaf=group(root,'maple')
  for(const sign of [-1,0,1]){
    oval(leaf,[sign*7,6,0],[5,sign?9:13,2],'#e39539',(x,y,z)=>[x+sign*y,y,z],false,10)
  }
  if(silver){
    const pale=group(root,'moonleaf')
    oval(pale,[0,0,0],[11,21,2],'#d4f7dd',(x,y,z)=>[x*(1-.35*y),y,z+.45*y*y],false,14)
    line(pale,[[0,-22,2],[0,-3,2.3],[0,15,2]],1,'#79af89')
  }
  return finish(root,ink,210,175)
}

export function forestMonkey(kind){
  if(!['silver','capuchin'].includes(kind))throw new Error('Unknown monkey coat')
  const silver=kind==='silver'
  const root=wildlifeTemplate('monkey:'+kind,keep=>keep(build(silver),ink,headInk)).clone()
  const get=name=>root.getObjectByName(name)
  const head=get('head'),body=get('body'),tail=get('tail'),eyes=[get('eye1'),get('eye-1')]
  const travel=monkeyMotion(get,silver)
  const acts=monkeyActivities(get,silver)
  function move(t,opts){
    acts.reset()
    travel(t,opts)
    acts.expression(t,opts?.mode)
  }
  function pose(t){
    travel.rest()
    acts.reset()
    acts.expression(t)
    const breath=Math.sin(2.5*t)
    body.position.y=49+breath
    // Short saccades with a long fixation. The torso follows only the
    // larger glance. Keep breathing independent from where the animal looks.
    const beat=t/(silver?8.4:6.7),phase=beat%1
    const glance=Math.sin(2.4*Math.floor(beat)+.8)*.18*
      (MathUtils.smoothstep(phase,.18,.21)-MathUtils.smoothstep(phase,.42,.49))
    body.rotation.y=glance*.23
    head.rotation.set(-.055+.009*breath,glance,silver?.025:-.035)
    tail.rotation.z=0
    tail.rotation.y=silver?.035*Math.sin(t):.17*Math.sin(2*t)
    tail.rotation.x=silver?0:.06*breath
    const blink=Math.min(Math.abs(phase-.18),Math.abs(phase-.79))*6.7
    for(const e of eyes)e.scale.y=.055+.945*MathUtils.smoothstep(blink,0,.092)
  }
  pose(0)
  function activity(t,action,progress,personality=0){
    pose(t)
    acts.perform(t,action,progress,personality)
  }
  return {root,pose,move,activity}
}

// A single silver slot per forest. A weather change can hide it, never reroll it.
export function monkeyRoster(){
  let silver
  return (day,sky)=>{
    if(day%7!==4||!forestAwake(sky))return null
    return silver??=forestMonkey('silver')
  }
}
