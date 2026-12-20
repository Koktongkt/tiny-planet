// node --test tests/unit — the shared water look: distance-to-shore attribute, the material's uniforms, lily pads
import test from 'node:test'; import assert from 'node:assert/strict'
import * as THREE from 'three'
import { R, ZONES, zv, waterAt, LAKE_W } from '../../src/world.js'
import { RUIN_COLS } from '../../src/world/zoneLayout.js'
import { shoreDist } from '../../src/world/shore.js'
import { bakeShore, shoreWater, LILY_PADS } from '../../src/world/waterLook.js'

test('aShore: deep in the middle of the lake, shallow at its rim', () => {
  const c = zv(ZONES.lake), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().normalize())
  const g = bakeShore(new THREE.SphereGeometry(R + LAKE_W, 48, 12, 0, Math.PI * 2, 0, ZONES.lake.r * 1.12), (v) => v.clone().applyQuaternion(q).normalize())
  const a = g.attributes.aShore; assert.ok(a, 'no aShore attribute')
  assert.ok(a.getX(0) > 0.5, `centre ${a.getX(0)}`)
  let shallow = 0; for (let i = a.count - 49; i < a.count; i++) if (a.getX(i) < 0.3) shallow++
  assert.ok(shallow >= 49 * 0.8, `only ${shallow} of 49 rim vertices shallow`) // not all: the river mouth opens the rim to open water
  for (let i = 0; i < a.count; i++) assert.ok(a.getX(i) >= 0 && a.getX(i) <= 0.9)
})

test('both water materials carry time, night and dusk', () => {
  for (const flow of [true, false]) { const m = shoreWater({ flow }); for (const u of ['uTime', 'uN', 'uD']) assert.ok(m.uniforms[u], `${u} missing (flow ${flow})`) }
})

test('lily pads float on the open lake, clear of the ruins', () => {
  assert.ok(LILY_PADS.length >= 5 && LILY_PADS.length <= 8, `${LILY_PADS.length} pads`)
  for (const p of LILY_PADS) {
    assert.ok(waterAt(p.n) && shoreDist(p.n) < -0.1, 'pad not on open water')
    for (const col of RUIN_COLS) assert.ok(col.n.angleTo(p.n) * R > 0.35, 'pad on a ruin column')
  }
})

// final review: things that sit ON the water follow the drawn surface (WATER_DROP below the gameplay level)
import { placeSpots } from '../../src/game/spotLayout.js'
import { HARB_W, streamDist, distToCurve, pathDir, K } from '../../src/world.js'
import { WATER_DROP } from '../../src/world/shoreSetting.js'
import { HOUSES, VILLAGE } from '../../src/world/village.js'
test('fishing spots float on the drawn water', () => {
  const Zc = Object.fromEntries(Object.entries(ZONES).map(([k, z]) => [k, zv(z)]))
  const blocked = (n) => streamDist(n) < 0.07 * K || distToCurve(n, pathDir, 140) < 0.035 * K || HOUSES.some(h => h.angleTo(n) < 0.14 * K)
  const spots = placeSpots(Zc, VILLAGE, blocked, Zc.meadow).filter(s => s.water)
  assert.ok(spots.length >= 6)
  for (const s of spots) { const lvl = s.zone === 'lake' ? LAKE_W : HARB_W; assert.ok(Math.abs(s.pos.length() - (R + lvl - WATER_DROP)) < 0.02, `${s.id} ${(s.pos.length() - R - lvl + WATER_DROP).toFixed(3)} off the surface`) }
})

test('the lake reflection uses the same tangent frame as the Keeper ring', () => {
  const lake = zv(ZONES.lake), ring = zv(ZONES.ruins)
  const material = shoreWater({centre:lake})
  const u = material.uniforms
  assert.ok(u.uRingUp.value.angleTo(ring)<1e-6)
  assert.ok(u.uRingFace.value.angleTo(lake.clone().projectOnPlane(ring))<1e-6)
  assert.ok(Math.abs(u.uRingUp.value.dot(u.uRingFace.value))<1e-6)
  assert.equal(u.uRain.value,0)
  material.dispose()
})

test('the river and lake agree on both shoreline crossings and have independent weather inputs', () => {
  const centre=zv(ZONES.lake)
  const river=shoreWater({flow:true}),lake=shoreWater({centre})
  const coast=shoreWater({centre:zv(ZONES.harbour)})
  try {
    for(const name of ['uInlet','uExit']){
      const n=lake.uniforms[name].value
      assert.ok(Math.abs(n.angleTo(centre)-ZONES.lake.r)<.00002)
      assert.ok(n.equals(river.uniforms[name].value))
      assert.equal(coast.uniforms[name],undefined)
    }
    for(const [position,axis,sign] of [['uInlet','uInDir',1],['uExit','uOutDir',-1]]){
      const n=lake.uniforms[position].value, dir=lake.uniforms[axis].value
      assert.ok(Math.abs(dir.dot(n))<1e-6)
      assert.ok(dir.dot(centre)*sign>0)
      assert.ok(dir.equals(river.uniforms[axis].value))
    }
    assert.ok(lake.uniforms.uInlet.value.y>centre.y)
    assert.ok(lake.uniforms.uExit.value.y<centre.y)
    assert.equal(river.uniforms.uTime,lake.uniforms.uTime)
    assert.notEqual(river.uniforms.uRain,lake.uniforms.uRain)
    assert.equal(lake.uniforms.uSwell,undefined)
  } finally { for(const m of [river,lake,coast])m.dispose() }
})
