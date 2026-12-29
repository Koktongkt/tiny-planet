// What each moment of a cast is called, for captions, and the sound of the ones the water does not make itself.
// Splashes are heard where they are drawn (art/fish/waterView.js), so those have no sound here.
const cues={
  cast:['cast',.75,'Line swishes'],wait:['water',.58,'Float lands'],
  twitch:['water',.3,'Float hops'],startle:['water',.62,'Fish darts off'],
  bite:[null,0,'Fish bites'],reel:[null,0,'Hooked'],
  run:[null,0,'Fish runs'],bolt:[null,0,'Line races out'],dive:[null,0,'Fish dives'],
  leap:[null,0,'Fish rushes up'],jump:[null,0,'Fish leaps'],splash:[null,0,'Fish splashes down'],caught:[null,0,'Fish lands'],
  slipped:[null,0,'Fish slips away'],
  lurk:['water',.34,'A big shadow circles'],snatch:[null,0,'The big one takes it']
}
export function fishingCue(event,session){
  const [sound,level,caption]=cues[event]||[null,0]
  return {sound,level:level*(session.quiet ? .32 : 1),caption}
}
/** How the reel and the water should sound right now, each 0..1: [winding in, line running out, the fish swimming]. */
export function fishingFlow(s){
  const run=s.run,spin=Math.min(1,s.rate/2.2)
  if(s.state==='cast')return [0,s.quiet||s.t<.3?0:.5*Math.max(0,1-(s.t-.3)/.75),0]
  if(s.state==='lift')return [0,0,.22]
  if(s.state!=='reel'||s.air)return [0,0,0]
  // A long run screams off the reel. Any other run slips line only while she lets it.
  const out=!run||run.way==='leap'?0:run.way==='bolt'?.5+.5*Math.min(1,s.out):.6*(1-run.against)
  const swim=run?(run.way==='dive'?.2:.45+.55*run.stamina):.15*spin
  return s.quiet?[0,0,swim*.32]:[spin>.04?.35+.65*spin:0,out,swim]
}
