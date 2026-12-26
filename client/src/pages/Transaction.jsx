import React, { useState, useEffect } from 'react';
import {
  Box, TextField, Button, MenuItem, Typography, Alert, Stack, Paper, Table, TableHead, TableRow, TableCell, TableBody, IconButton, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { getTransactions, addTransaction, updateTransaction, deleteTransaction } from '../api';

const categories = [
  'Salary', 'Business', 'Investment', 'Gift', 'Food', 'Shopping', 'Bills', 'Travel', 'Other'
];

function TransactionEditDialog({ open, onClose, transaction, token, onUpdated }) {
  const [form, setForm] = useState({ ...transaction });
  const [error, setError] = useState('');

  useEffect(() => {
    setForm({ ...transaction });
  }, [transaction]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await updateTransaction(transaction._id, form, token);
      onUpdated();
      onClose();
    } catch (err) {
      setError('Failed to update transaction');
    }
  };

  if (!transaction) return null;

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Edit Transaction</DialogTitle>
      <DialogContent>
        <form id="edit-transaction-form" onSubmit={handleSubmit}>
          <TextField select label="Type" name="type" value={form.type} onChange={handleChange} fullWidth margin="normal">
            <MenuItem value="income">Income</MenuItem>
            <MenuItem value="expense">Expense</MenuItem>
          </TextField>
          <TextField label="Amount" name="amount" value={form.amount} onChange={handleChange} fullWidth margin="normal" />
          <TextField select label="Category" name="category" value={form.category} onChange={handleChange} fullWidth margin="normal">
            {categories.map(cat => <MenuItem key={cat} value={cat}>{cat}</MenuItem>)}
          </TextField>
          <TextField label="Description" name="description" value={form.description} onChange={handleChange} fullWidth margin="normal" />
          <TextField type="date" label="Date" name="date" InputLabelProps={{ shrink: true }} value={form.date ? form.date.slice(0,10) : ''} onChange={handleChange} fullWidth margin="normal" />
          {error && <Alert severity="error">{error}</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" form="edit-transaction-form" variant="contained">Save</Button>
      </DialogActions>
    </Dialog>
  );
}

function TransactionForm({ token, onAdd, buttonSpacing = 2 }) {
  const [type, setType] = useState('income');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Salary');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!amount || isNaN(amount)) {
      setError('Amount must be a number');
      return;
    }
    try {
      await addTransaction({ type, amount, category, description, date });
      setType('income'); setAmount(''); setCategory('Salary'); setDescription(''); setDate('');
      onAdd && onAdd();
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to add transaction');
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mb: 3, mt: 2 }}>
      <Typography variant="h6" gutterBottom>Add Transaction</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={buttonSpacing} alignItems="center" sx={{ mb: 2 }}>
        <TextField select label="Type" value={type} onChange={e => setType(e.target.value)} sx={{ width: 120 }}>
          <MenuItem value="income">Income</MenuItem>
          <MenuItem value="expense">Expense</MenuItem>
        </TextField>
        <TextField label="Amount" value={amount} onChange={e => setAmount(e.target.value)} sx={{ width: 120 }} required />
        <TextField select label="Category" value={category} onChange={e => setCategory(e.target.value)} sx={{ width: 140 }}>
          {categories.map(cat => <MenuItem key={cat} value={cat}>{cat}</MenuItem>)}
        </TextField>
        <TextField label="Description" value={description} onChange={e => setDescription(e.target.value)} sx={{ width: 180 }} />
        <TextField type="date" label="Date" InputLabelProps={{ shrink: true }} value={date} onChange={e => setDate(e.target.value)} sx={{ width: 150 }} />
        <Button type="submit" variant="contained" size="large" sx={{ borderRadius: 3, fontWeight: 700, px: 3, py: 1.3 }}>Add</Button>
      </Stack>
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
    </Box>
  );
}

function TransactionHistory({ token, refresh }) {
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
        } else {
          setTransactions([]);
        }
      } catch (err) {
        setError('Failed to fetch transactions. ' + (err.message || ''));
        setTransactions([]);
      }
    }
    if (token) {
      fetchTransactions();
    } else {
      setError('Not authenticated. Please log in.');
      setTransactions([]);
    }
    // eslint-disable-next-line
  }, [token, refresh, filters]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await deleteTransaction(id);
      const updatedTransactions = transactions.filter(t => t._id !== id);
      setTransactions(updatedTransactions);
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

export default function Transactions({ token }) {
  const [refresh, setRefresh] = useState(0);

  const handleAdd = () => setRefresh(r => r + 1);

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Typography variant="h5" fontWeight={700} color="primary" gutterBottom>Transactions</Typography>
      <TransactionForm token={token} onAdd={handleAdd} />
      <TransactionHistory token={token} refresh={refresh} />
    </Paper>
  );
}

export { TransactionEditDialog }; 