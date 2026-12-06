import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { setCsrfToken } from '../api/axios.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null); // { message, type }

  const showFlash = useCallback((message, type = 'info') => {
    setFlash({ message, type });
  }, []);

  const clearFlash = useCallback(() => {
    setFlash(null);
  }, []);

  // Initialize CSRF Token & Session on Mount
  const initAuth = useCallback(async () => {
    try {
      // 1. Fetch CSRF token for the session
      const csrfRes = await api.get('/auth/csrf');
      if (csrfRes.data?.data?.csrfToken) {
        setCsrfToken(csrfRes.data.data.csrfToken);
      }

      // 2. Only fetch /auth/me when a session or remember-me cookie exists (avoids 401 console errors for guests)
      if (!csrfRes.data?.data?.authenticated) {
        setUser(null);
        return;
      }

      const meRes = await api.get('/auth/me');
      if (meRes.data?.data) {
        setUser(meRes.data.data);
      }
    } catch {
      // Unauthenticated visitor is standard, silence 401 on initial load
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Log in
  const login = async (email, password, rememberMe = false) => {
    clearFlash();
    try {
      const res = await api.post('/auth/login', {
        email,
        password,
        remember_me: rememberMe
      });

      if (res.data?.data?.csrfToken) {
        setCsrfToken(res.data.data.csrfToken);
      }

      const loggedInUser = res.data?.data?.user;
      setUser(loggedInUser);
      showFlash(`Welcome back, ${loggedInUser.name}!`, 'success');
      return loggedInUser;
    } catch (err) {
      showFlash(err.message || 'Login failed', 'error');
      throw err;
    }
  };

  // Register Donor
  const registerDonor = async (formData) => {
    clearFlash();
    try {
      const res = await api.post('/auth/register/donor', formData);
      showFlash('Donor registration successful! Please log in with your credentials.', 'success');
      return res.data;
    } catch (err) {
      showFlash(err.message || 'Registration failed', 'error');
      throw err;
    }
  };

  // Register Hospital (Multipart with License PDF)
  const registerHospital = async (formData) => {
    clearFlash();
    try {
      const res = await api.post('/auth/register/hospital', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      showFlash(
        'Hospital registration submitted! Your license has been queued for verification.',
        'success'
      );
      return res.data;
    } catch (err) {
      showFlash(err.message || 'Hospital registration failed', 'error');
      throw err;
    }
  };

  // Log out
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Continue client cleanup even if network fails
    } finally {
      setUser(null);
      showFlash('You have been logged out successfully.', 'info');
      // Re-fetch clean CSRF token
      const csrfRes = await api.get('/auth/csrf');
      if (csrfRes.data?.data?.csrfToken) {
        setCsrfToken(csrfRes.data.data.csrfToken);
      }
    }
  };

  const value = {
    user,
    loading,
    flash,
    showFlash,
    clearFlash,
    login,
    logout,
    registerDonor,
    registerHospital
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
