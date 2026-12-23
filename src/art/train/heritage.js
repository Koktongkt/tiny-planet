// Design A. Local +Z is forward. Keep the undercarriage at the original gauge.
import {Vector3,Mesh,MeshBasicMaterial} from 'three'
import {kit,combine,tris} from './kit.js'

const green='#316749', pine='#21533f', red='#d64b39', wine='#ad3731', cream='#ffebc4'
const brass='#f6bd53', glint='#ffe59b', oak='#aa5e2d', black='#332d2c', iron='#554945', silver='#c8b7a1'
const glass='#354855', sky='#799596', roof='#504346', sides=[-1,1]
const X=[0,0,Math.PI/2], Z=[Math.PI/2,0,0]

export function heritageCar(index,touch=false,scale=1.2,wheelAspect=1){
  let k=kit({ink:.002})
  const seg=touch?8:16
  const box=(x,y,z,w,h,d,c,r=0)=>{
    if(touch && Math.abs(x)>=.083 && w<=.004)
      return k.sideDetail(x+Math.sign(x)*w/2,y,z,d,h,c)
    if(r&&!touch&&r>=.005)k.round(w,h,d,[x,y,z],c,r)
    else k.box(w,h,d,[x,y,z],c,{hull:false})
  }
  const cyl=(x,y,z,r,len,c,rot,opts={})=>{
    if(touch && rot===X && len<=.007)
      return k.sideDetail(x+Math.sign(x)*len/2,y,z,r*2,r*2,c,opts.seg??seg)
    k.cyl(r,len,[x,y,z],c,{rot,hull:false,seg:r<.016?6:seg,...opts})
  }
  const cap=(y,z,len,w)=>{
    box(0,y,z,w*2,.012,len,black,.005)
    for(const s of sides)box(s*(w-.005),y-.006,z,.006,.004,len-.01,'#916546')
    if(index && !touch)for(const dz of [-.135,-.046,.046,.135])
      cyl(0,y+.004,z+dz,w+.0008,.003,'#605352',Z,{theta:Math.PI,t0:Math.PI/2,scale:[1,1,.327]})
    cyl(0,y+.004,z,w,len,roof,Z,{theta:Math.PI,t0:Math.PI/2,scale:[1,1,.32]})
    for(const end of sides)cyl(0,y+.004,z+end*(len/2-.009),w+.001,.006,iron,Z,{theta:Math.PI,t0:Math.PI/2,scale:[1,1,.33]})
  }
  const doors=[]
  const panes=[]
  const pane=(s,x,y,z,w,h)=>{
    panes.push({centre:new Vector3(s*(x+.011)*scale,.066+(y-.066)*scale*1.1,z),
      side:s,width:w,height:h*scale*1.1})
    box(s*x,y,z,.009,h,w,oak,.004)
    box(s*(x+.004),y,z,.005,h-.009,w-.009,black,.002)
    box(s*(x+.006),y,z,.003,h-.014,w-.014,glass)
    box(s*(x+.0078),y+h*.19,z,.001,h*.25,w-.016,sky)
    for(const [dz,d] of [[-.105,.091],[.013,.032]])
      if(touch)k.sideDetail(s*(x+.0095),y,z+w*dz,w*d,h*.59,'#acbfba',0,.35)
      else k.box(.001,h*.59,w*d,[s*(x+.009),y,z+w*dz],'#acbfba',{rot:[.35,0,0],hull:false})
    box(s*(x+.006),y-h*.46,z,.006,.004,w-.002,'#dd9d55')
  }
  const parts=[]
  function part(kind,s,z,build){
    const first=k.vertexCount()
    build()
    parts.push({kind,s,z,first,end:k.vertexCount()})
  }
  box(0,.055,0,.151,.032,.363,black,.006)
  for(const s of sides){
    part('link',s,0,()=>box(0,.048,s*.199,.026,.015,wheelAspect===1 ? .047 : .064,iron))
    // Compensate only the wheel assemblies for the longer body.
    for(const z of index?[-.118,.118]:[-.109,0,.109])part('wheel',s,z,()=>k.axle(z,wheelAspect,()=>{
      const r=index?.034:.043, y=r-.005
      cyl(s*.071,y,z,r,.022,black,X,{seg:touch?8:16})
      cyl(s*.083,y,z,r*.87,.005,index?iron:red,X)
      cyl(s*.086,y,z,r*.65,.004,index?black:'#702428',X)
      if(!index)for(let j=0;j<4;j++)k.box(.004,.006,.057,[s*.089,y,z],red,{rot:[j*Math.PI/4,0,0],hull:false})
      cyl(s*.091,y,z,.012,.007,index?iron:red,X)
      cyl(s*.096,y,z,.006,.005,brass,X)
      if(!index)cyl(s*.1,y-.012,z,.009,.01,silver,X)
    }))
    if(index){
      // Spring packs, axle boxes and a suspended battery box.
      for(const z of [-.118,.118]){
        box(s*.087,.057,z,.014,.009,.079,iron)
        box(s*.089,.049,z,.014,.008,.051,black)
        box(s*.096,.037,z,.012,.022,.021,iron)
      }
      box(s*.057,.034,0,.043,.036,.081,iron)
    }
    if(!index)part('rod',s,0,()=>box(s*.098,.026,0,.006,.009,.22,silver,.003))
  }
  const gear=k.build().body
  k=kit({ink:.002})
  if(!index){
    // Saddle tank, smokebox, copper bands and the front lamp.
    box(0,.076,0,.186,.018,.377,pine,.006)
    cyl(0,.147,.048,.071,.218,green,Z)
    for(const z of [-.039,.069,.137])cyl(0,.147,z,.073,.008,brass,Z)
    cyl(0,.147,.156,.073,.032,black,Z)
    cyl(0,.147,.174,.063,.009,iron,Z)
    cyl(0,.147,.18,.054,.006,black,Z)
    cyl(0,.147,.185,.012,.009,iron,Z)
    box(0,.147,.191,.056,.005,.004,silver)
    if(!touch)for(let j=0;j<10;j++){
      const a=j*Math.PI/5
      cyl(.058*Math.cos(a),.147+.058*Math.sin(a),.18,.0024,.004,silver,Z,{seg:6})
    }
    box(0,.065,.176,.2,.035,.032,red,.006)
    for(const s of sides){
      cyl(s*.068,.064,.196,.015,.012,black,Z)
      cyl(s*.068,.064,.203,.014,.004,iron,Z)
      box(s*.067,.116,.025,.046,.074,.172,green,.014)
      box(s*.09,.116,.025,.004,.059,.149,brass,.002)
      box(s*.092,.116,.025,.004,.054,.144,pine,.002)
      for(const end of sides){
        cyl(s*.096,.116,.025+end*.064,.004,.004,glint,X,{seg:8})
        cyl(s*.068,.064,.205,.01,.004,'#86634c',Z)
      }
      cyl(s*.068,.18,.027,.0016,.151,glint,Z,{seg:6})
      cyl(s*.067,.177,.027,.004,.151,brass,Z)
      for(const z of [-.045,.098])cyl(s*.067,.16,z,.004,.036,brass)
    }
    cyl(0,.222,.107,.035,.013,brass)
    cyl(0,.248,.107,.025,.05,black,undefined,{r2:.033})
    cyl(0,.279,.107,.034,.016,iron,undefined,{r2:.043})
    cyl(0,.289,.107,.043,.006,black)
    cyl(0,.232,0,.024,.031,brass)
    k.sphere(.024,[0,.247,0],brass,{scale:[1,.56,1],hull:false})
    cyl(0,.244,.153,.032,.042,brass,Z)
    cyl(0,.244,.17,.034,.01,'#ca8134',Z)
    cyl(0,.244,.176,.032,.007,glint,Z)
    cyl(0,.244,.18,.027,.005,brass,Z)
    k.sphere(.024,[0,.244,.182],cream,{scale:[1,1,.49],seg:touch?8:14,hull:false,glow:true})
    k.sphere(.007,[.007,.252,.193],'#fffbe1',{scale:[1,1,.47],seg:8,hull:false,glow:true})
    cyl(0,.227,.107,.036,.004,glint)
    cyl(0,.284,.107,.041,.004,'#76533a')
    cyl(0,.223,0,.027,.007,'#d78b38')
    cyl(0,.209,-.031,.008,.051,brass)
    cyl(0,.235,-.031,.011,.005,glint)
    box(0,.165,-.121,.17,.174,.125,green,.016)
    box(0,.241,-.121,.174,.009,.13,oak)
    for(const s of sides){
      pane(s,.086,.201,-.12,.084,.067)
      box(s*.087,.201,-.12,.019,.055,.005,oak)
      cyl(s*.091,.117,-.169,.005,.102,brass)
      box(s*.087,.12,-.113,.006,.05,.067,pine,.003)
      box(s*.091,.145,-.114,.005,.005,.074,brass)
      box(s*.09,.05,-.157,.027,.01,.05,oak)
      box(s*.051,.216,-.058,.042,.049,.008,oak)
      box(s*.051,.216,-.053,.033,.041,.004,glass)
    }
    // Copper delivery pipes, brass works plates and a whistle.
    for(const s of sides){
      cyl(s*.095,.163,.022,.003,.181,'#bd743d',Z)
      cyl(s*.095,.138,.111,.003,.054,'#bd743d')
      for(const z of [-.046,.033,.089])cyl(s*.095,.163,z,.0045,.006,glint,Z)
      cyl(s*.096,.116,.025,.019,.005,brass,X,{seg:12})
      cyl(s*.099,.116,.025,.014,.003,wine,X,{seg:12})
      box(s*.102,.116,.025,.003,.016,.004,glint)
      box(s*.102,.108,.025,.003,.003,.012,glint)
      box(s*.088,.091,-.113,.007,.004,.076,brass)
      box(s*.088,.233,-.12,.012,.005,.092,brass)
      box(s*.091,.079,.025,.01,.005,.184,'#e2a845')
    }
    cyl(.047,.237,-.039,.006,.046,brass)
    cyl(.047,.258,-.039,.009,.005,glint)
    cyl(0,.292,.107,.038,.002,'#1e191a')
    cyl(0,.2905,.107,.044,.002,brass)
    cap(.252,-.119,.159,.103)
  }else{
    // Saloon, panoramic lounge, parcels van and observation coach.
    const paint=[null,wine,'#b86129','#346456','#8a3037'][index]
    const trim=[null,'#772628','#894421','#204939','#641e30'][index]
    const door=index===4?-.137:.137
    box(0,.104,0,.175,.087,.363,paint,.014)
    box(0,.18,0,.175,.094,.363,cream,.014)
    box(0,.134,0,.179,.006,.365,brass,.003)
    box(0,.137,0,.18,.002,.361,glint)
    for(const s of sides){
      for(const end of sides)box(s*.083,.103,end*.172,.009,.05,.009,trim)
      box(s*.09,.082,index===4?.032:-.032,.003,.003,.259,'#dc8448')
    }
    box(0,.072,0,.178,.005,.36,oak)
    cap(.226,0,.388,.101)
    if(index===2){
      box(0,.26,0,.085,.033,.259,oak)
      box(0,.279,0,.097,.009,.273,roof)
      for(const s of sides)for(const z of [-.097,-.032,.032,.097])
        box(s*.043,.266,z,.003,.013,.054,glass)
    }else for(const z of index===3?[0]:[-.09,.09]){
      box(0,.266,z,.043,.015,.035,iron,.006)
      box(0,.274,z,.048,.006,.039,roof,.003)
    }
    for(const s of sides){
      box(s*.089,.213,0,.006,.005,.34,oak)
      box(s*.09,.077,0,.006,.006,.349,trim)
      if(index===3){
        // Double sliding goods doors on an exposed runner.
        for(const end of sides){
          pane(s,.088,.18,end*.121,.071,.061)
          box(s*.09,.143,end*.038,.011,.137,.074,oak)
          box(s*.096,.112,end*.038,.004,.064,.064,'#bc7943')
          for(const dz of [-.016,0,.016])box(s*.099,.112,end*.038+dz,.002,.061,.002,oak)
          pane(s,.096,.177,end*.038,.059,.051)
          box(s*.102,.135,end*.009,.005,.021,.004,brass)
          box(s*.09,.108,end*.123,.005,.025,.049,cream)
          for(const sign of sides)k.box(.002,.003,.025,[s*.094,.112,end*.123+sign*.01],oak,{rot:[sign*-.43,0,0],hull:false})
        }
        box(s*.097,.213,0,.007,.008,.308,iron)
        box(s*.097,.073,0,.009,.005,.187,brass)
        continue
      }
      const centre=index===4?.037:-.037
      for(const dz of [-.086,0,.086]){
        box(s*.089,.107,centre+dz,.004,.041,.078,trim)
        box(s*.092,.107,centre+dz,.003,.035,.072,paint)
      }
      // Hand rail and door threshold.
      const hand=door-Math.sign(door)*.036
      box(s*.102,.117,hand,.004,.069,.004,brass)
      for(const y of [.086,.148])box(s*.096,y,hand,.013,.004,.004,brass)
      // A dark recess sits behind the sliding lounge door.
      if(index===2){
        box(s*.089,.146,door,.002,.141,.063,'#342b26')
        box(s*.094,.072,door,.012,.004,.066,brass)
      }
      const first=k.vertexCount()
      box(s*.09,.146,door,.008,.147,.068,oak,.004)
      box(s*.094,.146,door,.004,.139,.06,cream)
      box(s*.097,.105,door,.003,.055,.06,paint)
      pane(s,.097,.181,door,.049,.059)
      box(s*.101,.139,door+.022,.007,.005,.014,brass)
      if(index===2)doors.push({side:s,first,end:k.vertexCount(),pane:panes.at(-1)})
      box(s*.092,.054,door,.03,.011,.069,oak,.004)
      box(s*.106,.055,door,.003,.005,.068,brass)
      if(index===2){
        for(const z of [-.099,.034]){
          pane(s,.088,.18,z,.119,.07)
          box(s*.098,.194,z,.003,.003,.107,oak)
          for(const end of sides)box(s*.098,.179,z+end*.048,.003,.051,.008,'#cb873a')
        }
      }else if(index===1){
        for(const z of [-.12,-.033,.054]){
          pane(s,.088,.18,z,.078,.07)
          box(s*.098,.179,z,.003,.061,.003,oak)
        }
      }else{
        for(const z of [-.044,.057])pane(s,.088,.18,z,.09,.07)
        cyl(s*.09,.18,.135,.027,.01,brass,X)
        cyl(s*.096,.18,.135,.021,.004,glass,X)
        box(s*.099,.187,.135,.003,.007,.021,sky)
      }
      if(index===4){
        box(s*.041,.176,-.182,.063,.063,.008,oak,.004)
        box(s*.041,.176,-.187,.052,.052,.004,glass)
        cyl(s*.062,.104,-.184,.013,.01,brass,Z)
        cyl(s*.062,.104,-.19,.009,.006,'#ff5131',Z)
      }
    }
  }
  const {body,hull,glow}=k.build()
  for(const g of [body,glow])if(g){
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)
      p.setX(i,p.getX(i)*scale)
      p.setY(i,.066+(y-.066)*scale*1.1)
    }
    g.computeBoundingBox();g.computeBoundingSphere()
  }
  const one=combine({body,hull},{inkColor:'#4a3a35',extra:[gear]})
  const base=one.attributes.position.count-gear.attributes.position.count
  for(const p of parts){p.first+=base;p.end+=base}
  one.userData.parts=parts
  one.userData.panes=panes
  one.userData.doors=doors
  body.dispose();gear.dispose();hull?.dispose()
  return {one,glow}
}

export function dressHeritage(cars,mats,opts){
  const hidden=[],added=[]
  const lens=new MeshBasicMaterial({color:0xffedb3,toneMapped:false})
  cars.forEach((car,i)=>{
    const {one,glow}=heritageCar(i,opts.touch,opts.upperScale,opts.wheelAspect)
    for(const child of car.children)if(child.visible){child.visible=false;hidden.push(child)}
    for(const geo of [one,glow])if(geo){
      const m=new Mesh(geo,geo===one?mats.body:lens)
      m.userData.artC=true
      car.add(m);added.push(m)
    }
  })
  return {calls:added.length,tris:added.reduce((a,m)=>a+tris(m.geometry),0),restore(){
    for(const m of added){m.removeFromParent();m.geometry.dispose()}
    lens.dispose()
    for(const c of hidden)c.visible=true
  }}
}

export function slideDoors(car,side,open){
  if(!car)return
  for(const m of car.children){
    const doors=m.geometry?.userData.doors
    if(!doors)continue
    const attr=m.geometry.attributes.position
    for(const door of doors){
      const amount=door.side===side?open:0
      if((door.amount??0)===amount)continue
      const delta=amount-(door.amount??0)
      door.amount=amount
      // Slide over the neighbouring pane and return to the flush jamb.
      const dx=.011*door.side*delta,dz=-.068*delta
      for(let j=door.first;j<door.end;j++){
        attr.setX(j,attr.getX(j)+dx)
        attr.setZ(j,attr.getZ(j)+dz)
      }
      door.pane.centre.x+=dx
      door.pane.centre.z+=dz
      attr.addUpdateRange(door.first*3,(door.end-door.first)*3)
      attr.needsUpdate=true
    }
  }
}
