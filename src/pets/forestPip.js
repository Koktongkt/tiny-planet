// Only the scent trail moves Pip. Keep his normal acceleration and collision checks.
export function forestPose(cue,g){
  g.headTilt=.21*Math.sin(Math.PI*cue.u)**2
  g.tailWag=cue.i===4?.27:.78
  if(cue.i===4)g.sit=1
  else if(cue.action==='surprise'){
    g.hop=.026*Math.max(0,Math.sin(3*Math.PI*cue.u))*(cue.u<.34?1:0)
    g.headPitch=-.32;g.earBack=.65*(1-cue.u);g.tailWag=.41
  }else if(cue.action==='scent'&&cue.trail){
    g.sniff=1
    return cue.trail[cue.u<.42?0:1]
  }else if(cue.action==='bow')g.crouch=.47*Math.sin(Math.PI*cue.u)**2
  else if(cue.action==='sneeze'){
    const snap=Math.exp(-((cue.u-.65)**2)*240)
    g.headPitch=-.21+.67*snap;g.eyes=1-snap;g.hop=.016*snap
  }else if(['sniff','scent','forage'].includes(cue.action))g.sniff=1
  else if(cue.action==='tree'){g.headTilt=.33;g.headPitch=-.21}
  return null
}
