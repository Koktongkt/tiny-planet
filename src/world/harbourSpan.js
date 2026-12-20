import {CatmullRomCurve3,Vector3} from 'three'
// Shared between the road centreline and the rendered harbour. No terrain dependencies.
export function buildHarbourSpan(R,dir){
const south=(lat,lon)=>dir(lat-.1,lon).projectOnPlane(dir(lat,lon)).normalize()
// Dock coordinates in world units. x is east, z south. Both long sides follow the banks.
function dock(lat,lon,minX,maxX,len,level,extension=0){
 const n=dir(lat,lon), fwd=south(lat,lon),side=n.clone().cross(fwd)
 const at=(z,x=0)=>n.clone().multiplyScalar(R).addScaledVector(fwd,z).addScaledVector(side,x).normalize()
 const start=-len/2,finish=len/2+extension
 return {root:at(start),tip:at(finish),start,finish,n,fwd,side,len:finish-start,minX,maxX,at,level}
}
const east=dock(-.803,1.883,-.52,1.41,2.42,.062,.60),west=dock(-.72,1.361,-.384,.384,1.41,.046)
// Keep the two landings fixed. A slight inland bow clears the moored skiff.
const start=west.at(-.60),end=east.at(-1.1)
const middle=start.clone().lerp(end,.5).normalize()
const bend=new Vector3(0,1,0).projectOnPlane(middle).setLength(.20/R)
const curve=new CatmullRomCurve3([start,middle.add(bend).normalize(),end])
// Flats at the platform edges, then a gradual rise over the open span.
const firstBoard=4,lastBoard=37
const crossing=curve.getSpacedPoints(42).map((p,i)=>{
 const n=p.normalize(),fwd=curve.getTangentAt(i/42).projectOnPlane(n).normalize(),side=n.clone().cross(fwd)
 const t=Math.max(0,Math.min(1,(i-firstBoard)/(lastBoard-firstBoard)))
 return {n,fwd,side,level:west.level+(east.level-west.level)*t+.064*Math.sin(Math.PI*t)**2}
})
return {west,east,crossing,firstBoard,lastBoard}
}
