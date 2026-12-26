import React, { useState, useEffect, useRef } from 'react';
import { 
  Typography, 
  Paper, 
  Box, 
  Avatar, 
  Button, 
  TextField, 
  Stack, 
  Alert, 
  IconButton, 
  // CircularProgress removed,
  Divider,
  InputAdornment
} from '@mui/material';
import { 
  AccountCircle as AccountCircleIcon, 
  PhotoCamera, 
  Email as EmailIcon,
  Lock as LockIcon,
  Person as PersonIcon
} from '@mui/icons-material';
import { API_BASE, getCurrentUser, updateProfile } from '../api';

const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export default function Profile() {
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ 
    username: '', 
    email: '', 
    password: '', 
    avatar: '', 
    avatarFile: null 
  });
  const [alert, setAlert] = useState({ message: '', severity: 'info' });
  const fileInputRef = useRef();
  const token = localStorage.getItem('token');

  // Fetch user data on component mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const response = await getCurrentUser(token);
        const userData = response.data;
        
        // Ensure avatar URL is complete (prepend API base URL if it's a relative path)
        let avatarUrl = userData.avatar || '';
        if (avatarUrl && !avatarUrl.startsWith('http') && !avatarUrl.startsWith('data:')) {
          // If it's a relative path, prepend the API base URL
          const baseUrl = API_ORIGIN;
          avatarUrl = `${baseUrl}${avatarUrl.startsWith('/') ? '' : '/'}${avatarUrl}`;
        }
        
        setUser({
          ...userData,
          avatar: avatarUrl
        });
        
        setForm({
          username: userData.username,
          email: userData.email,
          password: '',
          avatar: avatarUrl,
          avatarFile: null
        });
        
        setAlert({ message: '', severity: 'info' });
      } catch (err) {
        console.error('Error fetching user:', err);
        setAlert({ 
          message: 'Failed to load profile data. Please try again later.', 
          severity: 'error' 
        });
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchUser();
    } else {
      setLoading(false);
      setAlert({ 
        message: 'Please log in to view your profile', 
        severity: 'warning' 
      });
    }
  }, [token]);

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleEdit = () => {
    setEditing(true);
    setAlert({ message: '', severity: 'info' });
  };

  const handleCancel = () => {
    setEditing(false);
    if (user) {
      setForm({
        username: user.username,
        email: user.email,
        password: '',
        avatar: user.avatar || ''
      });
    }
    setAlert({ message: '', severity: 'info' });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Check file type
    if (!file.type.match('image.*')) {
      setAlert({
        message: 'Only image files are allowed (JPEG, PNG, GIF)',
        severity: 'error'
      });
      return;
    }
    
    // Check file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setAlert({
        message: 'Image size should be less than 5MB',
        severity: 'error'
      });
      return;
    }
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm(prev => ({
        ...prev,
        avatar: reader.result, // This will be a data URL for preview
        avatarFile: file // Store the file object for upload
      }));
    };
    
    reader.onerror = () => {
      console.error('Error reading file');
      setAlert({
        message: 'Error reading the image file',
        severity: 'error'
      });
    };
    
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    
    if (!form.username || !form.email) {
      setAlert({ 
        message: 'Username and email are required.', 
        severity: 'error' 
      });
      return;
    }

    try {
      setLoading(true);
      
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('username', form.username);
      formData.append('email', form.email);
      
      if (form.password) {
        formData.append('password', form.password);
      }
      if (form.avatarFile) {
        formData.append('avatar', form.avatarFile);
      }

      // Use the updateProfile function from the API
      const response = await updateProfile(formData, token);
      
      // Update the user state with the new data
      const updatedUser = response.data.user;
      setUser(updatedUser);
      
      // Update the form state with the new data
      setForm(prev => ({
        ...prev,
        username: updatedUser.username,
        email: updatedUser.email,
        avatar: updatedUser.avatar || prev.avatar,
        password: '', // Clear password field after successful update
        avatarFile: null // Reset the file input
      }));
      
      setEditing(false);
      setAlert({ 
        message: response.data.msg || 'Profile updated successfully!', 
        severity: 'success' 
      });
      
      // Update the user in localStorage if needed
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      if (storedUser) {
        localStorage.setItem('user', JSON.stringify({
          ...storedUser,
          username: updatedUser.username,
          email: updatedUser.email,
          avatar: updatedUser.avatar || storedUser.avatar
        }));
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      setAlert({ 
        message: err.response?.data?.msg || 'Failed to update profile. Please try again.', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const avatarSrc = form.avatar || (user?.avatar ? 
    (user.avatar.startsWith('http') ? user.avatar : `${API_ORIGIN}${user.avatar}`) : 
    null
  );

  if (loading && !user) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <div>Loading...</div>
      </Box>
    );
  }

  if (!user) {
    return (
      <Paper sx={{ p: 3, mt: 3 }}>
        <Alert severity={alert.severity}>
          {alert.message || 'Please log in to view your profile'}
        </Alert>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 3, mt: 3, maxWidth: 600, mx: 'auto' }}>
      <Box mb={3}>
        <Typography variant="h5" fontWeight={700} gutterBottom>Your Profile</Typography>
        <Divider />
      </Box>
      
      <Box display="flex" alignItems="flex-start" mb={4}>
        <Box sx={{ position: 'relative', mr: 3 }}>
          <Avatar 
            sx={{ 
              width: 100, 
              height: 100, 
              bgcolor: 'primary.main',
              fontSize: '2.5rem'
            }} 
            src={avatarSrc}
          >
            {!avatarSrc && (
              <AccountCircleIcon sx={{ fontSize: 80 }} />
            )}
          </Avatar>
          {editing && (
            <IconButton
              color="primary"
              aria-label="upload picture"
              component="span"
              sx={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                bgcolor: 'background.paper',
                boxShadow: 1,
                '&:hover': {
                  bgcolor: 'background.default',
                },
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <PhotoCamera />
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                ref={fileInputRef}
                onChange={handleFileChange}
              />
            </IconButton>
          )}
        </Box>

        
        <Box flexGrow={1}>
          <Typography variant="h4" fontWeight={600} gutterBottom>
            {editing ? form.username : user.username}
          </Typography>
          <Box display="flex" alignItems="center" mb={1}>
            <EmailIcon color="action" sx={{ mr: 1 }} />
            <Typography variant="body1" color="text.secondary">
              {editing ? form.email : user.email}
            </Typography>
          </Box>
          {editing && (
            <Box display="flex" alignItems="center">
              <LockIcon color="action" sx={{ mr: 1 }} />
              <Typography variant="body2" color="text.secondary">
                {form.password ? 'New password set' : 'Password unchanged'}
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {alert.message && (
        <Alert severity={alert.severity} sx={{ mb: 3 }}>
          {alert.message}
        </Alert>
      )}

      {editing ? (
        <form onSubmit={handleSave}>
          <Stack spacing={3} sx={{ maxWidth: 500 }}>
            <TextField
              label="Username"
              name="username"
              value={form.username}
              onChange={handleChange}
              required
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
            
            <TextField
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
            
            <TextField
              label="New Password (leave blank to keep current)"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />

            <Box display="flex" justifyContent="flex-end" gap={2} mt={2}>
              <Button 
                variant="outlined" 
                color="secondary" 
                onClick={handleCancel}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                variant="contained" 
                color="primary"
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </Box>
          </Stack>
        </form>
      ) : (
        <Button 
          variant="contained" 
          color="primary" 
          onClick={handleEdit}
          sx={{ mt: 2 }}
        >
          Edit Profile
        </Button>
      )}
    </Paper>
  );
}
