// Shizuka hosts the tea house all day (npc/teaHost.js decides when to welcome and pour).
import { teaService, teaTable } from '../../world/teaHouse.js'
import { A } from '../spots.js'

export const shizuka = () => {
  const serve = A(teaService, teaTable, 'teaIdle')
  return { mode: 'anchor', keeps: 'tea house', teaHost: true, plan: { morning: serve, day: serve, evening: serve, night: serve } }
}
