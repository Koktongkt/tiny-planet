import {R,onBridgeDeck,distToCurve,pathDir,SEA_LAT} from '../world.js'
import {inSquare} from '../world/square.js'
import {pierLevel} from '../world/walkDeck.js'
import {deckLevel} from '../world/harbourPlan.js'
import {stationLevel} from '../world/stationFloor.js'
import {railOff,onTrestle} from '../world/railway.js'
import {sandAt,sandy} from '../world/sandyCoast.js'
import {nearTrail,summit} from '../world/keeperTrail.js'
import {nearWalk} from '../world/forestLayout.js'
import {nearNorthWalk} from '../world/northWood.js'
import {nearHutTrail} from '../world/millLayout.js'
import {OLD_WORLD} from '../world/flag.js'

// Resolve the built surface first, including boards laid over a beach or rail bed.
// Use the survey centreline and court rather than baking Keeper's collision grid.
export function outdoorGround(n){
  if(onBridgeDeck(n)||pierLevel(n)!=null||deckLevel(n)!=null)return 'bridge'
  if(stationLevel(n)!=null)return 'wood'
  if(inSquare(n)||(!OLD_WORLD&&(nearTrail(n,0)||summit.dot(n)>Math.cos(1.26/R))))return 'stone'
  if(Math.abs(railOff(n))*R<.23)return onTrestle(Math.atan2(n.x,n.z))?'bridge':'gravel'
  if(sandAt(n)>.5)return 'sand'
  if(n.y<Math.sin(SEA_LAT+.024)&&sandy(Math.atan2(n.x,n.z))<.5)return 'stone'
  if(distToCurve(n,pathDir,720)<.18/R||nearWalk(n,.16)||nearNorthWalk(n,.155)||(!OLD_WORLD&&nearHutTrail(n,.15)))return 'dirt'
  return 'grass'
}
