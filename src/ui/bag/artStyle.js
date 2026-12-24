import finds from './finds.webp'
import goods from './goods.webp'
import {slot} from './artIndex.js'

export function artwork(id){
  const cell=slot(id)
  if(!cell)return null
  return {backgroundImage:'url('+(cell.sheet==='finds'?finds:goods)+')',backgroundSize:cell.size,backgroundPosition:cell.position,backgroundRepeat:'no-repeat'}
}
