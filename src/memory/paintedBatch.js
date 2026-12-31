import { visualGeometry } from './visual.js'
import { BufferAttribute, BufferGeometry, StaticDrawUsage } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Only for a newly merged, fully painted static batch, before its first upload.
// Preserve the first appearance and draw order of every triangle. Compare all
// Float32 bits (including UVs, normals and painted seams), never a tolerance.
export function indexPaintedBatch(g, fromParts = false) {
  // Opt in only for fresh static parts. Follow the original corner stream,
  // hashing each painted source vertex once even if many faces use it.
  const source = fromParts === true && g.index?.array
  const vertices = g.attributes.position?.count
  const count = source ? source.length : vertices
  const attrs = Object.entries(g.attributes)
  if ((g.index && !source) || !count || count < 96 || g.groups.length || Object.keys(g.morphAttributes).length ||
      attrs.some(([, a]) => a.usage !== StaticDrawUsage || a.isInterleavedBufferAttribute ||
        a.isInstancedBufferAttribute || a.count !== vertices || !(a.array instanceof Float32Array))) return g

  const fields = attrs.map(([name, a]) => ({
    name, size: a.itemSize, bits: new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)
  }))
  const stride = fields.reduce((n, f) => n + f.size, 0)
  const Index = count < 65536 ? Uint16Array : Uint32Array
  const order = new Index(count)
  const unique = vertices > 65535 ? new Uint32Array(count) : new Index(count)
  const mapped = source && new Index(vertices)
  // Open addressing keeps temporary storage linear without per-vertex keys.
  const slots = new Uint32Array(2 ** Math.ceil(Math.log2(Math.min(vertices, count) * 1.5)))
  const mask = slots.length - 1
  function same(i, j) {
    for (let k = 0; k < fields.length; k++) {
      const { bits, size } = fields[k]
      for (let b = 0; b < size; b++) if (bits[i * size + b] !== bits[j * size + b]) return false
    }
    return true
  }
  let used = 0
  for (let corner = 0; corner < count; corner++) {
    const i = source ? source[corner] : corner
    if (source && mapped[i]) { order[corner] = mapped[i] - 1; continue }
    let h = 0
    for (let k = 0; k < fields.length; k++) {
      const { bits, size } = fields[k]
      for (let b = 0; b < size; b++) h = Math.imul(h ^ bits[i * size + b], 16777619)
    }
    let slot = (h ^ (h >>> 16)) & mask
    while (slots[slot] && !same(i, unique[slots[slot] - 1])) slot = (slot + 1) & mask
    if (!slots[slot]) {
      unique[used] = i
      slots[slot] = ++used
    }
    if (source) mapped[i] = slots[slot]
    order[corner] = slots[slot] - 1
  }
  const index = used < 65536 && count >= 65536 ? new Uint16Array(order) : order
  if (used * stride * 4 + index.byteLength >= count * stride * 4) return g

  for (const { name, bits, size } of fields) {
    const packed = new Uint32Array(used * size)
    for (let i = 0; i < used; i++) {
      for (let b = 0; b < size; b++) packed[i * size + b] = bits[unique[i] * size + b]
    }
    g.setAttribute(name, new BufferAttribute(new Float32Array(packed.buffer), size, g.attributes[name].normalized))
  }
  // Orbit eligibility uses the original vertex count even after compaction.
  g.userData.flatVertexCount = count
  g.setIndex(new BufferAttribute(index, 1))
  return visualGeometry(g)
}

// three's mergeVertices for a non-indexed float geometry, with the same rounding, order and output. It writes no text key
// per vertex, which made most of the garbage of building the world's plants and trees.
export function weld(g, tolerance = 1e-4) {
  const attrs = Object.entries(g.attributes), count = g.attributes.position.count
  const stride = attrs.reduce((n, [, a]) => n + a.itemSize, 0), scale = 10 ** Math.log10(1 / tolerance), half = tolerance * .5 * scale
  const keys = new Int32Array(count * stride), slots = new Uint32Array(2 ** Math.ceil(Math.log2(count * 1.5 + 2))), mask = slots.length - 1
  let at = 0
  for (const [, { array, itemSize }] of attrs) {
    for (let i = 0; i < count; i++) for (let b = 0; b < itemSize; b++) keys[i * stride + at + b] = ~~(array[i * itemSize + b] * scale + half)
    at += itemSize
  }
  const order = new Uint32Array(count), unique = new Uint32Array(count)
  const same = (i, j) => { for (let k = 0; k < stride; k++) if (keys[i * stride + k] !== keys[j * stride + k]) return false; return true }
  let used = 0
  for (let i = 0; i < count; i++) {
    let h = 0
    for (let k = 0; k < stride; k++) h = Math.imul(h ^ keys[i * stride + k], 16777619)
    let slot = (h ^ (h >>> 16)) & mask
    while (slots[slot] && !same(i, unique[slots[slot] - 1])) slot = (slot + 1) & mask
    if (!slots[slot]) { unique[used] = i; slots[slot] = ++used }
    order[i] = slots[slot] - 1
  }
  const out = new BufferGeometry()
  for (const [name, { array, itemSize, normalized }] of attrs) {
    const packed = new Float32Array(used * itemSize)
    for (let i = 0; i < used; i++) for (let b = 0; b < itemSize; b++) packed[i * itemSize + b] = array[unique[i] * itemSize + b]
    out.setAttribute(name, new BufferAttribute(packed, itemSize, normalized))
  }
  out.setIndex(new BufferAttribute(used > 65535 ? order : new Uint16Array(order), 1))
  return out
}

// Only for a static body and its permanently paired uniform ink mesh.
// The body index preserves source corner order, so skipping uninked parts
// gives the exact original ink triangles without a second set of vertices.
export function pairStaticInk(body,parts) {
  const p=body.attributes.position
  const count=parts.reduce((n,part)=>n+(part.out?part.geo.attributes.position.count:0),0)
  const order=new (p.count>65535?Uint32Array:Uint16Array)(count)
  let start=0,write=0
  for(const part of parts){
    const end=start+part.geo.attributes.position.count
    if(part.out)for(let i=start;i<end;i++)order[write++]=body.index?body.index.array[i]:i
    start=end
  }
  const ink=new BufferGeometry()
  ink.setAttribute('position',p)
  ink.setAttribute('normal',body.attributes.normal)
  if(body.attributes.hinge)ink.setAttribute('hinge',body.attributes.hinge) // moving leaves: the ink bends with them
  ink.setIndex(new BufferAttribute(order,1))
  ink.userData.flatVertexCount=count
  return ink
}

// The cottage's static batch (src/home/kit.jsx): its bodies as one mesh and all their ink as an index into the same vertices.
// bodies and inks are meshes; copy(mesh) returns its geometry in the batch's space. An ink without a paired body brings its own
// vertices, kept past the end of the body's, where no body triangle reaches them. Null when the bodies cannot merge.
export function mergeWithInk(bodies,inks,copy) {
  const owner=(ink)=>bodies.findIndex(b=>b.geometry.attributes.position===ink.geometry.attributes.position&&b.matrixWorld.equals(ink.matrixWorld))
  const parts=bodies.map(copy), body=mergeGeometries(parts,false)
  parts.forEach(g=>g.dispose())
  if(!body?.index)return null
  const starts=[]
  let total=0
  for(const b of bodies){starts.push(total);total+=b.geometry.attributes.position.count}
  const pieces=inks.map(ink=>{
    const at=owner(ink)
    if(at>=0)return {index:ink.geometry.index.array,start:starts[at]}
    const own=copy(ink),piece={own,index:own.index.array,start:total}
    total+=own.attributes.position.count
    return piece
  })
  if(total>body.attributes.position.count)for(const [name,a] of Object.entries(body.attributes)){
    const grown=new a.array.constructor(total*a.itemSize)
    grown.set(a.array)
    for(const {own,start} of pieces)if(own?.attributes[name])grown.set(own.attributes[name].array,start*a.itemSize)
    body.setAttribute(name,new BufferAttribute(grown,a.itemSize,a.normalized))
  }
  const order=new (total>65535?Uint32Array:Uint16Array)(pieces.reduce((n,p)=>n+p.index.length,0))
  let write=0
  for(const {index,start} of pieces)for(let i=0;i<index.length;i++)order[write++]=index[i]+start
  pieces.forEach(p=>p.own?.dispose())
  const ink=new BufferGeometry()
  ink.setAttribute('position',body.attributes.position)
  ink.setAttribute('normal',body.attributes.normal)
  ink.setIndex(new BufferAttribute(order,1))
  return {body,ink}
}
