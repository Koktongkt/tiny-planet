export function shapeHarbourTerrain(lat,lon,h){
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
// The rest of the sea coast stands as high as the lighthouse's: a short steep shoulder up to a level lawn, easing into
// the land behind. The shoreline moves by at most a few hundredths of a unit. Gone where the harbour's own shoulders above
// take over. KT, 25 December 2026.
export function liftCoast(lat,lon,h){
  const rise=(t)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
  const keep=lon>.7&&lon<2.6 ? (lon<1.6?rise((.897-lon)/.107):rise((lon-2.44)/.114)) : 1
  if(keep<=0)return h
  const shelf=-.6+.63*rise((lat+.8325)/.05)
  return h+keep*rise((-.7-lat)/.076)*Math.max(0,shelf-h)
}
