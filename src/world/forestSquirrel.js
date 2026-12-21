// Camphor woodland study B. +Z faces forward, paws and acorn move together.
import {wildlifeTemplate} from '../memory/wildlife.js'
import {BufferGeometry, Float32BufferAttribute, Color, MathUtils} from 'three'
import {group, oval, line, eye, finish, ink, headInk, part} from '../meadow/meadowWildlife.js'

const russet='#c46b37',cream='#ffe4ba',brown='#613427'
const {sin,cos,PI}=Math
const mix=(a,b,t)=>new Color(a).lerp(new Color(b),t)
const smooth=MathUtils.smoothstep

// Successive cross sections along the plume, from the rump to the curled tip.
// Each ring gives height, distance behind the root, sideways and longitudinal radii.
function plume(parent){
  const g=group(parent,'plume',0,23,-25)
  const profile=[
    [0,0,8,9],[1,12,14,13],[4,25,19,17],[10,37,23,20],
    [19,47,26,24],[32,58,29,29],[48,61,30,32],[64,61,31,31],
    [78,59,32,31],[89,58,32,31],[98,60,31,30],[106,64,30,29],
    [112,70,28,26],[116,78,25,23],[117,87,21,19],[115,96,17,14],
    [111,103,13,10],[106,108,9,6],[101,111,4,3],[98,112,.1,.1]
  ]
  // Round the curve between the control rings.
  const rings=profile.flatMap((row,i)=>i===profile.length-1?[row]:[row,row.map((x,j)=>
    (9*(x+profile[i+1][j])-profile[Math.max(0,i-1)][j]-profile[Math.min(profile.length-1,i+2)][j])/16)])
  const xyz=[],rgb=[],indices=[],n=20
  for(let i=0;i<rings.length;i++){
    const [y,d,w,r]=rings[i],prev=rings[Math.max(0,i-1)],next=rings[Math.min(rings.length-1,i+1)]
    const a=Math.atan2(next[1]-prev[1],next[0]-prev[0])
    for(let j=0;j<n;j++){
      const b=2*PI*j/n,offset=r*cos(b)
      xyz.push(w*sin(b),y+offset*sin(a),-d+offset*cos(a))
      const c=mix('#884124','#b9602e',smooth(i,0,24))
      c.lerp(new Color('#eb9954'),smooth(i+1.2*sin(3*b),24.6,25.6)).toArray(rgb,rgb.length)
      if(i){
        const u=(i-1)*n+j,v=(i-1)*n+(j+1)%n
        indices.push(u,v,u+n,v,v+n,u+n)
      }
    }
  }
  // Fair the outline along the bend without shrinking the cross sections.
  for(let pass=0;pass<5;pass++){
    const prev=xyz.slice(),stride=n*3
    for(let i=stride;i<xyz.length-stride;i++)
      xyz[i]=.5*prev[i]+.25*(prev[i-stride]+prev[i+stride])
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new Float32BufferAttribute(rgb,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  part(g,geo)
}
function build(){
  const root=group(null,'Camphor squirrel')
  plume(root)
  const body=group(root,'torso',0,43,0)
  oval(body,[0,0,0],[36,42,36],(x,y,z)=>mix(russet,cream,z>0?1-smooth(Math.hypot(x/.66,(y+.09)/.81),.91,1.02):0),
    (x,y,z)=>[x*(1-.18*y),y,z+.12*y],true,22)
  const head=group(root,'head',0,108,13)
  // Warp two neighbouring latitude rings to follow the cream cheek boundary.
  const face=(x,y,z)=>{
    const v=y+.13*(1-cos(5*x))*smooth(z,.3,.7)*Math.exp(-((y+.34)**2)/.16)
    const f=Math.sqrt(Math.max(0,1-v*v)/Math.max(1e-8,1-y*y))
    return [x*f*(1-.15*v),v,z*f*(1-.095*v)+.068*Math.max(0,z)*Math.exp(-((v+.37)**2)/.07)]
  }
  oval(head,[0,0,0],[52,45,44],(x,y,z)=>
    mix('#c16a36',cream,smooth(z,.22,.51)*(1-smooth(y,-.397,-.304))),face,true,40)
  const paws=group(root,'paws',0,56,61)
  for(const s of [-1,1]){
    oval(root,[s*28,26,-2],[17,23,25],'#b45c31',(x,y,z)=>[x,y,z+.17*y])
    const hind=group(root,'hind'+s,s*25,7,19)
    oval(hind,[0,0,0],[13,7,19],(x,y,z)=>mix(russet,cream,smooth(z,-.1,.34)))
    const earShape=(x,y,z)=>[x*(1-.3*y)+s*.28*y,y,z]
    oval(head,[s*29,40,-6],[12,20,8],'#a95530',earShape)
    oval(head,[s*29,40,-1.6],[8.6,14,4.6],'#f5a16e',earShape,false)
    for(const j of [-1,1])oval(head,[s*(34+j*2.5),59-j,-6],[2.7,6,2.8],'#954523',
      (x,y,z)=>[x+.44*y*s,y,z],false,9)
    oval(head,[s*33,-14,35],[7.2,5.3,2.6],'#f5a078',(x,y,z)=>[x,y,z-1.96*s*x+.5*y],false)
    eye(head,s,22,-6,40.6,5.4,7.4,.41)
    line(head,[[0,-17,45.9],[s*3,-19,45.35],[s*5,-17.9,45.7]],.58,brown)
    oval(paws,[s*21,-1,-22],[9,9,20],russet,(x,y,z)=>[x-.46*s*z,y+.08*z,z])
    oval(paws,[s*15,0,-3],[6.4,7,8],cream)
  }
  oval(head,[0,-12,46],[4.4,3.1,2.7],brown,(x,y,z)=>[x*(1+.36*y),y,z],false)
  line(head,[[0,-14,46.7],[0,-17,45.9]],.57,brown)
  const nut=group(paws,'nut')
  oval(nut,[0,-4,1],[13,14,13],'#df933b',(x,y,z)=>[x*(1+.19*y),y,z*(1+.19*y)])
  oval(nut,[0,5,1],[15,8,15],'#864723',(x,y,z)=>[x,Math.max(-.37,y),z])
  oval(nut,[0,13,1],[2.3,3.5,2.3],brown,null,false,8)
  finish(root,ink,156,182)
  root.scale.setScalar(.00081)
  return root
}
export function forestSquirrel(){
  const root=wildlifeTemplate('squirrel',keep=>keep(build(),ink,headInk)).clone()
  const [head,tail,paws,left,right]=['head','plume','paws','eye-1','eye1'].map(name=>root.getObjectByName(name))
  function pose(t){
    const nibble=smooth(t%6,.6,1.1)*(1-smooth(t%6,3,3.6)),bite=sin(t*17)*nibble
    paws.position.z=61-3*nibble
    head.rotation.set(-.035+nibble*.17+.019*bite,.19*sin(t*PI/3)*(1-nibble),.051*cos(t*PI/3))
    head.position.y=108+.7*sin(t*PI*2/3)-.55*bite
    paws.position.y=58+11*nibble+.53*bite
    paws.rotation.x=-.22*nibble+.022*bite
    tail.rotation.y=.24*sin(t*PI*2/3)+.06*sin(t*PI)
    tail.rotation.x=.045*sin(t*PI*2/3)
    left.scale.y=right.scale.y=.06+.94*smooth(Math.abs((t+.45)%3-1.5),0,.105)
  }
  const nut=root.getObjectByName('nut'),body=root.getObjectByName('torso')
  const feet=[-1,1].map(s=>root.getObjectByName('hind'+s))
  // Hunch over the forefeet for bounding. On bark the parent aligns +Z uphill.
  function forage(t,stride,run,alert,holding){
    pose(holding?t:0)
    nut.visible=holding
    const spring=sin(stride),peek=Math.tanh(5*sin(t*4.7))
    body.rotation.x=run*(.88+.12*spring)
    body.position.z=run*11
    body.position.y=43-run*4
    for(const foot of feet){
      foot.position.z=19-run*(19+17*spring)
      foot.rotation.x=run*(.36+.31*spring)
      foot.position.y=7+run*(5+4*spring)
    }
    head.rotation.y+=peek*(.26+.32*alert)*(1-run)
    head.rotation.z+=.08*sin(t*8)
    head.position.y+=alert*5-run*(44+5*spring)
    head.position.z=13+run*(45+4*spring)
    paws.position.y-=run*(46+5*spring)
    paws.position.z+=run*(5+12*spring)
    paws.rotation.x-=run*.37
    tail.rotation.x-=run*(.48+.14*spring)+(.15+.22*alert)*Math.max(0,sin(t*6))**6
    tail.rotation.y+=.18*peek
    left.scale.y=right.scale.y=.1+.9*smooth(Math.abs(t%2.7-1.3),0,.09)
  }
  pose(0)
  return {root,pose,forage,nut}
}
