// Insects she catches with the net, looks at and lets go. They fill a page in the field guide and never enter the bag.
import { recordGain } from '../ui/bag/records.js'

export const insects = {
  butterfly: { name: 'Meadow butterfly', where: 'Golden Meadow', when: 'Daytime',
    text: 'It rests on the grass tops, wings opening and closing. Walk up softly with the net.' },
  grasshopper: { name: 'Grasshopper', where: 'Golden Meadow', when: 'Daytime',
    text: 'Wade through the tall grass and one may spring out ahead of you. Catch it once it settles.' },
}
/** note a catch; true the first time */
export function noteInsect(s, id) {
  const first = !s.seen[id]
  recordGain(s, id)
  s.seen[id] = true
  return first
}
