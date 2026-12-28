// Compares two village records and says, in words, who changed, on which days and how.
import { readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { DAYS } from './record.mjs'

export const FOLDER = fileURLToPath(new URL('./record/', import.meta.url))
export const readRecord = (folder = FOLDER) => new Map(readdirSync(folder).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), JSON.parse(readFileSync(folder + f, 'utf8'))]))
export function writeRecord(record, names, folder = FOLDER) {
  for (const name of names) if (record.has(name)) writeFileSync(`${folder}${name}.json`, JSON.stringify(record.get(name), null, 1) + '\n'); else rmSync(`${folder}${name}.json`)
}

const total = d => d.repeats || d.rolled
const list = d => d.days.split(' ')
const blocks = text => (text || '').split(' | ').filter(Boolean).map(b => ({ time: b.slice(0, 5), plan: b.slice(6) }))
const plain = plan => plan.replace(/-[0-9a-f]{7}/g, '') // the plan's name without the fingerprint of its stops
const show = v => typeof v === 'string' ? v : v === undefined ? 'nothing' : JSON.stringify(v)

/** the first thing that differs between two pages */
function firstChange(old, now, a, b) {
  const was = blocks(old.pages[a]), is = blocks(now.pages[b])
  if (!was.length || !is.length) return 'the page is only kept as a fingerprint this far on, so its words are not compared'
  const k = was.findIndex((x, i) => !is[i] || x.time !== is[i].time || x.plan !== is[i].plan), i = k < 0 ? was.length : k, x = was[i], y = is[i]
  if (!x) return `${y.time} is new: ${plain(y.plan)}`
  if (!y) return `${x.time} ${plain(x.plan)} is gone`
  if (x.time !== y.time) return `was ${x.time} ${plain(x.plan)}, now ${y.time} ${plain(y.plan)}`
  if (plain(x.plan) !== plain(y.plan)) return `${x.time} was ${plain(x.plan)}, now ${plain(y.plan)}`
  const before = x.plan.split(' then '), after = y.plan.split(' then '), p = before.findIndex((part, j) => part !== after[j])
  const from = old.routines[before[p]] || [], to = now.routines[after[p]] || [], j = from.findIndex((s, q) => s !== to[q]), q = j < 0 ? from.length : j
  return `${x.time} ${plain(before[p])}, stop ${q + 1}: was "${show(from[q])}", now "${show(to[q])}"`
}
/** what differs inside an object, down to the first level that is not one */
function details(old, now, path = '') {
  const out = []
  for (const k of new Set([...Object.keys(old || {}), ...Object.keys(now || {})])) {
    const a = old?.[k], b = now?.[k], at = path ? `${path}, ${k}` : k
    if (JSON.stringify(a) === JSON.stringify(b)) continue
    if (a && b && typeof a === 'object' && typeof b === 'object') out.push(...details(a, b, at))
    else out.push(`${at}: was ${show(a)}, now ${show(b)}`)
  }
  return out
}

/** Map of file name -> lines. Empty when nobody changed. */
export function compare(before, after, days = DAYS) {
  const out = new Map()
  for (const who of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    const old = before.get(who), now = after.get(who)
    if (JSON.stringify(old) === JSON.stringify(now)) continue
    if (!old || !now) { out.set(who, [old ? 'is gone from the village' : 'is new to the village']); continue }
    const lines = []
    if (old.days && now.days) for (const weather of new Set([...Object.keys(old.days), ...Object.keys(now.days)])) {
      const a = old.days[weather], b = now.days[weather]
      if (!a || !b) { lines.push(`${weather} days are ${a ? 'gone' : 'new'}`); continue }
      const x = list(a), y = list(b), off = []
      for (let day = 0; day < days; day++) if (x[day % total(a)] !== y[day % total(b)]) off.push(day)
      if (off.length) lines.push(`${off.length} of ${days} ${weather} days differ. Day ${off[0]}: ${firstChange(old, now, x[off[0] % total(a)], y[off[0] % total(b)])}`)
    }
    const { days: _, pages: _p, routines: _r, ...a } = old, { days: _d, pages: _q, routines: _s, ...b } = now
    lines.push(...details(a, b))
    out.set(who, lines.length ? lines : ['the record is written differently, though the days are the same'])
  }
  return out
}
export const report = changes => [...changes].map(([who, lines]) => `${who}\n${lines.slice(0, 6).map(l => '  ' + l).join('\n')}${lines.length > 6 ? `\n  and ${lines.length - 6} more` : ''}`).join('\n')
