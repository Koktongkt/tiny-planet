import {R,onBridgeDeck,distToCurve,pathDir,SEA_LAT} from '../world.js'
import {inSquare} from '../world/square.js'
import {pierLevel} from '../world/walkDeck.js'
import {deckLevel} from '../world/harbourPlan.js'
import {stationLevel} from '../world/stationFloor.js'
import {railOff,onTrestle} from '../world/railway.js'
import {sandAt} from '../world/sandyCoast.js'

// Match the planks and market paving before testing the underlying trail.
export function outdoorGround(n){
  if(onBridgeDeck(n)||pierLevel(n)!=null||deckLevel(n)!=null)return 'bridge'
  if(stationLevel(n)!=null)return 'wood'
  if(inSquare(n))return 'stone'
  if(Math.abs(railOff(n))*R<.23)return onTrestle(Math.atan2(n.x,n.z))?'bridge':'gravel'
  if(n.y<Math.sin(SEA_LAT+.024)||sandAt(n)>.5||distToCurve(n,pathDir,720)<.19/R)return 'sand'
  return 'grass'
}
