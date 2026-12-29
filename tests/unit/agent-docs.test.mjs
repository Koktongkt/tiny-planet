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
  assert.match(read('.cursor/rules/tiny-planet.mdc'), /^alwaysApply: true$/m)
  assert.ok(read('docs/README.md').includes('](characters/README.md)'))
  assert.ok(read('docs/characters/README.md').includes('](six-phase-guide.md)'))
})

const memoryGuides = [
  'AGENTS.md', 'docs/README.md', 'docs/world-asset-framework.md', 'docs/characters/README.md',
  'docs/characters/six-phase-guide.md', 'docs/ci-architecture.md', 'docs/animals.md',
]
function linksFrom(file) {
  const base = new URL('../../' + file, import.meta.url)
  return [...read(file).matchAll(/\]\(([^)\s]+)\)/g)].map(([, path]) => new URL(path, base))
}

test('shared project instructions and guides lead every editor to CI Phase E', () => {
  const guide = 'docs/ci-architecture.md'
  const target = new URL('../../' + guide + '#which-changes-need-a-browser', import.meta.url)
  for (const file of ['AGENTS.md', 'README.md', 'docs/README.md', 'docs/blocking-framework.md', 'docs/memory-framework.md']) {
    assert.ok(linksFrom(file).some(link => link.href === target.href), file + ' must link to CI Phase E')
  }
  const phase = read(guide).split(/^### Which changes need a browser\?$/m)[1]?.split(/^##+ /m)[0]
  assert.match(phase ?? '', /CI Phase E/)
  for (const path of ['tools/ci-browser-results.mjs', 'tests/unit/ci-browser-results.test.mjs']) {
    assert.ok(linksFrom(guide).some(link => link.pathname.endsWith('/' + path)), 'Missing link to ' + path)
  }
})

test('project, builder and CI guides point to the same A–D checklist', () => {
  const target = new URL('../../docs/memory-framework.md#memory-checklist', import.meta.url)
  for (const file of ['README.md', ...memoryGuides]) {
    assert.ok(linksFrom(file).some(url => url.href === target.href), file + ' must link to the shared memory checklist')
  }
})

test('the memory checklist covers all phases and its section links resolve', () => {
  const file = 'docs/memory-framework.md'
  const guide = read(file)
  const checklist = guide.split('## Memory checklist\n')[1]?.split('\n## ')[0]
  assert.ok(checklist, 'Missing memory checklist')
  const rows = [...checklist.matchAll(/^\| \*\*([A-D])\*\* \| (\d+–\d+) \| (.+) \|$/gm)]
  assert.deepEqual(rows.map(([, name, phases]) => [name, phases]), [
    ['A', '0–2'], ['B', '3–4'], ['C', '5–8'], ['D', '9–10'],
  ])
  for (const [, name, , action] of rows) assert.match(action, /\]\(#/, 'Link milestone ' + name + ' to its guidance')
  const headings = new Set([...guide.matchAll(/^##+ (.+)$/gm)].map(([, title]) => '#' + title.toLowerCase().replaceAll(' ', '-')))
  const path = new URL('../../' + file, import.meta.url).pathname
  for (const source of [file, ...memoryGuides]) {
    for (const link of linksFrom(source)) {
      if (link.pathname === path && link.hash) assert.ok(headings.has(link.hash), source + ' points to missing ' + link.hash)
    }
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

test('every editor can discover the ten animal phases and generated roster', () => {
  for (const file of ['README.md', 'AGENTS.md', 'docs/README.md', 'docs/characters/README.md']) {
    assert.ok(linksFrom(file).some(url => url.pathname.endsWith('/docs/animals.md')), file)
  }
  for (const file of ['docs/README.md', 'docs/animals.md']) {
    assert.ok(linksFrom(file).some(url => url.pathname.endsWith('/docs/animal-directory.md')), file)
  }
  const phases = [...read('docs/animals.md').matchAll(/^\| (\d+)\. /gm)].map(match => Number(match[1]))
  assert.deepEqual(phases, [1,2,3,4,5,6,7,8,9,10])
  for (const link of linksFrom('docs/animal-directory.md')) assert.ok(fs.existsSync(link), link.pathname)
})
