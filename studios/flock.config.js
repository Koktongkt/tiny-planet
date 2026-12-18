// Review only. Run vite build and vite preview with --config studios/flock.config.js
// ?enter&out&nosave&t=day&fastboot&touch=0&flockCam for the group camera.
import base from '../vite.config.js'

function swap(code,from,to){
  if(!code.includes(from))throw Error('Sheep studio needs an updated hook for '+from)
  return code.replace(from,to)
}
const review={
  name:'sheep-review',
  enforce:'pre',
  transform(code,id){
    if(id.endsWith('/src/game/World.jsx')){
      code=swap(code,code.match(/ {4}for \(const s of sheep\) if \(available[^\n]+/)[0],'    // CloudFlock registers the animal prompts through NEAR.')
      code=swap(code,'{sheep.map((s, i) => <Sheep key={i} i={i} sheep={sheep} />)}','<CloudFlock game={GAME} sheep={sheep}/>')
      return "import CloudFlock from '../../studios/CloudFlock.jsx'\n"+code
    }
    if(id.endsWith('/src/world/MeadowField.jsx')){
      code=swap(code,'const U = { uTime:', 'const U = { uFlock: {value: window.flockGrass=Array.from({length:4},()=>new THREE.Vector3())}, uTime:')
      code=swap(code,'uniform vec3 uCam;', 'uniform vec3 uCam; uniform vec3 uFlock[4];')
      return swap(code,'vGust = mg_band * mg_h;', `
        float room=1.;
        for(int j=0;j<4;j++)room=min(room,smoothstep(.14,.36,distance(uFlock[j],mg_wp.xyz)));
        transformed.y*=mix(.30,1.,room);
        vGust = mg_band * mg_h;`)
    }
    if(id.endsWith('/src/pets/Dog.jsx')){
      code=swap(code,'const restingTogether=perch',`const flockCue=P.cloudDog?.(D,g,dt,intent==='follow'&&!HOME.inside&&!TALK.open)
    const restingTogether=flockCue || perch`)
      code=swap(code,'if(restingTogether){',`if(flockCue){
      target=flockCue.target;face=flockCue.face;spd=flockCue.speed;arrive=.018;still=true
      if(!target)D.speed=0
    }else if(restingTogether){`)
      code=swap(code,'if (sheep && D.barkCD','if (!P.cloudDog && sheep && D.barkCD')
      return code
    }
    if(id.endsWith("/src/act.js"))return swap(code,"const e = (performance.now() - ACT.t0) / 1000, k =", "const e = ACT.kind==='cloudCare' ? ACT.careTime || 0 : (performance.now() - ACT.t0) / 1000, k =")
    if(id.endsWith('/src/GhibliPerson.jsx')){
      code=swap(code,"if (st.cartGrips) holdCartGrips(B,S,st.cartGrips)","if(st.act==='sit')st.meadowPose?.(B,t,st.actW)\n    if (st.cartGrips) holdCartGrips(B,S,st.cartGrips)")
      return swap(code,'if (st.cartGrips) holdCartGrips(B,S,st.cartGrips)','if (st.cartGrips) holdCartGrips(B,S,st.cartGrips)\n    if(st.act==="cloudCare")st.cloudReach?.(B,S,st.actW)')
    }
    if(id.endsWith('/src/App.jsx')){
      code=swap(code,"tickAct(PST)","PST.meadowPose=P.marketSeat?.pose\n    tickAct(PST)")
      code=swap(code,'const mi = moveIntent(KEYS, PAD)','const mi = moveIntent(KEYS, PAD)\n  if(mi.mag||P.target)P.cancelCloud?.()')
      code=swap(code,"if (VIEW.mode === 'follow') {\n      const cz", "if (!window.sheepCamera && VIEW.mode === 'follow') {\n      const cz")
      code=swap(code,"else if (VIEW.mode === 'zone' || VIEW.mode === 'lineup')", "else if (window.sheepCamera || VIEW.mode === 'zone' || VIEW.mode === 'lineup')")
      return swap(code, " : ZVIEWS[window.harbourView||q.get('z')] || ZVIEWS.lake", " : window.sheepCamera || ZVIEWS[window.harbourView||q.get('z')] || ZVIEWS.lake")
    }
  }
}
export default {...base,plugins:[review,...base.plugins],build:{...base.build,outDir:'node_modules/.flock-review'}}
