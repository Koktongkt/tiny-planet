import {ShaderMaterial,DoubleSide,Vector3,Quaternion} from 'three'

const stack=32,jets=12
export const effectCapacity=stack+jets+40

// One pool of soft billboards and window spill. Matrix bottom row stores
// opacity (negative for a pane), noise seed, age and daylight contrast.
export function vapourMaterial(){
  return new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,
    uniforms:{night:{value:0}},
    vertexShader:`
      varying vec2 st;
      varying vec3 fx;
      varying float contrast;
      void main(){
        st=uv*2.-1.;
        contrast=instanceMatrix[3].w-1.;
        fx=vec3(instanceMatrix[0].w,instanceMatrix[1].w,instanceMatrix[2].w);
        vec4 v=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        if(fx.x<0.){
          mat3 local=mat3(modelViewMatrix)*mat3(instanceMatrix);
          vec3 n=normalize(cross(local[0],local[1]));
          fx.x*=smoothstep(0.,.55,dot(n,normalize(-v.xyz)));
          v.xyz+=local*position;
        }else v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 fx;
      varying float contrast;
      uniform float night;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
      void main(){
        if(fx.x==0.)discard;
        if(fx.x<0.){
          vec2 edge=max(abs(st)-vec2(.36,.27),0.);
          gl_FragColor=vec4(1.,.48,.10,-fx.x*exp(-10.*dot(edge,edge)));
        }else{
          vec2 p=st*2.1+vec2(fx.y,-fx.z*1.4);
          float n=noise(p)*.58+noise(p*2.23+fx.z)*.29+noise(p*4.7)*.13;
          float r=length(st)+(n-.5)*.55;
          float density=(1.-smoothstep(.08,.94,r))*(.55+.68*n);
          vec3 tint=mix(vec3(.94,.95,.96),vec3(.21,.26,.37),night);
          // A cool underside keeps the illuminated core visible against pale skies.
          float shade=smoothstep(.13,.82,r-.28*st.y+.23*(n-.5));
          tint=mix(tint,mix(vec3(1.),vec3(.42,.51,.59),shade),contrast);
          gl_FragColor=vec4(tint,fx.x*density);
        }
        #include <colorspace_fragment>
      }`
  })
}

const up=new Vector3(0,1,0)
function emitter(){
  return {origin:new Vector3(),orientation:new Quaternion(),cycle:NaN,d:0,v:0,a:0}
}
const clamp=x=>Math.min(1,Math.max(0,x))
function put(mesh,i,o,opacity,seed,age,contrast=0){
  o.updateMatrix()
  const m=o.matrix.elements
  m[3]=opacity;m[7]=seed;m[11]=age;m[15]=1+contrast
  mesh.setMatrixAt(i,o.matrix)
}

// Reconstruct each emission at its source along the track. Steam is then
// carried by its initial velocity, buoyancy and wind, independently of the cab.
export function steam(mesh,o,cars,t,speed,acceleration,light,history,rain=0){
  const engine=cars[0]
  // Cache the birth pose until a slot is recycled. Seeking in either direction
  // re-evaluates only the emissions whose birth cycle changed.
  const pool=mesh.userData.emissions??=Array.from({length:stack+jets},emitter)
  mesh.material.uniforms.night.value=light
  // Fade the increased plume density out before nightfall.
  const daylight=clamp(1-light/.65)
  const boost=daylight*daylight*(3-2*daylight)
  let count=0
  for(let i=0;i<stack+jets;i++){
    const exhaust=i<stack,side=i%2?1:-1
    const life=exhaust?1.68:.39
    const offset=exhaust?i/stack:Math.floor((i-stack)/2)/(jets/2)
    const cycle=Math.floor(t/life-offset), birth=(cycle+offset)*life
    const age=Math.max(0,t-birth),u=age/life
    const seed=i*7.91+cycle%97*2.73
    const slot=pool[i],{origin,orientation}=slot
    if(history){
      if(slot.cycle!==cycle || slot.history!==history){
        const travel=history.tour.travel
        const l=travel(birth-.09),r=travel(birth+.09)
        slot.d=travel(birth)
        slot.v=(r-l)/.18
        slot.a=(r+l-2*slot.d)/.0081
        history.pose(birth,origin,orientation)
        slot.cycle=cycle
        slot.history=history
      }
    }else{
      slot.history=null
      slot.d=0
      slot.v=speed
      slot.a=acceleration
      origin.copy(engine.position)
      orientation.copy(engine.quaternion)
    }
    const {d,v,a}=slot
    const effort=clamp(.09+.36*v+.63*Math.max(0,a))
    const release=clamp(Math.abs(a)*1.32)*clamp(1-.8*v)
    if(!exhaust && release<.025)continue
    const pulse=.78+.22*Math.cos(2*d/(.043*engine.scale.y))
    const sway=clamp(rain)*u*.24+.046*Math.sin(birth*3+age*2)+.023*Math.sin(seed)
    const fade=clamp(u*24)*Math.pow(1-u,1.5)
    let opacity
    if(exhaust){
      const width=(1+clamp(rain)*u*.22)*(.104+.43*u+.17*u*u)*(.92+.2*Math.sin(seed)+.23*effort)
      o.scale.set(width*(1+.38*boost),width*1.26*(1+.26*boost),1)
      const rise=(1-.26*clamp(rain))*(.53+.47*effort*pulse)*(1-Math.exp(-age*1.4))+.13*age
      o.position.set(u*(.115+sway*2),.365*engine.scale.y+rise,.107*engine.scale.z+.16*v*(1-Math.exp(-age*5))-.11*age+u*sway)
      opacity=(.24+.33*effort)*pulse*fade*(1+boost*(.65+.62*u))
    }else{
      o.scale.set(.092+.19*u,.06+.135*u,1)
      o.position.set(side*(.135+.19*u),.05+.095*u*u,.196-.26*u)
      opacity=.37*release*fade
    }
    o.position.applyQuaternion(orientation).add(origin)
    o.quaternion.identity()
    put(mesh,count++,o,opacity,seed,u,exhaust?boost:0)
  }
  if(light>.001)for(const car of cars){
    for(const child of car.children){
      const panes=child.geometry?.userData.panes
      if(!panes)continue
      for(const pane of panes){
        o.position.copy(pane.centre).applyQuaternion(child.quaternion).add(child.position)
          .multiply(car.scale).applyQuaternion(car.quaternion).add(car.position)
        o.quaternion.setFromAxisAngle(up,pane.side*Math.PI/2).premultiply(child.quaternion).premultiply(car.quaternion)
        o.scale.set(pane.width*car.scale.z*2,pane.height*car.scale.y*2.45,1)
        put(mesh,count++,o,-.125*light,0,0)
      }
    }
  }
  mesh.count=count
  mesh.instanceMatrix.needsUpdate=true
  o.quaternion.identity()
}
