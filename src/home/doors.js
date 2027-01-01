import { blip, startAct } from '../act.js'
import { visit } from '../pets/houseVisit.js'

// Her hand meets the handle 300 ms into the pose. Keep the reach itself silent.
export function reachDoor() {
  startAct('door', { sound: false })
  return new Promise(resolve => setTimeout(resolve, 300))
}

// The player and Pip hold the same leaf. Follow its target on indoor frames
// and at the player's contacts, including the side of the cut hidden outdoors.
export function cottageDoor(home, playerOpen) {
  if (playerOpen !== undefined) home.doorOpen = playerOpen
  const open = !!(home.doorOpen || (home.inside && visit.door))
  if (open !== !!home.leafOpen) {
    home.leafOpen = open
    blip(open ? 'door_open' : 'door_close')
  }
  return open
}

// Only called after checking that no one is standing in the gate.
export function swingGate(home, mended) {
  home.gateOpen = !home.gateOpen
  if (!home.gateOpen) home.gatePassable = false
  const sound = mended ? (home.gateOpen ? 'gate_fixed_open' : 'gate_fixed_close')
    : (home.gateOpen ? 'gate_open' : 'gate_close')
  startAct('door', { sound })
}
