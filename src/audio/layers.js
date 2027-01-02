// Device mix preferences are independent of progress saves and survive save swaps.
export const layers = ['ambience', 'animals', 'villagers', 'footsteps', 'interface']
const key = 'tp-audio-layers-v1'
function read() {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}
export function levels(input) {
  return Object.fromEntries(layers.map(k => [k, Number.isFinite(input?.[k]) ? Math.max(0, Math.min(1, input[k])) : 1]))
}
let current = levels(read())
export const getLayers = () => ({ ...current })
export function setLayer(k, value) {
  if (!layers.includes(k) || !Number.isFinite(value)) return
  current = levels({ ...current, [k]: value })
  try { localStorage.setItem(key, JSON.stringify(current)) } catch { /* session only */ }
  globalThis.__tpAudio?.applyLayers?.()
}

export function effectLayer(name) {
  if (name === 'ember' || name === 'paddle') return 'ambience'
  if (name.startsWith('step_')) return 'footsteps'
  if (['bark','meow','paws','landing','fur','branch_flex','leaf_rustle'].includes(name)) return 'animals'
  if (name === 'talk' || name.startsWith('hmm')) return 'villagers'
  if (/^(ui_|photo_|story_|tut$|coin|shutter$|slip$|gift$|quest$|donate$|spark$|relic$|cook_perfect$)/.test(name)) return 'interface'
  return 'sfx'
}

// Keep the existing effects master for saved preferences. Ambient wildlife and
// close pet sounds use the same slider but retain their different acoustic paths.
export function connectLayers(ctx, master, muffle, sfx, amb) {
  const buses = { sfx }
  for (const k of layers) {
    const node = buses[k] = ctx.createGain()
    node.connect(k === 'ambience' ? master : sfx)
  }
  const wildlife = ctx.createGain()
  wildlife.connect(muffle)
  function apply() {
    for (const k of layers) buses[k].gain.setTargetAtTime(current[k], ctx.currentTime, 0.025)
    amb.gain.setTargetAtTime(current.ambience, ctx.currentTime, 0.025)
    wildlife.gain.setTargetAtTime(current.animals, ctx.currentTime, 0.025)
  }
  apply()
  return { buses, wildlife, apply }
}

// Output choices live on this device. A save swap must not change accessibility.
const outputKey='tp-audio-output-v1'
export function outputOptions(raw){
  return {mono:raw?.mono===true,gentle:raw?.gentle===true}
}
let output=outputOptions()
try{output=outputOptions(JSON.parse(localStorage.getItem(outputKey)))}catch{/* private browsing */}
export const getOutput=()=>({...output})
export function setOutput(k,v){
  if(!Object.hasOwn(output,k)||typeof v!=='boolean')return
  output={...output,[k]:v}
  try{localStorage.setItem(outputKey,JSON.stringify(output))}catch{/* session only */}
  globalThis.__tpAudio?.applyLayers?.()
}
export function resetLayers(){
  current=levels()
  try{localStorage.removeItem(key)}catch{/* session only */}
  globalThis.__tpAudio?.applyLayers?.()
}

// A single explicit speaker downmix includes even hard-panned sources.
export function applyOutput(node,limiter,trim){
  node.channelCountMode='explicit'
  node.channelCount=output.mono?1:2
  limiter.threshold.setTargetAtTime(output.gentle?-20:-10,node.context.currentTime,.04)
  // Compensate for automatic makeup gain in the Web Audio compressor.
  trim?.gain.setTargetAtTime(output.gentle ? .63 : 1,node.context.currentTime,.04)
}
export function crowdBalance(weight,talking,fishing,gentle=output.gentle){
  const busy=Math.max(0,Math.min(1,weight||0))
  const focus=talking?.32:fishing?.63:1
  return {market:busy*focus*(gentle?.48:.85),bed:(1-.18*busy)*(gentle?.73:1),
    incidental:(1-.26*busy)*(gentle?.68:1)}
}
