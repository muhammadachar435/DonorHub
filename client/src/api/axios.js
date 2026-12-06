import axios from 'axios';

// In-memory CSRF token storage
let csrfToken = null;

export const setCsrfToken = (token) => {
  csrfToken = token;
};

export const getCsrfToken = () => {
  if (csrfToken) return csrfToken;
  // Fallback to meta tag if present
  const metaTag = document.querySelector('meta[name="csrf-token"]');
  if (metaTag) return metaTag.getAttribute('content');
  return null;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true, // Send session cookies cross-origin
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  },
  timeout: 10000 // 10s max request timeout
});

// Request interceptor: automatically append CSRF token if available
api.interceptors.request.use(
  (config) => {
    const token = getCsrfToken();
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: extract clean error messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const customError = {
      status: error.response?.status || 500,
      message: error.response?.data?.message || error.message || 'An unexpected error occurred',
      details: error.response?.data?.details || null,
      raw: error
    };

    // If session expired or unauthorized on protected routes
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      // Optional hook for notification or redirect handling
    }

    return Promise.reject(customError);
  }
);

export default api;
