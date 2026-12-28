// Nobody's days change by accident. Guide: docs/characters/village-record.md
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadVillage } from '../village/world.mjs'
import { villageRecord } from '../village/record.mjs'
import { compare, readRecord, report } from '../village/compare.mjs'

test('everyone in the village plans exactly what the record says', async () => {
  const saved = readRecord(), changes = compare(saved, villageRecord(await loadVillage()))
  assert.equal(saved.size, 30, '29 villagers and the turns they share')
  assert.ok(!changes.size, `These villagers' days are not the ones in the record:\n${report(changes)}\n\nIf a change is meant for them, run: npm run village:record -- --for "<names>"`)
})
