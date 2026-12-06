import React, { useState, useEffect } from 'react';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import {
  User,
  Phone,
  Scale,
  Calendar,
  MapPin,
  Upload,
  Camera,
  CheckCircle,
  Save,
  Lock,
  RefreshCw
} from 'lucide-react';
import '../../styles/donor.css';

const PAKISTAN_CITIES = [
  { id: 1, name: 'Karachi', province: 'Sindh' },
  { id: 2, name: 'Lahore', province: 'Punjab' },
  { id: 3, name: 'Islamabad', province: 'ICT' },
  { id: 4, name: 'Rawalpindi', province: 'Punjab' },
  { id: 5, name: 'Peshawar', province: 'Khyber Pakhtunkhwa' },
  { id: 6, name: 'Quetta', province: 'Balochistan' },
  { id: 7, name: 'Multan', province: 'Punjab' },
  { id: 8, name: 'Faisalabad', province: 'Punjab' }
];

const PHONE_REGEX = /^03\d{2}-\d{7}$/;

export default function DonorProfile() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    weight_kg: '',
    dob: '',
    city_id: 1
  });
  const [errors, setErrors] = useState({});
  const [flash, setFlash] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Photo upload states
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/donor/profile');
      const data = res.data?.data;
      if (data) {
        setProfile(data);
        setFormData({
          name: data.name || '',
          phone: data.phone || '',
          weight_kg: data.weight_kg || '',
          dob: data.dob ? data.dob.split('T')[0] : '',
          city_id: data.city_id || 1
        });
      }
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load profile details.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // Form field change with inline validation
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    const fieldErrors = { ...errors };

    if (name === 'name') {
      if (!value.trim() || value.trim().length < 2) {
        fieldErrors.name = 'Full name must be at least 2 characters.';
      } else {
        delete fieldErrors.name;
      }
    }

    if (name === 'phone') {
      if (!PHONE_REGEX.test(value)) {
        fieldErrors.phone = 'Mobile number must match format 03XX-XXXXXXX';
      } else {
        delete fieldErrors.phone;
      }
    }

    if (name === 'weight_kg') {
      const num = Number(value);
      if (isNaN(num) || num < 30 || num > 300) {
        fieldErrors.weight_kg = 'Weight must be between 30 and 300 kg.';
      } else {
        delete fieldErrors.weight_kg;
      }
    }

    if (name === 'dob') {
      if (!value || new Date(value) > new Date()) {
        fieldErrors.dob = 'Date of birth cannot be in the future.';
      } else {
        delete fieldErrors.dob;
      }
    }

    setErrors(fieldErrors);
  };

  // Submit profile details
  const handleSubmitProfile = async (e) => {
    e.preventDefault();

    // Inline validation check
    const validationErrors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      validationErrors.name = 'Full name must be at least 2 characters.';
    }
    if (!PHONE_REGEX.test(formData.phone)) {
      validationErrors.phone = 'Mobile number must match format 03XX-XXXXXXX';
    }
    const weightNum = Number(formData.weight_kg);
    if (isNaN(weightNum) || weightNum < 30 || weightNum > 300) {
      validationErrors.weight_kg = 'Weight must be between 30 and 300 kg.';
    }
    if (!formData.dob || new Date(formData.dob) > new Date()) {
      validationErrors.dob = 'Date of birth cannot be in the future.';
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFlash({ type: 'error', message: 'Please correct the highlighted form errors.' });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await apiClient.put('/donor/profile', {
        name: formData.name,
        phone: formData.phone,
        weight_kg: Number(formData.weight_kg),
        dob: formData.dob,
        city_id: Number(formData.city_id)
      });
      setProfile(res.data?.data);
      setFlash({ type: 'success', message: 'Profile updated successfully.' });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update profile.'
      });
    } finally {
      setSavingProfile(false);
    }
  };

  // Photo file selector with preview
  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      setFlash({
        type: 'error',
        message: 'File size exceeds 2 MB limit. Please select a smaller photo.'
      });
      return;
    }

    // Check type
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      setFlash({
        type: 'error',
        message: 'Only JPG and PNG image files are supported.'
      });
      return;
    }

    setSelectedPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  // Upload photo to backend
  const handleUploadPhoto = async () => {
    if (!selectedPhoto) return;

    setUploadingPhoto(true);
    const photoForm = new FormData();
    photoForm.append('photo', selectedPhoto);

    try {
      const res = await apiClient.post('/donor/photo', photoForm, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setProfile((prev) => ({ ...prev, photo: res.data?.data?.photo }));
      setSelectedPhoto(null);
      setPhotoPreview(null);
      setFlash({
        type: 'success',
        message: 'Profile photo uploaded and verified successfully.'
      });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Photo upload failed.'
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (loading) {
    return (
      <div className="donor-container">
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <RefreshCw className="animate-spin" size={36} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--color-text-muted)' }}>Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Determine current photo display
  const currentPhotoUrl = photoPreview
    ? photoPreview
    : profile?.photo
    ? `${apiClient.defaults.baseURL?.replace('/api', '') || ''}${profile.photo}`
    : null;

  return (
    <div className="donor-container">
      {flash && (
        <FlashMessage
          type={flash.type}
          message={flash.message}
          onClose={() => setFlash(null)}
        />
      )}

      <div className="donor-header">
        <div>
          <h1 className="donor-title">
            <User size={28} style={{ color: 'var(--color-primary)' }} />
            Donor Profile & Medical Attributes
          </h1>
          <p className="donor-subtitle">
            Keep your weight, contact details, and city updated to maintain emergency readiness.
          </p>
        </div>
      </div>

      {/* 1. Photo Upload & Preview Section */}
      <section className="donor-card" style={{ marginBottom: '2rem' }}>
        <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>
          <Camera size={20} style={{ color: 'var(--color-primary)' }} />
          Profile Photo
        </h3>
        <div className="profile-photo-container">
          {currentPhotoUrl ? (
            <img
              src={currentPhotoUrl}
              alt={profile?.name || 'Donor avatar'}
              className="avatar-preview"
              width="96"
              height="96"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="avatar-placeholder">
              {profile?.name ? profile.name.charAt(0).toUpperCase() : 'D'}
            </div>
          )}

          <div style={{ flex: 1 }}>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', margin: '0 0 0.75rem 0' }}>
              Upload a clear photo for identification at the hospital reception. Supported formats:{' '}
              <strong>JPG, PNG</strong> (Max <strong>2 MB</strong>). Verified using magic-byte inspection.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              <label className="btn btn-outline" style={{ cursor: 'pointer', padding: '0.45rem 1rem' }}>
                <Upload size={16} style={{ marginRight: '6px' }} />
                Select Photo
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handlePhotoSelect}
                  style={{ display: 'none' }}
                />
              </label>

              {selectedPhoto && (
                <button
                  type="button"
                  onClick={handleUploadPhoto}
                  disabled={uploadingPhoto}
                  className="btn btn-primary"
                  style={{ padding: '0.45rem 1rem' }}
                >
                  {uploadingPhoto ? 'Uploading & Verifying...' : 'Save Photo'}
                </button>
              )}

              {selectedPhoto && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                  {selectedPhoto.name} ({(selectedPhoto.size / 1024).toFixed(1)} KB)
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Personal & Medical Profile Edit Form */}
      <section className="donor-card">
        <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>
          <CheckCircle size={20} style={{ color: 'var(--color-primary)' }} />
          Personal & Clinical Information
        </h3>

        <form onSubmit={handleSubmitProfile} noValidate>
          {/* Readonly Non-Editable Medical Identifiers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <div>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Lock size={13} style={{ color: 'var(--color-text-muted)' }} />
                CNIC (National ID)
              </label>
              <input
                type="text"
                className="form-control"
                value={profile?.cnic || ''}
                readOnly
                disabled
                style={{ backgroundColor: '#e2e8f0', cursor: 'not-allowed' }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Locked for legal verification</span>
            </div>

            <div>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Lock size={13} style={{ color: 'var(--color-text-muted)' }} />
                Blood Group
              </label>
              <input
                type="text"
                className="form-control"
                value={profile?.blood_group || ''}
                readOnly
                disabled
                style={{ backgroundColor: '#e2e8f0', cursor: 'not-allowed', fontWeight: 700, color: 'var(--color-primary)' }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>ABO/Rh clinical record</span>
            </div>

            <div>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Lock size={13} style={{ color: 'var(--color-text-muted)' }} />
                Email Address
              </label>
              <input
                type="text"
                className="form-control"
                value={profile?.email || ''}
                readOnly
                disabled
                style={{ backgroundColor: '#e2e8f0', cursor: 'not-allowed' }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Account login email</span>
            </div>
          </div>

          {/* Editable Fields */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
            {/* Full Name */}
            <div className="form-group">
              <label className="form-label" htmlFor="nameInput">
                Full Name <span style={{ color: 'var(--color-primary)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="nameInput"
                  name="name"
                  type="text"
                  className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
              {errors.name && <span className="invalid-feedback">{errors.name}</span>}
            </div>

            {/* Mobile Number */}
            <div className="form-group">
              <label className="form-label" htmlFor="phoneInput">
                Mobile Number (03XX-XXXXXXX) <span style={{ color: 'var(--color-primary)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="phoneInput"
                  name="phone"
                  type="tel"
                  className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="0300-1234567"
                  required
                />
              </div>
              {errors.phone && <span className="invalid-feedback">{errors.phone}</span>}
            </div>

            {/* Weight */}
            <div className="form-group">
              <label className="form-label" htmlFor="weightInput">
                Weight in Kilograms (kg) <span style={{ color: 'var(--color-primary)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="weightInput"
                  name="weight_kg"
                  type="number"
                  step="0.5"
                  min="30"
                  max="300"
                  className={`form-control ${errors.weight_kg ? 'is-invalid' : ''}`}
                  value={formData.weight_kg}
                  onChange={handleChange}
                  required
                />
              </div>
              {errors.weight_kg ? (
                <span className="invalid-feedback">{errors.weight_kg}</span>
              ) : Number(formData.weight_kg) < 50 ? (
                <span style={{ fontSize: '0.75rem', color: '#e11d48' }}>
                  Notice: Weight below 50 kg temporarily pauses clinical eligibility.
                </span>
              ) : null}
            </div>

            {/* Date of Birth */}
            <div className="form-group">
              <label className="form-label" htmlFor="dobInput">
                Date of Birth <span style={{ color: 'var(--color-primary)' }}>*</span>
              </label>
              <input
                id="dobInput"
                name="dob"
                type="date"
                className={`form-control ${errors.dob ? 'is-invalid' : ''}`}
                value={formData.dob}
                onChange={handleChange}
                max={new Date().toISOString().split('T')[0]}
                required
              />
              {errors.dob && <span className="invalid-feedback">{errors.dob}</span>}
            </div>

            {/* City */}
            <div className="form-group">
              <label className="form-label" htmlFor="citySelect">
                City / Region <span style={{ color: 'var(--color-primary)' }}>*</span>
              </label>
              <select
                id="citySelect"
                name="city_id"
                className="form-control"
                value={formData.city_id}
                onChange={handleChange}
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.province})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={savingProfile || Object.keys(errors).length > 0}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.5rem' }}
            >
              <Save size={18} />
              {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
