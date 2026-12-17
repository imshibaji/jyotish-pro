// preload.js — Exposes safe IPC APIs to the renderer (contextIsolation enabled, no direct Node access)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  savePdf: (suggestedName) => ipcRenderer.invoke('save-pdf', suggestedName),
  saveHtmlAsPdf: (html, suggestedName) => ipcRenderer.invoke('save-html-as-pdf', html, suggestedName),
  loadProfiles: () => ipcRenderer.invoke('load-profiles'),
  saveProfiles: (profiles) => ipcRenderer.invoke('save-profiles', profiles),
  loadSettings: () => ipcRenderer.invoke('load-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  loadAiChats: () => ipcRenderer.invoke('load-ai-chats'),
  saveAiChats: (chatsMap) => ipcRenderer.invoke('save-ai-chats', chatsMap),
  devServerStatus: () => ipcRenderer.invoke('dev-server-status'),
  devServerStart: (port) => ipcRenderer.invoke('dev-server-start', port),
  devServerStop: () => ipcRenderer.invoke('dev-server-stop'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  webSearchSandbox: (payload) => ipcRenderer.invoke('web-search-sandbox', payload),
  aiChat: (payload) => ipcRenderer.invoke('ai-chat', payload),
  aiModels: (payload) => ipcRenderer.invoke('ai-models', payload),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('download-update'),
  getUpdateStatus: () => ipcRenderer.invoke('get-update-status'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  submitGithubIssue: (payload) => ipcRenderer.invoke('submit-github-issue', payload),
  onBugCaptured: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('bug-captured', handler);
    return () => ipcRenderer.removeListener('bug-captured', handler);
  },
  onUpdateStatus: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('update-status', handler);
    return () => ipcRenderer.removeListener('update-status', handler);
  },
});
