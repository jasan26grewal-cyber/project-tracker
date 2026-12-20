const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('widget', {
  hide: () => ipcRenderer.send('hide'),
  togglePin: () => ipcRenderer.send('toggle-pin'),
  onPinned: f => ipcRenderer.on('pinned', (_, v) => f(v))
});
