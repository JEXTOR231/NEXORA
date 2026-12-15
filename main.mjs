import {app,BrowserWindow,ipcMain,dialog,screen,shell,globalShortcut} from 'electron'
import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {resolveCommand,plan} from './profiles.mjs'
const dir=path.dirname(fileURLToPath(import.meta.url)), run=promisify(execFile)
const root=process.env.SystemRoot||'C:\\Windows'
const sys=name=>path.join(root,'System32',name)
const ps=async(script,timeout=14000)=>(await run(sys('WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.UTF8Encoding]::new();"+script],{windowsHide:true,timeout})).stdout.trim()
const file=path.join(app.getPath('userData'),'settings-v1.json')
let state={apps:{work:[],gaming:[],development:[]},active:'work',dock:true,left:false,opacity:92,auto:false,power:{},restore:'',results:[],first:true}
if(fs.existsSync(file))Object.assign(state,JSON.parse(fs.readFileSync(file,'utf8')))
let main,dock,stats={cpu:null,ram:null,gpu:null,model:os.cpus()[0].model,total:Math.round(os.totalmem()/1073741824)},expanded=false,full=false
function emit(k,v){for(const w of [main,dock])if(w&&!w.isDestroyed())w.webContents.send(k,v)}
function save(){fs.writeFileSync(file+'.new',JSON.stringify(state));fs.renameSync(file+'.new',file);emit('state',state)}
function position(){
 const b=screen.getPrimaryDisplay().workArea,width=expanded?296:74,height=334
 dock.setBounds({x:state.left?b.x:b.x+b.width-width,y:b.y+Math.round((b.height-height)/2),width,height})
 dock.setOpacity(state.opacity/100)
 if(state.dock&&!full){if(!dock.isVisible())dock.showInactive()}else dock.hide()
}
const guid=/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/i
const power=async(...args)=>(await run(sys('powercfg.exe'),args,{windowsHide:true})).stdout
async function restore(){
 if(state.restore){await power('/setactive',state.restore);state.restore='';save()}
}
async function apply(id){
 if(!Object.hasOwn(state.apps,id))throw Error('Профиль не найден')
 let running=state.apps[id].length?await ps("Get-Process | ForEach-Object {try {$_.Path} catch {}}"):''
 const list=plan(id,state.apps,running.split(/\r?\n/)),errors=[]
 if(state.power[id]){
  const target='8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
  try{
   if(!(await power('/list')).toLowerCase().includes(target))throw Error()
   if(!state.restore){state.restore=(await power('/getactivescheme')).match(guid)[0];save()}
   await power('/setactive',target)
  }catch{errors.push('Схема высокой производительности недоступна')}
 }else await restore()
 let count=0
 for(const f of list){
  if(!/\.exe$/i.test(f)||!fs.existsSync(f)){errors.push(path.basename(f));continue}
  await new Promise(done=>{
   const p=spawn(f,[],{cwd:path.dirname(f),detached:true,stdio:'ignore'})
   p.once('error',()=>{errors.push(path.basename(f));done()})
   p.once('spawn',()=>{p.unref();count++;done()})
  })
 }
 state.active=id;save()
 return 'Запущено: '+count+' · уже открыто: '+(state.apps[id].length-list.length)+(errors.length?' · Проблемы: '+errors.join(', '):'')
}
let busy=false
async function activate(id){
 if(busy)return 'Переключение уже идёт'
 busy=true
 try{return await apply(id)}finally{busy=false}
}
let previous=os.cpus()
function tick(){
 const next=os.cpus();let idle=0,sum=0
 next.forEach(({times},i)=>{const a=previous[i]?.times||times;idle+=times.idle-a.idle;for(const k in times)sum+=times[k]-a[k]})
 previous=next
 stats.cpu=sum?Math.round(100*(1-idle/sum)):null
 stats.ram=Math.round(100*(1-os.freemem()/os.totalmem()))
 emit('stats',stats)
}
let lastForeground=''
function monitor(){
 const script=fs.readFileSync(path.join(dir,'monitor.ps1'),'utf8')
 const proc=spawn(sys('WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:['ignore','pipe','ignore']})
 let buffer=''
 proc.stdout.setEncoding('utf8').on('data',data=>{
  const parts=(buffer+data).split('\n');buffer=parts.pop()
  for(const row of parts){
   try{
    const r=JSON.parse(row)
    stats.gpu=r.gpu;stats.video=r.video
    if(full!==r.full){full=r.full;expanded=false;position()}
    if(state.auto&&r.path&&lastForeground!==r.path){
     const ids=Object.keys(state.apps).filter(k=>state.apps[k][0]?.toLowerCase()===r.path.toLowerCase())
     if(ids.length===1&&ids[0]!==state.active){state.active=ids[0];save()}
    }
    lastForeground=r.path
   }catch{}
  }
 })
 proc.on('error',()=>{});app.once('will-quit',()=>proc.kill())
}
function openMain(){main.show();main.focus()}
async function action(op,id,arg){
 const valid=Object.hasOwn(state.apps,id)
 switch(op){
 case 'init':return {state,stats}
 case 'expand':expanded=!!id;position();break
 case 'open':openMain();break
 case 'setup':if(valid){state.active=id;state.first=false;save()}break
 case 'add':if(valid){
  const res=await dialog.showOpenDialog(main,{properties:['openFile','multiSelections'],filters:[{name:'Приложения',extensions:['exe']}]})
  if(!res.canceled){state.apps[id].push(...plan(id,{[id]:res.filePaths.filter(f=>/\.exe$/i.test(f))},state.apps[id]));save()}
 }break
 case 'remove':if(valid&&Number.isInteger(arg)){state.apps[id].splice(arg,1);save()}break
 case 'power':if(valid){state.power[id]=!!arg;save()}break
 case 'setting':if(['dock','left','auto','opacity'].includes(id)){state[id]=id==='opacity'?Math.max(45,Math.min(100,Number(arg)||92)):!!arg;save();position()}break
 case 'apply':return activate(id)
 case 'reset':await restore();return 'Исходная схема питания восстановлена'
 case 'test':{
  const start=performance.now()
  await run(process.execPath,[path.join(dir,'bench.cjs')],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},windowsHide:true,timeout:30000})
  state.results.unshift({ms:Math.round(performance.now()-start),id:state.active,time:Date.now()});state.results=state.results.slice(0,10);save();return 'Замер сохранён'
 }
 case 'voice':{
  try{id=await ps(fs.readFileSync(path.join(dir,'voice.ps1'),'utf8'),20000)}
  catch{return 'Нужны микрофон и русский распознаватель Windows Speech. Доступен текстовый ввод.'}
  if(!id)return 'Не удалось расслышать команду'
 }
 // fall through to the same allowlist as text commands
 case 'command':{
  const key=resolveCommand(String(id))
  if(key)return activate(key)
  if(/совет|почему|диагност/i.test(id))return stats.ram>85?'Память занята более чем на 85%. Проверь тяжёлые вкладки и приложения.':stats.cpu>80?'Высокая нагрузка на процессор. Сравни процессы в диспетчере задач.':'Сейчас явной перегрузки CPU и RAM нет. Повтори проверку при замедлении.'
  return 'Пример: Кайдзен, включи игровой режим'
 }
 case 'updates':await shell.openExternal('https://github.com/JEXTOR231/NEXORA/releases');break
 case 'min':main.minimize();break
 case 'quit':app.quit();break
 }
}
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',()=>main&&openMain())
 app.whenReady().then(()=>{
 const make=(isDock)=>{
  const w=new BrowserWindow({width:isDock?74:1120,height:isDock?334:730,minWidth:isDock?0:820,minHeight:isDock?0:590,show:false,frame:false,transparent:isDock,alwaysOnTop:isDock,skipTaskbar:isDock,resizable:!isDock,backgroundColor:isDock?'#00000000':'#161922',webPreferences:{preload:path.join(dir,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
  w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.webContents.on('will-navigate',e=>e.preventDefault())
  w.loadFile(path.join(dir,'index.html'),{hash:isDock?'dock':'home'})
  return w
 }
 ipcMain.handle('action',async(e,...args)=>{
  if(![main?.webContents,dock?.webContents].includes(e.sender))return
  try{return await action(...args)}catch(err){return {error:'Действие не выполнено. '+err.message.slice(0,110)}}
 })
 main=make(false);dock=make(true)
 main.on('close',e=>{if(!exiting){e.preventDefault();app.quit()}})
 main.once('ready-to-show',openMain);dock.once('ready-to-show',position)
 screen.on('display-metrics-changed',position)
 globalShortcut.register('CommandOrControl+Shift+Space',openMain)
 tick();setInterval(tick,1500);if(process.platform==='win32')monitor()
 })
 let quitting=false,exiting=false
 app.on('before-quit',e=>{if(state.restore&&!quitting){e.preventDefault();quitting=true;restore().catch(()=>{}).finally(()=>app.quit())}else exiting=true})
}
