// Both the polar sea and bay cap evaluate the same planet-space wave field.
import {beacon,boats,east,west} from './harbourPlan.js'
export const sweepRate=.37
export const coastUniforms=()=>({
 uRain:{value:0},uTower:{value:beacon.n},uForward:{value:beacon.fwd},
 uEast:{value:east.n},uWest:{value:west.n},uAxis:{value:east.fwd},
 uBoatA:{value:boats[0].n},uBoatB:{value:boats[1].n}
})
export const seaVars=`
 varying vec3 vLocal,vEye;
 uniform float uRain;
 uniform vec3 uTower,uForward,uEast,uWest,uAxis,uBoatA,uBoatB;
 vec2 quay(vec3 n,vec3 axis,vec3 p){
   return vec2(dot(p,cross(n,axis)),dot(p,axis));
 }
 float wake(vec3 b,vec3 p,float clock){
   vec2 v=quay(b,uAxis,p-b*10.4);
   float r=length(v*vec2(1.35,.73));
   return (1.-smoothstep(.27,.51,r))*smoothstep(.19,.25,r)*pow(.5+.5*cos(r*64.-clock*2.8),5.);
 }`
export const seaColour=`
 vec3 normal=normalize(vLocal);
 vec3 loc=normal*10.4;
 vec2 p=quay(uTower,uForward,loc);
 float blend=1.-smoothstep(5.4,7.3,length(loc-uTower*10.4));
 float swell=p.y*.68-p.x*.73+.045*sin(p.x*6.+uTime*.5);
 vec2 wave=vec2(sin(swell*32.+uTime*1.5+sin(p.y*9.)),cos(p.y*17.+p.x*28.+uTime*.86+sin(p.x*13.)));
 float ripple=.55*wave.x+.45*wave.y;
 float shore=max(.0,vS+.016*ripple);
 vec3 sand=mix(vec3(.57,.78,.61),vec3(.22,.78,.73),smoothstep(.0,.19,shore));
 vec3 bay=mix(sand,vec3(.041,.51,.66),smoothstep(.10,.64,shore));
 bay=mix(bay,vec3(.026,.263,.54),smoothstep(.47,1.05,shore+.06*sin(p.x*3.+p.y)));
 float glint=smoothstep(.80,.985,ripple)*smoothstep(.1,.86,sin(p.y*7.+p.x*12.+uTime*.6));
 float surf=(1.-smoothstep(.008,.044,abs(shore-.094-.034*sin(p.x*6.+uTime*1.2))))*(.55+.32*wave.x);
 float wakes=wake(uBoatA,loc,uTime)+wake(uBoatB,loc,uTime+.85);
 vec3 eye=normalize(vEye);
 vec3 mirrored=loc-.39*eye/max(.38,dot(eye,normal));
 vec2 jetty=quay(uEast,uAxis,mirrored)+.03*wave;
 float shadow=(1.-smoothstep(.5,.68,-jetty.x))*(1.-smoothstep(1.2,1.34,abs(jetty.y)))*step(jetty.x,1.43);
 shadow+=1.-smoothstep(.54,.82,length(mirrored-10.4*uWest));
 float house=1.-smoothstep(.34,.57,length(quay(uTower,uForward,loc-.94*eye/max(.32,dot(eye,normal)))+.07*wave));
 bay=mix(bay,vec3(.15,.21,.20),.43*shadow);
 bay=mix(bay,mix(vec3(.95,.73,.47),vec3(.69,.18,.09),smoothstep(-.3,.3,wave.y)),.27*house);
 bay+=.009*ripple;
 bay=mix(bay,vec3(.9,1.,.98),clamp(surf*.42+wakes*.32+glint*(.46-.38*uRain),.0,.84));
 bay=mix(bay,vec3(.49,.53,.54),uRain*.29);
 c=mix(mix(c,vec3(1.),ring*.8),bay,blend);`
export const seaLight=`
 float a=uTime*${sweepRate};
 float along=dot(p,vec2(sin(a),cos(a)));
 float off=dot(p,vec2(cos(a),-sin(a)))+.062*ripple;
 float shaft=1.-smoothstep(.02,.10+.112*max(along,0.),abs(off));
 c+=vec3(1.,.67,.26)*shaft*smoothstep(.5,1.45,along)*(1.-smoothstep(3.4,6.7,along))*
   clamp(uN+.67*uD,0.,1.)*(.16+.073*ripple+.22*glint)*blend;`
