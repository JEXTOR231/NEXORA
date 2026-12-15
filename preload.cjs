const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('nx',{
 call:(...args)=>ipcRenderer.invoke('action',...args),
 listen:(name,fn)=>{if(['state','stats','update','dock-collapse'].includes(name))ipcRenderer.on(name,(_,v)=>fn(v))}
})
