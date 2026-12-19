import {BufferGeometry,Float32BufferAttribute,Color} from 'three'
import {bloomColours} from './meadowBloom.js'

// Low-poly folded leaves and cupped petals. Each family shares one mesh.
export function meadowPlant(family){
  const positions=[], colours=[]
  function face(a,b,c,tone,shade=1){
    positions.push(...a,...b,...c)
    const {r,g,b:blue}=new Color(tone).multiplyScalar(shade)
    for(let i=0;i<3;i++)colours.push(r,g,blue)
  }
  const point=(a,r,h)=>[r*Math.cos(a),h,r*Math.sin(a)]
  const flower=family>=0
  for(let i=0;i<(flower?2:6);i++){
    const a=i*2.4,r=flower?0:.16+.09*i,h=flower?.29+i*.18:0
    const reach=flower?.16:r+.23, top=flower?h+.18:.66+.4*Math.abs(Math.sin(i*2))
    const width=.045/Math.max(.16,r)
    const left=point(a-width,r,h),right=point(a+width,r,h)
    const tip=point(a+.08,reach,top)
    const mid=point(a,(r+reach)*.5-.075,(h+top)*.49)
    const green=flower?'#80ab50':['#abc867','#bdd474','#d2d981'][i%3]
    if(flower){
      face(left,point(a-.38,.09,h+.13),tip,green)
      face(right,tip,point(a+.38,.09,h+.13),green,.81)
    }else{
      const l=point(a-width*.57,r+.058,top*.66),u=point(a+width*.57,r+.058,top*.66)
      face(left,right,mid,green,.7)
      face(left,mid,l,green,.86)
      face(mid,right,u,green,.94)
      face(mid,u,l,green)
      face(l,u,tip,green,1.03)
    }
  }
  if(flower){
    const tint=bloomColours[family],count=[10,12,5,8,5,5][family]
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3,b=a+2*Math.PI/3
      face(point(a,.012,0),point(b,.012,0),point(a,.008,.88),'#59883d')
      face(point(b,.012,0),point(b,.008,.88),point(a,.008,.88),'#77a549')
    }
    const centre=family===1||family===4?'#854528':'#ffb731'
    for(let row=0;row<(family===5?4:1);row++){
      const h=family===5?.66+.084*row:.86
      const radius=family===5?.094-row*.009:family===2?.116:.156
      const rim=(a,r,y)=>[Math.cos(a)*r,h+y+Math.sin(a)*r*.66,Math.sin(a)*r]
      for(let j=0;j<count;j++){
        const a=j*Math.PI*2/count+row,b=Math.PI/count
        const l=rim(a-b,.039,.009),r=rim(a+b,.039,.009)
        const u=rim(a-b*.69,radius*.86,.037),v=rim(a+b*.69,radius*.86,.037)
        const t=rim(a,radius,.047+.013*Math.sin(3*a))
        face(l,r,u,tint,.8)
        face(r,v,u,tint)
        face(u,v,t,tint,.95)
        face(l,[0,h+.039,0],r,family===5?tint:centre)
      }
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('color',new Float32BufferAttribute(colours,3))
  g.computeVertexNormals()
  return g
}

// A small tilted flower cup for the orbit view. Same colour, height and sway.
export function meadowCrown(family){
  const g=new BufferGeometry(), pos=[], col=[], c=new Color(bloomColours[family])
  const point=a=>[.15*Math.cos(a),.89+.1*Math.sin(a),.15*Math.sin(a)]
  for(let i=0;i<5;i++){
    pos.push(0,.79,0,...point(i*2*Math.PI/5),...point((i+1)*2*Math.PI/5))
    for(let j=0;j<3;j++)col.push(c.r,c.g,c.b)
  }
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('color',new Float32BufferAttribute(col,3))
  g.computeVertexNormals()
  return g
}
