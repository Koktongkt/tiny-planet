/* global process, console, window */
import {chromium} from 'playwright'
import {build} from 'esbuild'
const bundle=await build({entryPoints:['studios/checkWildlife.js'],bundle:true,write:false})
const b=await chromium.launch({executablePath:process.env.PW_CHROMIUM,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>console.log(e.stack?.slice(0,600)))
await p.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
await p.goto('http://localhost/?nosave&touch=1')
await p.addScriptTag({content:bundle.outputFiles[0].text})
console.log(await p.evaluate(()=>window.verifyWildlife()))
}finally{await b.close()}
