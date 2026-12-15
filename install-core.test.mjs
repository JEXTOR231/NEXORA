import test from 'node:test'
import assert from 'node:assert/strict'
import {pick,target,bytes,receive,vikhr,ollama} from './install-core.mjs'
import {createHash} from 'node:crypto'
import {promises as fs} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
test('reuse existing model before downloading',()=>{
 assert.equal(pick(['x',target]),target)
 assert.equal(pick(['hf.co/vendor/Vikhr-Qwen-2.5-0.5b-Instruct:Q4_K_M']),'hf.co/vendor/Vikhr-Qwen-2.5-0.5b-Instruct:Q4_K_M')
 assert.equal(pick(['other']),'')
})
test('skip existing components',()=>{
 assert.equal(bytes(true,'none'),0);assert.equal(bytes(true,target),0)
 assert.equal(bytes(true,'install'),vikhr.size)
 assert.equal(bytes(false,'install'),vikhr.size+ollama.size)
})
for(const data of ['abc','abd','abcd','ab'])test('installer checks '+data,async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'nx04-'))
 try{
 const item={size:3,sha:createHash('sha256').update('abc').digest('hex'),name:'component'}
 const result=receive(item,folder,()=>{},async()=>new Response(data))
 if(data==='abc')assert.equal(await fs.readFile(await result,'utf8'),data)
 else{await assert.rejects(result);assert.ok(!(await fs.readdir(folder)).includes('component'))}
 }finally{await fs.rm(folder,{recursive:true,force:true})}
})
