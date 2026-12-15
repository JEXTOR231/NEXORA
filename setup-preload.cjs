const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('installer',{call:(...args)=>ipcRenderer.invoke('setup',...args),listen:fn=>ipcRenderer.on('setup-progress',(_,data)=>fn(data))})
