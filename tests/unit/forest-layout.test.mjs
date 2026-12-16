import test from 'node:test'
import assert from 'node:assert/strict'
import { clearPaceLine } from '../../src/world/blockers.js'
import { R, height, pathDir, DIG_SITE_POS, zv, ZONES, around } from '../../src/world.js'
import { HOUSES } from '../../src/world/village.js'
import { forestRelief } from '../../src/world/forestGround.js'
import { walks, turns, nearWalk, groveTrees } from '../../src/world/forestLayout.js'

test('lower walk meets both road junctions and climbs to the original Keeper dig', () => {
  const [loop, spur] = walks
  for (const i of [0,1]) assert.ok(loop.getPoint(i).distanceTo(pathDir(turns[i])) < 1e-6)
  assert.ok(nearWalk(spur.getPoint(0),.1))
  assert.ok(loop.getPoints(220).some(n=>n.distanceTo(spur.getPoint(0))*R<.02))
  assert.ok(spur.getPoint(1).angleTo(DIG_SITE_POS(1))*R<.3)
  for (const curve of walks) {
    const samples = curve.getPoints(240).map(p=>p.normalize())
    for (const [i,n] of samples.entries()) {
      if (i) assert.ok(Math.abs(height(n)-height(samples[i-1])) < .04)
      for (const h of HOUSES) assert.ok(n.angleTo(h)*R > .6)
    }
  }
  for (const n of [...HOUSES,zv(ZONES.giant),DIG_SITE_POS(1)]) assert.equal(forestRelief(n,R),0)
})

test('camphor clusters respect paths, cottages, picking positions and neighbouring trunks', () => {
  const seed = groveTrees([],HOUSES)
  const spots = [{n:seed[0].n,stand:seed[1].n}]
  const trees = groveTrees(spots,HOUSES)
  assert.deepEqual(trees, groveTrees(spots,HOUSES))
  assert.ok(trees.length >= 24)
  for (const [i,{n}] of trees.entries()) {
    assert.ok(!nearWalk(n,.5))
    assert.ok(HOUSES.every(h=>h.angleTo(n)*R>=1))
    assert.ok(trees.slice(0,i).every(t=>t.n.angleTo(n)*R>=.78))
    assert.ok(n.angleTo(spots[0].n)*R>.4 && n.angleTo(spots[0].stand)*R>.37)
    assert.ok(n.angleTo(DIG_SITE_POS(1))*R>.55)
  }
})

test('the full shared pace beside the shrine stays open', () => {
  const giant = zv(ZONES.giant)
  const centre = around(giant,1.6/R,.5)
  const tangent = around(giant,.1,2).projectOnPlane(giant).normalize()
  const list = groveTrees([],HOUSES).map(t=>({n:t.n,r:.16*t.s/R}))
  assert.equal(clearPaceLine(centre,tangent,.7,{list}).range,.7)
})
