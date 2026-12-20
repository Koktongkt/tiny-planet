import {MathUtils as M} from 'three'
import {cycle,envelope} from './lakeEvents.js'

const smooth=M.smoothstep
// Arrival time, transit duration, then offsets from the perch. Hold each
// destination until the next short dash. No per-frame vector allocations.
const route=[
 [0,0,-.105,.132,-.02],[1.5,.24,.066,.145,.037],
 [2.64,.18,-.043,.117,.062],[3.7,.22,.086,.158,-.036],
 [4.89,.23,-.112,.136,-.065],[5.8,.21,.036,.16,.018],
 [6.97,.19,-.082,.127,.041],[7.86,.24,.097,.143,-.04],
 [8.85,.22,-.092,.13,-.054],[9.54,.2,.082,.151,.014],
 [10.23,.18,-.042,.125,-.013],[10.94,.29,0,0,0],
 [14.36,.21,.022,.137,-.019],[14.98,.19,.147,.159,.023],
 [15.68,.23,-.046,.132,.04],[16.45,.2,.093,.144,-.047],
 [17.64,.22,-.093,.134,-.016],[18.45,.18,.041,.148,.063],
 [19.39,.19,-.087,.126,.023],[20.6,.23,.107,.153,-.039],
 [21.7,.21,-.058,.139,-.047],[23,.2,.052,.144,.029]
]
// The front and rear pairs pivot around their own wing roots. Both wings
// of a pair are mirrored locally, so the thorax stays steady in a hover.
export function flightPose(o,t,day,index,watching,visit=null){
 const p=visit??(watching?.5+.31*Math.sin(t*.4+index):cycle(t,day,index?117:92,23,index?49:7))
 const a=p*23
 let i=1
 while(i<route.length-1&&a>route[i][0])i++
 const from=route[i-1],to=route[i]
 const u=smooth(a,to[0]-to[1],to[0])
 const thrust=4*u*(1-u)
 const air=1-smooth(a,10.65,10.94)+smooth(a,14.15,14.36)
 const flap=1-smooth(a,10.89,11.08)+smooth(a,13.97,14.14)
 const beat=t*2*Math.PI*(12.6+index*.55)+index*1.91
 const breath=Math.sin(t*3.8+index)
 // The blue visitor sets its feet among the stamens. Lift the abdomen
 // on the final approach so its tip clears the outer whorl.
 const perch=index?0:.034
 const flower=index?1-air:0
 const dx=to[2]-from[2]
 o.x=perch+M.lerp(from[2],to[2],u)
 o.y=.036+.054*flower+(.0011+.002*air)*breath+M.lerp(from[3],to[3],u)
 o.z=M.lerp(from[4],to[4],u)
 o.yaw=(index?.18:-.02)*(1-air)+air*(.19*Math.sin(a*1.76)+dx*4*thrust)
 o.roll=-dx*1.65*thrust+.04*air*Math.cos(a*1.76)
 o.pitch=-.035+.035*breath+air*.105+(from[3]-to[3])*thrust*1.4
 o.front=.12+.034*breath+flap*(.06+.55*Math.sin(beat))
 o.rear=.085+.03*breath+flap*(.07+.46*Math.sin(beat-1.13))
 o.sweep=.19*(1-flap)
 o.head=.35*Math.sin(2.51*t+index)*(1-air)+.11*breath
 o.tilt=.18*Math.sin(3*t)*(1-air)
 o.tail=-.06+.09*breath-.17*air+.31*flower
 o.contact=index?0:1-smooth(air,0,.29)
 o.scale=envelope(p)
 return o
}
