// Opt-in diagnostics. Observe actual Three.js submissions, including groups,
// instancing and depth draws. Never infer visible counts from scene.traverse().
export function initProfile() {
  window.__snap = 1
  const roots = window.__profileRoots = new Set()
  let id = 0
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true, inject: () => ++id,
    onCommitFiberRoot(_, root) { roots.add(root) },
    onCommitFiberUnmount() {}, onPostCommitFiberRoot() {},
  }
}

// Self-contained so Playwright can install it in the production page.
export function startCapture(frameCount, host = globalThis) {
  const { gl, batches, villagers } = host.__profileScene
  const { info, renderBufferDirect: draw } = gl
  const reset = info.reset
  const frames = host.__profileFrames = []
  const owners = new WeakMap(), people = new WeakMap(), tiers = new WeakMap()
  for (const v of villagers) if (v.obj) people.set(v.obj, v.key)
  for (const batch of batches) {
    for (const key of ['mesh', 'lo', 'lo2', 'hull']) {
      if (batch[key]) tiers.set(batch[key], { tier: batch.orbit ? 'orbit' : key, foliage: !!batch.foliage })
    }
  }
  // Label both declarative shapes and children of imperative primitive groups.
  function visit(fiber, names) {
    for (let f = fiber; f; f = f.sibling) {
      const type = f.type
      const name = typeof type === 'function' ? type.displayName || type.name : type?.render?.name
      const path = name ? [...names, name] : names
      if (f.stateNode?.isObject3D) owners.set(f.stateNode, path)
      if (f.child) visit(f.child, path)
    }
  }
  for (const root of host.__profileRoots) visit(root.current, [])
  const labels = new WeakMap()
  function describe(object) {
    if (labels.has(object)) return labels.get(object)
    let path, actor, region
    for (let n = object; n; n = n.parent) {
      path ??= owners.get(n)
      actor ??= people.get(n)
      region ??= n.userData?.memoryRegion
    }
    const label = { id: object.id, path: path?.join('/') || '', actor, region, name: object.name,
      skinned: !!object.isSkinnedMesh, ...tiers.get(object) }
    labels.set(object, label)
    return label
  }
  let rows = null
  gl.renderBufferDirect = function(camera, scene, geometry, material, object, group) {
    const before = info.render.triangles, calls = info.render.calls
    const result = draw.apply(this, arguments)
    if (rows && info.render.calls > calls) {
      const u = material.uniforms
      const shadow = !!(material.isMeshDepthMaterial || material.isMeshDistanceMaterial) && camera !== host.__camera
      const ink = material.side === 1 && !!(u?.thickness || u?.uT || u?.uThickness)
      rows.push({ ...describe(object), pass: shadow ? 'shadow' : ink ? 'outline' : 'colour',
        material: material.name || material.type, geometry: geometry.id, instances: object.isInstancedMesh ? object.count : 1,
        tris: info.render.triangles - before, calls: info.render.calls - calls })
    }
    return result
  }
  info.reset = function() {
    // Drop the partial frame at installation. Stats publishes before reset.
    if (rows) frames.push({ calls: host.__calls, tris: host.__tris, rows })
    if (frames.length >= frameCount) {
      gl.renderBufferDirect = draw
      info.reset = reset
    }
    rows = []
    return reset.apply(this, arguments)
  }
}

export function category(row) {
  const p = row.path
  if (row.actor || /\bWalker\b/.test(p)) return 'Villagers'
  if (/Traveller|ChibiHer|PlayerRig/.test(p)) return 'Player'
  if (/Monkey|Turtle|Macaque|Rabbit|Squirrel|Fox|Duck|Frog|FishShadow|Seagull|Dragonfl|Butterfl|Sheep|CatRig|Mochi|PetDog|\bDog\b|\bCat\b|Birds|Wildlife|Quadruped|Crabs|Fireflies|Flock|Bunnies|Deer|PipRig|BeeSwarm/.test(p)) return 'Animals'
  if (row.foliage || /Vegetation|Tree|Grass|Grove|Orchard|Camphors|Flower|ForestDensity|Bush|Shrub|Fern|Sapling|Canopy|Clover|Foliage|PlantBatch|Mushroom|Reeds/.test(p)) return 'Vegetation'
  if (/House|Cottage|Windmill|Watermill|MeadowMill|Workshop|Lighthouse|Museum|Station|Bakery|HomeLayer|Storefront|Shrine|Cabin|Stall|Hut|Pavilion/.test(p)) return 'Buildings'
  if (/Ground|Terrain|WaterCap|SeaL?\b|ShoreWater|Stream|RiverFalls|LakeSurface|Ocean|Sky\b|Clouds/.test(p)) return 'Terrain, sky and water'
  return 'Other / mixed'
}

export function reconcile(frame) {
  const totals = {}
  let tris = 0, calls = 0
  for (const row of frame.rows) {
    const name = category(row)
    const group = totals[name] ??= { colour: 0, outline: 0, shadow: 0, calls: 0 }
    group[row.pass] += row.tris
    group.calls += row.calls
    tris += row.tris
    calls += row.calls
  }
  if (calls !== frame.calls || tris !== frame.tris || !calls || !tris) {
    throw Error('Draws do not match Stats: ' + JSON.stringify({ calls, tris, expected: [frame.calls, frame.tris] }))
  }
  return totals
}
