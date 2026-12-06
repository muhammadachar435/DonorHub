import React, { useState, useEffect } from 'react';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import LiveCountdown from '../../components/LiveCountdown.jsx';
import AccessibleModal from '../../components/AccessibleModal.jsx';
import {
  Activity,
  Building2,
  MapPin,
  Clock,
  Droplet,
  CheckCircle,
  XCircle,
  AlertCircle,
  Mail,
  RefreshCw
} from 'lucide-react';
import '../../styles/donor.css';

export default function DonorMatches() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);

  // Decline Modal states
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/donor/matches');
      setMatches(res.data?.data || []);
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to fetch emergency matched requests.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  const handleAccept = async (matchId) => {
    setSubmittingAction(true);
    try {
      await apiClient.post(`/donor/matches/${matchId}/accept`);
      setFlash({
        type: 'success',
        message: 'Emergency request ACCEPTED! Hospital contact information is now unlocked below.'
      });
      fetchMatches();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to accept emergency request.'
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  const openDeclineModal = (match) => {
    setSelectedMatch(match);
    setDeclineReason('');
    setDeclineModalOpen(true);
  };

  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMatch) return;

    setSubmittingAction(true);
    try {
      await apiClient.post(`/donor/matches/${selectedMatch.match_id}/decline`, {
        decline_reason: declineReason || 'Unavailable for emergency dispatch'
      });
      setFlash({
        type: 'info',
        message: 'Match request declined. The hospital dispatch system will notify the next eligible donor.'
      });
      setDeclineModalOpen(false);
      setSelectedMatch(null);
      fetchMatches();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to decline request.'
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="donor-container">
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <RefreshCw className="animate-spin" size={36} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--color-text-muted)' }}>Loading matched emergency requests...</p>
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

      <div className="donor-header">
        <div>
          <h1 className="donor-title">
            <Activity size={28} style={{ color: 'var(--color-primary)' }} />
            Matched Emergency Requests
          </h1>
          <p className="donor-subtitle">
            Hospitals requiring urgent blood units compatible with your ABO/Rh blood profile.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchMatches}
          className="btn btn-outline"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 1rem' }}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {matches.length === 0 ? (
        <div className="donor-card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              backgroundColor: '#ecfdf5',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem auto'
            }}
          >
            <CheckCircle size={32} />
          </div>
          <h3 style={{ fontSize: '1.25rem', color: 'var(--color-navy)', margin: '0 0 0.5rem 0' }}>
            No Active Emergency Matches Right Now
          </h3>
          <p style={{ color: 'var(--color-text-muted)', maxWidth: 500, margin: '0 auto' }}>
            There are currently no open emergency requisitions in your city requiring your blood group. Keep your availability switch ON to receive immediate notifications.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {matches.map((match) => {
            const isNotified = match.match_status === 'notified';
            const isAccepted = match.match_status === 'accepted';
            const isDeclined = match.match_status === 'declined';
            const isDonated = match.match_status === 'donated';

            return (
              <div
                key={match.match_id}
                className="donor-card"
                style={{
                  borderLeft:
                    match.urgency === 'critical'
                      ? '5px solid #dc2626'
                      : match.urgency === 'urgent'
                      ? '5px solid #f59e0b'
                      : '5px solid #0284c7'
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span
                      style={{
                        fontSize: '1.25rem',
                        fontWeight: 800,
                        padding: '0.4rem 0.8rem',
                        borderRadius: '8px',
                        backgroundColor: '#fee2e2',
                        color: '#b91c1c'
                      }}
                    >
                      {match.blood_group}
                    </span>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--color-navy)' }}>
                        {match.hospital_name}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '2px' }}>
                        <MapPin size={14} />
                        <span>{match.city_name}, {match.province}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      className={`badge urgency-${match.urgency}`}
                      style={{ textTransform: 'uppercase', fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px', fontWeight: 700 }}
                    >
                      {match.urgency} Urgency
                    </span>
                    <span
                      className="badge"
                      style={{
                        fontSize: '0.75rem',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontWeight: 600,
                        backgroundColor: isAccepted ? '#ecfdf5' : isDeclined ? '#f1f5f9' : '#eff6ff',
                        color: isAccepted ? '#065f46' : isDeclined ? '#64748b' : '#1e40af'
                      }}
                    >
                      Status: {match.match_status.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Details Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', backgroundColor: '#f8fafc', padding: '0.85rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.875rem' }}>
                  <div>
                    <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.75rem' }}>Units Needed</span>
                    <strong>{match.units_needed} Units</strong> ({match.units_fulfilled} fulfilled)
                  </div>
                  <div>
                    <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.75rem' }}>Required By</span>
                    <LiveCountdown requiredBy={match.required_by} />
                  </div>
                  <div>
                    <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '0.75rem' }}>Match Relevance</span>
                    <strong>{match.score}% Score</strong>
                  </div>
                </div>

                {match.ward_notes && (
                  <p style={{ fontSize: '0.875rem', color: '#475569', margin: '0 0 1rem 0', fontStyle: 'italic' }}>
                    <strong>Clinical / Ward Instructions:</strong> "{match.ward_notes}"
                  </p>
                )}

                {/* Hospital Contact Info Unlocked When Accepted */}
                {isAccepted && match.hospital_contact_email && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.75rem 1rem',
                      backgroundColor: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      borderRadius: '8px',
                      color: '#065f46',
                      marginBottom: '1rem',
                      fontSize: '0.9rem'
                    }}
                  >
                    <Mail size={16} />
                    <span>Hospital Contact: <strong>{match.hospital_contact_email}</strong> (Please present yourself at the Blood Bank reception)</span>
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem' }}>
                  {isNotified && (
                    <>
                      <button
                        type="button"
                        onClick={() => openDeclineModal(match)}
                        className="btn btn-outline"
                        disabled={submittingAction}
                        style={{ padding: '0.45rem 1rem', fontSize: '0.875rem' }}
                      >
                        <XCircle size={15} style={{ marginRight: '4px' }} />
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAccept(match.match_id)}
                        className="btn btn-primary"
                        disabled={submittingAction}
                        style={{ padding: '0.45rem 1.25rem', fontSize: '0.875rem' }}
                      >
                        <CheckCircle size={15} style={{ marginRight: '4px' }} />
                        Accept Emergency Call
                      </button>
                    </>
                  )}

                  {isAccepted && (
                    <span style={{ fontSize: '0.85rem', color: '#059669', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle size={16} /> Match Accepted - Blood Bank Awaiting Donor
                    </span>
                  )}

                  {isDeclined && (
                    <span style={{ fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic' }}>
                      Declined: {match.decline_reason || 'Unavailable'}
                    </span>
                  )}

                  {isDonated && (
                    <span style={{ fontSize: '0.85rem', color: '#16a34a', fontWeight: 700 }}>
                      ✓ Donation Verified & Completed
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Decline Reason Modal */}
      <AccessibleModal
        isOpen={declineModalOpen}
        onClose={() => !submittingAction && setDeclineModalOpen(false)}
        titleId="decline-modal-title"
      >
        <h3 id="decline-modal-title" style={{ margin: '0 0 0.5rem 0', color: 'var(--color-navy)' }}>
          Decline Emergency Match
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
          Are you sure you want to decline this request for <strong>{selectedMatch?.hospital_name}</strong>? Providing a reason helps us dispatch the next available donor immediately.
        </p>
        <form onSubmit={handleDeclineSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="declineReasonSelect">
              Common Reasons (Optional)
            </label>
            <select
              id="declineReasonSelect"
              className="form-control"
              style={{ marginBottom: '0.5rem' }}
              onChange={(e) => setDeclineReason(e.target.value)}
              value={declineReason}
            >
              <option value="">Select a common reason...</option>
              <option value="Currently traveling / out of city">Currently traveling / out of city</option>
              <option value="Feeling unwell / feverish">Feeling unwell / feverish</option>
              <option value="Work / Exam commitment">Work / Exam commitment</option>
              <option value="Donated blood recently elsewhere">Donated blood recently elsewhere</option>
              <option value="Cannot reach hospital in time">Cannot reach hospital in time</option>
            </select>
            <label className="form-label" htmlFor="declineReasonInput">
              Custom Reason for Declining (Optional)
            </label>
            <textarea
              id="declineReasonInput"
              rows="3"
              className="form-control"
              placeholder="Or provide custom reason..."
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              maxLength={500}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setDeclineModalOpen(false)}
              disabled={submittingAction}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submittingAction}
            >
              {submittingAction ? 'Declining...' : 'Confirm Decline'}
            </button>
          </div>
        </form>
      </AccessibleModal>
    </div>
  );
}
