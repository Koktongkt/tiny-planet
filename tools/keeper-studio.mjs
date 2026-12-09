// Screenshot keeperstudio.html (vite on :5190). node tools/keeper-studio.mjs '[["out.png","?night#yaw=30"]]'
import {chromium} from 'playwright'
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const errs=[]
for(const [f,q] of JSON.parse(process.argv[2])){
  const p=await b.newPage({viewport:{width:1350,height:800},deviceScaleFactor:1});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()))
  await p.goto('http://localhost:5190/keeperstudio.html'+q);await p.waitForTimeout(6000);await p.screenshot({path:f});await p.close()}
console.log('ERR',errs.slice(0,3).join('\n'));await b.close()
