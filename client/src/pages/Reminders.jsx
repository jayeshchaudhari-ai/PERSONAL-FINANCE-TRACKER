import React, { useState, useEffect, useCallback } from 'react';
import { Typography, Paper, Box, TextField, Button, List, ListItem, ListItemText, IconButton, Stack, Alert } from '@mui/material';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import DeleteIcon from '@mui/icons-material/Delete';
import AddAlertIcon from '@mui/icons-material/AddAlert';

export default function Reminders() {
  // Get user id from localStorage
  const user = JSON.parse(localStorage.getItem('user'));
  const userKey = user ? `reminders_${user.id}` : 'reminders';

  const [reminders, setReminders] = useState(() => {
    const saved = localStorage.getItem(userKey);
    return saved ? JSON.parse(saved) : [];
  });
  const [form, setForm] = useState({ title: '', date: '', time: '', note: '' });
  const [alert, setAlert] = useState('');
  const [permission, setPermission] = useState(Notification.permission);

  useEffect(() => {
    localStorage.setItem(userKey, JSON.stringify(reminders));
  }, [reminders, userKey]);


  useEffect(() => {
    if (window.Notification && Notification.permission !== 'granted') {
      Notification.requestPermission().then((perm) => setPermission(perm));
    } else if (window.Notification) {
      setPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      reminders.forEach((r, idx) => {
        if (!r.notified && r.date && r.time) {
          const dateTime = new Date(`${r.date}T${r.time}`);
          if (Math.abs(dateTime - now) < 60000) { // within 1 min
            console.log('Reminder triggered:', r.title, r.date, r.time);
            if (window.Notification && Notification.permission === 'granted') {
              new Notification('Reminder: ' + r.title, { body: r.note || 'Bill/Task due now!' });
              console.log('Notification shown');
            } else {
              console.warn('Notification not shown: permission not granted');
            }
            // Play sound
            try {
              const audio = new Audio('/notification.mp3');
              audio.play();
              console.log('Reminder sound played');
            } catch (e) {
              console.warn('Reminder sound playback failed:', e);
            }
            reminders[idx].notified = true;
            setReminders([...reminders]);
          }
        }
      });
    }, 5000); // check every 5 seconds for easier testing
    return () => clearInterval(interval);
  }, [reminders]);

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAdd = e => {
    e.preventDefault();
    if (!form.title || !form.date || !form.time) {
      setAlert('Please enter a title, date, and time for the reminder.');
      return;
    }
    setReminders(r => [...r, { ...form, notified: false }]);
    setForm({ title: '', date: '', time: '', note: '' });
    setAlert('');
  };

  const handleDelete = idx => {
    setReminders(reminders.filter((_, i) => i !== idx));
  };

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Box display="flex" alignItems="center" mb={2}>
        <NotificationsActiveIcon color="warning" sx={{ fontSize: 32, mr: 1 }} />
        <Typography variant="h5" fontWeight={700}>Bill Reminders</Typography>
      </Box>
      <form onSubmit={handleAdd} style={{ marginBottom: 16 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <TextField label="Reminder Title" name="title" value={form.title} onChange={handleChange} sx={{ width: 180 }} required />
          <TextField type="date" label="Due Date" name="date" InputLabelProps={{ shrink: true }} value={form.date} onChange={handleChange} sx={{ width: 160 }} required />
          <TextField type="time" label="Remind At" name="time" InputLabelProps={{ shrink: true }} value={form.time} onChange={handleChange} sx={{ width: 120 }} required />
          <TextField label="Note (optional)" name="note" value={form.note} onChange={handleChange} sx={{ width: 220 }} />
          <Button type="submit" variant="contained" size="large" startIcon={<AddAlertIcon />} sx={{ borderRadius: 3, fontWeight: 700, px: 3, py: 1.3 }}>Add</Button>
        </Stack>
        {alert && <Alert severity="warning" sx={{ mt: 2 }}>{alert}</Alert>}
      </form>
      <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>Upcoming Reminders</Typography>
      <List>
        {reminders.length === 0 && <Typography>No reminders set yet.</Typography>}
        {reminders.map((r, idx) => (
          <ListItem key={idx} secondaryAction={
            <IconButton edge="end" color="error" onClick={() => handleDelete(idx)}><DeleteIcon /></IconButton>
          }>
            <ListItemText
              primary={<span><b>{r.title}</b> <span style={{color:'#ffa726'}}>({r.date} {r.time})</span></span>}
              secondary={r.note}
            />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
