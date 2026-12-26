import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  Grid, 
  Card, 
  CardContent, 
  CardActions, 
  Button, 
  TextField, 
  MenuItem, 
  IconButton, 
  LinearProgress, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions,
  Alert,
  Snackbar,
  Divider,
  Chip,
  // CircularProgress removed
} from '@mui/material';
import { 
  Add as AddIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon,
  EmojiEvents as GoalIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import { api } from '../api';

const goalCategories = [
  'Vacation', 'Emergency Fund', 'Car', 'Home', 'Education',
  'Retirement', 'Investment', 'Gadget', 'Wedding', 'Other'
];

const goalPeriods = ['1 month', '3 months', '6 months', '1 year', '2+ years'];

const GoalCard = ({ goal, onEdit, onDelete, loading, onUpdateProgress }) => {
  const { _id, title, targetAmount, currentAmount, targetDate, description, category } = goal;
  const progress = targetAmount > 0 ? Math.min(100, (currentAmount / targetAmount) * 100) : 0;
  const remaining = Math.max(0, targetAmount - currentAmount);
  const daysLeft = targetDate ? Math.ceil((new Date(targetDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;
  const [addAmount, setAddAmount] = React.useState('');
  
  const getProgressColor = (value) => {
    if (value >= 90) return 'success';
    if (value >= 50) return 'primary';
    return 'warning';
  };

  const handleAddAmount = () => {
    const value = parseFloat(addAmount) || 0;
    if (value > 0) {
      onUpdateProgress(_id, currentAmount + value);
      setAddAmount('');
    }
  };

  return (
    <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box>
            <Typography variant="h6" component="div">
              {title}
            </Typography>
            {category && (
              <Chip 
                label={category} 
                size="small" 
                color="primary" 
                variant="outlined"
                sx={{ mt: 0.5 }}
              />
            )}
          </Box>
          <Box>
            <IconButton 
              size="small" 
              onClick={(e) => {
                e.stopPropagation();
                onEdit(goal);
              }}
              disabled={loading}
            >
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton 
              size="small" 
              onClick={(e) => {
                e.stopPropagation();
                onDelete(_id);
              }}
              disabled={loading}
              color="error"
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>
        
        {description && (
          <Typography variant="body2" color="text.secondary" paragraph>
            {description}
          </Typography>
        )}
        
        <Box mb={2}>
          <Box display="flex" justifyContent="space-between" mb={0.5}>
            <Typography variant="body2" color="text.secondary">
              Progress
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {progress.toFixed(1)}%
            </Typography>
          </Box>
          <LinearProgress 
            variant="determinate" 
            value={progress} 
            color={getProgressColor(progress)}
            sx={{ height: 8, borderRadius: 2, mb: 1 }}
          />
          
          <Grid container spacing={1}>
            <Grid item xs={6}>
              <Typography variant="body2" color="text.secondary">
                Target: ₹{targetAmount.toLocaleString()}
              </Typography>
            </Grid>
            <Grid item xs={6} textAlign="right">
              <Typography variant="body2" color="text.secondary">
                Saved: ₹{currentAmount.toLocaleString()}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="body2" color="text.secondary">
                Remaining: ₹{remaining.toLocaleString()}
              </Typography>
            </Grid>
            <Grid item xs={6} textAlign="right">
              <Typography 
                variant="body2" 
                color={daysLeft < 0 ? 'error.main' : 'text.secondary'}
                fontWeight={daysLeft < 30 ? 'bold' : 'normal'}
              >
                {daysLeft !== null ? (
                  daysLeft > 0 ? `${daysLeft} days left` : `${Math.abs(daysLeft)} days overdue`
                ) : 'No deadline'}
              </Typography>
            </Grid>
          </Grid>
        </Box>
      </CardContent>
      
      <Divider />
      <CardActions sx={{ p: 1 }}>
        <TextField
          size="small"
          type="number"
          placeholder="Add amount"
          value={addAmount}
          onChange={e => setAddAmount(e.target.value)}
          InputProps={{
            startAdornment: <Typography sx={{ mr: 1 }}>₹</Typography>,
            endAdornment: (
              <Button 
                size="small" 
                onClick={handleAddAmount}
                disabled={loading}
              >
                Add
              </Button>
            ),
          }}
          sx={{ flexGrow: 1 }}
          inputProps={{
            min: '0.01',
            step: '0.01',
            style: { textAlign: 'right' }
          }}
        />
      </CardActions>
    </Card>
  );
};

function getGoalProgress(goals = []) {
  return goals.map(goal => {
    const saved = Number(goal.currentAmount || 0);
    const target = Number(goal.targetAmount || 1);
    const progress = Math.min(100, (saved / target) * 100);
    return {
      ...goal,
      progress,
      remaining: Math.max(0, target - saved),
      daysLeft: goal.targetDate ? Math.ceil((new Date(goal.targetDate) - new Date()) / (1000 * 60 * 60 * 24)) : null
    };
  });
}

function Goals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [alert, setAlert] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  const [form, setForm] = useState({
    title: '',
    description: '',
    targetAmount: '',
    currentAmount: '0',
    targetDate: '',
    category: ''
  });

  // Fetch goals from the server
  const fetchGoals = async () => {
    try {
      setLoading(true);
      const response = await api.get('/goals');
      setGoals(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching goals:', error);
      showAlert(error.response?.data?.msg || 'Failed to load goals', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleOpenDialog = (goal = null) => {
    if (goal) {
      setEditingGoal(goal);
      setForm({
        title: goal.title,
        description: goal.description || '',
        targetAmount: goal.targetAmount,
        currentAmount: goal.currentAmount || '0',
        targetDate: goal.targetDate ? goal.targetDate.split('T')[0] : '',
        category: goal.category || ''
      });
    } else {
      setEditingGoal(null);
      setForm({
        title: '',
        description: '',
        targetAmount: '',
        currentAmount: '0',
        targetDate: '',
        category: ''
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!form.title || !form.targetAmount || isNaN(form.targetAmount)) {
      showAlert('Please enter a valid title and target amount', 'error');
      return;
    }

    try {
      const goalData = {
        title: form.title,
        description: form.description,
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount || 0),
        targetDate: form.targetDate || null,
        category: form.category || null
      };

      if (editingGoal) {
        await api.put(`/goals/${editingGoal._id}`, goalData);
        showAlert('Goal updated successfully', 'success');
      } else {
        await api.post('/goals', goalData);
        showAlert('Goal created successfully', 'success');
      }
      
      await fetchGoals();
      handleCloseDialog();
    } catch (error) {
      console.error('Error saving goal:', error);
      showAlert(error.response?.data?.message || 'Failed to save goal', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this goal?')) {
      try {
        await api.delete(`/goals/${id}`);
        showAlert('Goal deleted successfully', 'success');
        await fetchGoals();
      } catch (error) {
        console.error('Error deleting goal:', error);
        showAlert('Failed to delete goal', 'error');
      }
    }
  };

  const handleUpdateProgress = async (goalId, newAmount) => {
    try {
      const goal = goals.find(g => g._id === goalId);
      if (!goal) return;
      
      await api.put(`/goals/${goalId}`, { currentAmount: Number(newAmount) });
      
      showAlert('Progress updated successfully', 'success');
      await fetchGoals();
    } catch (error) {
      console.error('Error updating progress:', error);
      showAlert('Failed to update progress', 'error');
    }
  };

  const showAlert = (message, severity = 'info') => {
    setAlert({
      open: true,
      message,
      severity
    });
  };

  const handleCloseAlert = () => {
    setAlert(prev => ({ ...prev, open: false }));
  };

  const totalSaved = goals.reduce((sum, goal) => sum + Number(goal.currentAmount || 0), 0);
  const totalTarget = goals.reduce((sum, goal) => sum + Number(goal.targetAmount || 0), 0);
  const totalProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;
  const completedGoals = goals.filter(goal => 
    Number(goal.currentAmount || 0) >= Number(goal.targetAmount || 0)
  ).length;

  return (
    <Box sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Financial Goals
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Track your savings progress and stay motivated
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
        >
          New Goal
        </Button>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Typography variant="subtitle2" color="text.secondary">Total Goals</Typography>
            <Typography variant="h4" gutterBottom>{goals.length}</Typography>
            <Box display="flex" alignItems="center">
              <CheckCircleIcon color="success" sx={{ mr: 1 }} />
              <Typography variant="body2" color="text.secondary">
                {completedGoals} completed
              </Typography>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Typography variant="subtitle2" color="text.secondary">Total Saved</Typography>
            <Typography variant="h4" gutterBottom>
              ₹{totalSaved.toLocaleString()}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              of ₹{totalTarget.toLocaleString()} target
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Typography variant="subtitle2" color="text.secondary">Overall Progress</Typography>
            <Box display="flex" alignItems="center" mb={1}>
              <Typography variant="h4" sx={{ mr: 1 }}>
                {totalProgress.toFixed(1)}%
              </Typography>
              <GoalIcon color="primary" />
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={totalProgress} 
              color={totalProgress >= 90 ? 'success' : totalProgress >= 50 ? 'primary' : 'warning'}
              sx={{ height: 8, borderRadius: 2 }}
            />
          </Paper>
        </Grid>
      </Grid>

      {/* Goals Grid */}
      {loading && goals.length === 0 ? (
        <Box display="flex" justifyContent="center" my={4}>
          <div>Loading goals...</div>
        </Box>
      ) : goals.length > 0 ? (
        <Grid container spacing={3}>
          {goals.map((goal) => (
            <Grid item xs={12} sm={6} lg={4} key={goal._id}>
              <GoalCard 
                goal={goal} 
                onEdit={handleOpenDialog}
                onDelete={handleDelete}
                onUpdateProgress={handleUpdateProgress}
                loading={loading}
              />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <GoalIcon sx={{ fontSize: 60, mb: 2, opacity: 0.3 }} />
          <Typography variant="h6" gutterBottom>
            No Goals Yet
          </Typography>
          <Typography color="text.secondary" paragraph>
            Create your first financial goal to start tracking your progress.
          </Typography>
          <Button 
            variant="contained" 
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Create Goal
          </Button>
        </Paper>
      )}

      {/* Add/Edit Goal Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>{editingGoal ? 'Edit Goal' : 'Create New Goal'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Goal Title"
                  name="title"
                  value={form.title}
                  onChange={handleInputChange}
                  required
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  name="description"
                  value={form.description}
                  onChange={handleInputChange}
                  multiline
                  rows={2}
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="Category"
                  name="category"
                  value={form.category}
                  onChange={handleInputChange}
                  margin="normal"
                >
                  <MenuItem value="">
                    <em>None</em>
                  </MenuItem>
                  {goalCategories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Target Amount"
                  name="targetAmount"
                  type="number"
                  value={form.targetAmount}
                  onChange={handleInputChange}
                  required
                  margin="normal"
                  inputProps={{
                    min: '0.01',
                    step: '0.01'
                  }}
                  InputProps={{
                    startAdornment: <Typography sx={{ mr: 1 }}>₹</Typography>
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Current Amount"
                  name="currentAmount"
                  type="number"
                  value={form.currentAmount}
                  onChange={handleInputChange}
                  margin="normal"
                  inputProps={{
                    min: '0',
                    step: '0.01'
                  }}
                  InputProps={{
                    startAdornment: <Typography sx={{ mr: 1 }}>₹</Typography>
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Target Date"
                  name="targetDate"
                  type="date"
                  value={form.targetDate}
                  onChange={handleInputChange}
                  margin="normal"
                  InputLabelProps={{
                    shrink: true,
                  }}
                  inputProps={{
                    min: new Date().toISOString().split('T')[0]
                  }}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
            <Button onClick={handleCloseDialog}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="contained" 
              disabled={loading}
            >
              {editingGoal ? 'Update' : 'Create'} Goal
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Alert Snackbar */}
      <Snackbar 
        open={alert.open} 
        autoHideDuration={6000} 
        onClose={handleCloseAlert}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={handleCloseAlert} 
          severity={alert.severity}
          sx={{ width: '100%' }}
        >
          {alert.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default Goals;
