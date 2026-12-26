import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Card,
  CardContent,
  CardActions,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  LinearProgress,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CategoryIcon from '@mui/icons-material/Category';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import TimelineIcon from '@mui/icons-material/Timeline';
import { API_BASE } from '../api';

const PERIODS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export default function Budget() {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    category: '',
    amount: '',
    spent: 0,
    period: 'monthly',
  });
  const [saving, setSaving] = useState(false);
  const token = localStorage.getItem('token');

  // Fetch budgets from backend
  useEffect(() => {
    const fetchBudgets = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_ORIGIN}/api/budgets`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to fetch budgets');
        const data = await res.json();
        setBudgets(data.data || []);
      } catch (err) {
        setError(err.message || 'Error loading budgets');
      } finally {
        setLoading(false);
      }
    };
    fetchBudgets();
  }, [token]);

  const handleOpen = (budget = null) => {
    if (budget) {
      setEditId(budget._id);
      setForm({
        category: budget.category,
        amount: budget.amount,
        spent: budget.spent,
        period: budget.period,
      });
    } else {
      setEditId(null);
      setForm({ category: '', amount: '', spent: 0, period: 'monthly' });
    }
    setError('');
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditId(null);
    setForm({ category: '', amount: '', spent: 0, period: 'monthly' });
    setError('');
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    if (!form.category || !form.amount || form.amount <= 0) {
      setError('Please enter a valid category and amount.');
      return;
    }
    setSaving(true);
    try {
      let res, data;
      if (editId) {
        res = await fetch(`${API_ORIGIN}/api/budgets/${editId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ ...form, amount: Number(form.amount), spent: Number(form.spent) })
        });
        if (!res.ok) throw new Error('Failed to update budget');
        data = await res.json();
        setBudgets(budgets.map(b => b._id === editId ? data.data : b));
      } else {
        res = await fetch(`${API_ORIGIN}/api/budgets`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ ...form, amount: Number(form.amount), spent: Number(form.spent) })
        });
        if (!res.ok) throw new Error('Failed to add budget');
        data = await res.json();
        setBudgets([...budgets, data.data]);
      }
      handleClose();
    } catch (err) {
      setError(err.message || 'Error saving budget');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      const res = await fetch(`${API_ORIGIN}/api/budgets/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete budget');
      setBudgets(budgets.filter(b => b._id !== id));
    } catch (err) {
      setError(err.message || 'Error deleting budget');
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Paper sx={{ p: 3, mb: 3 }} elevation={4}>
        <Box display="flex" alignItems="center" mb={2}>
          <TimelineIcon color="primary" sx={{ fontSize: 32, mr: 1 }} />
          <Typography variant="h5" fontWeight={700}>Budget Planner</Typography>
        </Box>
        <Typography variant="body1" color="text.secondary" mb={2}>
          Set, track, and manage your budgets by category. Stay on top of your spending!
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()}>
          Add Budget
        </Button>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {budgets.map(budget => (
            <Grid item xs={12} md={6} lg={4} key={budget._id}>
              <Card elevation={3} sx={{ borderRadius: 3, position: 'relative' }}>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={1}>
                    <CategoryIcon color="secondary" sx={{ mr: 1 }} />
                    <Typography variant="h6" fontWeight={600}>{budget.category}</Typography>
                  </Box>
                  <Box display="flex" alignItems="center" mb={1}>
                    <MonetizationOnIcon color="success" sx={{ mr: 1 }} />
                    <Typography variant="body1">₹{budget.amount.toLocaleString()} / {PERIODS.find(p => p.value === budget.period)?.label}</Typography>
                  </Box>
                  <Box mb={1}>
                    <Typography variant="body2" color="text.secondary">
                      Spent: ₹{budget.spent.toLocaleString()} ({Math.round((budget.spent / budget.amount) * 100)}%)
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min((budget.spent / budget.amount) * 100, 100)}
                      sx={{ height: 10, borderRadius: 5, mt: 0.5, background: '#e0e0e0' }}
                      color={budget.spent / budget.amount > 1 ? 'error' : 'primary'}
                    />
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    Created: {new Date(budget.createdAt).toLocaleDateString()}
                  </Typography>
                </CardContent>
                <CardActions sx={{ justifyContent: 'flex-end' }}>
                  <Tooltip title="Edit">
                    <IconButton color="primary" onClick={() => handleOpen(budget)}>
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton color="error" onClick={() => handleDelete(budget._id)}>
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add/Edit Budget Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
        <DialogTitle>{editId ? 'Edit Budget' : 'Add Budget'}</DialogTitle>
        <DialogContent>
          <TextField
            label="Category"
            name="category"
            value={form.category}
            onChange={handleChange}
            fullWidth
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            label="Amount (₹)"
            name="amount"
            type="number"
            value={form.amount}
            onChange={handleChange}
            fullWidth
            sx={{ mb: 2 }}
            inputProps={{ min: 0 }}
          />
          <TextField
            label="Spent (₹)"
            name="spent"
            type="number"
            value={form.spent}
            onChange={handleChange}
            fullWidth
            sx={{ mb: 2 }}
            inputProps={{ min: 0 }}
          />
          <TextField
            select
            label="Period"
            name="period"
            value={form.period}
            onChange={handleChange}
            fullWidth
            sx={{ mb: 2 }}
          >
            {PERIODS.map(period => (
              <MenuItem key={period.value} value={period.value}>{period.label}</MenuItem>
            ))}
          </TextField>
          {error && <Typography color="error" variant="body2">{error}</Typography>}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>{editId ? 'Save' : 'Add'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 