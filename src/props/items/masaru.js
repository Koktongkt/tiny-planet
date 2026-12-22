import {Group,Mesh,SphereGeometry,MeshBasicMaterial} from 'three'
import {compose} from '../kit.js'

// Only the station selected for this action is visible. Static boards and labels
// share one baked mesh per moving part.
export function makeStation(){
  const station=new Group(),parts={}
  function add(id,actions,build,x=0,y=0,z=0,parent=station){
    const obj=build?compose(build):new Group()
    parts[id]=obj
    obj.position.set(x,y,z)
    obj.userData.actions=actions.split(' ')
    parent.add(obj)
    return obj
  }
  function jar(k,x,y,z,c,r=.025){
    k.pill([r,.052],[x,y,z],c)
    k.pill([r*.91,.011],[x,y+.028,z],'woodLight')
    k.box([.026,.019,.004],[x,y,z+r],'paper',{out:false})
    k.ball([.005,.005,.002],[x,y,z+r+.003],'rose',{out:false})
  }

  add('stock','inventory',k=>{
    for(let i=0;i<3;i++)jar(k,.149-.046*i,.225,.126,['#c05b38','#ca933f','#538979'][i],.021)
  })
  add('shelf','straighten restock',k=>{
    k.box([.215,.026,.084],[0,.212,.121],'woodDark')
    k.box([.22,.008,.087],[0,.221,.121],'woodLight')
  })
  add('crates','restock',k=>{
    for(const d of [-1,1]){
      const x=.157*d
      k.box([.086,.008,.083],[x,.203,.121],'wood')
      for(const edge of [-1,1]){
        k.box([.009,.031,.082],[x+edge*.039,.217,.121],'woodDark')
        k.box([.086,.022,.009],[x,.213,.121+edge*.038],'woodLight')
      }
    }
  })
  for(const s of ['L','R'])add('jar'+s,'restock straighten',k=>jar(k,0,0,0,s==='L'?'#538979':'#cd694f'))
  add('sign','opening closing',k=>{
    k.box([.104,.085,.014],[0,0,0],'woodDark')
    for(const d of [-1,1]){
      k.box([.093,.072,.005],[0,0,.009*d],d>0?'#4b8274':'#465173',{out:false})
      k.ball([.021,.021,.004],[0,0,.013*d],'quilt',{out:false})
      if(d<0)k.ball([.019,.019,.004],[-.009,.007,-.016],'#465173',{out:false})
      else for(let i=0;i<8;i++)k.ball([.003,.003,.002],[.029*Math.cos(i*.785),.029*Math.sin(i*.785),.014],'quilt',{out:false})
    }
  },.082,.242,.105)
  add('tray','opening closing',k=>{
    k.box([.14,.012,.069],[0,.006,0],'woodDark')
    for(let i=-1;i<=1;i++)jar(k,i*.044,.038,0,['#689979','#ce6d44','#dca14b'][i+1],.02)
  })
  add('box','delivery',k=>{
    for(let i=-1;i<=1;i++)k.box([.153,.03,.11],[0,.031*i,0],i?'wood':'woodLight')
    for(const d of [-1,1])k.box([.013,.093,.013],[d*.067,0,.055],'woodDark')
    k.box([.052,.038,.004],[0,0,.056],'paper',{out:false})
    k.ball([.011,.011,.002],[0,0,.059],'rose',{out:false})
    for(const d of [-1,1])k.box([.01,.097,.112],[d*.044,0,0],'cream',{out:false})
  })
  add('broom','sweep',k=>{
    k.pill([.007,.396],[0,.219,0],'woodDark')
    for(let i=-4;i<=4;i++)k.box([.012,.077,.033],[.01*i,.04-.0084*i,0],i%2?'#dda446':'#f9cb70',{rot:[0,0,.08*i]})
    k.box([.09,.014,.038],[0,.067,0],'rose')
    k.pill([.011,.034],[0,.095,0],'woodLight')
  })
  const dust=add('dust','sweep')
  const dot=new Mesh(new SphereGeometry(1,6,4),new MeshBasicMaterial({color:0xffe5a8}))
  for(let i=0;i<9;i++)dust.add(dot.clone())
  const pack=add('pack','wrap',k=>k.box([.089,.036,.068],[0,.019,0],'#dab185'))
  for(const d of [-1,1])add(d<0?'flapL':'flapR','wrap',k=>k.box([.061,.003,.07],[.0305*d,0,0],d>0?'#f9d498':'#eeb780',{out:false}),d*.045,0,0,pack)
  add('string','wrap',k=>{
    k.box([.094,.005,.006],[0,.045,0],'#b54732',{out:false})
    k.box([.006,.047,.073],[0,.023,0],'#b54732',{out:false})
  },0,0,0,pack)
  add('knot','wrap',k=>{
    for(const d of [-1,1])k.box([.026,.008,.012],[d*.011,.052,0],'#bb4937',{rot:[0,0,d*.36],out:false})
    k.ball([.008,.007,.008],[0,.052,0],'rose')
  },0,0,0,pack)

  add('goods','serve',k=>jar(k,0,0,0,'#639181',.021))
  // Compositions own their merged geometries but borrow kit materials.
  // The dust sprites share their own single geometry and material.
  function dispose(){
    const owned=new Set()
    station.traverse(o=>{if(o.isMesh)owned.add(o.geometry)})
    for(const geometry of owned)geometry.dispose()
    dot.material.dispose()
  }
  return {station,parts,name:'',t:0,yaw:0,dispose}
}

// A visit borrows just one prop for both hands. Build each only on first use.
// Materials belong to the market kit, merged geometries belong to this host.
export function visitProps(){
  const group=new Group(),pool=new Map()
  const recipes={
    bread(k){
      k.ball([.054,.026,.032],[0,0,0],'#c67936')
      for(const x of [-.025,0,.025])k.ball([.006,.004,.018],[x,.023-Math.abs(x)*.16,0],'#fed696',{out:false})
    },
    tea(k){
      k.pill([.023,.041],[0,0,0],'#a0c8b7')
      k.pill([.024,.005],[0,.02,0],'paper')
      k.pill([.021,.003],[0,.022,0],'#898b41')
    },
    noodles(k){
      k.ball([.051,.033,.051],[0,0,0],'#ae4439')
      k.pill([.051,.009],[0,.012,0],'paper')
      k.pill([.045,.007],[0,.018,0],'#e6af61')
      for(const x of [-.012,.006,.018])k.ball([.009,.005,.008],[x,.023,x*.6],'#638143')
    },
    seeds(k){
      k.box([.06,.073,.013],[0,0,0],'paper')
      k.box([.06,.016,.015],[0,.03,0],'#d59752')
      for(const d of [-1,1])k.ball([.008,.015,.003],[d*.009,0,.008],'#749758',{rot:[0,0,-d*.6]})
    }
  }
  let current=null
  return {group,show(kind){
    if(current)current.visible=false
    if(!recipes[kind])return current=null
    if(!pool.has(kind)){
      const obj=compose(recipes[kind])
      group.add(obj);pool.set(kind,obj)
    }
    current=pool.get(kind);current.visible=true
    return current
  },dispose(){
    group.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
    pool.clear()
  }}
}
