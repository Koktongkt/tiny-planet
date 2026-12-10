// CLAUDE.md (read by Claude Code) and AGENTS.md (read by Codex and other agents) carry the same rules: keep them
// identical so every agent works to the same standards. Edit one, copy it over the other.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = f => fs.readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

test('CLAUDE.md and AGENTS.md are identical', () => {
  assert.equal(read('AGENTS.md'), read('CLAUDE.md'), 'AGENTS.md and CLAUDE.md differ: copy the edited one over the other')
})

test('every doc they link to exists', () => {
  const paths = [...read('CLAUDE.md').matchAll(/`((?:docs|src|tests|\.claude)\/[^`\s]+|[A-Z_]+\.md)`/g)].map(m => m[1])
  assert.ok(paths.length > 5)
  for (const p of paths) assert.ok(fs.existsSync(new URL(`../../${p}`, import.meta.url)), `${p} is linked but missing`)
})
