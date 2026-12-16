import test from 'node:test'
import assert from 'node:assert/strict'
import './_dom-stub.mjs'

globalThis.location={search:'?coast=D'}
const {coastalWood}=await import('../../src/world/coastalWood.js')
const {crossing,firstBoard,lastBoard}=await import('../../src/world/harbourPlan.js')
const {R}=await import('../../src/world.js')
const {MAT}=await import('../../src/props/kit.js')

test('entrance lights stay above the two inland posts and share the live dusk value',()=>{
  const dusk={value:0},deck=coastalWood(dusk)
  const shader={uniforms:{},vertexShader:'',fragmentShader:''}
  const material=deck.children[0].material
  assert.notEqual(material,MAT)
  material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.uPierDusk,dusk)
  const lights=shader.uniforms.uPierLights.value
  assert.equal(lights.length,2)
  for(const [i,index] of [firstBoard,lastBoard].entries()){
    const base=crossing[index],p=lights[i]
    assert.ok(Math.abs(p.length()-R-base.level-.274)<1e-6)
    assert.ok(p.dot(base.side)>.16)
    assert.ok(p.angleTo(base.n)*R<.4)
  }
})
