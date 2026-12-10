// The farm yard round the paddy hut (hutPoint: x along the hut, z toward the trail): the hut stands on a ridge, so the
// work places use the gentle ground on the paddy side of it and in front of it.
//   nursery bed (nawashiro)  behind the paddy-side corner, where the seedlings are raised and pulled
//   drying rack (hazakake)   along the paddy side, sheaves hung to dry after the cut
//   thresher (senba-koki)    on a straw mat at the front corner, with the straw bales (tawara) stacked beside it
//   handcart                 parked in front, nose to the trail, for Sachi's run to the village square
import {Vector3} from 'three'
import {hutPoint, hutNormal, hutForward, hutSide} from './farmHut.js'

export {hutPoint}
const spot=(x,z,lx,lz)=>({n:hutPoint(x,z),at:hutPoint(lx,lz)})
export const YARD={
  nursery:{x:-.66,z:-.50,w:.30,d:.16},
  rack:{x:-.88,z:-.08,len:.56},
  thresher:{x:-.80,z:.34},
  stack:{x:-.50,z:.52},
  cart:{x:-.30,z:.82},
}
// where the farmers stand (n) and what they face (at)
export const yardSpots={
  nursery:[spot(-.74,-.36,-.74,-.52),spot(-.56,-.36,-.56,-.52)],
  rack:[spot(-.72,-.24,-.88,-.24),spot(-.72,.08,-.88,.08)],
  thresher:spot(-.64,.34,-.82,.34),
  stack:spot(-.50,.38,-.50,.56),
  cartPark:spot(-.30,.39,-.30,.95), // she stops behind the handle; the cart's axle stands .43 in front of her
}
// The cart's ground frame when parked: the handle end toward her park spot, the nose toward the trail.
export const CART_PARK={n:hutPoint(YARD.cart.x,YARD.cart.z),fwd:hutForward.clone()}
export const CART_REACH=.43 // from her feet to the cart's axle, along her heading
export {hutNormal,hutForward,hutSide,Vector3}
