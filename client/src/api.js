import axios from 'axios';

// Set the API base URL
export const API_BASE = 'http://127.0.0.1:5001/api';

// Create axios instance with default config
const createApiInstance = () => {
  const instance = axios.create({
    baseURL: API_BASE,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    },
    timeout: 30000,
    validateStatus: function (status) {
      return status < 500;
    }
  });

  // Request interceptor
  instance.interceptors.request.use(
    (config) => {
      // Log request
      console.log(`[API] ${config.method.toUpperCase()} ${config.url}`, {
        data: config.data,
        params: config.params,
        headers: config.headers
      });
      
      // Add auth token if exists
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      
      // Ensure credentials are sent with every request
      config.withCredentials = true;
      
      return config;
    },
    (error) => {
      console.error('[API] Request error:', error);
      return Promise.reject({
        message: 'Request failed. Please check your connection.',
        isNetworkError: true,
        originalError: error
      });
    }
  );

  // Response interceptor
  instance.interceptors.response.use(
    (response) => {
      console.log(`[API] Response ${response.status} ${response.config.url}`, {
        data: response.data,
        headers: response.headers
      });
      
      // If the response has an error status but no error message, add a default one
      if (response.status >= 400 && response.data && !response.data.message) {
        response.data.message = `Request failed with status ${response.status}`;
      }
      
      return response;
    },
    (error) => {
      // Create a more detailed error object
      const apiError = {
        message: 'An unexpected error occurred',
        status: null,
        data: null,
        isNetworkError: false,
        originalError: error
      };
      
      if (error.response) {
        // Server responded with a status code outside 2xx
        apiError.status = error.response.status;
        apiError.data = error.response.data;
        apiError.message = error.response.data?.message || 
                         error.response.data?.error || 
                         `Request failed with status ${error.response.status}`;
        
        console.error('[API] Response error:', {
          status: error.response.status,
          url: error.config.url,
          method: error.config.method,
          data: error.config.data,
          response: error.response.data,
          headers: error.response.headers
        });
      } else if (error.request) {
        // Request was made but no response received
        apiError.isNetworkError = true;
        apiError.message = 'No response from server. Please check your connection.';
        
        console.error('[API] No response received:', {
          url: error.config?.url,
          method: error.config?.method,
          request: error.request
        });
      } else {
        // Something happened in setting up the request
        apiError.message = error.message || 'Error setting up the request';
        
        console.error('[API] Request setup error:', {
          message: error.message,
          config: error.config
        });
      }
      
      console.error('[API] Full error details:', apiError);
      return Promise.reject(apiError);
    }
  );

  return instance;
};

// Export the API instance
export const api = createApiInstance();

// Helper function to get auth headers
export const getAuthHeaders = (token) => ({
  headers: { 
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    // Only add token if it exists, but don't redirect if it doesn't
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers['Content-Type'] = 'application/json';
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    // Handle successful responses
    if (response.data && typeof response.data === 'object') {
      return response;
    }
    // If response data is not an object, ensure it's properly formatted
    return { ...response, data: response.data || {} };
  },
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      const errorMsg = error.response?.data?.msg || 'Your session has expired. Please log in again.';
      console.error('Authentication error:', errorMsg);
      
      // Clear invalid token
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Redirect to login page if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    
    // Ensure we always return a consistent error format
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.msg || 
                        error.message || 
                        'An error occurred';
    
    return Promise.reject({
      message: errorMessage,
      status: error.response?.status,
      data: error.response?.data
    });
  }
);

// Auth API
export const register = async (data) => {
  try {
    console.log('Sending registration request with data:', data);
    const response = await api.post('/auth/register', data);
    
    console.log('Registration response received:', response);
    
    if (response.data?.success) {
      // Store the token and user data in localStorage
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
      }
      if (response.data.user) {
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      const result = {
        data: {
          token: response.data.token,
          user: response.data.user
        },
        message: response.data.msg || 'Registration successful'
      };
      
      console.log('Registration successful:', result);
      return result;
    } else {
      const errorMsg = response.data?.msg || 'Registration failed';
      console.error('Registration failed:', errorMsg, response.data);
      throw new Error(errorMsg);
    }
  } catch (error) {
    console.error('Registration error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      config: error.config,
      stack: error.stack
    });
    
    let errorMessage = 'Registration failed. Please try again.';
    
    if (error.response) {
      // Server responded with an error status code
      errorMessage = error.response.data?.msg || 
                   error.response.data?.message || 
                   `Server error: ${error.response.status}`;
    } else if (error.isNetworkError) {
      errorMessage = error.message || 'Network error. Please check your connection.';
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    const registrationError = new Error(errorMessage);
    registrationError.details = error.response?.data || {};
    throw registrationError;
  }
};

export const login = async (credentials) => {
  try {
    console.log('Sending login request with credentials:', { 
      email: credentials.email,
      hasPassword: !!credentials.password 
    });
    
    const response = await api.post('/auth/login', credentials);
    
    console.log('Login response received:', {
      status: response.status,
      hasToken: !!response.data?.token,
      hasUser: !!response.data?.user
    });
    
    if (response.data?.success) {
      // Store the token and user data in localStorage
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
      }
      if (response.data.user) {
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      const result = {
        data: {
          token: response.data.token,
          user: response.data.user
        },
        message: response.data.msg || 'Login successful'
      };
      
      console.log('Login successful:', result);
      return result;
    } else {
      const errorMsg = response.data?.msg || 'Login failed';
      console.error('Login failed:', errorMsg, response.data);
      throw new Error(errorMsg);
    }
  } catch (error) {
    console.error('Login error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      config: error.config,
      stack: error.stack
    });
    
    let errorMessage = 'Login failed. Please check your credentials and try again.';
    
    if (error.response) {
      // Server responded with an error status code
      if (error.response.status === 401 || error.response.status === 400) {
        errorMessage = 'Invalid email or password';
      } else {
        errorMessage = error.response.data?.msg || 
                     error.response.data?.message || 
                     `Server error: ${error.response.status}`;
      }
    } else if (error.isNetworkError) {
      errorMessage = error.message || 'Network error. Please check your connection.';
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    const loginError = new Error(errorMessage);
    loginError.details = error.response?.data || {};
    throw loginError;
  }
};

// Profile API
export const getCurrentUser = () => api.get('/auth/me');

export const updateProfile = (formData) => {
  // Create new FormData and append all fields
  const formDataToSend = new FormData();
  Object.keys(formData).forEach(key => {
    if (formData[key] !== undefined && formData[key] !== null) {
      formDataToSend.append(key, formData[key]);
    }
  });
  
  return api.put('/auth/profile', formDataToSend, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

// Helper function to handle API responses
const handleResponse = (response) => {
  console.log('Handling response:', {
    status: response?.status,
    statusText: response?.statusText,
    data: response?.data,
    config: {
      url: response?.config?.url,
      method: response?.config?.method,
      params: response?.config?.params
    }
  });

  // If response has a data property, return it, otherwise return the response
  if (response?.data !== undefined) {
    // Handle different response formats
    if (response.data.success === false) {
      throw new Error(response.data.message || 'Request failed');
    }
    return response.data;
  }
  
  return response;
};

// Helper function to handle API errors
const handleError = (error, context) => {
  console.error(`Error in ${context}:`, {
    status: error.response?.status,
    statusText: error.response?.statusText,
    data: error.response?.data,
    message: error.message,
    config: {
      url: error.config?.url,
      method: error.config?.method,
      params: error.config?.params
    },
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
  });
  
  // Handle network errors
  if (error.message === 'Network Error') {
    console.error('Network error - server may be down');
    return Promise.reject({
      message: 'Unable to connect to the server. Please check your internet connection.',
      isNetworkError: true,
      originalError: error
    });
  }
  
  // Handle HTTP errors
  if (error.response) {
    const { status, data } = error.response;
    let errorMessage = data?.message || error.message || 'An error occurred';
    
    // Handle specific status codes
    if (status === 400 && data?.errors) {
      // Handle validation errors
      const errorMessages = Object.values(data.errors).flat();
      errorMessage = `Validation error: ${errorMessages.join(', ')}`;
    } else if (status === 401) {
      // Clear invalid token
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Redirect to login if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      errorMessage = 'Your session has expired. Please log in again.';
    } else if (status === 403) {
      errorMessage = 'You do not have permission to perform this action';
    } else if (status === 404) {
      errorMessage = data?.message || 'Requested resource not found';
    } else if (status >= 500) {
      errorMessage = 'Server error. Please try again later.';
    }
    
    return Promise.reject({
      message: errorMessage,
      status,
      data,
      isServerError: status >= 500,
      isClientError: status >= 400 && status < 500,
      originalError: error
    });
  }
  
  // Handle other errors
  console.error('Unexpected error:', error);
  return Promise.reject({
    message: error.message || 'An unexpected error occurred',
    originalError: error
  });
};

// Budgets API
export const getBudgets = async () => {
  try {
    console.log('Fetching budgets...');
    const response = await api.get('/budgets');
    console.log('Budgets response:', response);
    return handleResponse(response);
  } catch (error) {
    console.error('Error in getBudgets:', error);
    return handleError(error, 'getBudgets');
  }
};

export const createBudget = async (budget) => {
  try {
    console.log('Creating budget:', budget);
    const response = await api.post('/budgets', budget);
    console.log('Create budget response:', response);
    return handleResponse(response);
  } catch (error) {
    console.error('Error in createBudget:', error);
    return handleError(error, 'createBudget');
  }
};

export const updateBudget = async (id, budget) => {
  try {
    console.log(`Updating budget ${id}:`, budget);
    const response = await api.put(`/budgets/${id}`, budget);
    console.log('Update budget response:', response);
    return handleResponse(response);
  } catch (error) {
    console.error('Error in updateBudget:', error);
    return handleError(error, 'updateBudget');
  }
};

export const deleteBudget = async (id) => {
  try {
    console.log('Deleting budget:', id);
    const response = await api.delete(`/budgets/${id}`);
    console.log('Delete budget response:', response);
    return handleResponse(response);
  } catch (error) {
    console.error('Error in deleteBudget:', error);
    return handleError(error, 'deleteBudget');
  }
};

// Goals API
export const getGoals = async () => {
  try {
    const response = await api.get('/goals');
    return handleResponse(response);
  } catch (error) {
    return handleError(error, 'getGoals');
  }
};

export const createGoal = async (goal) => {
  try {
    const response = await api.post('/goals', goal);
    return handleResponse(response);
  } catch (error) {
    return handleError(error, 'createGoal');
  }
};

export const updateGoal = async (id, goal) => {
  try {
    const response = await api.put(`/goals/${id}`, goal);
    return handleResponse(response);
  } catch (error) {
    return handleError(error, 'updateGoal');
  }
};

export const deleteGoal = async (id) => {
  try {
    const response = await api.delete(`/goals/${id}`);
    return handleResponse(response);
  } catch (error) {
    return handleError(error, 'deleteGoal');
  }
};

// Reminders API
export const getReminders = () => api.get('/reminders');
export const createReminder = (reminder) => api.post('/reminders', reminder);
export const updateReminder = (id, reminder) => api.put(`/reminders/${id}`, reminder);
export const deleteReminder = (id) => api.delete(`/reminders/${id}`);

// Transactions API
export const addTransaction = (data) => api.post('/transactions', data);
export const getTransactions = async (filters = {}) => {
  console.log('Fetching transactions with filters:', filters);
  
  try {
    const authToken = localStorage.getItem('token');
    if (!authToken) {
      console.warn('No authentication token found');
      throw new Error('Not authenticated. Please log in.');
    }
    
    const response = await api.get('/transactions', { 
      params: filters,
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      },
      validateStatus: (status) => status < 500
    });
    
    console.log('Transactions API response status:', response.status);
    
    if (response.status === 401) {
      localStorage.removeItem('token');
      throw new Error('Your session has expired. Please log in again.');
    }
    
    if (response.status === 200) {
      // Ensure response.data is an object and has a data property
      if (response.data && Array.isArray(response.data.data)) {
      return {
          data: response.data.data,
        status: response.status
      };
      } else {
        throw new Error('Malformed response from server');
    }
    }

    throw new Error(response.data?.message || `Failed to fetch transactions. Status: ${response.status}`);
    
  } catch (error) {
    console.error('Error in getTransactions:', error);
    if (!window.navigator.onLine) {
      throw new Error('No internet connection. Please check your network.');
    }
    throw new Error(error.response?.data?.message || error.message || 'Failed to fetch transactions');
  }
};
export const updateTransaction = (id, data) => api.put(`/transactions/${id}`, data);
export const deleteTransaction = (id) => api.delete(`/transactions/${id}`);
