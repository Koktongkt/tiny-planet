// Ren and Sota deal their own days (npc/daybook.js), loaded after startup. Until then they stroll the road.
export const ownDays = w => { w.loadDay = () => import('../daybook.js').then(m => m.installDaybook([w])) }
