// The planet's one hay bale (KT, 27 December 2026: the meadow's rolled bale, at its own size, everywhere). World units, not room units.
// Guide: docs/orchard.md#the-hay
import {BoxGeometry,Matrix4,PlaneGeometry,TorusGeometry} from 'three'
import {defineProp} from '../kit.js'

const cube=new BoxGeometry()
const strand=new PlaneGeometry()
function coil(k,side,x,y,z,width,length,angle,colour){
  k.add(strand,[x,y,side*z],colour,{scale:[length,width,1],rot:[0,side>0?0:Math.PI,angle],order:'ZYX',out:false})
}
const binding=new TorusGeometry(.167,.0055,5,20)
export const HAY_TONES=['#ffda79','#daa047','#ffea9d','#e9b14c']
/** One rolled bale round its own middle, lying along z: a cut spiral on each end, two continuous bindings and irregular wisps
 * of straw sticking out beyond the twine. seed turns the straw, so neighbours differ. */
export function rolledBale(k,seed=0){
  k.pill([.166,.299],[0,0,0],seed===1?'#df9f3e':'#efb44f',{rot:[Math.PI/2,0,0],seg:20,bevel:.12})
  for(const side of [-1,1]){
    k.add(binding,[0,0,.085*side],'#95592e',{out:false})
    for(let i=0;i<46;i++){
      const a=seed+i*.32, r=.013+.00281*i+.002*Math.sin(3*a)
      coil(k,side,r*Math.cos(a),r*Math.sin(a),.151,.006,r*.33+.002,a+1.51,i%6===0?'#e6a144':'#cc903b')
    }
    for(let i=0;i<65;i++){
      const a=seed+i*2.4,r=.128*Math.sqrt((i+1)/65)
      coil(k,side,r*Math.cos(a),r*Math.sin(a),.153,.0035+.001*(i%3),.018+.004*(i%4),a+1.48+.46*Math.cos(i),HAY_TONES[i%4])
    }
    for(let i=0;i<17;i++){
      const a=i*.37+seed,r=.126+.012*Math.sin(i*5)
      coil(k,side,r*Math.cos(a),r*Math.sin(a),.152,.007,.028,a+1.12,HAY_TONES[i%4])
    }
  }
  for(let i=0;i<39;i++){
    const a=i*2.4+seed
    const frame=new Matrix4().makeRotationZ(a).setPosition(.165*Math.cos(a),.165*Math.sin(a),.067*Math.sin(i*13))
    k.within(frame,()=>k.add(cube,[0,0,0],HAY_TONES[i%4],{scale:[.005,.007+(i%3)*.002,.073+.025*(i%5)],rot:[.089*Math.sin(i),0,0],out:false}))
  }
}
// lying on the ground along x with a few loose straws round it, for a scene that places props. Always at scale 1
defineProp('hayBale',{name:'Hay bale',size:[.31,.34,.34],tags:['outdoor'],opts:{shadow:false,seed:0}},(k,o)=>{
  k.within(new Matrix4().makeRotationY(Math.PI/2).setPosition(0,.153,0),()=>rolledBale(k,o.seed))
  for(let i=0;i<8;i++)k.add(cube,[(i%2?1:-1)*(.136+.028*Math.sin(i)),.013,.17*Math.sin(i*4+o.seed)],HAY_TONES[i%4],{scale:[.007,.006,.047+.008*(i%4)],rot:[0,.5*Math.sin(i*3),0],out:false})
})
