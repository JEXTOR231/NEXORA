const $=id=>document.getElementById(id),mini=location.hash==='#dock'
const modes={work:['Работа','Почта, документы и встречи','#70c1b2'],development:['Разработка','Редактор, терминал и инструменты','#a895eb'],gaming:['Игры','Лаунчер, игра и голосовой чат','#ec865e']}
const ids=Object.keys(modes),keys=['dock','left','opacity','auto','eco','check','fetchZip']
let s,selected,stats
function element(parent,tag,text,cls,fn){
 const el=document.createElement(tag);el.className=cls||'';el.textContent=text
 if(fn)el.onclick=fn
 parent.append(el);return el
}
async function call(...args){
 const res=await nx.call(...args)
 if(res?.error||typeof res==='string')$('reply').textContent=res.error||res
 return res
}
function metrics(){
 if(!stats)return
 for(const [i,k] of ['cpu','ram','gpu'].entries()){
  const el=$(k),v=stats[k]
  el.style.setProperty('--v',(v??0)+'%');el.textContent=v==null?'—':v+'%'
  el.title=['CPU','RAM','GPU · 3D'][i]+': '+el.textContent
 }
 $('hardware').textContent=[stats.model,stats.total+' ГБ RAM',stats.video].filter(Boolean).join(' · ')
}
function render(){
 $('gpu').parentElement.classList.toggle('eco',s.eco)
 if(mini){
  $('rail').className=(s.left?'left':'')+(s.eco?' eco':'')
  $('current').textContent=modes[s.active][0]
  return
 }
 const id=selected,[title,desc,tone]=modes[id]
 $('list').replaceChildren()
 ids.forEach((key,i)=>element($('list'),'button',['◫','⌘','◇'][i]+'　'+modes[key][0],id===key?'on':'',()=>{selected=key;render()}))
 $('status').textContent=s.active===id?'●　ТЕКУЩИЙ ПРОФИЛЬ':'○　ПРОСМОТР'
 $('title').textContent=title;$('desc').textContent=desc
 document.body.style.setProperty('--tone',tone)
 $('apps').replaceChildren()
 if(!s.apps[id].length)element($('apps'),'p','Добавь файлы .exe для запуска вместе с профилем.')
 s.apps[id].forEach((f,i)=>{
  const row=element($('apps'),'div','','row')
  element(row,'span',f.split(/[\\/]/).pop()).title=f
  element(row,'button','Убрать','',()=>call('remove',id,i))
 })
 $('power').checked=!!s.power[id]
 $('reset').disabled=!s.restore
 keys.forEach(k=>$(k)[k==='opacity'?'value':'checked']=s[k])
 $('history').replaceChildren()
 s.results.forEach(r=>{
  const row=element($('history'),'div','','row')
  element(row,'span',modes[r.id][0]+'　'+new Date(r.time).toLocaleString('ru'))
  element(row,'b',r.ms+' мс')
 })
}
async function start(){
 const init=await call('init');s=init.state;stats=init.stats;selected=s.active
 if(mini){document.body.className='mini';$('rail').hidden=false}
 const host=mini?$('rail'):$('meters')
 ;['cpu','ram','gpu'].forEach((k,i)=>{
  const line=mini?host:element(host,'div','','meter')
  const ring=element(line,'div','','ring');ring.id=k;ring.style.setProperty('--c',['#fa885d','#6cdfb4','#f3d567'][i])
  if(!mini)element(line,'span',['CPU','RAM','GPU 3D'][i])
 })
 if(mini){
  element(host,'button','✧','',()=>call('open')).title='Открыть NEXORA'
  const f=element(host,'div','');f.id='fly';f.hidden=true
  element(f,'small','KAIZEN　/　').id='label';element(f,'b','').id='current'
  ids.forEach(k=>element(f,'button',modes[k][0],'',async()=>{await call('open');await call('apply',k)}))
  nx.listen('dock-collapse',()=>{f.hidden=true})
  host.onmouseenter=()=>{call('expand',true);f.hidden=false}
  document.documentElement.onmouseleave=()=>{call('expand',false);f.hidden=true}
 }else{

  const dlg=document.querySelector('dialog')
  ids.forEach(k=>element($('start'),'button',modes[k][0]+'　→','',()=>{selected=k;call('setup',k);dlg.close();render()}))
  if(s.first)dlg.showModal()
  let update=init.update
  function showUpdate(v){
   update=v;$('update').textContent=v.status
   $('checkNow').textContent=v.available?'Загрузить':'Проверить'
   $('locate').hidden=!v.file
  }
  showUpdate(update);nx.listen('update',showUpdate)
  $('checkNow').onclick=()=>call('check',!!update.available)
  $('locate').onclick=()=>call('locate')
  function choices(list){
   const el=$('models');el.replaceChildren(new Option('Без модели',''))
   for(const name of new Set([s.model,...list].filter(Boolean)))el.add(new Option(name,name))
   el.value=s.model
  }
  choices([])
  $('scan').onclick=async()=>{
   const models=await call('models');choices(models)
   $('modelnote').textContent=models.length?'Выбери модель в списке.':'Нет локальных моделей или Ollama не запущена.'
  }
  $('models').onchange=e=>call('model',e.target.value)
  $('power').onchange=e=>call('power',selected,e.target.checked)
  keys.forEach(k=>$(k).onchange=e=>call('setting',k,k==='opacity'?e.target.value:e.target.checked))
  document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{
   document.querySelectorAll('section').forEach(el=>el.hidden=el.id!==b.dataset.page)
   document.querySelectorAll('[data-page]').forEach(el=>el.classList.toggle('on',b===el))
  })
  document.querySelector('[data-page]').click()
  document.querySelectorAll('[data-do]').forEach(b=>b.onclick=async()=>{
   const op=b.dataset.do
   if(op==='voice')$('reply').textContent='Слушаю до 7 секунд…'
   if(op==='diagnose')$('reply').textContent='Собираю показатели Windows…'
   if(op==='test')$('reply').textContent='Идёт измерение…'
   b.disabled=true
   try{await call(op,selected)}finally{b.disabled=op==='reset'&&!s.restore}
  })
  document.querySelector('form').onsubmit=async e=>{e.preventDefault();const q=$('command').value.trim();if(!q)return
   $('command').value='';$('reply').textContent='Kaizen…';await call('command',q);$('reply').scrollTop=0}
 }
 nx.listen('state',v=>{if(s.active!==v.active)selected=v.active;s=v;render()})
 nx.listen('stats',v=>{stats=v;metrics()})
 render();metrics()
}
start()
