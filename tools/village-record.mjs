// npm run village:record                       who plans differently from the record (tests/village/record)?
// npm run village:record -- --for "hana, ume"  accept a change that is meant for them, and only if nobody else changed
import { loadVillage } from '../tests/village/world.mjs'
import { villageRecord } from '../tests/village/record.mjs'
import { compare, readRecord, report, writeRecord } from '../tests/village/compare.mjs'

const at = process.argv.indexOf('--for'), meant = at < 0 ? [] : (process.argv[at + 1] || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean).map(s => s === 'shared' ? '_shared' : s)
const old = readRecord(), now = villageRecord(await loadVillage()), changes = compare(old, now)
const unknown = meant.filter(n => !old.has(n) && !now.has(n)), others = new Map([...changes].filter(([who]) => !meant.includes(who)))
if (!old.size) { writeRecord(now, now.keys()); console.log(`First record written for ${now.size - 1} villagers.`) }
else if (unknown.length) { console.log(`No villager called ${unknown.join(' or ')}. The names are: ${[...now.keys()].join(', ')}`); process.exitCode = 1 }
else if (!changes.size) console.log('Nobody\'s days changed.')
else if (!meant.length) { console.log(report(changes) + '\n\nIf this is what you meant, name them: npm run village:record -- --for "' + [...changes.keys()].join(', ') + '"'); process.exitCode = 1 }
else if (others.size) { console.log('Nothing was written. These changed too, though the change is not for them:\n' + report(others)); process.exitCode = 1 }
else { writeRecord(now, changes.keys()); console.log('Updated:\n' + report(changes)) }
