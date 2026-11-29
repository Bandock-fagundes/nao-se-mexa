// Ponte mínima e segura entre o jogo (página) e o app de PC. O cliente detecta o app por window.desktop.
const { contextBridge, ipcRenderer } = require('electron');
const info = ipcRenderer.sendSync('desktop:info');
contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  version: info.version,
  platform: info.platform,
  hostLan: () => ipcRenderer.invoke('desktop:hostLan'),   // → { port, ips: ['192.168.0.10', …] }
  stopLan: () => ipcRenderer.invoke('desktop:stopLan'),
  toggleFullscreen: () => ipcRenderer.invoke('desktop:fullscreen'),
});
