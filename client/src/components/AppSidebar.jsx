import React from 'react';
import { Drawer, List, ListItem, ListItemIcon, ListItemText, Toolbar, Divider, Box } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PieChartIcon from '@mui/icons-material/PieChart';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import SettingsIcon from '@mui/icons-material/Settings';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';

const menuItems = [
  { text: 'Dashboard', icon: <DashboardIcon color="primary" />, path: '/dashboard' },
  { text: 'Transactions', icon: <ReceiptLongIcon color="secondary" />, path: '/transactions' },
  { text: 'Analytics', icon: <PieChartIcon color="info" />, path: '/analytics' },
  { text: 'Budget', icon: <AccountBalanceWalletIcon color="success" />, path: '/budget' },
  { text: 'Goals', icon: <EmojiEventsIcon color="warning" />, path: '/goals' },
  { text: 'Reminders', icon: <NotificationsActiveIcon color="error" />, path: '/reminders' },
  { text: 'Profile', icon: <AccountCircleIcon color="primary" />, path: '/profile' }
];

export default function AppSidebar() {
  const location = useLocation();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Drawer
      variant="permanent"
      sx={{
        width: 220,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: {
          width: 220,
          boxSizing: 'border-box',
          background: isDark
            ? 'linear-gradient(135deg, #232526 0%, #414345 100%)'
            : 'linear-gradient(135deg, #e3f2fd 0%, #fce4ec 100%)',
          borderRight: `2px solid ${theme.palette.primary.main}`,
          color: theme.palette.text.primary,
        },
      }}
    >
      <Toolbar />
      <Box sx={{ mt: 2 }}>
        <List>
          {menuItems.map(item => (
            <ListItem
              button
              key={item.text}
              component={Link}
              to={item.path}
              selected={location.pathname === item.path}
              sx={{ borderRadius: 2, mb: 0.5, background: location.pathname === item.path ? (isDark ? 'rgba(144,202,249,0.10)' : 'rgba(25, 118, 210, 0.12)') : 'none' }}
            >
              <ListItemIcon sx={{ color: theme.palette.text.primary }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItem>
          ))}
        </List>
        <Divider sx={{ my: 2 }} />
      </Box>
    </Drawer>
  );
}
