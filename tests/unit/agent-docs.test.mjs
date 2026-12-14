// AGENTS.md is the one copy of the project rules (Codex and other agents read it). CLAUDE.md only imports it for
// Claude Code (`@AGENTS.md`), so a rule or note written into CLAUDE.md would never reach the other agents: fail then.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = f => fs.readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

test('CLAUDE.md only imports AGENTS.md', () => {
  assert.equal(read('CLAUDE.md').trim(), '@AGENTS.md', 'CLAUDE.md must hold only "@AGENTS.md": move any rule or note into AGENTS.md')
})

test('AGENTS.md says where rules go', () => {
  assert.match(read('AGENTS.md'), /## Where these rules live/)
})

test('every doc AGENTS.md links to exists', () => {
  const paths = [...read('AGENTS.md').matchAll(/`((?:docs|src|tests|\.claude)\/[^`\s]+|[A-Z_]+\.md)`/g)].map(m => m[1])
  assert.ok(paths.length > 5)
  for (const p of paths) assert.ok(fs.existsSync(new URL(`../../${p}`, import.meta.url)), `${p} is linked but missing`)
})

test('platform entry points lead to the shared framework index and project rules', () => {
  for (const file of ['README.md', 'AGENTS.md', 'GEMINI.md', '.github/copilot-instructions.md', '.cursor/rules/tiny-planet.mdc']) {
    const body = read(file)
    const prefix = file === '.github/copilot-instructions.md' ? '../' : ''
    for (const path of ['AGENTS.md', 'docs/README.md']) {
      if (file === path) continue
      assert.ok(body.includes('](' + prefix + path + ')') || body.includes('@' + path), file + ' must point to ' + path)
    }
  }
  assert.ok(read('docs/README.md').includes('](characters/README.md)'))
  assert.ok(read('docs/characters/README.md').includes('](six-phase-guide.md)'))
})

test('relative links in the framework and character directories resolve', () => {
  for (const file of ['docs/README.md', 'docs/characters/README.md']) {
    const base = new URL('../../' + file, import.meta.url)
    for (const [, path] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = new URL(path, base)
      if (target.protocol === 'file:') assert.ok(fs.existsSync(target), file + ' has a broken link to ' + path)
    }
  }
})
