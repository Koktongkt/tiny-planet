import { waterAt, zv, around } from '../../src/world.js'
// node --test tests/unit — region registry invariants (layout of the reworked planet).
import test from 'node:test'; import assert from 'node:assert/strict'
import { REGIONS, region, OPEN_PLOTS, SEA_LAT, DIG_SITES } from '../../src/world/regions.js'

const dirOf = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]
const dist = (a, b) => { const p = dirOf(a.lat, a.lon), q = dirOf(b.lat, b.lon); return Math.acos(Math.min(1, Math.max(-1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) }
const by = Object.fromEntries(REGIONS.map(r => [r.id, r]))
const EXEMPT = new Set(['giant|forest', 'mills|meadow', 'lake|ruins'])

test('regions do not overlap', () => {
  for (let i = 0; i < REGIONS.length; i++) for (let j = i + 1; j < REGIONS.length; j++) {
    const a = REGIONS[i], b = REGIONS[j]
    if (EXEMPT.has(a.id + '|' + b.id) || EXEMPT.has(b.id + '|' + a.id)) continue
    // The museum's rear gallery overhangs the cove. Test its landward footprint on the carved bank.
    if (a.id==='lake' && b.id==='museum') {
      const centre=zv(region('museum'))
      assert.ok(!waterAt(centre))
      for(let k=0;k<32;k++) assert.ok(!waterAt(around(centre,.025,k*Math.PI/16)))
      continue
    }
    assert.ok(dist(a, b) >= a.r + b.r, `${a.id} overlaps ${b.id}`)
  }
})
test('open plots are clear', () => {
  for (const p of OPEN_PLOTS) for (const r of REGIONS) assert.ok(dist(p, r) >= p.r + r.r + 0.03, `plot ${p.lat},${p.lon} too close to ${r.id}`)
})
test('water chain runs downhill in latitude', () => {
  const ch = ['peak', 'cliff', 'terraces', 'village', 'lake', 'harbour']
  for (let i = 1; i < ch.length; i++) assert.ok(by[ch[i - 1]].lat > by[ch[i]].lat, `${ch[i - 1]} above ${ch[i]}`)
})
test('land above the sea', () => {
  for (const r of REGIONS) if (r.id !== 'harbour') assert.ok(r.lat - r.r > SEA_LAT, r.id)
})
test('museum sits on the lake shore', () => {
  const d = dist(by.museum, by.lake)
  assert.ok(d >= by.lake.r && d <= by.lake.r + 0.1, String(d))
})
test('six dig sites with the outdoor museum dig on the rise opposite the dock', () => {
  assert.equal(DIG_SITES.length, 6)
  DIG_SITES.forEach((s,i)=>{
    assert.equal(s.i,i)
    if(i===5){
      assert.equal(s.region,'museum')
      assert.ok(s.lat>by.museum.lat && dist(s,by.museum)>.18 && dist(s,by.museum)<.20)
      const shore=dist(s,by.lake)-by.lake.r
      assert.ok(shore>.075 && shore<.095)
     }else if(i===2){
      assert.equal(s.region,'ruins')
      const gap=dist(s,by.lake)-by.lake.r
      assert.ok(gap>.02 && gap<.045 && s.lon<by.ruins.lon)
    }else if(i===3){
      assert.equal(s.region,'harbour')
      assert.ok(dist(s,{lat:-.833,lon:1.227}) < .05, 'on the lighthouse headland')
    }else assert.ok(dist(s,by[s.region])<by[s.region].r,`site ${i}`)
  })
})
test('region() returns the Z shape', () => {
  const z = region('lake')
  assert.deepEqual(Object.keys(z).sort(), ['lat', 'lon', 'r', 'x', 'y', 'z'])
  assert.ok(Math.abs(Math.hypot(z.x, z.y, z.z) - 1) < 1e-9)
})
