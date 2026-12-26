import React, { useState, useEffect, useCallback } from 'react';
import { CssBaseline, Box, CircularProgress, Typography } from '@mui/material';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import MainLayout from './components/MainLayout';
import Transactions from './pages/Transaction';
import Analytics from './pages/Analytics';
import Goals from './pages/Goals';
import Reminders from './pages/Reminders';
import Profile from './pages/Profile';
import Budget from './pages/Budget';

function App() {
  const navigate = useNavigate();
  // State hooks - called in the same order on every render
  const [user, setUser] = React.useState(null);
  const [isLoading, setIsLoading] = React.useState(true);
  
  // Simple authentication check
  React.useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    
    setIsLoading(false);
  }, []);
  
  // Handle login
  const handleLogin = React.useCallback((userData) => {
    console.log('handleLogin called with:', { 
      hasToken: !!userData?.token,
      hasUser: !!userData?.user,
      userEmail: userData?.user?.email
    });

    if (!userData?.token) {
      const error = new Error('No authentication token provided');
      console.error('Login failed:', error.message);
      throw error;
    }
    
    if (!userData.user) {
      const error = new Error('No user data provided');
      console.error('Login failed:', error.message);
      throw error;
    }
    
    try {
      console.log('Storing token and user data in localStorage');
      localStorage.setItem('token', userData.token);
      localStorage.setItem('user', JSON.stringify(userData.user));
      
      console.log('Updating user state');
      setUser(userData.user);
      console.log('User state updated, navigation should happen automatically');
    } catch (error) {
      console.error('Error during login processing:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      // Clear any partial data that might have been stored
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      throw error; // Re-throw to be handled by the Login component
    }
  }, []);
  
  // Handle logout
  const handleLogout = React.useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);
  
  // Show loading state
  if (isLoading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <CssBaseline />
      <Box sx={{ p: 0 }}>
        <Routes>
          <Route 
            path="/login" 
            element={
              !user ? (
                <Login onLogin={handleLogin} />
              ) : (
                <Navigate to="/dashboard" replace />
              )
            } 
          />
          <Route 
            path="/register" 
            element={
              !user ? (
                <Register onRegister={() => navigate('/login')} />
              ) : (
                <Navigate to="/dashboard" replace />
              )
            } 
          />
          {/* Authenticated routes with sidebar */}
          <Route 
            path="/dashboard" 
            element={
              user ? (
                <MainLayout onLogout={handleLogout}>
                  <Dashboard user={user} />
                </MainLayout>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/transactions" 
            element={
              user ? (
                <MainLayout onLogout={handleLogout}>
                  <Transactions token={localStorage.getItem('token')} />
                </MainLayout>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/analytics" 
            element={
              user ? (
                <MainLayout onLogout={handleLogout}>
                  <Analytics />
                </MainLayout>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/goals" 
            element={
              user ? (
                <MainLayout onLogout={handleLogout}>
                  <Goals />
                </MainLayout>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/reminders" 
            element={
              user ? (
                <MainLayout onLogout={handleLogout}>
                  <Reminders />
                </MainLayout>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/profile" 
            element={
              user ? (
                <MainLayout onLogout={handleLogout}>
                  <Profile />
                </MainLayout>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/budget" 
            element={
              user ? (
                <MainLayout onLogout={handleLogout}>
                  <Budget />
                </MainLayout>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/" 
            element={
              <Navigate to={user ? "/dashboard" : "/login"} replace />
            } 
          />
          <Route 
            path="*" 
            element={
              <Navigate to={user ? "/dashboard" : "/login"} replace />
            } 
          />
        </Routes>
      </Box>
    </>
  );
}

export default App;
