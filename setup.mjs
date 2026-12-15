import {app,BrowserWindow,ipcMain,dialog,shell} from 'electron'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'
import {execFile,spawn} from 'node:child_process'
import {promises as fs,existsSync} from 'node:fs'
import {receive,target,vikhr,ollama,pick,bytes} from './install-core.mjs'
import {latest,newer,models,download} from './services.mjs'
const root=path.dirname(fileURLToPath(import.meta.url)),run=promisify(execFile)
const base=process.env.LOCALAPPDATA||os.tmpdir(),dest=path.join(base,'NEXORA'),exe=path.join(dest,'NEXORA.exe')
const settings=path.join(app.getPath('userData'),'settings-v1.json')
const flags={windowsHide:true,timeout:15000},env={...process.env,OLLAMA_HOST:'127.0.0.1:11434'}
const system=path.join(process.env.SystemRoot||'C:\\Windows','System32')
const version=app.getVersion()
let page,busy=false,info,server
function send(text,percent){page.webContents.send('setup-progress',{text,percent})}
async function runtime(){
 const common=path.join(base,'Programs','Ollama','ollama.exe')
 if(existsSync(common))return common
 try{
 const paths=(await run(path.join(system,'where.exe'),['ollama.exe'],{...flags,cwd:system})).stdout.split(/\r?\n/)
 return paths.find(x=>path.isAbsolute(x)&&existsSync(x))||''
 }catch{return ''}
}
async function api(){
 try{
 const res=await fetch('http://127.0.0.1:11434/api/version',{signal:AbortSignal.timeout(2000),redirect:'error'})
 if(!res.ok)return ''
 return (await res.json()).version||''
 }catch{return ''}
}
async function inspect(){
 let installed=''
 if(existsSync(exe)){
  try{installed=JSON.parse(await fs.readFile(path.join(dest,'resources/app/package.json'),'utf8')).version}catch{installed='?'}
 }
 const cli=await runtime(),online=await api()
 const list=online?await models().catch(()=>[]):[]
 const disk=path.join(process.env.OLLAMA_MODELS||path.join(os.homedir(),'.ollama','models'),'manifests','registry.ollama.ai','library','nexora-vikhr','0.5b-q4')
 if(!online&&existsSync(disk))list.push(target)
 const space=await fs.statfs(base)
 info={version,installed,online,has:!!(cli||online),list,preferred:pick(list),free:Math.floor(space.bavail*space.bsize/1e9*10)/10,upgrade:newer(version,installed),older:newer(installed,version)}
 return info
}
async function startService(cli){
 if(await api())return
 if(!cli)throw Error('Запусти Ollama и нажми «Проверить снова».')
 server=spawn(cli,['serve'],{env,windowsHide:true,stdio:'ignore',detached:true})
 server.on('error',()=>{});server.unref()
 for(let n=0;n<40;n++){
  await new Promise(r=>setTimeout(r,500))
  if(await api())return
 }
 throw Error('Ollama не отвечает. Запусти её и повтори проверку.')
}
async function ai(choice,tmp){
 let cli=await runtime()
 if(!cli&&!(await api())){
  if(info.has)throw Error('Ollama недоступна. Повтори проверку.')
  const setup=await receive(ollama,tmp,p=>send('Загрузка Ollama · '+p+'%',15+p*.42))
  send('Устанавливаю Ollama для текущего пользователя',58)
  await run(setup,['/VERYSILENT','/NORESTART','/SUPPRESSMSGBOXES'],{...flags,timeout:1200000})
  cli=await runtime()
 }
 send('Подключаюсь к Ollama',62)
 await startService(cli)
 const available=await models()
 if(choice!=='install'){
  if(!available.includes(choice))throw Error('Модель не найдена. Повтори проверку.')
  return choice
 }
 const existing=pick(available)
 if(existing)return existing
 if(!cli)throw Error('Не найден ollama.exe. Добавь Ollama в PATH и перезапусти установщик.')
 const blob=path.join(process.env.OLLAMA_MODELS||path.join(os.homedir(),'.ollama','models'),'blobs','sha256-'+vikhr.sha)
 let modelFile=blob
 if(existsSync(blob)){
  const {createHash}=await import('node:crypto'),{createReadStream}=await import('node:fs')
  const h=createHash('sha256')
  for await(const chunk of createReadStream(blob))h.update(chunk)
  if(h.digest('hex')!==vikhr.sha)modelFile=''
 }else modelFile=''
 if(!modelFile)modelFile=await receive(vikhr,tmp,p=>send('Вихрь Q4_K_M · '+p+'%',64+p*.25))
 send('Импортирую Вихрь в Ollama',90)
 const mf=path.join(tmp,'Modelfile')
 await fs.writeFile(mf,'FROM "'+modelFile.split(path.sep).join('/')+'"\nPARAMETER num_ctx 2048\nPARAMETER temperature 0.25\n')
 await run(cli,['create',target,'-f',mf],{...flags,env,timeout:600000,maxBuffer:16000000})
 if(!(await models()).includes(target))throw Error('Импорт не подтверждён')
 return target
}
async function install({mode,choice}){
 if(process.platform!=='win32')throw Error('Требуется Windows x64')
 if(mode==='copy'&&!existsSync(path.join(path.dirname(process.execPath),'resources','app','setup.mjs')))throw Error('Нужна упакованная сборка')
 if(!info||!['use','copy'].includes(mode)||!['none','install',...info.list].includes(choice))throw Error('Повтори проверку')
 if(mode==='use'&&!existsSync(exe))throw Error('Установленная копия не найдена')
 if(mode==='copy'&&info.older)throw Error('Уже установлена более новая версия')
 if(path.resolve(path.dirname(process.execPath))===path.resolve(dest))throw Error('Запусти отдельный установщик')
 if(info.free<((mode==='copy'?0.6:0)+(bytes(info.has,choice)?(info.has?1:7):0)))throw Error('Недостаточно места на диске пользователя')
  const paths=await run(path.join(system,'WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',"$p=Get-Process -Name NEXORA -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $env:NEXORA_TARGET }; if($p){'running'}"],{...flags,env:{...env,NEXORA_TARGET:exe}})
  if(paths.stdout.trim()==='running')throw Error('Закрой NEXORA и повтори установку.')
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'Nexora-'))
 try{
  if(mode==='copy'){
   send('Подготавливаю NEXORA',5)
   if(existsSync(dest)&&!existsSync(exe))throw Error('Папка NEXORA уже существует без приложения. Проверь её содержимое.')
   const stage=await fs.mkdtemp(path.join(base,'NEXORA-stage-'))
   const old=stage+'-previous'
   try{
    await fs.cp(path.dirname(process.execPath),stage,{recursive:true})
    if(existsSync(dest))await fs.rename(dest,old)
    try{await fs.rename(stage,dest)}catch(e){if(existsSync(old))await fs.rename(old,dest);throw e}
    if(existsSync(old))await fs.rename(old,path.join(base,'NEXORA-backup-'+Date.now())).catch(()=>{})
   }finally{await fs.rm(stage,{recursive:true,force:true}).catch(()=>{})}
   shell.writeShortcutLink(path.join(app.getPath('appData'),'Microsoft/Windows/Start Menu/Programs/NEXORA.lnk'),'create',{target:exe,cwd:dest})
  }
  if(choice!=='none'){
   const model=await ai(choice,tmp)
   const data=existsSync(settings)?JSON.parse(await fs.readFile(settings,'utf8')):{}
   await fs.mkdir(path.dirname(settings),{recursive:true})
   await fs.writeFile(settings+'.setup',JSON.stringify({...data,model}))
   await fs.rename(settings+'.setup',settings)
  }
  return 'Готово'
 }finally{await fs.rm(tmp,{recursive:true,force:true}).catch(()=>{})}
}
const ui=path.join(app.getPath('temp'),'NexoraSetupUI');await fs.mkdir(ui,{recursive:true});app.setPath('userData',ui)
if(process.platform==='win32'&&!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 page=new BrowserWindow({width:860,height:610,show:false,frame:false,resizable:false,backgroundColor:'#12151e',webPreferences:{preload:path.join(root,'setup-preload.cjs'),sandbox:true,contextIsolation:true}})
 page.webContents.setWindowOpenHandler(()=>({action:'deny'}));page.webContents.on('will-navigate',e=>e.preventDefault())
 page.on('close',e=>{if(busy){e.preventDefault();page.minimize()}})
 page.once('ready-to-show',()=>page.show())
 ipcMain.handle('setup',async(e,op,arg)=>{
  if(e.sender!==page.webContents)return
  if(op==='min')return page.minimize()
  if(op==='close')return page.close()
  if(op==='update'){
   try{const r=await latest(info?.older?info.installed:version);return {status:r.status,available:!!r.asset}}catch{return {status:'GitHub недоступен. Можно продолжить офлайн.'}}
  }
  if(busy)return
  busy=true
  try{
   if(op==='scan')return await inspect()
   if(op==='connect'){await startService(await runtime());return await inspect()}
   if(op==='install')return await install(arg)
   if(op==='download'){
    const r=await latest(info?.older?info.installed:version)
    if(!r.asset)throw Error(r.status)
    const zip=await download(r.asset,app.getPath('downloads'));shell.showItemInFolder(zip);return 'Обновление проверено. Распакуй ZIP.'
   }
   if(op==='open'&&existsSync(exe)){
    const msg=await shell.openPath(exe);if(msg)throw Error(msg)
    busy=false;page.close()
   }
  }catch(err){return {error:err.code==='EBUSY'||err.code==='EPERM'?'Закрой NEXORA и повтори установку.':err.message.slice(0,170)}}finally{busy=false}
 })
 page.loadFile(path.join(root,'setup.html'))
})
