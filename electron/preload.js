const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electron', {
  // Navigation
  navigate: (path) => ipcRenderer.send('navigate', path),
  
  // App info
  getAppPath: () => ipcRenderer.sendSync('get-app-path'),
  
  // Window controls
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  
  // Listeners
  on: (channel, callback) => {
    const validChannels = ['navigate', 'window-state-changed'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => callback(...args));
    }
  },
  
  // Remove listeners
  removeListener: (channel, callback) => {
    ipcRenderer.removeListener(channel, callback);
  }
});

// Handle navigation events from the main process
window.addEventListener('DOMContentLoaded', () => {
  ipcRenderer.on('navigate', (event, path) => {
    // Update the URL hash to trigger React Router
    if (path && window.location.hash !== `#${path}`) {
      window.location.hash = `#${path}`;
    }
  });
});
