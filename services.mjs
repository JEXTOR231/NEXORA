import {createHash} from 'node:crypto'
import {createWriteStream, promises as fs} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import path from 'node:path'

const repo='JEXTOR231/NEXORA'
const api='https://api.github.com/repos/'+repo+'/releases/latest'
const local='http://127.0.0.1:11434/api/'
const valid=/^(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})$/
export function newer(a,b){
 if(!valid.test(a)||!valid.test(b))return false
 const x=a.split('.').map(Number),y=b.split('.').map(Number)
 for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i]
 return false
}
export async function latest(current,request=fetch){
 const res=await request(api,{headers:{'User-Agent':'NEXORA-desktop'},signal:AbortSignal.timeout(15000)})
 if(res.status===404)return {status:'Публичных стабильных релизов пока нет.'}
 if(!res.ok)throw Error('GitHub HTTP '+res.status)
 const data=await res.json(),version=String(data.tag_name).replace(/^v/,'')
 if(data.draft||data.prerelease||!valid.test(version))throw Error('Нет подходящего стабильного релиза')
 if(!newer(version,current))return {status:'Новых стабильных версий нет.'}
 const name='NEXORA-'+version+'-Windows-x64.zip'
 const url='https://github.com/'+repo+'/releases/download/'+data.tag_name+'/'+name
 const asset=data.assets?.find(a=>a.name===name&&a.browser_download_url===url)
 if(!asset||!/^sha256:[0-9a-f]{64}$/.test(asset.digest)||!Number.isSafeInteger(asset.size)||asset.size<1||asset.size>500000000)
  return {status:'Версия '+version+' доступна, но нет проверяемого архива Windows.'}
 return {status:'Доступна версия '+version,asset:{name,url,size:asset.size,digest:asset.digest}}
}
export async function download(asset,folder,request=fetch){
 const res=await request(asset.url,{signal:AbortSignal.timeout(300000)})
 if(!res.ok||!res.body)throw Error('Ошибка скачивания')
 const tmp=await fs.mkdtemp(path.join(folder,'NEXORA-'))
 const file=path.join(tmp,asset.name),hash=createHash('sha256')
 let size=0
 try{
  await pipeline(res.body,async function*(chunks){
   for await(const chunk of chunks){
    size+=chunk.length
    if(size>asset.size)throw Error('Превышен размер файла')
    hash.update(chunk);yield chunk
   }
  },createWriteStream(file+'.part',{flags:'wx'}))
  if(size!==asset.size||'sha256:'+hash.digest('hex')!==asset.digest)throw Error('Не совпадает размер или SHA-256')
  await fs.rename(file+'.part',file)
  return file
 }catch(e){await fs.rm(tmp,{recursive:true,force:true});throw e}
}
export async function models(request=fetch){
 const res=await request(local+'tags',{redirect:'error',signal:AbortSignal.timeout(4000)})
 if(!res.ok)throw Error('Ollama недоступна')
 return (await res.json()).models.filter(m=>!m.remote_host&&!m.remote_model&&!/cloud/i.test(m.name)).map(m=>m.name)
}
export async function ask(model,text,stats,active,history,request=fetch,report=''){
 if(!(await models(request)).includes(model))throw Error('Выбери установленную модель')
 const {cpu,ram,gpu,total,video}=stats
 const system='Ты Kaizen, помощник NEXORA. Отвечай кратко по-русски. Ты не выполняешь команды. Не предлагай отключать защиту, менять BIOS или разгонять железо. Объясняй неопределённость. Текущие показатели в процентах, total в ГБ: '+JSON.stringify({cpu,ram,gpu,total,video,active})+(report?'\nРезультаты диагностики Windows. Не проси повторно данные, которые здесь уже есть. Опирайся на замер, не додумывай показатели. Приведи один безопасный следующий шаг.\n'+report:'')
 const res=await request(local+'chat',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(90000),body:JSON.stringify({model,keep_alive:0,stream:false,messages:[{role:'system',content:system},...history.slice(-6),{role:'user',content:text}],options:{num_predict:240,num_thread:2}})})
 if(!res.ok)throw Error('Ошибка модели')
 const answer=(await res.json()).message?.content?.trim()
 if(!answer)throw Error('Нет ответа модели')
 return answer
}
