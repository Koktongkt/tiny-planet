// No audio imports in the action graph. Captions work even when audio is disabled.
const labels={
  chop:'Knife taps',stir:'Spoon stirs',sew:'Thread pulls',forge:'Hammer rings',dough:'Dough pats',
  display:'Display placed',paper:'Page turns',soil:'Earth shifts',wet:'Water flicks',sand:'Sand shifts',gravel:'Grit crunches',
  leaf:'Leaves rustle',grass:'Stems swish',stone:'Stone clicks',twig:'Twig snaps',wool:'Soft brushing',
  water:'Water splashes',mallet:'Wood taps',mill:'Grain grinds',sizzle:'Pan sizzles',
  bowl:'Ceramic clinks',cast:'Line swishes',reel:'Reel clicks',pour:'Liquid pours'
}
export const calmer=settings=>!!settings?.reduceMotion||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
export function activity(name,level=1,caption=labels[name],owner){
  if(!name||typeof window==='undefined')return
  try{window.__tpAudio?.activity?.(name,level,owner)}catch{/* Audio cannot interrupt an inventory transaction. */}
  captionActivity(caption)
}
export function captionActivity(caption){
  if(caption&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('tp-activity',{detail:caption}))
}
export function stopActivity(owner){
  try{if(owner)globalThis.__tpAudio?.stopActivity?.(owner)}catch{/* Optional output. */}
}
export function donationSound(count,ledger=false){
  if(count>0)activity(ledger?'paper':'display',.82,count===1?'Donation accepted':count+' donations accepted')
}
const material={
  branch:'twig',weight:'stone',chip:'stone',excavate:'stone',brush:'stone',scoop:'sand',
  gather:'grass',cut:'grass',fill:'pour',skim:'water',hive:'bowl',fleece:'wool',cup:'wool',pull:'soil'
}
export function pickupSound(kind,item){
  if(['hay','heather','white_heather','sea_holly','beach_grass'].includes(item))return 'grass'
  if(item==='bonnet')return 'soil'
  if(item==='shelf_mushroom')return 'twig'
  if(item==='ring_dust'||item==='sand_dollar')return 'sand'
  if(item==='cloudberry')return 'leaf'
  if(item==='apple'||item==='gold_apple')return 'wool'
  if(item==='firefly')return null
  if(item==='message'||item==='seedpack')return 'paper'
  if(item==='birch_sap')return 'pour'
  if(item==='birch_log')return 'mallet'
  if(item==='birch_bark'||item==='chestnut')return 'twig'
  if(item==='eggshell')return 'bowl'
  if(item==='keepsake')return 'display'
  if(item==='clay')return 'soil'
  if(item==='river_stone')return 'gravel'
  if(item==='seaweed')return 'water'
  if(item==='pinecone'||item==='acorn')return 'twig'
  if(item==='pebble'||item==='coin'||item==='relic_bowl')return 'stone'
  return material[kind]||'leaf'
}
const stations={
  Windmill:'mill','Mill worktable':'mill','Cottage kitchen':'pour','Apiary table':'pour',
  'Drying rack':'leaf','Spinning wheel':'wool','Dye pot':'pour','Village forge':'forge',
  Sawmill:'mallet',Kiln:'bowl','Ume’s worktable':'mill',Workbench:'mallet',
  'Tackle bench':'reel','Sewing table':'sew','Potting bench':'soil',Workshop:'mallet'
}
export const projectSound=r=>stations[r.station]||'mallet'
export const cookingSound=(r,step)=>({
  Chop:'chop',Slice:'chop',Knead:'dough',Grind:'mill',Rinse:'water',Season:'leaf',
  'Shape rice':'wool',Grill:'sizzle',Flip:'sizzle',Stir:'stir',Press:'dough',Bake:'mallet',
  Brew:'pour',Mix:'stir',Drizzle:'pour',Pour:'pour','Lift out':'mallet',Garnish:'leaf',
  Finish:'leaf',Serve:'bowl'
})[step]||null
