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

const memoryGuides = ['AGENTS.md', 'docs/README.md', 'docs/world-asset-framework.md', 'docs/characters/README.md', 'docs/ci-architecture.md']
function linksFrom(file) {
  const base = new URL('../../' + file, import.meta.url)
  return [...read(file).matchAll(/\]\(([^)\s]+)\)/g)].map(([, path]) => new URL(path, base))
}

test('project, builder and CI guides lead to the shared memory rules', () => {
  const guide = new URL('../../docs/memory-framework.md', import.meta.url)
  for (const file of memoryGuides) {
    assert.ok(linksFrom(file).some(url => url.pathname === guide.pathname), file + ' must link to docs/memory-framework.md')
  }
})

test('the framework index links the active memory runner', () => {
  const runner = JSON.parse(read('package.json')).scripts['perf:memory']?.match(/tests\/perf\/[\w-]+\.mjs/)?.[0]
  assert.ok(runner, 'perf:memory must identify the memory runner')
  assert.ok(read('docs/README.md').includes('](../' + runner + ')'), 'Link the current memory runner from the index')
})

test('relative links in the framework index, memory rules and builder guides resolve', () => {
  for (const file of [...memoryGuides, 'docs/memory-framework.md']) {
    for (const target of linksFrom(file)) {
      if (target.protocol === 'file:') assert.ok(fs.existsSync(target), file + ' has a broken link to ' + target.pathname)
    }
  }
})
