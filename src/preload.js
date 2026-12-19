const { contextBridge, ipcRenderer } = require('electron');
const ok = ['load', 'settings', 'input', 'state', 'ui'];
contextBridge.exposeInMainWorld('host', {
  on: (c, f) => ok.includes(c) && ipcRenderer.on(c, (_, d) => f(d)),
  error: (id, m) => ipcRenderer.send('module-error', id, m)
});
contextBridge.exposeInMainWorld('api', {
  get: () => ipcRenderer.invoke('get'),
  act: (n, a) => ipcRenderer.invoke('act', n, a)
});
