/* global window */
import process from 'node:process'
import console from 'node:console'
// Run against the Vite development server. Include the exact end pose of every clip.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const fps=20
const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  for(const mode of ['desktop','touch']){
    const page=await browser.newPage({viewport:{width:128,height:128}})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.goto((process.argv[2]||'http://localhost:5173')+'/masaru-motion.html?manual&'+mode)
    await page.waitForFunction(()=>!!window.frame)
    const names=await page.evaluate(()=>Object.keys(window.clips))
    assert.equal(names.length,28)
    for(const name of names){
      const r=await page.evaluate(([name,fps])=>{
        const end=window.clips[name],rows=[]
        for(let i=0;i<=Math.ceil(fps*end);i++){
          rows.push(window.frame(name,Math.min(i/fps,end),1/fps,false)[0])
        }
        return rows
      },[name,fps])
      const max=i=>Math.max(...r.map(x=>x[i])),min=i=>Math.min(...r.map(x=>x[i])),delta=i=>max(i)-min(i)
      assert(r.flat().every(Number.isFinite))
      // Only sample the wrist and elbow during the two lines of writing.
      const strokes=r.filter(row=>row[23]!==0)
      const span=i=>Math.max(...strokes.map(row=>row[i]))-Math.min(...strokes.map(row=>row[i]))
      const writing=strokes.length>40&&span(23)>.015&&span(24)>.012&&max(22)<.003&&max(12)===1&&max(13)===1&&max(14)<1e-6&&r.at(-1)[13]===0&&r.at(-1)[12]===0
      const ok={
        walk:delta(6)>25&&max(7)>.95&&r.at(-1)[7]<.01&&delta(19)>.35&&delta(20)>.5,
        breeze:delta(3)>.01&&delta(2)>.01,look:delta(1)>.6,glasses:delta(4)>.8,pockets:delta(4)>.4&&delta(5)>.25,
        wave:max(8)===1&&delta(4)>.1,bow:delta(3)>.35,listen:delta(0)>.12&&delta(1)>.19,sit:delta(20)>1.3&&Math.abs(r.at(-1)[20])<.3,
        note:r.slice(33,38).every(row=>row[18]<.074)&&delta(18)>.015,ledger:writing,content:max(8)===1,focus:min(9)<0&&max(16)>.4,confused:max(9)>.004&&delta(2)>.1,surprise:max(15)===1,shy:max(11)>1&&delta(4)>.4,sleepy:min(10)===0&&delta(5)>.6,laugh:max(8)===1&&delta(3)>.1,
        opening:max(25)===2&&max(26)<.003,
        sweep:min(25)===2&&max(26)<.006&&delta(4)>.1,
        restock:max(25)===1&&max(26)<.003&&delta(5)>.25,
        straighten:max(25)===1&&max(26)<.003&&max(17)>.08&&delta(20)>.12,
        inventory:writing&&max(25)===1&&max(26)<.003,
        wrap:max(25)===2&&max(26)<.003&&delta(4)>.3&&delta(5)>.3,
        serve:max(25)===1&&max(26)<.003&&r[66][18]<.074&&r.every(row=>row[28]>.244||row[27]>=.2249)&&max(8)===1,
        delivery:r.slice(0,112).every(row=>row[25]===2)&&r.at(-1)[25]===0&&max(26)<.003&&max(17)>.39&&delta(20)>.2,
        closing:writing&&max(25)===2&&max(26)<.003,
        pencil:writing&&max(15)===1&&max(11)>1&&max(8)===1
      }
      assert.ok(ok[name],mode+' / '+name)
      assert.deepEqual(errors,[])
      console.log(mode,name,r.length,'samples passed')
    }
    for(const kind of ['bread','noodles','tea','seeds','produce','curiosity','pip','show','extra','doze']){
      const rows=await page.evaluate(kind=>{
        const end=kind==='pip'?92:kind==='doze'?58:['show','extra'].includes(kind)?68:112
        return Array.from({length:end+1},(_,i)=>window.companyFrame(kind,i/20,i===32))
      },kind)
      assert.ok(rows.flat().every(Number.isFinite),kind)
      const span=i=>Math.max(...rows.map(r=>r[i]))-Math.min(...rows.map(r=>r[i]))
      if(['bread','noodles','tea','seeds'].includes(kind))assert.ok(span(29)>.05&&span(4)>.1,kind)
      if(kind==='tea')assert.ok(span(30)>.4)
      if(kind==='pip')assert.ok(span(20)>.5&&span(3)>.3)
      if(kind==='show'||kind==='extra')assert.ok(span(29)>.02&&span(5)>.1)
      if(kind==='doze')assert.ok(span(10)>.9&&span(15)>.9)
      if(kind==='produce'||kind==='curiosity')assert.ok(span(0)>.2)
      assert.deepEqual(errors,[])
      console.log(mode,kind,rows.length,'samples passed')
    }
    await page.close()
  }
}finally{await browser.close()}
