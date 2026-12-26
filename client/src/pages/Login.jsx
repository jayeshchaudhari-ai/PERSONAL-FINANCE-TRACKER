import React, { useState } from 'react';
import { 
  Avatar, 
  Button, 
  TextField, 
  Typography, 
  Container, 
  Box, 
  Alert,
  Paper, 
  useTheme,
  CircularProgress,
  Link
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { login } from '../api';
import { Link as RouterLink } from 'react-router-dom';

export default function Login({ onLogin }) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const theme = useTheme();

  const handleSubmit = async (e) => {
    // Prevent default form submission
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      e.returnValue = false;
    }
    
    console.log('Login form submission started');
    setError('');
    
    
    try {
      // Basic validation
      if (!email || !password) {
        const errMsg = 'Please enter both email and password';
        console.error('Validation error:', errMsg);
        setError(errMsg);
        return false;
      }
      
      // Additional email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        const errMsg = 'Please enter a valid email address';
        console.error('Validation error:', errMsg);
        setError(errMsg);
        return false;
      }
      
      console.log('Starting login process...');
      setIsLoading(true);
      setError('Logging in...');
      
      console.log('Attempting login with email:', email.substring(0, 3) + '...');
      
      try {
        // Make the login request
        console.log('Calling login API...');
        const response = await login({ email, password });
        console.log('Login response received:', {
          hasToken: !!(response?.data?.token),
          hasUserData: !!(response?.data?.user),
          status: response?.status,
          statusText: response?.statusText
        });
        
        if (response?.data?.token) {
          // Prepare user data
          const userData = response.data.user || { email };
          
          // Ensure we have at least an email for the user
          if (!userData.email) userData.email = email;
          
          console.log('Login successful, user data:', userData);
          
          try {
            // Pass the login data to the parent
            console.log('Calling onLogin callback...');
            await onLogin({
              token: response.data.token,
              user: userData
            });
            console.log('onLogin callback completed successfully');
          } catch (callbackError) {
            console.error('Error in onLogin callback:', {
              message: callbackError.message,
              stack: callbackError.stack
            });
            throw new Error('Failed to complete login process');
          }
        } else {
          throw new Error('Invalid response from server: Missing token');
        }
      } catch (apiError) {
        console.error('API Error details:', {
          message: apiError.message,
          response: {
            status: apiError.response?.status,
            statusText: apiError.response?.statusText,
            data: apiError.response?.data
          },
          isAxiosError: apiError.isAxiosError,
          request: apiError.request ? 'Request object exists' : 'No request object'
        });
        
        const errorMessage = apiError.response?.data?.message || 
                           apiError.response?.data?.msg || 
                           apiError.message || 
                           'Login failed. Please check your credentials and try again.';
        
        console.error('Setting error message:', errorMessage);
        setError(errorMessage);
        setPassword('');
        throw apiError;
      }
    } catch (err) {
      console.error('Login process failed:', {
        message: err.message,
        stack: err.stack,
        name: err.name
      });
    } finally {
      console.log('Login process completed, setting loading to false');
      setIsLoading(false);
    }
  };

  return (
    <Container maxWidth="xs">
      <Paper 
        elevation={4} 
        sx={{ 
          mt: 8, 
          p: 4, 
          borderRadius: 4, 
          background: theme.palette.background.paper,
          maxWidth: 480,
          mx: 'auto',
          width: '100%'
        }}
      >
        <Box display="flex" flexDirection="column" alignItems="center">
          <Avatar sx={{ m: 1, bgcolor: 'secondary.main', width: 56, height: 56 }}>
            <LockOutlinedIcon />
          </Avatar>
          <Typography component="h1" variant="h4" sx={{ mb: 2, fontWeight: 'bold' }}>
            Sign In
          </Typography>
          
          {error && (
            <Alert 
              severity="error" 
              sx={{ 
                width: '100%', 
                mb: 2,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}
            >
              {error}
            </Alert>
          )}
          
          <Box 
            component="form" 
            onSubmit={handleSubmit} 
            sx={{ mt: 2, width: '100%' }}
            noValidate
          >
            <TextField 
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email Address"
              name="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value.trim().toLowerCase())}
              disabled={isLoading}
              sx={{ mb: 2 }}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password"
              id="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              sx={{ mb: 3 }}
            />
            
            <Button
              type="submit"
              fullWidth
              variant="contained"
              color="primary"
              disabled={isLoading}
              sx={{ mt: 2, mb: 2, py: 1.5 }}
            >
              {isLoading ? (
                <CircularProgress size={24} color="inherit" />
              ) : (
                'Sign In'
              )}
            </Button>
            
            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Typography variant="body2" color="textSecondary" component="span">
                Don't have an account?{' '}
                <Link component={RouterLink} to="/register" variant="body2">
                  Sign up here
                </Link>
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
}
