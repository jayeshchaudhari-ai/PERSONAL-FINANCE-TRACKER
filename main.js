const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const isDev = !app.isPackaged;

// --- Single Instance Lock ---
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}
// --- End Single Instance Lock ---

let stopBackend;
let mainWindow; // Store the main window reference

// Set up IPC handlers for navigation
function setupIpcHandlers() {
  if (!mainWindow) return;
  
    // Handle navigation requests from renderer
  ipcMain.on('navigate', (event, path) => {
    if (!mainWindow || !mainWindow.webContents) return;
    
    try {
      // Make sure the path is a string and starts with a slash
      const safePath = path && typeof path === 'string' 
        ? path.startsWith('/') ? path : `/${path}`
        : '/';
      
      console.log('Navigating to path:', safePath);
      
      // Get the current URL
      const currentUrl = new URL(mainWindow.webContents.getURL());
      
      // Update the hash part of the URL
      currentUrl.hash = safePath;
      
      // Navigate to the new URL
      mainWindow.loadURL(currentUrl.href).catch(err => {
        console.error('Failed to navigate:', err);
      });
    } catch (error) {
      console.error('Navigation error:', error);
    }
  });
  
  // Handle get-app-path request
  ipcMain.handle('get-app-path', () => {
    return app.getAppPath();
  });
  
  // Window controls
  ipcMain.on('window-minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });
  
  ipcMain.on('window-maximize', () => {
    if (mainWindow) {
      if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
      } else {
        mainWindow.maximize();
      }
    }
  });
  
  ipcMain.on('window-close', () => {
    if (mainWindow) mainWindow.close();
  });
  
  // Handle window location changes
  mainWindow.webContents.on('did-navigate-in-page', (event, url) => {
    console.log('Navigated in page to:', url);
  });
  
  // Handle renderer process errors
  mainWindow.webContents.on('render-process-gone', (event, details) => {
    console.error('Renderer process gone:', details);
  });
  
  mainWindow.webContents.on('unresponsive', () => {
    console.warn('Web page became unresponsive');
  });
  
  mainWindow.webContents.on('crashed', (event, killed) => {
    console.error('Web page crashed, killed:', killed);
  });
  
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load page:', { errorCode, errorDescription });
  });
  
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('Page loaded successfully');
  });
}

function createWindow() {
  // Create the browser window with better defaults
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    show: false, // Don't show until ready-to-show
    icon: path.join(__dirname, 'client', 'budget_25363.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'electron', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      enableRemoteModule: false,
      sandbox: true,
      devTools: isDev,
      webviewTag: false
    },
  });
  
  // Show window when ready to prevent flickering
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (isDev) {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  });
  
  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Open external links in default browser
    if (!url.startsWith('file://') && !url.startsWith('http://localhost')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // Set up IPC communication for navigation
  setupIpcHandlers();
  
  // Get the correct path to the built React app
  const indexPath = path.join(__dirname, 'client', 'dist', 'index.html');
  const fileUrl = `file://${indexPath}`;
  const initialUrl = `${fileUrl}#/login`;
  
  console.log('Loading initial URL:', initialUrl);
  
  // Handle page load errors
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error(`Failed to load: ${errorCode} - ${errorDescription}`);
    // Show error page or retry logic here
  });
  
  // Load the app
  mainWindow.loadURL(initialUrl).catch(err => {
    console.error('Failed to load initial URL:', err);
    // Fallback to loading just the index.html if the hash-based routing fails
    mainWindow.loadURL(fileUrl).catch(e => {
      console.error('Failed to load fallback URL:', e);
    });
  });
  
  // Handle second instance
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// Start the application
async function startApp() {
  const serverPath = app.isPackaged
    ? path.join(process.resourcesPath, 'server-dist', 'index.js')
    : path.join(__dirname, 'server', 'index.js');

  process.env.PFT_DATA_DIR = app.getPath('userData');
  process.env.PFT_API_PORT = process.env.PFT_API_PORT || '5001';

  try {
    console.log('Loading local API from:', serverPath);
    const localApi = require(serverPath);
    await localApi.startServer();
    stopBackend = localApi.stopServer;
  } catch (error) {
    console.error('Failed to start local API:', error);
    dialog.showErrorBox(
      'Local database server failed to start',
      `The app could not start its local API.\n\n${error.message}`
    );
    app.quit();
    return;
  }

  createWindow();
}

// App event handlers
app.whenReady().then(startApp).catch((error) => {
  console.error('Application startup failed:', error);
  dialog.showErrorBox('Application startup failed', error.message);
  app.quit();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    Promise.resolve(stopBackend && stopBackend())
      .catch((error) => console.error('Failed to stop local API:', error))
      .finally(() => app.quit());
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
