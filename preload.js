const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridge', {
  load: () => ipcRenderer.sendSync('store:load'),
  save: (json) => ipcRenderer.sendSync('store:save', json),
  setTray: (o) => ipcRenderer.send('tray:update', o),
  hide: () => ipcRenderer.send('win:hide'),
  quit: () => ipcRenderer.send('app:quit'),
  getLogin: () => ipcRenderer.invoke('login:get'),
  setLogin: (on) => ipcRenderer.invoke('login:set', on),
  exportBackup: (json) => ipcRenderer.invoke('backup:export', json),
  importBackup: () => ipcRenderer.invoke('backup:import'),
  onArrow: (cb) => ipcRenderer.on('arrow', (_e, x) => cb(x)),
  onShown: (cb) => ipcRenderer.on('shown', () => cb())
});
