import { BackSide, Box3, CanvasTexture, Color, Matrix4, Sprite, SpriteMaterial, SRGBColorSpace, MathUtils } from 'three'

// One cue for the whole outdoor scene. A sits on the object, B clears nearby blades.
export function lifted(sp) {
  return sp.zone === 'meadow' || sp.zone === 'forest' || sp.item === 'reed' || sp.item === 'rice'
}

function star() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const c = canvas.getContext('2d')
  c.fillStyle = '#fffce1'
  c.strokeStyle = '#a27b43'
  c.lineWidth = 3
  c.lineJoin = 'round'
  c.shadowColor = '#ffe78a'
  c.shadowBlur = 10
  const path = new Path2D('M46 8 Q50 42 78 46 Q51 50 46 86 Q41 50 14 46 Q41 42 46 8Z')
  c.stroke(path)
  c.fill(path)
  c.beginPath()
  c.arc(78, 18, 5, 0, Math.PI * 2)
  c.fill()
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  const sprite = new Sprite(new SpriteMaterial({map, transparent:true, depthWrite:false, toneMapped:false}))
  sprite.raycast = () => {}
  sprite.name = 'Find glint'
  return sprite
}

export function createFindCue() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ivory = new Color('#ffeaab'), box = new Box3(), part = new Box3(), inverse = new Matrix4(), local = new Matrix4()
  const materials = new Map(), changed = []
  let sprite, active, fade = 0, alpha = 0, top = 0
  function reset() {
    sprite?.removeFromParent()
    for (const mesh of changed) mesh.material = materials.get(mesh.material)?.original || mesh.material
    changed.length = 0
    active = null
    fade = alpha = 0
  }
  function bind(group) {
    group.updateWorldMatrix(true,true)
    inverse.copy(group.matrixWorld).invert()
    box.makeEmpty()
    group.traverseVisible(mesh => {
      if (!mesh.isMesh || mesh.userData.olMine) return
      const original = mesh.material
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      box.union(part.copy(mesh.geometry.boundingBox).applyMatrix4(local.multiplyMatrices(inverse, mesh.matrixWorld)))
      if (original.side !== BackSide || !(original.uniforms?.uCol || original.color)) return
      let pair = materials.get(original)
      if (!pair) {
        pair = {original, rim:original.clone()}
        materials.set(original,pair)
        materials.set(pair.rim,pair)
      }
      mesh.material = pair.rim
      changed.push(mesh)
    })
    if (box.isEmpty()) return
    top = box.max.y
    sprite ||= star()
    group.add(sprite)
    active = group
  }
  return {
    update(sp, group, distance, prompt, night, now, dt, calm=false, focused=false) {
      if (group !== active) {
        reset()
        if (group) bind(group)
      }
      if (!active) return
      const high = lifted(sp)
      const strength = 1 - MathUtils.smoothstep(distance,.56,1.75)
      const ease = 1 - Math.exp(-12*dt)
      fade += (strength - fade)*ease
      alpha += ((prompt ? 0 : strength) - alpha)*ease
      const peak = still || calm ? .55 : ((1+Math.cos(now*1.35+sp.spin))*.5)**6
      const light = fade*(1-night*(focused ? .35 : .53))
      for (const mesh of changed) {
        const pair = materials.get(mesh.material)
        if (!pair || pair.rim !== mesh.material) continue
        const {original,rim} = pair
        const color = rim.uniforms?.uCol?.value || rim.color
        color.lerpColors(original.uniforms?.uCol?.value || original.color, ivory, light*(focused ? .86 : .63))
        if (rim.uniforms?.uT) rim.uniforms.uT.value = original.uniforms.uT.value + (rim.userData.rim || .0032)*light
      }
      sprite.visible = alpha > .025
      sprite.position.set(0,top + (high ? .066 : .006),0)
      sprite.scale.setScalar((high ? .092 : .066)*(.87+.13*peak)*(focused ? 1.32 : 1))
      sprite.material.opacity = alpha*(.71+.29*peak)*(1-night*.32)
    },
    reset,
    dispose() {
      reset()
      for (const [key,pair] of materials) if (key === pair.original) pair.rim.dispose()
      materials.clear()
      sprite?.material.map.dispose()
      sprite?.material.dispose()
    }
  }
}
