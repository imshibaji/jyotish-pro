// preload.js — Exposes safe IPC APIs to the renderer (contextIsolation enabled, no direct Node access)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  savePdf: (suggestedName) => ipcRenderer.invoke('save-pdf', suggestedName),
  loadProfiles: () => ipcRenderer.invoke('load-profiles'),
  saveProfiles: (profiles) => ipcRenderer.invoke('save-profiles', profiles),
  loadSettings: () => ipcRenderer.invoke('load-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  devServerStatus: () => ipcRenderer.invoke('dev-server-status'),
  devServerStart: (port) => ipcRenderer.invoke('dev-server-start', port),
  devServerStop: () => ipcRenderer.invoke('dev-server-stop'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  aiChat: (payload) => ipcRenderer.invoke('ai-chat', payload),
  aiModels: (payload) => ipcRenderer.invoke('ai-models', payload),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  setUpdateRepo: (repoUrl) => ipcRenderer.invoke('set-update-repo', repoUrl),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  onUpdateStatus: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('update-status', handler);
    return () => ipcRenderer.removeListener('update-status', handler);
  },
});
