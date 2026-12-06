import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useLocale } from '../hooks/useLocale.js';
import { FlashMessage } from '../components/FlashMessage.jsx';
import { LogIn, Lock, Mail, ArrowRight } from 'lucide-react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Login() {
  const { login, flash, clearFlash } = useAuth();
  const { t } = useLocale();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Return path or home
  const from = location.state?.from?.pathname || '/';

  const validateField = (name, value) => {
    let error = '';
    if (name === 'email') {
      if (!value.trim()) error = t('auth.emailRequired', 'Email is required');
      else if (!EMAIL_REGEX.test(value.trim())) error = t('auth.emailInvalid', 'Enter a valid email address');
    }
    if (name === 'password') {
      if (!value) error = t('auth.passwordRequired', 'Password is required');
    }
    return error;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;
    setFormData((prev) => ({ ...prev, [name]: val }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, val) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const emailErr = validateField('email', formData.email);
    const passErr = validateField('password', formData.password);

    if (emailErr || passErr) {
      setErrors({ email: emailErr, password: passErr });
      return;
    }

    setSubmitting(true);
    try {
      await login(formData.email, formData.password, formData.rememberMe);
      navigate(from, { replace: true });
    } catch {
      // Error handled by AuthContext via FlashMessage
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '2.5rem 1rem' }}>
      <div className="card" style={{ maxWidth: '440px', margin: '0 auto', padding: '2.5rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.75rem'
            }}
          >
            <LogIn size={24} />
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--color-navy)' }}>
            {t('auth.loginTitle', 'Portal Login')}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            {t('auth.loginSubtitle', 'Access your Donor, Hospital, or Admin portal')}
          </p>
        </div>

        {/* Global Flash Alerts (Wrong credentials, lockout, logout) */}
        {flash && (
          <FlashMessage
            type={flash.type}
            message={flash.message}
            onDismiss={clearFlash}
          />
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Email Field */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label
              htmlFor="email"
              style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}
            >
              {t('auth.emailLabel', 'Email Address')}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="name@example.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                required
                style={{
                  width: '100%',
                  padding: '0.65rem 0.75rem 0.65rem 2.25rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.email ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.95rem',
                  outline: 'none'
                }}
              />
              <Mail
                size={16}
                style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-subtle)'
                }}
              />
            </div>
            {errors.email && (
              <span id="email-error" role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.8rem', display: 'block', marginTop: '0.25rem' }}>
                {errors.email}
              </span>
            )}
          </div>

          {/* Password Field */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label htmlFor="password" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                {t('auth.passwordLabel', 'Password')}
              </label>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="••••••••"
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-error' : undefined}
                required
                style={{
                  width: '100%',
                  padding: '0.65rem 0.75rem 0.65rem 2.25rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.password ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.95rem',
                  outline: 'none'
                }}
              />
              <Lock
                size={16}
                style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-subtle)'
                }}
              />
            </div>
            {errors.password && (
              <span id="password-error" role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.8rem', display: 'block', marginTop: '0.25rem' }}>
                {errors.password}
              </span>
            )}
          </div>

          {/* Remember Me Checkbox */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                name="rememberMe"
                checked={formData.rememberMe}
                onChange={handleChange}
                style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)' }}
              />
              {t('auth.rememberMe', 'Remember me on this device (30 days)')}
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.75rem', fontSize: '1rem', fontWeight: 700 }}
          >
            {submitting ? 'Verifying...' : t('auth.signInBtn', 'Sign In to Portal')}
            {!submitting && <ArrowRight size={18} aria-hidden="true" />}
          </button>
        </form>

        <div style={{ marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--color-border)', textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          Don't have an account?{' '}
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '0.5rem' }}>
            <Link to="/register-donor" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
              Register as Donor
            </Link>
            <span>•</span>
            <Link to="/register-hospital" style={{ color: 'var(--color-secondary)', fontWeight: 600 }}>
              Hospital Signup
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
