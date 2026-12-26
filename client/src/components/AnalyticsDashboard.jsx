import React, { useState } from 'react';
import { Paper, Typography, Grid, Box, TextField, MenuItem, Button } from '@mui/material';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Legend, LineChart, Line } from 'recharts';

const COLORS = ['#1976d2', '#ff4081', '#43a047', '#ffa726', '#29b6f6', '#c60055', '#004ba0', '#ff79b0', '#e53935'];

function getCategoryData(transactions) {
  const map = {};
  transactions.forEach(t => {
    if (!map[t.category]) map[t.category] = 0;
    map[t.category] += Number(t.amount) * (t.type === 'income' ? 1 : -1);
  });
  return Object.entries(map).map(([name, value]) => ({ name, value: Math.abs(value) }));
}

function getMonthlyData(transactions) {
  const map = {};
  transactions.forEach(t => {
    const d = new Date(t.date);
    const key = `${d.getFullYear()}-${('0'+(d.getMonth()+1)).slice(-2)}`;
    if (!map[key]) map[key] = { month: key, income: 0, expense: 0 };
    if (t.type === 'income') map[key].income += Number(t.amount);
    else map[key].expense += Number(t.amount);
  });
  return Object.values(map).sort((a, b) => a.month.localeCompare(b.month));
}

const typeOptions = [
  { value: 'all', label: 'All' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' }
];

export default function AnalyticsDashboard({ transactions }) {
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');
  const [month, setMonth] = useState('all');

  // Collect unique categories and months
  const categories = Array.from(new Set(transactions.map(t => t.category))).filter(Boolean);
  const months = Array.from(new Set(transactions.map(t => {
    const d = new Date(t.date);
    return `${d.getFullYear()}-${('0'+(d.getMonth()+1)).slice(-2)}`;
  })));

  // Filter transactions
  const filtered = transactions.filter(t =>
    (type === 'all' || t.type === type) &&
    (category === 'all' || t.category === category) &&
    (month === 'all' || (() => {
      const d = new Date(t.date);
      return `${d.getFullYear()}-${('0'+(d.getMonth()+1)).slice(-2)}` === month;
    })())
  );

  const categoryData = getCategoryData(filtered);
  const monthlyData = getMonthlyData(filtered);
  const incomeExpense = [
    { name: 'Income', value: filtered.filter(t => t.type === 'income').reduce((a, b) => a + Number(b.amount), 0) },
    { name: 'Expense', value: filtered.filter(t => t.type === 'expense').reduce((a, b) => a + Number(b.amount), 0) },
  ];

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Typography variant="h6" gutterBottom>Analytics & Charts</Typography>
      <Box mb={2}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={4} md={3}>
            <TextField select label="Type" value={type} onChange={e => setType(e.target.value)} size="small" fullWidth>
              {typeOptions.map(opt => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4} md={4}>
            <TextField select label="Category" value={category} onChange={e => setCategory(e.target.value)} size="small" fullWidth>
              <MenuItem value="all">All</MenuItem>
              {categories.map(cat => <MenuItem key={cat} value={cat}>{cat}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4} md={3}>
            <TextField select label="Month" value={month} onChange={e => setMonth(e.target.value)} size="small" fullWidth>
              <MenuItem value="all">All</MenuItem>
              {months.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={12} md={2}>
            <Button variant="outlined" color="primary" fullWidth onClick={() => { setType('all'); setCategory('all'); setMonth('all'); }}>Reset</Button>
          </Grid>
        </Grid>
      </Box>
      <Grid container spacing={4}>
        <Grid item xs={12} md={4}>
          <Typography variant="subtitle2" align="center">Income vs Expense</Typography>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={incomeExpense} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                {incomeExpense.map((entry, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Grid>
        <Grid item xs={12} md={4}>
          <Typography variant="subtitle2" align="center">By Category</Typography>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                {categoryData.map((entry, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Grid>
        <Grid item xs={12} md={4}>
          <Typography variant="subtitle2" align="center">Monthly Trend</Typography>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="income" fill="#43a047" name="Income" />
              <Bar dataKey="expense" fill="#e53935" name="Expense" />
            </BarChart>
          </ResponsiveContainer>
        </Grid>
      </Grid>
    </Paper>
  );
}
