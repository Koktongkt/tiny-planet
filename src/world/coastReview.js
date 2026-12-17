// Phases 1–4 review only. Omit coast to keep the released world.
export const option = new URLSearchParams(globalThis.location?.search).get('coast')
export const reach = ({D:.14,A:.065,B:.107,C:.150})[option] || 0
export function reshape(lat,lon,h){
 if(option==="D"){
   // A long shoulder blends the keeper's lawn into the original coast.
   if(lon<1.218){
     const u=Math.max(0,Math.min(1,(lon-.79)/.428))
     const ease=t=>t*t*(3-2*t)
     const rise=t=>ease(Math.max(0,Math.min(1,t)))
     const lip=-.804-.133*ease(u)
     const shelf=-.6+(.59+.045*rise(u*2))*rise((lat-lip+.025)/.05)
     return h+rise(u*4)*rise((-.735-lat)/.041)*Math.max(0,shelf-h)
   }
   // Mirror the long soft shoulder behind the cottage, easing into the outer coast.
   if(lon>=2.098){
     const rise=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
     const u=(lon-2.098)/.456
     const lip=-.957+.157*rise(u)
     const shelf=-.6+.605*rise((lat-lip+.025)/.05)
     return h+rise((1-u)*4)*rise((-.735-lat)/.041)*Math.max(0,shelf-h)
   }
   const west=lon<1.6, t=Math.abs((lon-(west?1.218:2.098))/(west?.19:.245))
   if(t>=1)return h
   const lip=-.787-(west?.15:.17)*Math.pow(1-t**(west?3:5),.64)
   const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
   return h+smooth((-.735-lat)/.041)*smooth((1-t)*7)*Math.max(0,-.6+(.6+(west?.035:.005))*smooth((lat-lip+.025)/.05)-h)
 }
 const west=lon<1.6, u=(lon-(west?1.265:1.963))/(west?.154:.174)
 if(Math.abs(u)>=1)return h
 const lip=-.789-reach*(west?.92:1.08)*Math.pow(1-u*u,1.35)
 const w=Math.min(1,Math.max(0,(lat-lip+.022)/.044))
 const plateau=west?.044:-.012
 const blend=Math.min(1,Math.max(0,(-.735-lat)/.045))*Math.min(1,(1-Math.abs(u))*5)
 return h+blend*Math.max(0,(-.60+(plateau+.60)*w*w*(3-2*w))-h)
}
