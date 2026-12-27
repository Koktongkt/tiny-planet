import catches from './catches.webp'
import finds from './finds.webp'
import goods from './goods.webp'
import signs from './signs.webp'
import {slot} from './artIndex.js'
const sheets={finds,catches,goods,signs}

export function artwork(id){
  const cell=slot(id)
  if(!cell)return null
  return {backgroundImage:'url('+sheets[cell.sheet]+')',backgroundSize:cell.size,backgroundPosition:cell.position,backgroundRepeat:'no-repeat'}
}
/** the same picture as a cell to draw on a canvas */
export function picture(id){
  const cell=slot(id)
  if(!cell)return null
  const [columns,rows]=cell.size.split(' ').map(v=>parseFloat(v)/100),[x,y]=cell.position.split(' ').map((v,i)=>Math.round(parseFloat(v)/100*((i?rows:columns)-1)))
  return {src:sheets[cell.sheet],columns,rows,x,y}
}
