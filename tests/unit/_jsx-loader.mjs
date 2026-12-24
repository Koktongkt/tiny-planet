// Lets a unit test import plain modules that also reach a React file: every .jsx becomes empty stand-ins with the same
// export names. register('./_jsx-loader.mjs', import.meta.url)
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
export async function load(url, context, next) {
  if (!url.endsWith('.jsx')) return next(url, context)
  const text = await readFile(fileURLToPath(url), 'utf8'), names = new Set()
  for (const m of text.matchAll(/export (?:async )?(?:const|let|function|class) (\w+)/g)) names.add(m[1])
  for (const m of text.matchAll(/export \{([^}]*)\}/g)) for (const part of m[1].split(',')) { const n = part.trim().split(/\s+as\s+/).pop(); if (n) names.add(n) }
  return { format: 'module', shortCircuit: true, source: `const none = Object.assign(() => none, {})\n${[...names].filter(n => n !== 'default').map(n => `export const ${n} = none`).join('\n')}\nexport default none` }
}
