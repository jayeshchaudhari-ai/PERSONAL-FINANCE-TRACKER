import React, { useState } from 'react';
import { Typography, Box, Paper, Grid, Button, Stack, Divider, useTheme } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import SavingsIcon from '@mui/icons-material/Savings';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import TransactionHistory from '../components/TransactionHistory';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import { useNavigate } from 'react-router-dom';

function calculateSummary(transactions) {
  let income = 0, expense = 0;
  transactions.forEach(t => {
    if (t.type === 'income') income += Number(t.amount);
    else expense += Number(t.amount);
  });
  return { income, expense, balance: income - expense };
}

export default function Dashboard({ user }) {
  const [refresh, setRefresh] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const theme = useTheme();
  const navigate = useNavigate();

  // Get the auth token
  const token = localStorage.getItem('token');
  
  console.log('Dashboard mounted with token:', token ? 'Token exists' : 'No token');

  // Handle refresh
  function handleAdd() {
    console.log('Refreshing transactions...');
    setRefresh(r => r + 1);
  }

  // Handle fetched transactions
  function handleFetched(transactions) {
    console.log('Transactions fetched:', transactions ? transactions.length : 0, 'transactions');
    setTransactions(Array.isArray(transactions) ? transactions : []);
  }

  const summary = calculateSummary(transactions);
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box sx={{ mt: 4, background: theme.palette.background.default, minHeight: '100vh', pb: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 2, color: theme.palette.primary.main, textShadow: isDark ? '1px 1px 8px #222' : '1px 1px 8px #fff', letterSpacing: 1 }}>
        Welcome, {user.username}!
      </Typography>
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={4}>
          <Stack spacing={2}>
            <Paper elevation={4} sx={{ p: 3, background: theme.palette.background.paper, border: `2px solid ${theme.palette.primary.main}`, borderRadius: 4, mb: 1, boxShadow: isDark ? '0 4px 24px 0 rgba(144,202,249,0.10)' : '0 4px 24px 0 rgba(25, 118, 210, 0.08)' }}>
              <Box display="flex" alignItems="center" mb={1}>
                <TrendingUpIcon color="primary" sx={{ fontSize: 32, mr: 1 }} />
                <Typography variant="h6" sx={{ color: theme.palette.primary.main, fontWeight: 700 }}>Balance</Typography>
              </Box>
              <Typography variant="h4" color={summary.balance >= 0 ? 'success.main' : 'error.main'} sx={{ fontWeight: 800, mb: 1, letterSpacing: 1 }}>₹{summary.balance}</Typography>
              <Typography variant="body2">Income: <span style={{color:theme.palette.success.main, fontWeight:600}}>+₹{summary.income}</span></Typography>
              <Typography variant="body2">Expense: <span style={{color:theme.palette.error.main, fontWeight:600}}>-₹{summary.expense}</span></Typography>
            </Paper>
            <Paper elevation={2} sx={{ p: 2, background: isDark ? 'linear-gradient(135deg, #232526 0%, #414345 100%)' : 'linear-gradient(135deg, #e3f2fd 0%, #fce4ec 100%)', borderRadius: 4 }}>
              <Stack spacing={2}>
                <Button variant="contained" color="primary" size="large" sx={{ borderRadius: 3, fontWeight: 700, fontSize: 16, py: 1.5 }} onClick={() => navigate('/budget')}>Set Budget <SavingsIcon sx={{ ml: 1 }} /></Button>
                <Button variant="contained" color="secondary" size="large" sx={{ borderRadius: 3, fontWeight: 700, fontSize: 16, py: 1.5 }} onClick={() => navigate('/goals')}>Add Goal <EmojiEventsIcon sx={{ ml: 1 }} /></Button>
                <Button variant="contained" color="success" size="large" sx={{ borderRadius: 3, fontWeight: 700, fontSize: 16, py: 1.5 }} onClick={() => navigate('/transactions')}>Add Transaction <AddCircleIcon sx={{ ml: 1 }} /></Button>
              </Stack>
            </Paper>
          </Stack>
        </Grid>
        <Grid item xs={12} md={8}>
          {token ? (
            <TransactionHistory token={token} refresh={refresh} onFetched={handleFetched} />
          ) : (
            <Paper elevation={3} sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h6" color="error">Please log in to view transactions</Typography>
            </Paper>
          )}
        </Grid>
      </Grid>
      <Divider sx={{ my: 4 }} />
      <AnalyticsDashboard transactions={transactions} />
    </Box>
  );
}
