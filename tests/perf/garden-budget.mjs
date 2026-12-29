// Measure the production worker path. Both the local fallback and an unrelated
// game chunk have similar filenames, so directory globs give misleading totals.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { parseAst } from 'vite'

function nodes(root, type, found = []) {
  if (!root || typeof root !== 'object') return found
  if (root.type === type) found.push(root)
  for (const child of Object.values(root)) nodes(child, type, found)
  return found
}

function only(values, label) {
  if (values.length !== 1 || !values[0]) throw new Error('Expected one garden ' + label)
  return values[0]
}

export function gardenBudget(dist) {
  const files = {}
  function visit(specifier) {
    const file = /^(?:\.\/)?([\w.-]+\.js)$/.exec(specifier)?.[1]
    if (!file) throw new Error('Unexpected garden module path ' + specifier)
    if (Object.hasOwn(files, file)) return
    const js = readFileSync(join(dist, 'assets', file))
    if (!js.length) throw new Error('Empty garden module ' + file)
    files[file] = gzipSync(js, { level: 9 }).length
    const ast = parseAst(js.toString())
    // Count static imports and re-exports once, including shared helpers.
    for (const statement of ast.body) if (statement.source) visit(statement.source.value)
    return ast
  }

  const html = readFileSync(join(dist, 'garden.html'), 'utf8')
  const scripts = [...html.matchAll(/<script\b[^>]*?\bsrc=["'](?:\.\/)?assets\/([^"']+\.js)["']/gi)]
  const driver = visit(only(scripts, 'driver script')[1])
  const worker = only(nodes(driver, 'NewExpression').filter(n => n.callee.name === 'Worker'), 'worker')
  // Vite can nest the generated worker URL inside a second new URL().
  const urls = nodes(worker.arguments[0], 'Literal').map(n => n.value).filter(s => /\.js$/.test(s))
  const entry = visit(only(urls, 'worker URL'))
  // The driver also imports a scene dynamically, but only for the local retry.
  const scene = only(nodes(entry, 'ImportExpression'), 'worker scene import').source.value
  visit(scene)
  return { files, kb: Object.values(files).reduce((total, bytes) => total + bytes, 0) / 1024 }
}
