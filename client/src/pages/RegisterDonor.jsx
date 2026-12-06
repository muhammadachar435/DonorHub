import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { FlashMessage } from '../components/FlashMessage.jsx';
import { UserPlus, HeartPulse, Check, X, ArrowRight } from 'lucide-react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const CNIC_REGEX = /^\d{5}-\d{7}-\d$/;
const MOBILE_REGEX = /^03\d{2}-\d{7}$/;

const CITIES = [
  { id: 1, name: 'Karachi (Sindh)' },
  { id: 2, name: 'Lahore (Punjab)' },
  { id: 3, name: 'Islamabad (Federal)' },
  { id: 4, name: 'Rawalpindi (Punjab)' },
  { id: 5, name: 'Peshawar (KPK)' },
  { id: 6, name: 'Quetta (Balochistan)' },
  { id: 7, name: 'Faisalabad (Punjab)' },
  { id: 8, name: 'Multan (Punjab)' }
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function RegisterDonor() {
  const { registerDonor, flash, clearFlash } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    cnic: '',
    phone: '',
    blood_group: 'O+',
    dob: '',
    weight_kg: '',
    city_id: '1'
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Field validator using identical backend rules
  const validateField = (name, value) => {
    let err = '';
    switch (name) {
      case 'name':
        if (!value.trim()) err = 'Full name is required';
        else if (value.trim().length < 2) err = 'Name must be at least 2 characters';
        break;
      case 'email':
        if (!value.trim()) err = 'Email address is required';
        else if (!EMAIL_REGEX.test(value.trim())) err = 'Enter a valid email address';
        break;
      case 'password':
        if (!value) err = 'Password is required';
        else if (!PASSWORD_REGEX.test(value))
          err = 'Min 8 chars, at least 1 uppercase, 1 lowercase, 1 number';
        break;
      case 'cnic':
        if (!value.trim()) err = 'National CNIC is required';
        else if (!CNIC_REGEX.test(value.trim()))
          err = 'Format must match: 12345-1234567-1';
        break;
      case 'phone':
        if (!value.trim()) err = 'Mobile number is required';
        else if (!MOBILE_REGEX.test(value.trim()))
          err = 'Format must match: 03XX-XXXXXXX (e.g. 0300-1234567)';
        break;
      case 'dob':
        if (!value) err = 'Date of birth is required';
        break;
      case 'weight_kg':
        if (!value) err = 'Weight in kg is required';
        else if (Number(value) < 30) err = 'Weight must be at least 30 kg';
        break;
      case 'city_id':
        if (!value) err = 'Please select your residential city';
        break;
      default:
        break;
    }
    return err;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const err = validateField(key, formData[key]);
      if (err) newErrors[key] = err;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSubmitting(true);
    try {
      await registerDonor({
        ...formData,
        weight_kg: Number(formData.weight_kg),
        city_id: Number(formData.city_id)
      });
      navigate('/login');
    } catch {
      // Error is caught and surfaced in flash banner
    } finally {
      setSubmitting(false);
    }
  };

  // Password checklist helpers
  const pass = formData.password;
  const hasLength = pass.length >= 8;
  const hasUpper = /[A-Z]/.test(pass);
  const hasLower = /[a-z]/.test(pass);
  const hasDigit = /\d/.test(pass);

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div className="card" style={{ maxWidth: '680px', margin: '0 auto', padding: '2.5rem 2rem' }}>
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
            <HeartPulse size={24} />
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--color-navy)' }}>
            Voluntary Donor Registration
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Join Pakistan's real-time emergency blood response network.
          </p>
        </div>

        {flash && (
          <FlashMessage
            type={flash.type}
            message={flash.message}
            onDismiss={clearFlash}
          />
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '1.25rem' }}>
            {/* Full Name */}
            <div>
              <label htmlFor="name" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Full Name *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Muhammad Ali"
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.name ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.9rem'
                }}
              />
              {errors.name && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.name}</span>}
            </div>

            {/* Email Address */}
            <div>
              <label htmlFor="email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Email Address *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="ali@example.com"
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.email ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.9rem'
                }}
              />
              {errors.email && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.email}</span>}
            </div>

            {/* CNIC (NADRA format) */}
            <div>
              <label htmlFor="cnic" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                CNIC Number (13 Digits) *
              </label>
              <input
                id="cnic"
                name="cnic"
                type="text"
                value={formData.cnic}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="42101-1234567-1"
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.cnic ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.9rem'
                }}
              />
              {errors.cnic && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.cnic}</span>}
            </div>

            {/* Mobile (Pakistan format) */}
            <div>
              <label htmlFor="phone" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Mobile Number *
              </label>
              <input
                id="phone"
                name="phone"
                type="text"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="0300-1234567"
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.phone ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.9rem'
                }}
              />
              {errors.phone && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.phone}</span>}
            </div>

            {/* Blood Group */}
            <div>
              <label htmlFor="blood_group" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Blood Group *
              </label>
              <select
                id="blood_group"
                name="blood_group"
                value={formData.blood_group}
                onChange={handleChange}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  fontSize: '0.9rem',
                  backgroundColor: '#ffffff'
                }}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>

            {/* City */}
            <div>
              <label htmlFor="city_id" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                City (Pakistan) *
              </label>
              <select
                id="city_id"
                name="city_id"
                value={formData.city_id}
                onChange={handleChange}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  fontSize: '0.9rem',
                  backgroundColor: '#ffffff'
                }}
              >
                {CITIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Date of Birth */}
            <div>
              <label htmlFor="dob" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Date of Birth *
              </label>
              <input
                id="dob"
                name="dob"
                type="date"
                value={formData.dob}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.dob ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.9rem'
                }}
              />
              {errors.dob && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.dob}</span>}
            </div>

            {/* Weight (kg) */}
            <div>
              <label htmlFor="weight_kg" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Weight (kg) *
              </label>
              <input
                id="weight_kg"
                name="weight_kg"
                type="number"
                min="30"
                max="250"
                value={formData.weight_kg}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. 65"
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.weight_kg ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.9rem'
                }}
              />
              {errors.weight_kg && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.weight_kg}</span>}
            </div>
          </div>

          {/* Password (Full Width) */}
          <div style={{ marginTop: '1.25rem' }}>
            <label htmlFor="password" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Create Password *
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="••••••••"
              required
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${errors.password ? 'var(--color-primary)' : 'var(--color-border)'}`,
                fontSize: '0.9rem'
              }}
            />
            {errors.password && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.password}</span>}

            {/* Inline Password Strength Rules */}
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', marginTop: '0.5rem', fontSize: '0.75rem' }}>
              <span style={{ color: hasLength ? 'var(--color-success)' : 'var(--color-text-subtle)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                {hasLength ? <Check size={12} /> : <X size={12} />} 8+ characters
              </span>
              <span style={{ color: hasUpper ? 'var(--color-success)' : 'var(--color-text-subtle)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                {hasUpper ? <Check size={12} /> : <X size={12} />} 1 Uppercase
              </span>
              <span style={{ color: hasLower ? 'var(--color-success)' : 'var(--color-text-subtle)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                {hasLower ? <Check size={12} /> : <X size={12} />} 1 Lowercase
              </span>
              <span style={{ color: hasDigit ? 'var(--color-success)' : 'var(--color-text-subtle)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                {hasDigit ? <Check size={12} /> : <X size={12} />} 1 Digit
              </span>
            </div>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '2rem', padding: '0.75rem', fontSize: '1rem', fontWeight: 700 }}
          >
            {submitting ? 'Registering...' : 'Register as Blood Donor'}
            {!submitting && <ArrowRight size={18} />}
          </button>
        </form>

        <div style={{ marginTop: '1.75rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
            Sign In here
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RegisterDonor;
