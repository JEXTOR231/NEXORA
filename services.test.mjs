import test from 'node:test'
import assert from 'node:assert/strict'
import {latest,newer,ask,download} from './services.mjs'
import {createHash} from 'node:crypto'
import {promises as fs} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const name='NEXORA-0.4.0-Windows-x64.zip',bytes='test'
const asset={name,size:4,browser_download_url:'https://github.com/JEXTOR231/NEXORA/releases/download/v0.4.0/'+name,digest:'sha256:'+createHash('sha256').update(bytes).digest('hex')}
const release=(a=asset)=>async()=>Response.json({tag_name:'v0.4.0',assets:[a]})
test('numeric versions and no downgrades',()=>{
 assert.ok(newer('0.10.0','0.9.9'))
 for(const v of ['0.2.0','0.3.0','0.4.0-rc','../0.5.0'])assert.ok(!newer(v,'0.3.0'))
})
test('reject foreign URLs and missing hashes',async()=>{
 for(const a of [{...asset,browser_download_url:'https://example.org'},{...asset,digest:null}])assert.ok(!(await latest('0.3.0',release(a))).asset)
})
test('no releases',async()=>assert.ok(!(await latest('0.3.0',async()=>new Response(null,{status:404}))).asset))
test('validate and stage archives, discard corrupt bytes',async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'nx-test-'))
 try{
 const item=(await latest('0.3.0',release())).asset
 for(const bad of ['bad!','short',''])await assert.rejects(download(item,folder,async()=>new Response(bad)))
 assert.deepEqual(await fs.readdir(folder),[])
 const file=await download(item,folder,async()=>new Response(bytes))
 assert.equal(await fs.readFile(file,'utf8'),bytes)
 }finally{await fs.rm(folder,{recursive:true,force:true})}
})
test('chat receives measurements without file paths',async()=>{
 const result=await ask('demo','тест',{cpu:12,path:'private'},'work',[],async(url,opts)=>{
 assert.ok(url.startsWith('http://127.0.0.1:11434/'))
 if(url.endsWith('tags'))return Response.json({models:[{name:'demo'}]})
 assert.ok(!opts.body.includes('private'));assert.ok(opts.body.includes('12'))
 return Response.json({message:{content:'Ответ'}})
 })
 assert.equal(result,'Ответ')
})
test('do not select cloud models',async()=>assert.rejects(ask('demo:cloud','x',{},'work',[],async()=>Response.json({models:[{name:'demo:cloud'}]}))))
