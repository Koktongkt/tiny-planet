import { defineProp, mkOutline } from '../kit.js'

import { MARKET_SEAT_TOP } from '../../world/marketSeat.js'

const wood = { seg: 1, r: .0035, hi: .075 }
const peg = { seg: 8, rot: [Math.PI/2, 0, 0], out: false }
const pal = { honey: '#ce965f', light: '#d9a773', walnut: '#815639', rail: '#a1724d', cap: '#e0b478', peg: '#896846' }

defineProp('market-bench', {
  name: 'Market bench', size: [.54,.258,.18], tags: ['outdoor','seat'], pal,
  opts: { outlineMaterial: mkOutline(.00135, '#674936') }
}, (k,{mill=false}={}) => {
  for (const x of [-.21,.21]) {
    for (const z of [-.074,.047]) k.box([.033,.094,.032], [x,.048,z], 'walnut', wood)
    k.box([.044,.028,.16], [x,.084,-.014], 'rail', wood)
    k.box([.031,.166,.030], [x,.164,-.085], 'walnut', { ...wood, rot:[-.12,0,0] })
    k.box([.044,.019,.042], [x,.247,-.095], 'cap', wood)
  }
  k.box([.425,.024,.025], [0,.041,-.069], 'rail', wood)
  for (const [i,z] of [-.071,-.030,.011,.052].entries())
    k.box([.53,mill?.023:.018,.037], [0,MARKET_SEAT_TOP-(mill?.0115:.009),z], i%2 ? 'light' : 'honey', wood)
  for (const [y,z,width] of [[.175,-.087,.53],[.222,-.093,.54]]) {
    k.box([width,.037,.021], [0,y,z], y > .2 ? 'honey' : 'rail', wood)
    for (const x of [-.21,.21]) k.pill([.0042,.003], [x,y,-.085+.015-(y-.164)*.12+.001], 'peg', peg)
  }
  if(mill){
    k.box([.0028,.026,.002],[0,.222,-.0815],'walnut',wood)
    for(const side of [-1,1])for(let j=0;j<3;j++)
      k.ball([.0038,.008,.0018],[side*.006,.216+j*.008,-.081],'walnut',{rot:[0,0,-side*.87],out:false,lo:[6,4]})
    return
  }
  // A small two-leaf inlay, flush against the top slat.
  for (const sign of [-1,1]) k.ball([.0042,.009,.0011], [sign*.006,.222,-.0819], 'walnut',
    { rot:[0,0,-sign*.83], out:false, lo:[8,6] })
})
