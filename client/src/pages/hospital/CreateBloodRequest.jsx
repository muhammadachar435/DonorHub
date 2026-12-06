import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import HospitalVerificationNotice from '../../components/HospitalVerificationNotice.jsx';
import {
  PlusCircle,
  ArrowLeft,
  AlertTriangle,
  Droplet,
  Send,
  RefreshCw
} from 'lucide-react';
import '../../styles/hospital.css';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function getDefaultDeadlineInput() {
  const future = new Date(Date.now() + 4 * 60 * 60 * 1000); // +4 hours default
  const pad = (n) => String(n).padStart(2, '0');
  return `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}T${pad(future.getHours())}:${pad(future.getMinutes())}`;
}

export default function CreateBloodRequest() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [formData, setFormData] = useState({
    blood_group: 'O+',
    units_needed: 1,
    urgency: 'urgent',
    required_by: getDefaultDeadlineInput(),
    ward_notes: ''
  });
  const [errors, setErrors] = useState({});
  const [flash, setFlash] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await apiClient.get('/hospital/profile');
        setProfile(res.data?.data || null);
      } catch (err) {
        setFlash({
          type: 'error',
          message: err.response?.data?.message || 'Unable to verify hospital session.'
        });
      } finally {
        setLoadingProfile(false);
      }
    };
    loadProfile();
  }, []);

  const validateField = (name, value) => {
    const nextErrors = { ...errors };

    if (name === 'units_needed') {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1 || n > 50) {
        nextErrors.units_needed = 'Units must be a whole number between 1 and 50.';
      } else {
        delete nextErrors.units_needed;
      }
    }

    if (name === 'required_by') {
      if (!value || new Date(value).getTime() <= Date.now()) {
        nextErrors.required_by = 'Required deadline must be strictly in the future.';
      } else {
        delete nextErrors.required_by;
      }
    }

    if (name === 'ward_notes') {
      if (value.length > 1000) {
        nextErrors.ward_notes = 'Ward notes cannot exceed 1000 characters.';
      } else {
        delete nextErrors.ward_notes;
      }
    }

    setErrors(nextErrors);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    validateField(name, value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = {};
    const unitsNum = Number(formData.units_needed);
    if (!Number.isInteger(unitsNum) || unitsNum < 1 || unitsNum > 50) {
      validationErrors.units_needed = 'Units must be a whole number between 1 and 50.';
    }
    if (!formData.required_by || new Date(formData.required_by).getTime() <= Date.now()) {
      validationErrors.required_by = 'Required deadline must be strictly in the future.';
    }
    if (formData.ward_notes.length > 1000) {
      validationErrors.ward_notes = 'Ward notes cannot exceed 1000 characters.';
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFlash({ type: 'error', message: 'Please fix the highlighted validation errors.' });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        blood_group: formData.blood_group,
        units_needed: unitsNum,
        urgency: formData.urgency,
        required_by: new Date(formData.required_by).toISOString(),
        ward_notes: formData.ward_notes.trim() || undefined
      };

      const res = await apiClient.post('/hospital/requests', payload);
      const created = res.data?.data;
      navigate(`/hospital/requests/${created.id}`, {
        state: {
          flash: {
            type: 'success',
            message: `Blood request broadcasted! ${created.matched_donors_count ?? 0} compatible eligible donor(s) matched and notified.`
          }
        }
      });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to create blood request.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="hospital-container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <RefreshCw className="animate-spin" size={32} style={{ color: 'var(--color-primary)', margin: '0 auto' }} />
      </div>
    );
  }

  if (profile && profile.verification_status !== 'verified') {
    return <HospitalVerificationNotice profile={profile} />;
  }

  return (
    <div className="hospital-container" style={{ maxWidth: '780px' }}>
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div style={{ marginBottom: '1.25rem' }}>
        <Link
          to="/hospital"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}
        >
          <ArrowLeft size={16} /> Back to Hospital Requests
        </Link>
      </div>

      <div className="donor-card">
        <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <h1 className="hospital-title">
            <PlusCircle size={26} style={{ color: 'var(--color-primary)' }} />
            Broadcast Emergency Blood Request
          </h1>
          <p className="hospital-subtitle" style={{ marginBottom: 0 }}>
            DonorNexa automatically scores and notifies top compatible donors in your city.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="bloodGroupSelect">
                Required Blood Group <span style={{ color: 'var(--color-primary)' }}>*</span>
              </label>
              <select
                id="bloodGroupSelect"
                name="blood_group"
                className="form-control"
                value={formData.blood_group}
                onChange={handleChange}
                required
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="unitsNeededInput">
                Units Needed <span style={{ color: 'var(--color-primary)' }}>*</span>
              </label>
              <input
                id="unitsNeededInput"
                name="units_needed"
                type="number"
                min="1"
                max="50"
                step="1"
                className={`form-control ${errors.units_needed ? 'is-invalid' : ''}`}
                value={formData.units_needed}
                onChange={handleChange}
                required
              />
              {errors.units_needed && <span className="invalid-feedback">{errors.units_needed}</span>}
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label className="form-label">
              Clinical Urgency Level <span style={{ color: 'var(--color-primary)' }}>*</span>
            </label>
            <div className="urgency-selector-grid">
              {[
                {
                  value: 'critical',
                  title: 'Critical',
                  desc: 'Life-threatening hemorrhage / OT emergency (Max 3 open)'
                },
                {
                  value: 'urgent',
                  title: 'Urgent',
                  desc: 'Needed within hours for ICU / trauma stabilization'
                },
                {
                  value: 'normal',
                  title: 'Normal',
                  desc: 'Scheduled surgery / planned thalassemia support'
                }
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`urgency-option-card ${opt.value} ${
                    formData.urgency === opt.value ? 'selected' : ''
                  }`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="radio"
                      name="urgency"
                      value={opt.value}
                      checked={formData.urgency === opt.value}
                      onChange={handleChange}
                    />
                    <strong>{opt.title}</strong>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{opt.desc}</span>
                </label>
              ))}
            </div>

            {formData.urgency === 'critical' && (
              <p style={{ fontSize: '0.8rem', color: '#b91c1c', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <AlertTriangle size={14} /> Policy: A hospital may have at most 3 open Critical requests simultaneously.
              </p>
            )}
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label className="form-label" htmlFor="requiredByInput">
              Required By Deadline <span style={{ color: 'var(--color-primary)' }}>*</span>
            </label>
            <input
              id="requiredByInput"
              name="required_by"
              type="datetime-local"
              className={`form-control ${errors.required_by ? 'is-invalid' : ''}`}
              value={formData.required_by}
              onChange={handleChange}
              required
            />
            {errors.required_by && <span role="alert" className="invalid-feedback">{errors.required_by}</span>}
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label className="form-label" htmlFor="wardNotesInput">
              Ward / Clinical Instructions (Optional — Do NOT include patient names)
            </label>
            <textarea
              id="wardNotesInput"
              name="ward_notes"
              rows="3"
              maxLength={1000}
              placeholder="e.g., Trauma ICU Bed 4 / Blood Bank Gate #2 reception"
              className={`form-control ${errors.ward_notes ? 'is-invalid' : ''}`}
              value={formData.ward_notes}
              onChange={handleChange}
            />
            {errors.ward_notes && <span className="invalid-feedback">{errors.ward_notes}</span>}
          </div>

          <div style={{ marginTop: '1.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Link to="/hospital" className="btn btn-outline">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || Object.keys(errors).length > 0}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.6rem 1.4rem' }}
            >
              <Send size={16} />
              {submitting ? 'Broadcasting & Matching...' : 'Broadcast Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
