// The face tracing framework (tools/face-trace.mjs) measures in eye-spacing units from the constants in
// src/art/chibi/headShape.js. Keep those in step with the face painter (castFace.jsx), and check the model trace.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { EYE_X, EYE_Y, MOUTH_Y, makeHeadSDF, CHEEK } from '../../src/art/chibi/headShape.js'

test('headShape eye and mouth constants match castFace.jsx', () => {
  const src = fs.readFileSync(new URL('../../src/art/chibi/castFace.jsx', import.meta.url), 'utf8')
  assert.match(src, /const FT = 1, FDY = 0\.0022 \* FT, FDX = 0\.0032 \* FT/)
  assert.match(src, /const F10 = 1, E10X = -0\.0009 \* F10, E10Y = -0\.0048 \* F10/)
  assert.match(src, /EYE = \{ x: 0\.0278 - FDX \+ E10X, y: -0\.0153 \+ FDY \+ E10Y/)
  assert.match(src, /const my = -0\.0351 \+ FDY \+ 0\.0008 \* FT - 0\.0014 \* F10 - mDy/)
  assert.ok(Math.abs(EYE_Y - (-0.0153 + 0.0022 - 0.0048)) < 1e-9 && Math.abs(EYE_X - (0.0278 - 0.0032 - 0.0009)) < 1e-9)
  assert.ok(Math.abs(MOUTH_Y - (-0.0351 + 0.0022 + 0.0008 - 0.0014)) < 1e-9)
})

test('model trace: the template head narrows toward a chin below the mouth', () => {
  const out = execFileSync(process.execPath, ['tools/face-trace.mjs', 'model', '--cheek', JSON.stringify(CHEEK)], { encoding: 'utf8' })
  const chin = +out.match(/chin ([\d.]+) E/)[1]
  assert.ok(chin > 0.6 && chin < 1.1, `chin ${chin}`)
  const rows = [...out.matchAll(/^\s+([-\d.]+)\s+([\d.]+)$/gm)].map(m => [+m[1], +m[2]])
  const lower = rows.filter(([y]) => y >= 0.3)
  for (let i = 1; i < lower.length; i++) assert.ok(lower[i][1] <= lower[i - 1][1] + 1e-6, 'half-width shrinks toward the chin')
  assert.equal(typeof makeHeadSDF()(0, 0, 0), 'number')
})
