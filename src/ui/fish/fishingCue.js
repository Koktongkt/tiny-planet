// One sound per handline transition. The old bobber still uses hooks.js.
const cues={
  cast:['cast',.75,'Line swishes'],wait:['water',.58,'Float lands'],
  twitch:['water',.3,'Float hops'],startle:['water',.62,'Fish darts off'],
  bite:['wet',.62,'Fish bites'],reel:['wet',.7,'Hooked'],
  run:['water',.74,'Fish runs'],bolt:['water',.8,'Fish makes a long run'],dive:['water',.5,'Fish dives'],
  leap:['water',.4,'Fish rushes up'],jump:['water',.8,'Fish leaps'],splash:['water',1,'Fish splashes down'],caught:['water',.86,'Fish lands'],
  slipped:['wet',.5,'Fish slips away']
}
export function fishingCue(event,session){
  const [sound,level,caption]=cues[event]||[null,0]
  const size=['caught','run','bolt','jump','splash'].includes(event)?Math.min(1.18,.8+(session.size||20)/120):1
  return {sound,level:level*size*(session.quiet ? .32 : 1),caption}
}
