import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ThemeProvider, CssBaseline, Box, Typography, Button } from '@mui/material';
import themeLight from './theme';
import { HashRouter as Router } from 'react-router-dom';
import { isElectron } from './electron-routes';

// Error Boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('React Error Boundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h5" color="error" gutterBottom>
            Something went wrong
          </Typography>
          <Typography variant="body1" paragraph>
            {this.state.error?.message || 'An unexpected error occurred'}
          </Typography>
          <Button variant="contained" color="primary" onClick={this.handleReload}>
            Reload Application
          </Button>
        </Box>
      );
    }

    return this.props.children;
  }
}

// Main App Wrapper
function Main() {
  console.log('Rendering Main component');
  
  return (
    <ErrorBoundary>
      <ThemeProvider theme={themeLight}>
        <CssBaseline />
        <Router>
          <App />
        </Router>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

// Function to initialize the app
const initApp = () => {
  try {
    const rootElement = document.getElementById('root');
    if (!rootElement) {
      throw new Error('Root element not found');
    }
    
    // Create root and render with StrictMode
    const root = createRoot(rootElement);
    
    root.render(
      <StrictMode>
        <Main />
      </StrictMode>
    );
    
    console.log('React application rendered successfully');
  } catch (error) {
    console.error('Failed to initialize React application:', error);
    
    // Fallback error display
    const rootElement = document.getElementById('root');
    if (rootElement) {
      const errorMessage = error.message || 'Failed to load application';
      const errorHTML = `
        <div style="padding: 20px; font-family: Arial, sans-serif;">
          <h2 style="color: #d32f2f;">Application Error</h2>
          <p>${errorMessage}</p>
          <button onclick="window.location.reload()" style="padding: 8px 16px; background: #1976d2; color: white; border: none; border-radius: 4px; cursor: pointer;">
            Reload
          </button>
        </div>
      `;
      rootElement.innerHTML = errorHTML;
    }
  }
};

// Initialize the app
console.log('Initializing React application');

// Handle Electron-specific initialization
if (isElectron) {
  console.log('Running in Electron environment');
  
  // Wait for the DOM to be fully loaded
  document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM fully loaded, initializing app');
    initApp();
  });
} else {
  // For web, just initialize the app
  console.log('Running in web environment');
  initApp();
}
