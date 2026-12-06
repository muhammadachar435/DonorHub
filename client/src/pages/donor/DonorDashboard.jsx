import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/axios.js';
import { useAuth } from '../../hooks/useAuth.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import AccessibleModal from '../../components/AccessibleModal.jsx';
import {
  CheckCircle2,
  AlertTriangle,
  Heart,
  Calendar,
  Clock,
  ShieldCheck,
  UserCheck,
  Activity,
  Award,
  Bell,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import '../../styles/donor.css';

export default function DonorDashboard() {
  const { user } = useAuth();
  const [eligibility, setEligibility] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [showDonationModal, setShowDonationModal] = useState(false);
  const [lastDonationDateInput, setLastDonationDateInput] = useState('');
  const [savingDonationDate, setSavingDonationDate] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [eligRes, profRes] = await Promise.all([
        apiClient.get('/donor/eligibility'),
        apiClient.get('/donor/profile')
      ]);
      setEligibility(eligRes.data?.data || null);
      setProfile(profRes.data?.data || null);
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load donor dashboard data.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleToggleAvailability = async (e) => {
    const newStatus = e.target.checked;
    setTogglingAvailability(true);
    try {
      await apiClient.patch('/donor/availability', { is_available: newStatus });
      setProfile((prev) => ({ ...prev, is_available: newStatus }));
      setFlash({
        type: 'success',
        message: `Your availability status is now ${newStatus ? 'AVAILABLE (Receiving emergency alerts)' : 'UNAVAILABLE (Paused)'}.`
      });
      // Re-evaluate eligibility
      const eligRes = await apiClient.get('/donor/eligibility');
      setEligibility(eligRes.data?.data || null);
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update availability status.'
      });
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleUpdateLastDonation = async (e) => {
    e.preventDefault();
    if (!lastDonationDateInput) return;

    setSavingDonationDate(true);
    try {
      await apiClient.patch('/donor/last-donation', {
        last_donation_date: lastDonationDateInput
      });
      setFlash({
        type: 'success',
        message: 'Last donation date recorded successfully. Cooldown period updated.'
      });
      setShowDonationModal(false);
      setLastDonationDateInput('');
      fetchDashboardData();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update donation date.'
      });
    } finally {
      setSavingDonationDate(false);
    }
  };

  if (loading) {
    return (
      <div className="donor-container">
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <RefreshCw className="animate-spin" size={36} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--color-text-muted)' }}>Loading your donor profile and eligibility status...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="donor-container">
      {flash && (
        <FlashMessage
          type={flash.type}
          message={flash.message}
          onClose={() => setFlash(null)}
        />
      )}

      {/* Header */}
      <div className="donor-header">
        <div>
          <h1 className="donor-title">
            <Heart size={28} style={{ color: 'var(--color-primary)' }} />
            Welcome back, {profile?.name || user?.name}!
          </h1>
          <p className="donor-subtitle">
            Registered Voluntary Blood Donor | Blood Group:{' '}
            <strong style={{ color: 'var(--color-primary)' }}>{profile?.blood_group}</strong> | {profile?.city_name}, {profile?.province}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/donor/matches" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Activity size={16} />
            Emergency Matches
          </Link>
          <Link to="/donor/profile" className="btn btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <UserCheck size={16} />
            Edit Profile
          </Link>
        </div>
      </div>

      {/* 1. Clinical Eligibility Status Banner */}
      {eligibility && (
        <section
          className={`eligibility-banner ${eligibility.is_eligible ? 'eligible' : 'ineligible'}`}
          aria-live="polite"
        >
          <div className="eligibility-top">
            <div className="eligibility-icon-wrap" aria-hidden="true">
              {eligibility.is_eligible ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />}
            </div>
            <div style={{ flex: 1 }}>
              <h2 className="eligibility-heading">
                {eligibility.is_eligible
                  ? 'You are currently ELIGIBLE to donate blood!'
                  : 'Currently Ineligible for Emergency Blood Donation'}
              </h2>
              <p className="eligibility-desc">
                {eligibility.is_eligible
                  ? 'Your medical indicators, age, weight, and cool-down window satisfy clinical criteria. Make sure your availability status is ON to receive real-time hospital dispatch requests.'
                  : 'Our system adheres strictly to clinical safety guidelines to protect both donor and patient health.'}
              </p>

              {!eligibility.is_eligible && eligibility.reasons?.length > 0 && (
                <ul className="eligibility-reasons">
                  {eligibility.reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              )}

              {eligibility.eligible_again_on && !eligibility.is_eligible && (
                <div className="eligibility-date-badge">
                  <Clock size={16} />
                  <span>Eligible Again On: <strong>{eligibility.eligible_again_on}</strong></span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 2. Grid Cards: Availability Toggle & Clinical Metrics */}
      <div className="donor-grid-2">
        {/* Availability Switch Card */}
        <div className="donor-card">
          <div className="card-title-row">
            <h3 className="card-title">
              <ShieldCheck size={20} style={{ color: profile?.is_available ? '#10b981' : '#94a3b8' }} />
              Emergency Dispatch Status
            </h3>
            <span
              className="badge"
              style={{
                backgroundColor: profile?.is_available ? '#ecfdf5' : '#f1f5f9',
                color: profile?.is_available ? '#065f46' : '#64748b',
                fontWeight: 600,
                padding: '4px 8px',
                borderRadius: '6px'
              }}
            >
              {profile?.is_available ? 'ONLINE / READY' : 'OFFLINE / PAUSED'}
            </span>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', margin: '0 0 1rem 0' }}>
            When toggled ON, nearby verified hospitals can match your blood group in life-critical emergencies. Turn OFF if you are unwell or traveling.
          </p>
          <div className="switch-container">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={!!profile?.is_available}
                disabled={togglingAvailability}
                onChange={handleToggleAvailability}
                aria-label="Toggle blood donor availability"
              />
              <span className="toggle-slider"></span>
            </label>
            <span className="switch-label">
              {profile?.is_available ? 'Available for emergency dispatch' : 'Currently paused / unavailable'}
            </span>
          </div>
        </div>

        {/* Clinical Overview Card */}
        <div className="donor-card">
          <div className="card-title-row">
            <h3 className="card-title">
              <Activity size={20} style={{ color: 'var(--color-primary)' }} />
              Clinical Profile
            </h3>
            <button
              type="button"
              onClick={() => setShowDonationModal(true)}
              className="btn btn-outline"
              style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
            >
              <Calendar size={14} style={{ marginRight: '4px' }} />
              Log Donation
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginTop: '0.5rem' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Weight</span>
              <p style={{ fontSize: '1.15rem', fontWeight: 700, margin: '2px 0 0' }}>
                {profile?.weight_kg} kg{' '}
                {Number(profile?.weight_kg) < 50 && (
                  <span style={{ fontSize: '0.7rem', color: '#e11d48' }}>(&lt; 50kg)</span>
                )}
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Last Donated</span>
              <p style={{ fontSize: '1.15rem', fontWeight: 700, margin: '2px 0 0' }}>
                {profile?.last_donation_date || 'Never recorded'}
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Response Rate</span>
              <p style={{ fontSize: '1.15rem', fontWeight: 700, margin: '2px 0 0' }}>
                {profile?.response_rate || '100'}%
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Cooldown Rule</span>
              <p style={{ fontSize: '1.15rem', fontWeight: 700, margin: '2px 0 0' }}>
                {eligibility?.cool_down_days || 90} Days
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Quick Navigation Hub */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '1rem' }}>
        <Link
          to="/donor/matches"
          className="donor-card"
          style={{ textDecoration: 'none', color: 'inherit', transition: 'border-color 0.2s' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ padding: '0.6rem', borderRadius: '10px', backgroundColor: '#fee2e2', color: '#dc2626' }}>
                <Activity size={22} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Matched Requests</h4>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Respond to hospital needs</p>
              </div>
            </div>
            <ArrowRight size={18} style={{ color: 'var(--color-text-muted)' }} />
          </div>
        </Link>

        <Link
          to="/donor/history"
          className="donor-card"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ padding: '0.6rem', borderRadius: '10px', backgroundColor: '#fef3c7', color: '#b45309' }}>
                <Award size={22} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>History & Badges</h4>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Lifesaver milestones</p>
              </div>
            </div>
            <ArrowRight size={18} style={{ color: 'var(--color-text-muted)' }} />
          </div>
        </Link>

        <Link
          to="/notifications"
          className="donor-card"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ padding: '0.6rem', borderRadius: '10px', backgroundColor: '#e0e7ff', color: '#4338ca' }}>
                <Bell size={22} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Notifications</h4>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Alerts and status logs</p>
              </div>
            </div>
            <ArrowRight size={18} style={{ color: 'var(--color-text-muted)' }} />
          </div>
        </Link>
      </div>

      {/* Log Donation Date Modal */}
      <AccessibleModal
        isOpen={showDonationModal}
        onClose={() => !savingDonationDate && setShowDonationModal(false)}
        titleId="donation-modal-title"
      >
        <h3 id="donation-modal-title" style={{ margin: '0 0 0.5rem 0', color: 'var(--color-navy)' }}>
          Log Prior Blood Donation
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
          If you donated blood outside DonorNexa, specify the date to recalculate your clinical {eligibility?.cool_down_days || 90}-day cooldown.
        </p>
        <form onSubmit={handleUpdateLastDonation}>
          <div className="form-group">
            <label className="form-label" htmlFor="lastDonationInput">
              Donation Date <span style={{ color: 'var(--color-primary)' }}>*</span>
            </label>
            <input
              id="lastDonationInput"
              type="date"
              className="form-control"
              max={new Date().toISOString().split('T')[0]}
              value={lastDonationDateInput}
              onChange={(e) => setLastDonationDateInput(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setShowDonationModal(false)}
              disabled={savingDonationDate}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={savingDonationDate || !lastDonationDateInput}
            >
              {savingDonationDate ? 'Saving...' : 'Record Date'}
            </button>
          </div>
        </form>
      </AccessibleModal>
    </div>
  );
}
