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
    if(id.endsWith('/src/App.jsx')){
      code=swap(code,'useIdleSlot(i, modelMark), ref','useIdleSlot(i, modelMark) || q.has("flockCam"), ref')
      code=swap(code,"if (VIEW.mode === 'follow') {\n      const cz", "if (!window.sheepCamera && VIEW.mode === 'follow') {\n      const cz")
      code=swap(code,"else if (VIEW.mode === 'zone' || VIEW.mode === 'lineup')", "else if (window.sheepCamera || VIEW.mode === 'zone' || VIEW.mode === 'lineup')")
      return swap(code, " : ZVIEWS[window.harbourView||q.get('z')] || ZVIEWS.lake", " : window.sheepCamera || ZVIEWS[window.harbourView||q.get('z')] || ZVIEWS.lake")
    }
  }
}
export default {...base,define:{...base.define,'import.meta.env.VITE_FLOCK_REVIEW':'"1"'},plugins:[review,...base.plugins],build:{...base.build,outDir:'node_modules/.flock-review'}}
