const $=id=>document.getElementById(id),{call,listen}=installer
let info,done=false,busy=false
for(let n=0;n<22;n++){const ring=document.createElement('i');ring.style.setProperty('--i',n);$('orb').append(ring)}
function lock(value){
 busy=value
 for(const id of ['go','scan','connect','mode','choice','get'])$(id).disabled=value
 $('close').title=value?'Свернуть на время установки':'Закрыть'
}
function cost(){
 const v=$('choice').value
 $('cost').textContent=v==='none'?'Без установки ИИ. Существующие настройки сохранятся.':v==='install'?(info.has?'До 398 МБ':'До 2,44 ГБ')+' по сети · установка в фоне. Ollama может запускаться вместе с Windows.':'Использовать локальную модель без загрузки.'
 $('go').textContent=$('mode').value==='use'&&v==='none'?'Открыть NEXORA':'Продолжить　→'
}
function status(text,p){
 $('status').textContent=text
 if(p==null)$('progress').removeAttribute('value');else $('progress').value=p
}
listen(({text,percent})=>status(text,percent))
async function scan(op='scan'){
 lock(true);status('Проверяю компоненты…')
 const v=await call(op)
 lock(false)
 if(v.error){status(v.error,0);$('go').disabled=true;return}
 info=v
 $('heading').textContent='Выбор компонентов'
 $('free').textContent='Свободно '+v.free+' ГБ на диске пользователя'
 $('app').textContent=v.installed?'Установлена '+v.installed:'Не найдена'
 $('mode').replaceChildren()
 if(v.installed)$('mode').add(new Option('Использовать установленную версию','use'))
 if(!v.older)$('mode').add(new Option((v.installed?(v.upgrade?'Обновить до ':'Переустановить '):'Установить ')+v.version,'copy'))
 if(v.upgrade)$('mode').value='copy'
 $('runtime').textContent=v.online?'Запущена · '+v.online:v.has?'Найдена':'Не найдена'
 $('connect').hidden=!v.has||!!v.online
 $('model').textContent=v.preferred?'Вихрь найден':v.list.length?'Моделей: '+v.list.length:'Вихрь не обнаружен'
 const el=$('choice');el.replaceChildren()
 for(const name of v.list)el.add(new Option('Использовать '+name,name))
 if(!v.preferred)el.add(new Option('Установить Вихрь Q4_K_M'+(v.has?'':' + Ollama'),'install'))
 el.add(new Option('Пропустить настройку ИИ','none'))
 el.value=v.preferred||v.list[0]||'install'
 cost();status('Настройки профилей сохранятся.',0)
}
async function check(){
 $('check').disabled=true;$('update').textContent='Связь с GitHub…'
 const v=await call('update')
 $('update').textContent=v.status;$('get').hidden=!v.available;$('check').disabled=false
}
$('check').onclick=check
$('get').onclick=async()=>{lock(true);status('Загрузка обновления…');const r=await call('download');lock(false);status(r.error||r,r.error?0:100)}
$('scan').onclick=()=>scan()
$('connect').onclick=()=>scan('connect')
$('choice').onchange=$('mode').onchange=cost
$('min').onclick=()=>call('min')
$('close').onclick=()=>call(busy?'min':'close')
$('go').onclick=async()=>{
 if(done){await call('open');return}
 lock(true);$('heading').textContent='Установка · можно свернуть'
 const res=await call('install',{mode:$('mode').value,choice:$('choice').value})
 lock(false)
 if(res.error){await scan();status(res.error,0);return}
 done=true;document.body.className='done';$('heading').textContent='Всё готово'
 $('scan').hidden=true;$('go').textContent='Открыть NEXORA　→'
 for(const k of ['mode','choice','connect'])$(k).disabled=true
 status('Настройка завершена.',100)
}
scan().then(check)
