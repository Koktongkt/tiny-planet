import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

test('game code never imports preview studios',()=>{
  const dependencies=[]
  function scan(dir){
    for(const entry of readdirSync(dir,{withFileTypes:true})){
      const file=join(dir,entry.name)
      if(entry.isDirectory())scan(file)
      else if(/\.[jt]sx?$/.test(file)){
        const code=readFileSync(file,'utf8')
        for(const [,path] of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"`]([^'"`]+)['"`]/g)){
          if(/(^|\/)studios\//.test(path)) dependencies.push([file,path])
        }
      }
    }
  }
  scan(fileURLToPath(new URL('../../src/',import.meta.url)))
  assert.deepEqual(dependencies,[])
})
