import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, BoxGeometry, Mesh, MeshBasicMaterial, BackSide, ShaderMaterial, Color} from 'three'
import {createFindCue, lifted} from '../../src/collections/findCue.js'

test('glints clear dense ground and hug open finds', () => {
  for (const zone of ['meadow','forest']) assert.ok(lifted({zone}))
  for (const zone of ['lake','harbour','terraces','open']) assert.ok(!lifted({zone}))
  assert.ok(lifted({zone:'terraces',item:'rice'}))
})

test('a single depth-tested glint fades at prompts and restores shared materials', t => {
  const noop = () => {}
  t.after(() => { delete globalThis.document; delete globalThis.matchMedia; delete globalThis.Path2D })
  globalThis.document = {createElement:()=>({getContext:()=>({stroke:noop,fill:noop,beginPath:noop,arc:noop})})}
  globalThis.matchMedia = () => ({matches:true})
  globalThis.Path2D = class {}
  const cue = createFindCue()
  for (const ink of [new MeshBasicMaterial({side:BackSide,color:'#4a3a35'}),
    new ShaderMaterial({side:BackSide,uniforms:{uT:{value:.001},uCol:{value:new Color('#4a3a35')}}})]) {
    const a = new Group(), mesh = new Mesh(new BoxGeometry(.1,.2,.1),ink)
    a.add(mesh)
    const b = a.clone(), sp = {zone:'meadow',spin:.4}
    const update = (obj,night=0,prompt=false) => cue.update(sp,obj,.55,prompt,night,1,1)
    update(a)
    const sprite = a.children[1], day = sprite.material.opacity
    const originalWidth = sprite.scale.x
    const inkColor = mesh.material.uniforms?.uCol?.value || mesh.material.color
    const normal = inkColor.clone()
    cue.update(sp,a,.55,false,0,1,1,true,true)
    assert.ok(sprite.scale.x > originalWidth)
    assert.ok(inkColor.r > normal.r)
    assert.equal(a.children.length, 2)
    update(a)
    assert.equal(sprite.scale.x, originalWidth)
    assert.equal(sprite.material.depthTest,true)
    assert.equal(b.children[0].material,ink)
    assert.notEqual(mesh.material,ink)
    update(a,1)
    assert.ok(sprite.material.opacity < day)
    update(a,1,true)
    assert.equal(sprite.visible,false)
    update(b)
    assert.equal(mesh.material,ink)
    assert.equal(sprite.parent,b)
    cue.reset()
    assert.equal(sprite.parent,null)
    assert.equal(b.children[0].material,ink)
    mesh.geometry.dispose()
    ink.dispose()
  }
  cue.dispose()
})

test('finds without visible ink bring their own rim for the cue', async () => {
  await import('./_dom-stub.mjs')
  const {makeProp} = await import('../../src/props/kit.js')
  await import('../../src/props/items/heather.js')
  await import('../../src/props/items/glade.js')
  for (const id of ['heathSprigs','heathWhite','gladeShelf']) {
    const rim = makeProp(id,{rim:true}).children.find(m => m.userData.outline)
    assert.ok(rim?.geometry.attributes.position.count > 0, id)
    assert.ok(Number.isFinite(rim.geometry.attributes.normal.array[0]), id)
  }
})
