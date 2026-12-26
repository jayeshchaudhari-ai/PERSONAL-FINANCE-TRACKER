import React, { useState, useEffect } from 'react';
import { Typography, Paper, Box, Alert } from '@mui/material';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import { getTransactions } from '../api';

export default function Analytics() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        const response = await getTransactions({});
        setTransactions(response.data);
        setError('');
      } catch (err) {
        console.error('Error fetching transactions:', err);
        setError('Failed to load transaction data');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchTransactions();
    } else {
      setLoading(false);
      setError('Please log in to view analytics');
    }
  }, [token]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <Typography>Loading analytics data...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box mt={3}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Box mb={2}>
        <Typography variant="h5" fontWeight={700} color="secondary">Advanced Analytics</Typography>
        <Typography variant="body2" color="text.secondary">
          Explore your spending, income, and savings visually.
        </Typography>
      </Box>
      {transactions.length > 0 ? (
        <AnalyticsDashboard transactions={transactions} />
      ) : (
        <Alert severity="info">No transaction data available. Add some transactions to see analytics.</Alert>
      )}
    </Paper>
  );
}
