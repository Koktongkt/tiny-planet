import { defineProp } from '../props/kit.js'
import './apothecary.js'
import { Prop } from '../props/Prop.jsx'

function planter(k,x,z,c) {
  k.pill([.057,.092],[x,.079,z],'#bb6141')
  k.pill([.066,.022],[x,.12,z],'#ec9863')
  k.clump([x,.13,z],8,.101)
  for(let i=-1;i<=1;i++) k.ball([.018,.039,.015],[x+i*.034,.215-i*i*.021,z+.009],c,{lo:true,rot:[0,0,-i*.32]})
}
defineProp('acornPorch',{},k=>{
  planter(k,-.235,.327,'quilt')
  for(const [x,y,z] of [[.204,.086,.37],[.273,.069,.333]]){
    k.ball([.04,.048,.04],[x,y,z],'wood')
    k.dome(.044,[x,y+.02,z],'trim')
    k.stick([.008,.035],[x,y+.066,z],'woodDark',{rot:[0,0,.4]})
    k.leaf([x,y+.065,z],.05,.5,.42)
  }
  for(let i=0;i<5;i++)k.cone([.037,.071],[(i-2)*.098,.456+.01*(i-2)**2,.345],['rose','quilt','sky'][i%3],{rot:[Math.PI,0,0]})
  k.stick([.006,.488],[0,.497,.345],'woodDark',{rot:[0,0,Math.PI/2]})
})

export default function ForestHomes({i}) { return <Prop id={i===10?"woodlandApothecary":"acornPorch"} /> }
