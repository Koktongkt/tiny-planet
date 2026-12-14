import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { playerBody, playerBob, curlHem } from '../../src/art/chibi/playerFit.js'

test('fitting keeps authored dimensions and grip anchors intact',()=>{
  const base=Object.freeze({H:.5,armR:Object.freeze([1,1,1]),armL:[.06,.07],foot:1})
  const fit=playerBody(base)
  assert.equal(fit.H,base.H)
  assert.deepEqual(fit.armL,base.armL)
  assert.deepEqual(base.armR,[1,1,1])
  assert.ok(fit.armR.every(r=>Math.abs(r-1)<=.0351))
  assert.equal(fit.thumbDetail,2)
})

test('both bob fits curl the nape without shifting the crown or fringe',()=>{
  for (const strength of [.5,1]) {
    const hair=playerBob(strength)
    assert.ok(hair.baseY(0)>hair.baseY(Math.PI))
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute([0,.06,-.01,0,-.05,.07,0,-.05,-.07],3))
    g.setAttribute('aSkin',new Float32BufferAttribute([0,0,0],1))
    const old=g.attributes.position.array.slice()
    curlHem(g,strength)
    const next=g.attributes.position.array
    assert.deepEqual(next.slice(0,6),old.slice(0,6))
    assert.ok(next[8]<old[8])
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
  }
})
