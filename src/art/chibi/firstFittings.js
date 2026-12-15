import { SphereGeometry, CatmullRomCurve3, TubeGeometry, Vector3, CylinderGeometry, TorusGeometry } from 'three'
import { thirdCuts } from './third.js'
import { batch } from './wardrobe.js'
import { trimBatch } from '../../characters/rig/trimBatch.js'

// Every measurement is relative to a real joint. Bake all accents onto the
// existing skeleton so they follow the cuff, toe or gripping hand in one draw.
const bead=(x,y,z,w,h,d,a=0)=>new SphereGeometry(1,14,8).scale(w,h,d).rotateZ(a).translate(x,y,z)
const cord=(pts,r)=>new TubeGeometry(new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),10,r,5,false)
const ring=(y,w,d,r,z=0)=>new TorusGeometry(w,r,5,32).rotateX(Math.PI/2).scale(1,1,d/w).translate(0,y,z)
const roll=(r,y,h,a)=>new CylinderGeometry(r,r,h,24).translate(0,y,0).rotateZ(a)
const leather={Momo:'#854825',Hana:'#633820',Natsu:'#683722',Aiko:'#71442c',Kenta:'#f6e6c8',Yui:'#b95037'}

function footwear(add,S,name,k,d) {
  const foot='ft'+k, c=leather[name], boot=name==='Momo', canvas=name==='Kenta'
  const strap=name==='Hana'||name==='Natsu'
  const w=S.fr.x+.0026, depth=S.fr.z+.003, z=S.ftR.z-S.anR.z
  const y=-S.anY
  if(name==='Yui'){
    add(foot,ring(y+.006,.0245,.037,.0013,.013),'#753025')
    return
  }
  add(foot,bead(0,y+.0055,z,w,.005,depth),canvas?'#b18a65':'#482b21')
  add(foot,bead(0,y+.015,z,w,.014,depth),c)
  if(boot||canvas) {
    add(foot,bead(0,y+.031,0,w*.89,.021,.024),c)
    add(foot,ring(y+.008,w*.975,depth*.98,.0016,z),canvas?'#e2c292':'#61321e')
    for(const [v,f] of [[.027,.027],[.032,.020]]) {
      add(foot,cord([[-.014,y+v-.004,f],[0,y+v,f+.003],[.014,y+v-.004,f]],.0016),canvas?'#c9a475':'#633720')
    }
  }
  if(strap){
    add(foot,bead(0,-.010,.015,.017,.010,.016),'#fff1d9')
    add(foot,cord([[-w*.84,-.019,.02],[-w*.65,-.006,.019],[0,.0005,.016],[w*.65,-.006,.019],[w*.84,-.019,.02]],.0029),c)
    add(foot,bead(d*w*.81,-.009,.018,.003,.003,.003),'#c68c55')
    const shin='sh'+k+'n', y0=S.anY-S.knY
    add(shin,ring(y0+(name==='Hana'?.023:.037),S.lr[1]*1.04,S.lr[1]*1.04,.0013,-.003),'#ddba94')
  }
}

// Keep custom aprons, skirt deformation, straps and shoe uppers. Match the
// welt to the existing boot footprint and bind it to its own ankle.
const welts = {
  Oharu:[-.026,.023,.032,.014,'#69452e'],
  Gonta:[-.036,.048,.059,.011,'#435335'],
  Tetsuo:[-.025,.025,.037,.012,'#553622'],
  Sachi:[-.023,.019,.028,.012,'#553524'],
  Genji:[-.026,.033,.046,.012,'#674027'],
  Suzu:[-.026,.028,.041,.011,'#ac4127'],
}
function secondFittings(add,name,k,arm,angle){
  const [y,w,h,z,color]=welts[name]
  const foot='ft'+k
  add(foot,ring(y,w,h,.00135,z),color)
  if(name==='Tetsuo'){
    add(foot,bead(0,-.016,.012,.026,.0175,.038),'#805030')
    add(foot,bead(0,-.029,.012,.026,.0055,.038),'#4c3020')
    for(const i of [0,1,2])add(foot,cord([[-.014,-.004-i*.002,.022+i*.006],
      [0,.002-i*.002,.023+i*.006],[.014,-.004-i*.002,.022+i*.006]],.0015),'#bb8653')
  }
  if(['Sachi','Oharu','Tetsuo'].includes(name)){
    const cuff={Sachi:'#63703d',Oharu:'#546782',Tetsuo:'#96432d'}
    add(arm,roll(.0247,name==='Oharu'?-.054:-.042,.002,angle),cuff[name])
  }
  if(name==='Gonta')add(foot,ring(.030,.043,.041,.0016),'#6f8052')
}
// Follow the actual ankle heights, including the postman's taller boots.
// Keep both sandal soles and the chef's individual toes visible.
function thirdFittings(add,S,name,k,angle){
  const foot='ft'+k, z=S.ftR.z-S.anR.z, fy=S.ftR.y-S.anY
  if(name==='Daikichi'){
    add(foot,ring(-.028,.035,.047,.0013,.008),'#724231')
    add('up'+k,roll(.0335,-.076,.0022,angle),'#d9b797')
    return
  }
  if(name==='Ishi'){
    add(foot,ring(fy-S.fr.y*.78-.0036,S.fr.x*1.14,S.fr.z*1.12,.0015,z+.001),'#754228')
    return
  }
  const [upper,sole]={
    Kiko:['#73402b','#492819'], Tanabe:['#653820','#42271c'],
    Hoshino:['#794826','#492b1c'], Fuku:['#60352c','#452723'],
  }[name]
  const w=S.fr.x+.0015, d=S.fr.z+.002
  add(foot,bead(0,fy,z,w,S.fr.y,d),upper)
  add(foot,bead(0,fy-S.fr.y+.003,z,w,.004,d),sole)
  add(foot,ring(fy-S.fr.y+.005,w*.89,d*.89,.00125,z),sole)
  if(name==='Kiko'){
    add('up'+k,roll(.0284,-.059,.002,angle),'#a36546')
  }else if(name==='Tanabe'||name==='Hoshino'){
    const post=name==='Tanabe'
    const y=(post?.062:.041)-S.knY
    add('sh'+k+'n',ring(y,S.lr[2]*1.025,S.lr[2]*1.025,.0016,-.002),post?'#253052':'#53492d')
  }
}
export function batchFittings(group,S,name){
  const byBone=new Map()
  function add(key,g,color,absolute=false){
    const b=group.getObjectByName(key)
    if (absolute) g.translate(0,-b.userData.rest.y,0)
    if (!byBone.has(b)) byBone.set(b,[])
    byBone.get(b).push([g,color,false])
  }
  const y=S.bellyY, neck=S.neckY
  for(const d of [-1,1]){
    const k=d<0?'L':'R', arm='up'+k, angle=d*S.armA
    if(thirdCuts[name]){
      thirdFittings(add,S,name,k,angle)
      continue
    }
    if(welts[name]){
      secondFittings(add,name,k,arm,angle)
      continue
    }
    footwear(add,S,name,k,d)
    if(name==='Kenta'){
      add(arm,roll(.0277,-.059,.0017,angle),'#c3a27b')
      add('sh'+k+'n',roll(.0324,S.anY-S.knY+.031,.002,0),'#63789a')
      add('sh'+k+'n',roll(.0324,S.anY-S.knY+.017,.0018,0),'#253856')
    }
    if(name==='Aiko'){
      for(const pos of [-.052,-.062])add('fo'+k,roll(.0216,pos,.002,angle),'#557fa9')
      add('fo'+k,bead(.011*d,-.056,.020,.002,.002,.002),'#d7e9f3')
    }
    if(name==='Momo'){
      add(arm,roll(.0316,-.052,.002,angle),'#cd8c35')
      add(arm,roll(.0316,-.042,.002,angle),'#ffdf75')
      add('sh'+k+'n',ring(S.anY-S.knY+.003,.0325,.0325,.0013,-.002),'#637232')
    }
    if(name==='Hana'||name==='Natsu'||name==='Yui'){
      const edge={Hana:'#dca97b',Natsu:'#ca8125',Yui:'#526137'}[name]
      const width=name==='Hana'?.0308:.027
      add(arm,roll(width,-.039,.0025,angle),edge)
      add(arm,roll(width,-.036,.003,angle),name==='Hana'?'#fff0ce':name==='Natsu'?'#ffd562':'#90a75d')
    }
    if(k==='L' && (name==='Aiko'||name==='Kenta')){
      const hand=S.hdL.clone().sub(S.elL)
      const skin=name==='Kenta'?'#f3bd8e':'#fac79b'
      add('foL',bead(hand.x+.009,hand.y+.005,hand.z+.012,.006,.011,.006,.65),skin)
      for(const dy of [-.008,-.002,.004])
        add('foL',bead(hand.x-.005,hand.y+dy,hand.z+.014,.009,.0038,.004,0),skin)
    }
  }
  if(name==='Kenta'){
    add('chest',ring(neck-.006,.025,.027,.002,.007),'#d0ac84',true)
    add('hips',ring(y+.005,.071,.061,.002,.005),'#1d334c',true)
  }
  if(name==='Natsu'||name==='Yui'||name==='Hana'){
    const edge={Natsu:'#d18c20',Yui:'#465f35',Hana:'#ba504c'}[name]
    add('hips',ring(y+.006,.071,.061,.0017,.004),edge,true)
    if(name==='Natsu'){
      for(let i=0;i<16;i++){
        const a=(i/16)*Math.PI*2
        add('hips',cord([0,.009,.021].map(h=>[Math.sin(a)*(.069+h*.36),y+.006-h,.004+Math.cos(a)*(.060+h*.31)]),.0008),edge,true)
      }
      add('chest',ring(neck-.004,.031,.034,.0016,.01),'#d68929',true)
    }
  }
  const parts=[]
  for(const [bone,entries] of byBone){
    const part=batch(entries)
    bone.add(part)
    parts.push(part)
  }
  return trimBatch(parts)
}
