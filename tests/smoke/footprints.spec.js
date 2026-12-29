// No walking through solid things (docs/blocking-framework.md): every villager's plan spots, the walks between them
// (as routed), their pace lines and the path loop are checked against the blocker list (src/world/blockers.js).
// For the live version (villagers actually walked over a few in-game days): node tools/footprint-audit.mjs
import { test, expect } from '@playwright/test'
import { boot } from './helpers.js'

// The only blockers a villager's spot may stand in: each is a "usable" blocker with a reason. Adding a spot inside a
// blocker means adding it here, in review, with the reason (and the blocker marked usable where it is registered).
const ALLOWED_USES = {
  mitsuki:["farmBench"], koharu:["farmBench"], // one occupant at a time on the bee yard bench
  'miller girl':['millBench'],genji:['millBench'],
  cook: ['stallStool'], grandma: ['stallStool'], // each on the stool of their own stall
  angler: ['lake'], // his dock reaches out over the lake
  farmer: ['farmHut'], // the hut deck's seats
  'farm wife': ['farmHut'],
  yui: ['farmHut'], // her own place between the parents on the deck
}

test('no villager routine walks through a blocker', { tag: '@quick' }, async ({ page }) => {
  await boot(page, '?enter&nosave&t=day&out&footprints')
  await page.waitForFunction(() => !!window.__planAudit, null, { timeout: 180_000 })
  const a = await page.evaluate(() => window.__planAudit())
  const show = rows => rows.map(r => JSON.stringify(r)).join('\n')
  expect(a.badSpots, 'spots inside a blocker:\n' + show(a.badSpots)).toEqual([])
  expect(a.badLegs, 'walks through a blocker:\n' + show(a.badLegs)).toEqual([])
  expect(a.pathHits, 'blockers on the path loop:\n' + show(a.pathHits)).toEqual([])
  expect(a.paceTrims, 'pace lines drawn through a blocker:\n' + show(a.paceTrims)).toEqual([])
  const stray = a.uses.filter(u => !(ALLOWED_USES[u.villager] || []).some(k => u.blocker.startsWith(k) || u.blocker.includes(`(${k})`)))
  expect(stray, 'spots standing in a usable blocker without a listed reason:\n' + show(stray)).toEqual([])
})
