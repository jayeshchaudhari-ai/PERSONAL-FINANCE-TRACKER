// This file handles Electron-specific routing

// Check if we're running in Electron
const isElectron = window && window.electron !== undefined;

// Function to handle navigation in Electron
const electronNavigate = (path) => {
  if (!isElectron) return false;
  
  try {
    // Send the navigation event to the main process
    window.electron.navigate(path);
    return true;
  } catch (error) {
    console.error('Electron navigation error:', error);
    return false;
  }
};

// Function to get the correct file URL for Electron
const getElectronFileUrl = (path) => {
  if (!isElectron) return path;
  
  try {
    // Get the app path from the main process
    const appPath = window.electron.getAppPath();
    
    // Format the path for the current platform
    const normalizedPath = path.startsWith('/') ? path.substring(1) : path;
    const filePath = window.require('path').join(appPath, 'client', 'dist', 'index.html');
    
    // Return the file URL with the hash
    return `file://${filePath}#${path}`;
  } catch (error) {
    console.error('Error getting app path:', error);
    return path;
  }
};

// Function to get the base URL for the app
const getBaseUrl = () => {
  if (!isElectron) return window.location.origin;
  
  try {
    const appPath = window.electron.getAppPath();
    const filePath = window.require('path').join(appPath, 'client', 'dist', 'index.html');
    return `file://${filePath}`;
  } catch (error) {
    console.error('Error getting base URL:', error);
    return '';
  }
};

export { isElectron, electronNavigate, getElectronFileUrl, getBaseUrl };
