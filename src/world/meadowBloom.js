// Local meadow coordinates. Centres and radii stay fixed across saves and quality levels.
const colonies = [
  // east, north, width, depth, family
  // Interleaved sweeps around the southern hollow. Leave the middle open.
  [-1.15,-3.95,1.32,.45,0],[-1.05,-3.32,1.55,.44,5],
  [.58,-3.62,1.26,.55,2],[1.44,-4.03,1.12,.44,3],
  [.31,-4.68,1.2,.47,0],[-.66,-4.61,.72,.38,1],
  [-.12,-2.83,1.4,.49,3],[1.73,-3.02,1.12,.47,1],
  [-5.65,3.63,.69,.36,0],[-4.94,4.55,.71,.34,2],
  [1.07,3.54,.42,.37,0], [1.79,4.21,.27,.46,1], [2.74,4.03,.32,.41,2],
  [4.08,3.94,.44,.32,0], [5.74,2.46,.55,.24,3],
  [-1.3,-1.85,1.12,.5,0], [1.85,-1.25,1.12,.68,1], [2.85,-.82,.62,.48,0],
  [.3,.48,.81,.44,2], [-1.1,1.15,1.4,.66,3], [3.6,.53,1.14,.47,4],
  [4.78,.17,.64,.43,2], [-3.75,-2.4,1.48,.67,5], [4.4,-3.25,.93,.67,3],
  [-4.95,1.43,.88,1.16,1], [-4,3.7,1.45,.75,0], [-2,4.51,1.08,.69,2],
  [.19,3.95,.81,.72,5], [-1.8,-5.38,1.3,.91,4], [2.5,-4.7,.95,.79,2],
  [5.68,-2.4,.61,.7,0], [1.15,-2.15,.49,.42,5], [-.38,-1.61,.54,.51,1],
]
export function meadowBloom(x,y,roll){
  const a=x+.17*Math.sin(4*y+2*x), b=y+.19*Math.sin(3*x-y)
  for(const [cx,cy,w,h,id] of colonies){
    const q=((a-cx)/w)**2+((b-cy)/h)**2
    if(q<1 && roll<(y< -2.55 && Math.abs(x)<2.65 ? .95*(1-q*q) : .79*(1-q))) return id
  }
  return -1
}
// Daisy, cornflower, buttercup, cosmos, poppy, salvia.
export const bloomColours=['#fff9dc','#719beb','#ffca36','#f695b5','#f36d52','#ac87df']
export const bloomShape = `
  vec2 p = vec2((vCard.x-.5)*.32,vCard.y-.84);
  float a = atan(p.y,p.x+.00001);
  float count = vFamily<.5 ? 10. : vFamily<1.5 ? 12. : vFamily<2.5 ? 5. : vFamily<3.5 ? 8. : 4.;
  float radius = vFamily<1.5 ? .113 : vFamily<2.5 ? .093 : .133;
  float head = length(p*vec2(1.,1.13))-radius*(.86+.14*cos(count*a+vCard.z*4.));
  if(vFamily>4.5){
    float row = clamp(floor((p.y+.21)/.061),0.,4.);
    head = length(vec2(abs(p.x)-.033+.005*row,p.y+.18-.061*row))-.05+.003*row;
  }
  float stem=max(abs(p.x)-.012,p.y);
  float edge=min(head,stem);
  if(edge>0.)discard;
  if(head>0.) diffuseColor.rgb=vec3(.18,.42,.09);
  else if(vFamily<4.5 && length(p)<.043) diffuseColor.rgb=(vFamily>3.5 || abs(vFamily-1.)<.1)?vec3(.16,.074,.06):vec3(1.,.51,.032);
  if(edge>-.008 && head<0.) diffuseColor.rgb*=.63;
`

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
