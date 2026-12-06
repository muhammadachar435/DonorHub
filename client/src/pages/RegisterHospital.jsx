import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { FlashMessage } from '../components/FlashMessage.jsx';
import { Building2, UploadCloud, Check, X, FileText, ArrowRight } from 'lucide-react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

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

export function RegisterHospital() {
  const { registerHospital, flash, clearFlash } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    hospital_name: '',
    licence_no: '',
    city_id: '1'
  });

  const [licenceFile, setLicenceFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validateField = (name, value) => {
    let err = '';
    switch (name) {
      case 'name':
        if (!value.trim()) err = 'Authorized contact name is required';
        break;
      case 'email':
        if (!value.trim()) err = 'Institutional email is required';
        else if (!EMAIL_REGEX.test(value.trim())) err = 'Enter a valid institutional email';
        break;
      case 'password':
        if (!value) err = 'Password is required';
        else if (!PASSWORD_REGEX.test(value))
          err = 'Min 8 chars, at least 1 uppercase, 1 lowercase, 1 digit';
        break;
      case 'hospital_name':
        if (!value.trim()) err = 'Official hospital name is required';
        break;
      case 'licence_no':
        if (!value.trim()) err = 'Healthcare Commission license number is required';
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) {
      setLicenceFile(null);
      return;
    }

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrors((prev) => ({ ...prev, licence_file: 'Only PDF documents are accepted' }));
      setLicenceFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, licence_file: 'File size must be less than 5 MB' }));
      setLicenceFile(null);
      return;
    }

    setErrors((prev) => ({ ...prev, licence_file: '' }));
    setLicenceFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const err = validateField(key, formData[key]);
      if (err) newErrors[key] = err;
    });

    if (!licenceFile) {
      newErrors.licence_file = 'Healthcare Commission License PDF is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload = new FormData();
    Object.keys(formData).forEach((key) => payload.append(key, formData[key]));
    payload.append('licence_file', licenceFile);

    setSubmitting(true);
    try {
      await registerHospital(payload);
      navigate('/login');
    } catch {
      // Error surfaced in flash banner
    } finally {
      setSubmitting(false);
    }
  };

  // Password rules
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
              backgroundColor: 'var(--color-secondary-light)',
              color: 'var(--color-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.75rem'
            }}
          >
            <Building2 size={24} />
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--color-navy)' }}>
            Hospital Institutional Gateway
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Register your healthcare facility for verified emergency blood dispatch.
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
            {/* Hospital Name */}
            <div>
              <label htmlFor="hospital_name" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Hospital / Clinic Name *
              </label>
              <input
                id="hospital_name"
                name="hospital_name"
                type="text"
                value={formData.hospital_name}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Shifa International Hospital"
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.hospital_name ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.9rem'
                }}
              />
              {errors.hospital_name && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.hospital_name}</span>}
            </div>

            {/* License No */}
            <div>
              <label htmlFor="licence_no" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Healthcare Commission Licence No *
              </label>
              <input
                id="licence_no"
                name="licence_no"
                type="text"
                value={formData.licence_no}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="PHC-LHR-2024-XXXX"
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${errors.licence_no ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  fontSize: '0.9rem'
                }}
              />
              {errors.licence_no && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>{errors.licence_no}</span>}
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

            {/* Authorized Contact Name */}
            <div>
              <label htmlFor="name" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Contact Officer / Medical Superintendent *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Dr. Tariq Hassan"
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

            {/* Institutional Email */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Institutional Email Address *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="bloodbank@hospital.edu.pk"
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
          </div>

          {/* Password */}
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

          {/* Licence PDF File Upload */}
          <div style={{ marginTop: '1.5rem' }}>
            <label htmlFor="licence_file" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Official Healthcare Commission Licence (PDF format, max 5MB) *
            </label>
            <div
              style={{
                border: `2px dashed ${errors.licence_file ? 'var(--color-primary)' : 'var(--color-border)'}`,
                borderRadius: 'var(--radius-md)',
                padding: '1.5rem',
                textAlign: 'center',
                backgroundColor: 'var(--color-bg)'
              }}
            >
              <input
                id="licence_file"
                name="licence_file"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <label htmlFor="licence_file" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                {licenceFile ? (
                  <>
                    <FileText size={32} style={{ color: 'var(--color-secondary)' }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-navy)' }}>
                      {licenceFile.name} ({(licenceFile.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-secondary)' }}>Click to replace PDF</span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={32} style={{ color: 'var(--color-text-subtle)' }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-navy)' }}>
                      Upload Healthcare Licence Certificate (.PDF)
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      Accepted format: PDF only • Max size: 5MB
                    </span>
                  </>
                )}
              </label>
            </div>
            {errors.licence_file && <span role="alert" style={{ color: 'var(--color-primary)', fontSize: '0.75rem', display: 'block', marginTop: '0.35rem' }}>{errors.licence_file}</span>}
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-secondary"
            style={{ width: '100%', marginTop: '2rem', padding: '0.75rem', fontSize: '1rem', fontWeight: 700 }}
          >
            {submitting ? 'Submitting Application...' : 'Submit Hospital Registration'}
            {!submitting && <ArrowRight size={18} />}
          </button>
        </form>

        <div style={{ marginTop: '1.75rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--color-secondary)', fontWeight: 600 }}>
            Sign In to Hospital Portal
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RegisterHospital;
