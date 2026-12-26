const { contextBridge, ipcRenderer } = require('electron');

// Only expose the API if we're running in Electron
if (process.versions.electron) {
  try {
    // Create a safe API object to expose to the renderer
    const api = {
      // Navigation
      navigateTo: (path) => {
        if (typeof path === 'string' && path.startsWith('/')) {
          ipcRenderer.send('navigate-to', path);
        }
      },
      
      // Listen for navigation events from main process
      receive: (channel, callback) => {
        const validChannels = ['navigate'];
        if (validChannels.includes(channel)) {
          ipcRenderer.on(channel, (event, ...args) => callback(...args));
        }
      },
      
      // Remove event listeners
      removeAllListeners: (channel) => {
        ipcRenderer.removeAllListeners(channel);
      },
      
      // Send a message to the main process
      send: (channel, ...args) => {
        const validChannels = ['navigate-to'];
        if (validChannels.includes(channel)) {
          ipcRenderer.send(channel, ...args);
        }
      }
    };
    
    // Expose the API to the renderer process
    contextBridge.exposeInMainWorld('electron', api);
    
    // Log that the API was exposed successfully
    console.log('Electron API exposed to renderer process');
  } catch (error) {
    console.error('Failed to expose Electron API:', error);
  }
} else {
  console.warn('Electron API not available - running in browser mode');
}
