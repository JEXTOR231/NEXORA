import {createHash} from 'node:crypto'
import {createWriteStream,promises as fs} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import path from 'node:path'
export const ollama={name:'OllamaSetup.exe',size:2044830112,sha:'540e14f8a23d49aa0af3fdcd558e920834482b0c8dfcb8d61ae6356a923dd988',url:'https://github.com/ollama/ollama/releases/download/v0.40.22/OllamaSetup.exe'}
export const vikhr={name:'vikhr.gguf',size:397543680,sha:'3d4ea5a452417288fda41ad0e9307e415afe864f2857407d37fe75c9e7490cf1',url:'https://huggingface.co/RichardErkhov/Vikhrmodels_-_Vikhr-Qwen-2.5-0.5b-Instruct-gguf/resolve/7c2b0328329b80bb85c09c2c98567cb558b26f24/Vikhr-Qwen-2.5-0.5b-Instruct.Q4_K_M.gguf'}
export const target='nexora-vikhr:0.5b-q4'
export function pick(list){
 return list.find(x=>x===target)||list.find(x=>/vikhr.*0\.5b.*q4_k_m/i.test(x))||''
}
export function bytes(hasRuntime,choice){
 return choice==='install'?vikhr.size+(hasRuntime?0:ollama.size):0
}
export async function receive(asset,dir,progress,request=fetch){
 const res=await request(asset.url,{signal:AbortSignal.timeout(3600000)})
 if(!res.ok||!res.body)throw Error('HTTP '+res.status+' · '+asset.name)
 const hash=createHash('sha256'),file=path.join(dir,asset.name)
 let size=0,last=-1
 await pipeline(res.body,async function*(chunks){
  for await(const buf of chunks){
   size+=buf.length
   if(size>asset.size)throw Error('Неверный размер '+asset.name)
   const percent=Math.floor(100*size/asset.size)
   if(percent!==last){progress(percent);last=percent}
   hash.update(buf);yield buf
  }
 },createWriteStream(file+'.part',{flags:'wx'}))
 if(size!==asset.size||hash.digest('hex')!==asset.sha)throw Error('Ошибка SHA-256 · '+asset.name)
 await fs.rename(file+'.part',file)
 return file
}
