import { blendEdge } from './planting.js'

// Trace the edges of the hollows in millYard coordinates. Each row gives
// two tips, half-width at the middle, bow to the left and the flower family.
// Keep long stretches of grass between the ends, particularly under the sails.
const daisy=0, cornflower=1, buttercup=2, cosmos=3, poppy=4, salvia=5
const sweeps = [
  // Wildflower Valley. Follow the low southern rim in two broken arcs.
  [-3.26,-4.27, -.33,-5.27, .47,-.45, poppy],
  [-3.44,-4.09, -2.1,-4.71, .2,-.13, buttercup],
  [-2.69,-3.56, -.53,-4.55, .41,-.27, daisy],
  [-2.52,-3.17, .98,-2.68, .42,.035, salvia],
  [-1.36,-3.74, .83,-3.22, .28,-.08, cornflower],
  [.05,-4.71, 2.61,-3.83, .48,-.45, buttercup],
  [.56,-4.1, 1.79,-3.45, .24,-.09, daisy],
  [1.3,-5.25, 3.49,-4.2, .34,-.24, cosmos],

  // The mown hollow trail divides the tall flowers from the low knoll.
  // Two drifts frame the Forgotten Field but leave the stone ring in grass.
  [.48,-3.06, 1.54,-2.07, .29,-.42, salvia],
  [1.26,-3.93, 2.24,-2.48, .31,-.25, cornflower],
  [2.24,-3.3, 3,-3.58, .21,-.11, daisy],
  [3.77,-3.74, 5.58,-2.65, .39,-.06, cosmos],
  [4.68,-2.79, 5.43,-1.44, .3,.1, daisy],
  [2.11,-.87, 2.93,-.5, .26,-.03, cornflower],

  // Across the western hollows to the pasture. The middle stays open
  // for the meadow finds and their picking spots.
  [-4.59,-2.97, -2.21,-2.3, .48,.22, salvia],
  [-5.84,-2.07, -3.98,-1.96, .27,.31, cornflower],
  [-3.55,-1.77, -1.22,-1.54, .33,.31, daisy],
  [-3.82,-.98, -2.57,.36, .29,-.17, buttercup],
  [-.63,-1.69, .93,-.7, .26,-.04, cosmos],

  // Sunset Ridge. A narrow patch below the cart, then a break beside
  // the resting hollow before pale daisies appear beneath the bell.
  [-6.19,2.28, -4.45,1.36, .38,-.29, cornflower],
  [-4.49,2.85, -3.71,1.49, .33,-.31, daisy],
  [-3.24,2.33, -2.48,1.93, .23,.02, buttercup],
  [-2.91,3.16, -.76,2.57, .34,.29, cosmos],
  [-6.2,2.92, -5.45,4.27, .27,-.15, buttercup],
  [-4.84,3.66, -2.9,3.16, .39,.38, daisy],
  [-4.63,4.88, -1.2,3.68, .44,.21, buttercup],

  // Along the lookout descent. Leave the mill apron and its windward
  // slope to the grass. The last colour follows the road to Kite Hill.
  [-.7,4.29, .96,5.33, .34,-.39, salvia],
  [.22,3.38, 1.61,4.91, .34,-.23, daisy],
  [1.15,5.91, 2.93,4.31, .3,.23, cornflower],
  [2.46,4.15, 3.09,3.64, .26,-.07, buttercup],
  [3.97,4.58, 4.59,4.02, .24,.13, daisy],
  [5.33,2.28, 6.26,2.19, .24,-.17, cosmos],
  [4.24,.52, 5.96,-.1, .36,.08, poppy],
  [5.47,.58, 6.11,.18, .18,.04, buttercup],
].map(([ax,ay,bx,by,width,bow,id])=>{
  const length = Math.hypot(bx-ax,by-ay)
  return {x:(ax+bx)/2, y:(ay+by)/2, c:(bx-ax)/length, s:(by-ay)/length, half:length/2, width, bow, id}
})

// Invert the curved bed for the existing grass samples. This keeps every
// blade, its shade and the full set of mowing clearances in the same place.
export function meadowBloom(x,y,roll){
  const a=x+.054*Math.sin(9*y+2*x), b=y+.077*Math.sin(5*x-3*y)
  for(const bed of sweeps){
    const dx=a-bed.x, dy=b-bed.y
    const t=(dx*bed.c+dy*bed.s)/bed.half
    if(Math.abs(t)>=1)continue
    const full=1-t*t, across=(dy*bed.c-dx*bed.s-bed.bow*full)/bed.width
    const edge=full-across*across
    if(edge>0 && roll<.92*blendEdge(0,.67,edge))return bed.id
  }
  return -1
}

// Taller in the valley and lower on the exposed ridge. Keep variation
// between neighbouring stems without another random draw.
export function meadowFlowerScale(x,y){
  const hollow=1-blendEdge(-3.85,-2.21,y), ridge=blendEdge(2.72,4.79,y)
  return 1+.09*hollow-.08*ridge+(.05+.07*hollow)*Math.sin(23*x+18*y)
}

// Daisy, cornflower, buttercup, cosmos, poppy, salvia.
export const bloomColours=['#fff9dc','#719beb','#ffca36','#f695b5','#f36d52','#ac87df']
// Evaluate the grass shader's moving band at the mill. The sail speed peaks
// as the visible crest reaches the mill, even after a pause or a slow frame.
export function meadowGust(along, across, time) {
  const phase = along * .94 - time * 1.18 + Math.sin(across * .55 + time * .13) * 1.1
  return (.5 + .5 * Math.sin(phase)) ** 5
}

// The wheel has inertia. A calm evening slows it gradually, even at lower frame rates.
export function sailSpeed(speed, gust, evening, dt) {
  const target = (.47 + .29 * gust) * (1 - .36 * evening)
  return speed + (target - speed) * -Math.expm1(-dt / .46)
}

// Cloth catches once as the line goes taut. A sustained pull or a gust
// hovering near its crest must relax before it can sound again.
export function kiteTension(kite, time, pull, band) {
  if (!kite.on || kite.L < .7) { kite.taut = undefined; return false }
  const load = Math.max(pull,band,kite.loop >= 0 ? 1 : 0)
  if (load < .35 && kite.taut !== undefined) kite.taut = false
  if (kite.taut || (kite.taut === false && load < .83)) return false
  kite.taut = true
  if (time < kite.nextCloth) return false
  kite.nextCloth = time + 3
  return true
}
