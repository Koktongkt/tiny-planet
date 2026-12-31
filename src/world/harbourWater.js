import {waterInk} from './waterPalette.js'
// Both the polar sea and bay cap evaluate the same planet-space wave field.
import {coastalWind} from './wind.js'
import {beaconLevel} from './beaconLight.js'
export {beaconLevel}
import { effectData } from '../memory/effects.js'
import {waveAxis,swell,wavePeriod} from './harbourSwell.js'
import {Vector4} from 'three'
import {beacon,boats,stalls,east,west,skerries,markers} from './harbourPlan.js'
export const liveBow=boats.map(b=>b.fwd.clone())
export const liveHull=boats.map(b=>b.n.clone())
export const sweepRate=.37
// One light curve for the lantern, beam, water and Mina's glance.
export function beaconPower(night,dusk){
 const twilight=night>0?.72+.28*night:.72*dusk
 const x=Math.max(0,Math.min(1,(twilight-.24)/.66))
 return x*x*(3-2*x)
}
export const waveUniforms=()=>({uSwell:{value:swell},uWaveAxis:{value:waveAxis}})
export const coastUniforms=()=>({
 uLantern:beaconLevel,uFish:{value:stalls[1].n},uSupply:{value:stalls[0].n},
 uLedges:{value:effectData('coast:ledges',()=>skerries.map(({n,s})=>new Vector4(n.x*10.4,n.y*10.4,n.z*10.4,1/s)))},
 ...waveUniforms(),uRain:{value:0},uCoast:{value:coastalWind},uTower:{value:beacon.n},uForward:{value:beacon.fwd},
 uEast:{value:east.n},uWest:{value:west.n},uAxis:{value:east.fwd},
 uFloatA:{value:markers[0].n},uFloatB:{value:markers[1].n},
 uBowA:{value:liveBow[0]},uBowB:{value:liveBow[1]},
 uBoatA:{value:liveHull[0]},uBoatB:{value:liveHull[1]}
})
export const waveField=`
 uniform vec4 uSwell;
 uniform vec3 uWaveAxis;
 float crestPhase(vec3 n){return uSwell.x*${2*Math.PI/wavePeriod}-dot(n,uWaveAxis);}
`
export const waterNoise=`
 float hashSea(vec2 v){
   vec3 a=fract(v.xyx*vec3(.1031,.1071,.0973));
   a+=dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
 }
 float noiseSea(vec2 v){
   vec2 i=floor(v),f=fract(v);
   f=f*f*(3.-2.*f);
   return mix(mix(hashSea(i),hashSea(i+vec2(1.,0.)),f.x),
              mix(hashSea(i+vec2(0.,1.)),hashSea(i+1.),f.x),f.y);
 }
`
export const seaVars=`
 ${waveField}
 varying vec3 vLocal,vEye;
 uniform float uRain,uCoast,uLantern;
 uniform vec3 uFish,uSupply;
 uniform vec4 uLedges[${skerries.length}];
 uniform vec3 uTower,uForward,uEast,uWest,uAxis,uBowA,uBowB,uBoatA,uBoatB,uFloatA,uFloatB;
 vec2 quay(vec3 n,vec3 axis,vec3 p){
   return vec2(dot(p,cross(n,axis)),dot(p,axis));
 }
 ${waterNoise}
 float buoyRing(vec3 anchor,vec3 pos,float chop){
   float radial=length(pos-10.4*anchor)+.011*chop;
   float cycle=fract(crestPhase(anchor)/6.2831853);
   float band=1.-smoothstep(.003,.019,abs(radial-.077-.18*cycle));
   return band*(1.-cycle)*(.67+.29*chop);
 }
 float wake(vec3 b,vec3 bow,vec3 p,float clock){
   vec2 v=quay(b,bow,p-b*10.4);
   // Noise can only increase the radius. The outer mask is exactly
   // zero at .51 and above, even before adding the noise.
   float radius=length(v*vec2(1.35,.73));
   if(radius>=.51)return 0.;
   float r=radius+.031*noiseSea(11.*v+clock*.43);
   return (.67+.33*cos(clock))*smoothstep(.24,.69,noiseSea(v*6.-uSwell.x*.39))*(1.-smoothstep(.27,.51,r))*smoothstep(.19,.25,r)*pow(.5+.5*cos(r*64.-clock*2.8),5.);
 }`
export const seaColour=`
 vec3 normal=normalize(vLocal);
 vec3 loc=normal*10.4;
 vec2 p=quay(uTower,uForward,loc);
 float blend=1.-smoothstep(5.4,7.3,length(loc-uTower*10.4));
 // Drift two bands of wind ripples over longer swells. Compute a disturbed
 // surface normal so sun flecks and sky reflections follow the viewer.
 vec2 currentUV=vec2(dot(p,vec2(.73,.68)),dot(p,vec2(-.68,.73)));
 float clock=uSwell.x*.46;
 float theta=crestPhase(normal);
 float intensity=uSwell.w/2.5;
 float lift=.5+.5*cos(theta);
 float heave=noiseSea(currentUV*vec2(1.4,2.4)+vec2(.16,-.56)*clock);
 vec2 uv=currentUV+vec2(.18,.12)*heave;
 float chop=noiseSea(uv*vec2(4.,12.)+vec2(-.61,-1.55)*clock);
 float small=noiseSea(uv*vec2(13.,24.)+vec2(.75,-2.2)*clock);
 float riffle=noiseSea(uv*vec2(20.,53.)+vec2(-.37,-3.7)*clock+chop*1.4);
 vec2 wave=vec2(chop-.5,small-.5);
 float ripple=(chop-.5)*.95+(small-.5)*.72+(riffle-.5)*.47;
 float shore=max(.0,vS+.022*ripple);
 vec3 eye=normalize(vEye);
 vec3 tx=normalize(cross(normal,uForward)),tz=cross(tx,normal);
 vec3 surface=normalize(normal-uSwell.y*sin(theta)*(uWaveAxis-normal*dot(normal,uWaveAxis))/10.4+(.031+.044*intensity)*(tx*wave.y+tz*(ripple+.44*(heave-.5))));
 float grazing=pow(1.-clamp(dot(surface,eye),.0,1.),3.);
 vec3 reflected=reflect(-eye,surface);
 vec3 sky=mix(${waterInk.sky},${waterInk.light},smoothstep(.38,.89,heave+.18*chop));
 vec3 deep=${waterInk.deep};
 vec3 mid=${waterInk.mid};
 vec3 sand=${waterInk.sand}+.09*(heave-.5);
 vec3 bay=mix(sand,${waterInk.shoal},smoothstep(.0,.27,shore));
 bay=mix(bay,mid,smoothstep(.14,.72,shore));
 bay=mix(bay,deep,smoothstep(.47,1.04,shore+.095*(heave-.5)));
 bay=mix(bay,sky,.048+.44*grazing+.05*ripple);
 float spec=dot(reflected,normalize(normal+.24*tx+.31*tz));
 float glint=pow(max(.0,spec),45.)*smoothstep(.47,.81,chop+.28*small);
 glint+=smoothstep(.68,.89,.62*riffle+.38*small)*(.35+.65*chop);
 // A broken advancing edge and a thinner retreating wash.
 float swellSet=lift;
 float runup=.016+.106*(1.-swellSet)*intensity+.024*(small-.5);
 float surf=(1.-smoothstep(.0,.045,abs(shore-runup)))*smoothstep(.21,.63,chop)*(.29+.7*swellSet);
 surf+=.35*(1.-smoothstep(.0,.12,shore))*small;
 // The submerged apron darkens the water, then a thin broken crest rolls off it.
 float shelf=9.;
 if(blend>.01){
   for(int i=0;i<${skerries.length};i++){
     vec3 delta=(loc-uLedges[i].xyz)*uLedges[i].w;
     shelf=min(shelf,dot(delta,delta));
   }
 }
 float rim=sqrt(shelf)+.116*ripple;
 bay*=.68+.32*smoothstep(.78,1.52,rim);
 surf+=(1.-smoothstep(.018,.145,abs(rim-.97-.19*swellSet)))*smoothstep(.23,.67,small)*(.16+.49*swellSet);
 float wakes=wake(uBoatA,uBowA,loc,crestPhase(uBoatA))+wake(uBoatB,uBowB,loc,crestPhase(uBoatB));
 wakes+=buoyRing(uFloatA,loc,ripple)+buoyRing(uFloatB,loc,ripple);
 // Short, broken hull reflections in tangent space, using the existing wave field.
 vec3 offsetEye=eye/max(.48,dot(eye,normal));
 vec2 trawl=quay(uBoatB,uBowB,loc-10.4*uBoatB-.18*offsetEye)+.074*wave;
 vec2 skiff=quay(uBoatA,uBowA,loc-10.4*uBoatA-.13*offsetEye)+.064*wave;
 float hullT=1.-smoothstep(.76,1.12,length(trawl/vec2(.25,.55)));
 float hullS=1.-smoothstep(.74,1.09,length(skiff/vec2(.205,.43)));
 bay=mix(bay,vec3(.015,.257,.224),hullT*(.31+.18*ripple));
 bay=mix(bay,vec3(.53,.096,.048),hullS*(.27+.14*ripple));
 vec3 mirrored=loc-.39*eye/max(.38,dot(eye,normal));
 vec2 jetty=quay(uEast,uAxis,mirrored)+.03*wave;
 float shadow=(1.-smoothstep(.5,.68,-jetty.x))*(1.-smoothstep(1.5,1.64,abs(jetty.y-.30)))*step(jetty.x,1.43);
 shadow+=1.-smoothstep(.54,.82,length(mirrored-10.4*uWest));
 float house=1.-smoothstep(.34,.57,length(quay(uTower,uForward,loc-.94*eye/max(.32,dot(eye,normal)))+.07*wave));
 bay=mix(bay,vec3(.15,.21,.20),.43*shadow);
 bay=mix(bay,mix(vec3(.95,.73,.47),vec3(.69,.18,.09),smoothstep(-.3,.3,wave.y)),.27*house);
 bay+=vec3(.035,.065,.075)*ripple;
 float caps=blend*smoothstep(.36,.9,uCoast)*smoothstep(.79,.98,lift)*smoothstep(.58,.81,chop+.12*riffle);
 bay=mix(bay,${waterInk.foam},clamp(caps*.48+surf*.69*intensity+wakes*.22*intensity+glint*(.48-.42*uRain),.0,.84));
 bay=mix(bay,vec3(.49,.53,.54),uRain*.29);
 c=mix(mix(c,bay,.68),bay,blend);`
export const seaLight=`
 // Fractured ribbons narrow towards the horizon. Break the reflection
 // with the same crests that move the boats, even across the bay seam.
 float clearWater=blend*(1.-.83*uRain);
 float gold=uD*(1.-uN);
 float sparkle=smoothstep(.32,.83,.47*riffle+.32*small+.21*chop);
 float trailWidth=abs(dot(eye,tx)+.23*dot(eye,tz)+.24*ripple);
 float ribbon=(1.-smoothstep(.025,.32,trailWidth))*(.06+.64*sparkle)*clearWater;
 c+=vec3(1.,.49,.13)*gold*(ribbon+.18*clearWater*(hullT+hullS+surf+glint));
 c+=vec3(.52,.74,1.)*uN*ribbon*.53;
 if(uLantern>.001 && blend>.001){
   vec3 counter=loc-.62*offsetEye;
   vec2 shopA=quay(uFish,uAxis,counter)+.09*wave;
   vec2 shopB=quay(uSupply,uAxis,counter)+.09*wave;
   float shop=1.-smoothstep(.16,.72,min(length(shopA*vec2(.49,1.)),length(shopB*vec2(.49,1.))));
   c+=vec3(1.,.51,.17)*shop*uLantern*(.041+.25*sparkle);
   // A quiet blue bloom for a few seconds every few minutes on clear nights.
   float tideBeat=mod(uTime,173.);
   float bloom=smoothstep(48.,52.,tideBeat)*(1.-smoothstep(56.,61.,tideBeat));
   c+=vec3(.04,.66,1.)*bloom*smoothstep(.86,1.,uN)*clearWater*smoothstep(.57,.83,small)*(surf+.55*wakes);
 }
 if(uLantern!=0.){
   vec2 cabin=quay(uBoatB,uBowB,loc-10.4*uBoatB-.46*offsetEye)+.08*wave;
   float amber=1.-smoothstep(.04,.31,length(cabin*vec2(1.,1.42)));
   c+=vec3(1.,.51,.14)*amber*(.082+.051*ripple+.16*sparkle)*uLantern;
   float a=uTime*${sweepRate};
   float along=dot(p,vec2(sin(a),cos(a)));
   float off=dot(p,vec2(cos(a),-sin(a)))+.062*ripple;
   float shaft=1.-smoothstep(.02,.10+.112*max(along,0.),abs(off));
   c+=vec3(1.,.67,.26)*shaft*smoothstep(.5,1.45,along)*(1.-smoothstep(3.4,6.7,along))*
     uLantern*(.12+.06*ripple+.16*glint+.19*sparkle)*blend;
 }`
