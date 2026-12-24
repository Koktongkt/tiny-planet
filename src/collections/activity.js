// No audio imports in the action graph. Captions work even when audio is disabled.
const labels={
  leaf:'Leaves rustle',grass:'Stems swish',stone:'Stone clicks',twig:'Twig snaps',wool:'Soft brushing',
  water:'Water splashes',mallet:'Wood taps',mill:'Grain grinds',sizzle:'Pan sizzles',
  bowl:'Ceramic clinks',cast:'Line swishes',reel:'Reel clicks',pour:'Liquid pours'
}
export const calmer=settings=>!!settings?.reduceMotion||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
export function activity(name,level=1,caption=labels[name]){
  if(!name||typeof window==='undefined')return
  try{window.__tpAudio?.activity?.(name,level)}catch{/* Audio cannot interrupt an inventory transaction. */}
  if(caption)window.dispatchEvent(new CustomEvent('tp-activity',{detail:caption}))
}
const material={
  branch:'twig',weight:'stone',chip:'stone',excavate:'stone',brush:'stone',scoop:'mill',
  gather:'grass',cut:'grass',fill:'pour',skim:'water',hive:'bowl',fleece:'wool',cup:'wool',pull:'grass'
}
export function pickupSound(kind,item){
  if(item==='firefly')return null
  if(item==='seaweed')return 'water'
  if(item==='pinecone'||item==='acorn')return 'twig'
  if(item==='pebble'||item==='coin'||item==='relic_bowl')return 'stone'
  return material[kind]||'leaf'
}
const stations={
  Windmill:'mill','Mill worktable':'mill','Cottage kitchen':'pour','Apiary table':'pour',
  'Drying rack':'leaf','Spinning wheel':'wool','Dye pot':'pour','Village forge':'stone',
  Sawmill:'mallet',Kiln:'bowl','Ume’s worktable':'mill',Workbench:'mallet',
  'Tackle bench':'reel','Sewing table':'wool','Potting bench':'grass',Workshop:'mallet'
}
export const projectSound=r=>stations[r.station]||'mallet'
export const cookingSound=(r,step)=>({
  Chop:'mallet',Slice:'twig',Knead:'wool',Grind:'mill',Rinse:'water',Season:'leaf',
  'Shape rice':'wool',Grill:'sizzle',Flip:'sizzle',Stir:'bowl',Press:'wool',Bake:'mallet',
  Brew:'pour',Mix:'bowl',Drizzle:'pour',Pour:'pour','Lift out':'mallet',Garnish:'leaf',
  Finish:'leaf',Serve:'bowl'
})[step]||null

// Contact is clocked by the fishing simulation so hidden tabs never replay a backlog.
export function anglingCues(play=activity){
  let cast=false,nextReel=0
  return (s,prior,castSeconds)=>{
    if(!cast&&s.state==='cast'&&s.t>=.45*castSeconds&&s.t<.85*castSeconds){
      cast=true
      play('cast',.75)
    }
    if(prior!==s.state){
      if(s.state==='wait')play('water',.6,'Float lands')
      if(s.state==='bite')play('water',.52,'Fish bites')
      if(s.state==='caught')play('water',.86,'Fish lands')
    }
    if(s.state==='reel'&&s.holding&&s.t>=nextReel){
      play('reel',.49,nextReel===0?'Reel clicks':null)
      nextReel=s.t+.61
    }
  }
}
