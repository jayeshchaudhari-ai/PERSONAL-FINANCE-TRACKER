import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
      light: '#63a4ff',
      dark: '#004ba0',
    },
    secondary: {
      main: '#ff4081',
      light: '#ff79b0',
      dark: '#c60055',
    },
    background: {
      default: 'linear-gradient(135deg, #e3f2fd 0%, #fce4ec 100%)',
      paper: '#fff',
    },
    success: { main: '#43a047' },
    error: { main: '#e53935' },
    warning: { main: '#ffa726' },
    info: { main: '#29b6f6' },
  },
  typography: {
    fontFamily: 'Montserrat, Roboto, Arial',
    h4: { fontWeight: 700 },
    h6: { fontWeight: 600 },
  },
  shape: {
    borderRadius: 14,
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 16px 0 rgba(25, 118, 210, 0.10)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          textTransform: 'none',
          fontWeight: 600,
        },
      },
    },
  },
});

export default theme;
