import React from 'react';
import AppSidebar from './AppSidebar';
import { Box, AppBar, Toolbar, Typography, IconButton, Tooltip } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';

export default function MainLayout({ children, onLogout }) {
  return (
    <Box sx={{ display: 'flex' }}>
      <AppSidebar />
      <Box component="main" sx={{ flexGrow: 1 }}>
        <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
          <Toolbar>
            <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
              Personal Finance Tracker
            </Typography>
            <Tooltip title="Logout">
              <IconButton color="inherit" onClick={onLogout} edge="end">
                Logout <LogoutIcon />
              </IconButton>
            </Tooltip>
          </Toolbar>
        </AppBar>
        <Toolbar /> {/* Pushes content below AppBar */}
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
} 