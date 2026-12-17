// Live footprint audit (docs/blocking-framework.md): run the game headless with ?footprints, let every villager live
// a few in-game days at speed, and report every step that went into a blocker (src/world/blockers.js).
//
//   npm run dev                       (in another shell; or BASE_URL=http://host:port/ for a served build)
//   node tools/footprint-audit.mjs [--days 3] [--period-ms 25000] [--out footprints.json]
//
// Prints three lists and exits 1 if the first two are not empty:
//   hits     steps that ended inside a blocker (should be impossible: the push-out runs every step)
//   pushes   steps the push-out had to correct by more than a scrape: a routine whose walk runs through something
//   uses     usable blockers villagers stood in on purpose (the dock, the hut deck): check they are all meant
// Also runs __planAudit (the same checks as tests/smoke/footprints.spec.js) first.
import { chromium } from 'playwright'
import fs from 'node:fs'

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const BASE = process.env.BASE_URL || 'http://localhost:5190/', DAYS = +arg('--days', 3), PER_MS = +arg('--period-ms', 25000), OUT = arg('--out', null)
const SCRAPE = 0.03 // world units: a push this small is a walker brushing a rim on a turn, not walking through
const exe = process.env.PW_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 480, height: 320 } })
page.on('pageerror', e => console.log('page error:', e.message))
const shot = new URL('?enter&nosave&t=day&footprints&npcSpeed=40&fastboot', BASE)
if (process.argv.includes('--harbour')) shot.searchParams.set('coast','D')
if (process.argv.includes('--villager-pilot')) shot.searchParams.set('villagerPilot','1')
const batch = process.argv.includes('--villager-batch')
const stage = Number(arg('--batch-number',3))
if (batch && ![1,2,3].includes(stage)) throw Error('Select batch 1, 2 or 3')
if (batch) shot.searchParams.set('villagerBatch',String(stage))
await page.goto(shot.href)
await page.waitForFunction(() => window.__planAudit && window.__npcs?.length > 10 && !document.getElementById('ld'), null, { timeout: 300_000, polling: 1000 })

// Wait through the serial character bakes before advancing the clock.
if (batch) await page.waitForFunction(count => window.__npcs.filter(n => n.st.pilot).length === count, 6+6*stage, { timeout: 360_000, polling: 1000 })
const plan = await page.evaluate(() => window.__planAudit())
const show = (title, rows) => { console.log(`\n${title}: ${rows.length}`); for (const r of rows) console.log('  ' + JSON.stringify(r)) }
for (const k of ['badSpots', 'badLegs', 'pathHits', 'paceTrims']) show(`plan ${k}`, plan[k])

// morning, day, evening, night of each day (rot.a: 0 noon, pi/2 sunset, pi midnight, 3pi/2 sunrise)
for (let d = 0; d < DAYS; d++) for (const ph of [-1.1, 0.35, 1.45, 3.0]) {
  await page.evaluate(a => window.__setPhase(a), d * Math.PI * 2 + ph)
  await page.waitForTimeout(PER_MS)
  process.stdout.write(`day ${d} phase ${ph}: ${await page.evaluate(() => window.__footprintAudit().points)} footsteps\n`)
}
const live = await page.evaluate(() => window.__footprintAudit())
const pushes = live.pushes.filter(p => p.depth > SCRAPE)
show('live hits', live.hits); show(`live pushes deeper than ${SCRAPE}`, pushes); show('live uses (usable blockers stood in)', live.uses)
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ plan, live, trace: await page.evaluate(() => window.__footprints()) }))
await browser.close()
const bad = live.hits.length + pushes.length + plan.badSpots.length + plan.badLegs.length + plan.pathHits.length + plan.paceTrims.length
console.log(bad ? `\n${bad} problem(s): see docs/blocking-framework.md` : '\nclean: nobody walked through anything')
process.exit(bad ? 1 : 0)
