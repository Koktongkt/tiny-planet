// Chibi Fuku ships in the game (App.jsx, her own lazy chunk); Hoshino is still a draft. The villager list keeps the
// shipped configs (the fallback look), and the draft preview chunk is off unless ?dev=chibi-drafts.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { VILLAGERS } from '../../src/villagers.js'
import { chibiDraftName, draftsEnabled, chibiLiveName } from '../../src/art/chibi/drafts.js'

const src = (p) => fs.readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8')

test('default game villagers do not use the draft Fuku or Hoshino looks', () => {
  const grandma = VILLAGERS.find(v => v.name === 'grandma')
  const scholar = VILLAGERS.find(v => v.name === 'scholar')
  assert.equal(grandma.hair.style, 'bun')
  assert.equal(grandma.outfit.type, 'cardigan')
  assert.equal(grandma.outfit.hemY, undefined)
  assert.notEqual(grandma.outfit.buttons, false)
  assert.equal(scholar.hair.style, 'short')
  assert.equal(scholar.hair.beard, true)
  assert.equal(scholar.outfit.type, 'cardigan')
  assert.equal(scholar.outfit.hemY, undefined)
  for (const v of VILLAGERS) {
    assert.equal(v.outfit.hemY, undefined, v.name)
    assert.notEqual(v.outfit.type, 'openJacket', v.name)
    assert.notEqual(v.outfit.buttons, false, v.name)
  }
  assert.equal(draftsEnabled(''), false)
  assert.equal(draftsEnabled('?chibi=1'), false)
  assert.equal(draftsEnabled('?dev=chibi-drafts'), true)
  assert.equal(chibiDraftName('grandma', ''), null)
  assert.equal(chibiDraftName('scholar', '?view=lineup'), null)
  assert.equal(chibiDraftName('grandma', '?dev=chibi-drafts'), 'fuku')
  assert.equal(chibiDraftName('scholar', '?view=charstudio&dev=chibi-drafts'), 'hoshino')
  assert.equal(chibiDraftName('cook', ''), null)
  assert.equal(chibiDraftName('cook', '?dev=chibi-drafts'), 'daikichi')
  assert.equal(chibiDraftName('daikichi', '?view=charstudio&dev=chibi-drafts'), 'daikichi')
  assert.equal(chibiDraftName('baker', '?dev=chibi-drafts'), 'kiko')
  assert.equal(chibiDraftName('kiko', '?dev=chibi-drafts'), 'kiko')
  assert.equal(chibiDraftName('baker', ''), null)
  // Kiko is live (KT approved her look): the game's baker is her without any flag; the others stay drafts
  assert.equal(chibiLiveName('baker'), 'kiko')
  for (const n of ['grandma', 'scholar', 'grandpa', 'cook', 'kid']) assert.equal(chibiLiveName(n), null, n)
  assert.equal(chibiDraftName('fuku', '?dev=chibi-drafts'), 'fuku')
  assert.equal(chibiDraftName('hoshino', '?dev=chibi-drafts'), 'hoshino')
  assert.equal(chibiDraftName('grandpa', ''), null)
  assert.equal(chibiDraftName('grandpa', '?dev=chibi-drafts'), 'ishi')
  assert.equal(chibiDraftName('ishi', '?dev=chibi-drafts'), 'ishi')
})

test('the play path renders chibi Fuku and Hoshino (own lazy chunks), not the draft chunk', () => {
  const app = src('App.jsx')
  assert.equal(app.includes('ChibiVillagers'), false)
  assert.equal(app.includes('ChibiVillager '), false)
  assert.match(app, /lazy\(\(\) => import\('\.\/characters\/villagers\/ChibiHoshino\.jsx'\)/) // KT: Hoshino ships in the game
  assert.match(app, /chibiScholar\(w\) \? <ChibiHoshino st=\{st\} scale=\{HOSHINO_SCALE\}/)
  assert.match(app, /const HOSHINO_SCALE = CAST_SCALE\.hoshino/) // taller than her (KT): castScale.js
  assert.match(app, /import\('\.\/characters\/villagers\/ChibiFuku\.jsx'\)/)
  assert.match(app, /chibiGrandma\(w\) \? <ChibiFuku st=\{st\} scale=\{CAST_SCALE\.fuku\}/)
  assert.match(app, /NEWCHAR \? <Character cfg=\{w\.cfg\}/)
  // Kiko ships: her own lazy chunk, at her size between her and Gonta (KT)
  assert.match(app, /lazy\(\(\) => import\('\.\/characters\/villagers\/ChibiKiko\.jsx'\)\)/)
  assert.match(app, /chibiBaker\(w\) \? <ChibiKikoLazy st=\{st\}/)
  const lineup = src('debug/Lineup.jsx')
  assert.match(lineup, /chibi-drafts/)
  assert.match(src('debug/Studio.jsx'), /chibi-drafts/)
  assert.match(src('art/chibi/ChibiVillagers.jsx'), /DRAFT/)
})

test('Grandpa Ishi ships in the game as a lazy chunk (not through the drafts)', () => {
  const app = src('App.jsx')
  assert.match(app, /lazy\(\(\) => import\('\.\/characters\/villagers\/ChibiIshi\.jsx'\)/)
  assert.match(app, /CHIBI && npc\.key === 'grandpa' \?/)
  assert.match(app, /<ChibiIshi st=\{st\}[^>]*scale=\{CAST_SCALE\.ishi\}/) // her height, not the old villagers' 0.8
  assert.equal(/^import .*ChibiIshi/m.test(app), false) // never a static import (startup chunk)
})

test('Hana ships in the game as a lazy chunk for the basket girl, and maps to her in the dev views', () => {
  assert.equal(chibiDraftName('basket girl', ''), null)
  assert.equal(chibiDraftName('hana', '?view=charstudio'), null)
  assert.equal(chibiDraftName('basket girl', '?dev=chibi-drafts'), 'hana')
  assert.equal(chibiDraftName('hana', '?view=charstudio&dev=chibi-drafts'), 'hana')
  const app = src('App.jsx')
  assert.match(app, /lazy\(\(\) => import\('\.\/characters\/villagers\/ChibiHana\.jsx'\)/)
  assert.match(app, /chibiBasket\(w\) \? <ChibiHana st=\{st\}/)
  assert.equal(/^import .*ChibiHana/m.test(app), false) // never a static import (startup chunk)
})

test('every villager size comes from castScale.js (KT heights against hers)', async () => {
  const { CAST_SCALE } = await import('../../src/art/chibi/castScale.js')
  for (const k of ['hana', 'fuku', 'ishi', 'hoshino', 'daikichi', 'gonta']) assert.ok(CAST_SCALE[k] > 0.8 && CAST_SCALE[k] < 1.3, k)
  const app = src('App.jsx')
  assert.match(app, /<ChibiHana st=\{st\} scale=\{CAST_SCALE\.hana\}/)
  assert.match(app, /<ChibiDaikichi st=\{st\} scale=\{DAIKICHI_SCALE\}/)
  assert.match(src('npc/routines.js'), /export const DAIKICHI_SCALE = CAST_SCALE\.daikichi/)
  assert.match(app, /chibiBaker\(w\) \? <ChibiKikoLazy st=\{st\} scale=\{0\.8\}/) // Kiko's size is BAKER_SIZE (bakeryTables.js): her tables are built for it
  assert.match(src('debug/Studio.jsx'), /cast=all/)
})
