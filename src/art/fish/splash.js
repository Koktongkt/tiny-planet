// Water thrown up by a hooked fish (?fishing=hands). A sheet of water rises and falls back where the tail hits, drops
// fly off on real arcs and ring the surface where they land, and broken foam is left behind as it swims.
// Three instanced batches in one frame laid on the water: x and z along the surface, y up. All in world units.
import * as T from 'three'

const SHEETS=14,FOAM=64,DROPS=120,G=2.6
const NOISE=`float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`
function sheetGeometry(){
  const across=30,up=4,pos=[],index=[]
  for(let j=0;j<=up;j++)for(let i=0;i<=across;i++)pos.push(i/across*Math.PI*2,j/up,0)
  for(let j=0;j<up;j++)for(let i=0;i<across;i++){const a=j*(across+1)+i,b=a+across+1;index.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index)
  return g
}
// `landed`: a drop big enough to ring the surface has come down.
export function makeSplash(landed){
  const root=new T.Group(),night={value:0},owned=[]
  const own=x=>{owned.push(x);return x}
  // aLife: age 0..1, size, seed. aWay: which way the water is thrown, and how one-sided it is.
  function batch(geo,count,vertex,fragment){
    const mat=own(new T.ShaderMaterial({uniforms:{night},transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`attribute vec3 aLife,aWay;varying vec2 vP;varying vec3 vL;void main(){vL=aLife;vec3 p;${vertex}
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`,
      fragmentShader:`uniform float night;varying vec2 vP;varying vec3 vL;${NOISE}void main(){vec3 c;float a;${fragment}
        if(a<.03)discard;gl_FragColor=vec4(c*(1.-.42*night),a);
        #include <colorspace_fragment>
      }`}))
    const mesh=new T.InstancedMesh(own(geo),mat,count),life=new T.InstancedBufferAttribute(new Float32Array(count*3),3),way=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
    life.setUsage(T.DynamicDrawUsage);geo.setAttribute('aLife',life);geo.setAttribute('aWay',way)
    mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=3;mesh.count=count
    root.add(mesh)
    return {mesh,life,way,next:0,items:Array.from({length:count},()=>({t:9,span:1,size:0}))}
  }
  const sheets=batch(sheetGeometry(),SHEETS,`
    float ang=position.x,y=position.y,u=aLife.x,s=aLife.y;
    vec2 ring=vec2(cos(ang),sin(ang));
    float side=mix(1.,smoothstep(-.35,.9,dot(ring,aWay.xy)),aWay.z);
    // Fingers of water, uneven round the rim.
    float finger=.42+.36*abs(sin(ang*3.5+aLife.z))+.3*abs(sin(ang*8.+aLife.z*2.7));
    float rise=s*1.25*finger*side*4.*u*(1.-u);
    float r=s*(.2+.62*sqrt(u))*(1.+.12*sin(ang*4.+aLife.z))+y*y*rise*.62;
    p=vec3(ring.x*r+aWay.x*aWay.z*s*u*.5,y*rise-.004,ring.y*r+aWay.y*aWay.z*s*u*.5);vP=vec2(ang,y);`,`
    float u=vL.x,holes=n1(vec2(vP.x*3.2+vL.z,vP.y*3.-u*3.4));
    float rim=smoothstep(.45,.75,vP.y+.35*holes);
    c=mix(vec3(.45,.76,.77),vec3(.95,1.,.98),rim);
    a=step(u*.95,holes+.42*(1.-vP.y)+.12)*mix(.42,.95,rim)*(1.-smoothstep(.72,1.,u));`)
  const plane=new T.PlaneGeometry(2,2);plane.rotateX(-Math.PI/2)
  const foam=batch(plane,FOAM,`p=position*aLife.y*(.3+.9*sqrt(aLife.x));vP=uv*2.-1.;`,`
    float u=vL.x,d=length(vP),w=atan(vP.y,vP.x);
    float broken=n1(vec2(cos(w),sin(w))*2.6+vL.z+u*.8),fine=n1(vP*5.+vL.z);
    float line=1.-smoothstep(.06,.1,abs(d-.84+.1*(broken-.5)));
    float froth=step(d,.66)*step(.36+u*.75,fine*.72+.28*broken);
    a=max(line*step(u*.75,broken+.18),froth)*(1.-u)*.92;
    c=mix(vec3(.72,.93,.91),vec3(.97,1.,.99),step(.5,fine+line*.4));`)
  const dropMat=own(new T.MeshBasicMaterial({color:'#f1fffb',transparent:true,opacity:.95,depthWrite:false}))
  const drops=new T.InstancedMesh(own(new T.IcosahedronGeometry(1,1)),dropMat,DROPS)
  drops.frustumCulled=false;drops.raycast=()=>{};drops.renderOrder=4;root.add(drops)
  const pool=Array.from({length:DROPS},()=>({on:false,p:new T.Vector3(),v:new T.Vector3(),r:0}))
  const o=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3(),none=new T.Matrix4().makeScale(0,0,0)
  let nextDrop=0
  const api={root,level:0,burst,spray,trail:(x,z,size)=>put(foam,x,z,size,.85),swirl:(x,z,size)=>put(foam,x,z,size,1.25),drip,step,dispose}
  function put(b,x,z,size,span,wx=0,wz=0,one=0){
    const i=b.next;b.next=(i+1)%b.items.length
    const it=b.items[i];it.t=0;it.span=span;it.size=size
    b.life.setXYZ(i,0,size,Math.random()*20);b.way.setXYZ(i,wx,wz,one);b.way.needsUpdate=true
    o.position.set(x,api.level+(b===foam?.004+i*.00006:0),z);o.quaternion.identity();o.scale.setScalar(1);o.updateMatrix()
    b.mesh.setMatrixAt(i,o.matrix);b.mesh.instanceMatrix.needsUpdate=true
  }
  function drop(x,y,z,vx,vy,vz,r){
    const d=pool[nextDrop];nextDrop=(nextDrop+1)%DROPS
    d.on=true;d.floor=api.level;d.p.set(x,y,z);d.v.set(vx,vy,vz);d.r=r
  }
  // One slap of the tail or a jump: size is the width of the hole it makes; wx,wz is the way the water is thrown.
  function burst(x,z,size,wx=0,wz=0,one=0){
    put(sheets,x,z,size,.34+size*1.7,wx,wz,one);put(foam,x,z,size*1.5,.9+size*2)
    spray(x,z,size,4+size*70,wx,wz,one)
  }
  // Drops alone, thrown up from one spot.
  function spray(x,z,size,count,wx=0,wz=0,one=0){
      const n=Math.round(count),lift=Math.sqrt(2*G*size*1.7)
      for(let i=0;i<n;i++){
        const a=Math.random()*Math.PI*2,out=(.25+.75*Math.random())*size*2.6,k=.55+.6*Math.random()
        drop(x+Math.cos(a)*size*.3,api.level+.004,z+Math.sin(a)*size*.3,Math.cos(a)*out*(1-one*.6)+wx*one*size*4*k,lift*k,Math.sin(a)*out*(1-one*.6)+wz*one*size*4*k,.0035+.0065*Math.random()*Math.min(1,size*9))
      }
  }
  function drip(x,y,z,fling=.05){drop(x,y,z,(Math.random()-.5)*fling*4,Math.random()*fling*3,(Math.random()-.5)*fling*4,.003+.004*Math.random())}
  function step(dt){
      night.value=globalThis.__T?.night||0;dropMat.color.set('#f1fffb').multiplyScalar(1-.42*night.value)
      for(const b of [sheets,foam]){
        b.items.forEach((it,i)=>{it.t+=dt;b.life.setX(i,Math.min(1,it.t/it.span))})
        b.life.needsUpdate=true;b.mesh.visible=b.items.some(it=>it.t<it.span)
      }
      let any=false
      pool.forEach((d,i)=>{
        if(!d.on){drops.setMatrixAt(i,none);return}
        d.v.y-=G*dt;d.p.addScaledVector(d.v,dt);any=true
        if(d.p.y<d.floor&&d.v.y<0){d.on=false;if(d.r>.0055){put(foam,d.p.x,d.p.z,d.r*4.5,.5);landed?.()}drops.setMatrixAt(i,none);return}
        // Long while fast, round at the top of the arc.
        const speed=d.v.length();o.position.copy(d.p);o.quaternion.setFromUnitVectors(up,dir.copy(d.v).divideScalar(speed||1))
        o.scale.set(d.r,d.r*(1+Math.min(1.5,speed*1.5)),d.r);o.updateMatrix();drops.setMatrixAt(i,o.matrix)
      })
      drops.visible=any;drops.instanceMatrix.needsUpdate=true
  }
  function dispose(){root.removeFromParent();for(const m of [sheets.mesh,foam.mesh,drops])m.dispose();for(const x of owned)x.dispose()}
  return api
}
