import React, { useEffect, useState } from 'react';
import { getTransactions, deleteTransaction } from '../api';
import { Table, TableHead, TableRow, TableCell, TableBody, Typography, Paper, Alert, IconButton, Box, MenuItem, TextField, Stack, Dialog, DialogActions, DialogContent, DialogTitle, Button } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { TransactionEditDialog } from '../pages/Transaction';

const categories = [
  'Salary', 'Business', 'Investment', 'Gift', 'Food', 'Shopping', 'Bills', 'Travel', 'Other'
];

export default function TransactionHistory({ token, refresh, onFetched }) {
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState('');
  const [editTx, setEditTx] = useState(null);
  const [filters, setFilters] = useState({ type: '', category: '', startDate: '', endDate: '' });

  useEffect(() => {
    async function fetchTransactions() {
      setError('');
      try {
        const res = await getTransactions(filters);
        if (res && res.data) {
          setTransactions(Array.isArray(res.data) ? res.data : []);
          if (onFetched) onFetched(Array.isArray(res.data) ? res.data : []);
        } else {
          setTransactions([]);
          if (onFetched) onFetched([]);
        }
      } catch (err) {
        setError('Failed to fetch transactions. ' + (err.message || ''));
        setTransactions([]);
        if (onFetched) onFetched([]);
      }
    }
    if (token) {
      fetchTransactions();
    } else {
      setError('Not authenticated. Please log in.');
      setTransactions([]);
      if (onFetched) onFetched([]);
    }
    // eslint-disable-next-line
  }, [token, refresh, filters]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await deleteTransaction(id);
      const updatedTransactions = transactions.filter(t => t._id !== id);
      setTransactions(updatedTransactions);
      if (onFetched) onFetched(updatedTransactions);
    } catch (err) {
      setError('Failed to delete transaction: ' + (err.message || ''));
    }
  };

  const handleEdit = (tx) => setEditTx(tx);
  const handleEditClose = () => setEditTx(null);
  const handleUpdated = () => setEditTx(null);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  return (
    <Paper sx={{ mt: 3, p: 2 }}>
      <Typography variant="h6" gutterBottom>Transaction History</Typography>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <TextField select label="Type" name="type" value={filters.type} onChange={handleFilterChange} sx={{ width: 120 }}>
          <MenuItem value="">All</MenuItem>
          <MenuItem value="income">Income</MenuItem>
          <MenuItem value="expense">Expense</MenuItem>
        </TextField>
        <TextField select label="Category" name="category" value={filters.category} onChange={handleFilterChange} sx={{ width: 140 }}>
          <MenuItem value="">All</MenuItem>
          {categories.map(cat => <MenuItem key={cat} value={cat}>{cat}</MenuItem>)}
        </TextField>
        <TextField type="date" label="From" name="startDate" InputLabelProps={{ shrink: true }} value={filters.startDate} onChange={handleFilterChange} />
        <TextField type="date" label="To" name="endDate" InputLabelProps={{ shrink: true }} value={filters.endDate} onChange={handleFilterChange} />
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Category</TableCell>
            <TableCell>Description</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {transactions.map(t => (
            <TableRow key={t._id}>
              <TableCell>{t.date ? new Date(t.date).toLocaleDateString() : ''}</TableCell>
              <TableCell>{t.type}</TableCell>
              <TableCell>{t.category}</TableCell>
              <TableCell>{t.description}</TableCell>
              <TableCell align="right" style={{ color: t.type === 'income' ? 'green' : 'red' }}>
                {t.type === 'income' ? '+' : '-'}₹{t.amount}
              </TableCell>
              <TableCell align="right">
                <IconButton size="small" onClick={() => handleEdit(t)}><EditIcon /></IconButton>
                <IconButton size="small" color="error" onClick={() => handleDelete(t._id)}><DeleteIcon /></IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {transactions.length === 0 && <Typography variant="body2" align="center">No transactions yet.</Typography>}
      <TransactionEditDialog open={!!editTx} onClose={handleEditClose} transaction={editTx} token={token} onUpdated={handleUpdated} />
    </Paper>
  );
} 