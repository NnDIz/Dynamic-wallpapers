const { contextBridge, ipcRenderer } = require('electron');
const ok = ['load', 'settings', 'input', 'state', 'ui', 'update-status'];
contextBridge.exposeInMainWorld('host', {
  on: (c, f) => ok.includes(c) && ipcRenderer.on(c, (_, d) => f(d)),
  error: (id, m) => ipcRenderer.send('module-error', id, m)
});
contextBridge.exposeInMainWorld('api', {
  get: () => ipcRenderer.invoke('get'),
  getVersion: () => ipcRenderer.invoke('get-version'),
  act: (n, a) => ipcRenderer.invoke('act', n, a),
  checkUpdates: () => ipcRenderer.invoke('update-check'),
  downloadUpdate: () => ipcRenderer.invoke('update-download'),
  installUpdate: () => ipcRenderer.invoke('update-install')
});
