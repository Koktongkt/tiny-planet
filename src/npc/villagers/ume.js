// Ume gathers, dries and mixes herbs between the workshop and the woods (npc/forestDays.js has the stops).
import { umePlan } from '../forestDays.js'

export const ume = () => ({ mode: 'anchor', plan: umePlan, resident: true, healer: true })
