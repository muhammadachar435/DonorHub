import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import LiveCountdown from '../../components/LiveCountdown.jsx';
import AccessibleModal from '../../components/AccessibleModal.jsx';
import {
  ArrowLeft,
  Users,
  Lock,
  Phone,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  RefreshCw,
  Droplet
} from 'lucide-react';
import '../../styles/hospital.css';

export default function RequestDetail() {
  const { id } = useParams();
  const location = useLocation();

  const [request, setRequest] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(location.state?.flash || null);

  // Record Donation Modal
  const [donationModalMatch, setDonationModalMatch] = useState(null);
  const [donationUnits, setDonationUnits] = useState(1);
  const [submittingAction, setSubmittingAction] = useState(false);

  // Cancel Request Modal
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      const [reqRes, matchRes] = await Promise.all([
        apiClient.get(`/hospital/requests/${id}`),
        apiClient.get(`/hospital/requests/${id}/matches`)
      ]);
      setRequest(reqRes.data?.data || null);
      setMatches(matchRes.data?.data || []);
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Unable to load blood request details.'
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleCloseRequest = async () => {
    if (!window.confirm('Close this blood request? No further donations can be logged to it.')) {
      return;
    }
    setSubmittingAction(true);
    try {
      await apiClient.patch(`/hospital/requests/${id}/close`);
      setFlash({ type: 'success', message: 'Blood request marked as closed.' });
      fetchDetail();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to close blood request.'
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    setSubmittingAction(true);
    try {
      const res = await apiClient.patch(`/hospital/requests/${id}/cancel`, {
        reason: cancelReason || 'Cancelled by hospital'
      });
      setCancelModalOpen(false);
      setFlash({
        type: 'info',
        message: `Blood request cancelled. Hospital trust score updated to ${res.data?.data?.trust_score}/100.`
      });
      fetchDetail();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to cancel blood request.'
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleRecordDonationSubmit = async (e) => {
    e.preventDefault();
    if (!donationModalMatch) return;

    setSubmittingAction(true);
    try {
      const res = await apiClient.post(`/hospital/requests/${id}/donations`, {
        match_id: donationModalMatch.match_id,
        units: Number(donationUnits)
      });
      setDonationModalMatch(null);
      setFlash({
        type: 'success',
        message: `Donation verified! ${donationUnits} unit(s) added to ${request.blood_group} inventory and donor notified.`
      });
      if (res.data?.data?.request) {
        setRequest(res.data.data.request);
      }
      fetchDetail();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to record donation.'
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="hospital-container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <RefreshCw className="animate-spin" size={32} style={{ color: 'var(--color-primary)', margin: '0 auto' }} />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="hospital-container">
        {flash && (
          <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
        )}
        <div className="donor-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <h2>Blood Request Not Found</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>
            This request does not exist or does not belong to your hospital facility.
          </p>
          <Link to="/hospital" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Return to Requests List
          </Link>
        </div>
      </div>
    );
  }

  const remainingUnits = Math.max(0, request.units_needed - request.units_fulfilled);
  const progressPct = Math.min(100, Math.round((request.units_fulfilled / request.units_needed) * 100));
  const modalMaxUnits =
    donationModalMatch?.status === 'accepted' && request.units_fulfilled > 0
      ? Math.max(1, request.units_needed - (request.units_fulfilled - 1))
      : Math.max(1, remainingUnits);

  return (
    <div className="hospital-container">
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link
          to="/hospital"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}
        >
          <ArrowLeft size={16} /> Back to All Requests
        </Link>

        {request.status === 'open' && (
          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              type="button"
              onClick={handleCloseRequest}
              disabled={submittingAction}
              className="btn btn-outline"
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
            >
              <CheckCircle2 size={15} style={{ marginRight: '4px' }} />
              Close Request
            </button>
            <button
              type="button"
              onClick={() => setCancelModalOpen(true)}
              disabled={submittingAction}
              className="btn"
              style={{ backgroundColor: '#dc2626', color: '#ffffff', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
            >
              <XCircle size={15} style={{ marginRight: '4px' }} />
              Cancel Request
            </button>
          </div>
        )}
      </div>

      {/* Request Summary Card */}
      <section className="donor-card" style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <span
              style={{
                fontSize: '1.5rem',
                fontWeight: 800,
                padding: '0.5rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#fee2e2',
                color: '#b91c1c'
              }}
            >
              {request.blood_group}
            </span>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--color-navy)' }}>
                Emergency Requisition Details
              </h1>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                Request ID: {request.id}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span className={`urgency-chip ${request.urgency}`}>{request.urgency} urgency</span>
            <span className={`status-chip ${request.status}`}>{request.status}</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '8px' }}>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>
              Units Fulfilled
            </span>
            <strong style={{ fontSize: '1.1rem' }}>
              {request.units_fulfilled} / {request.units_needed} Units ({progressPct}%)
            </strong>
            <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', marginTop: '6px', overflow: 'hidden' }}>
              <div style={{ width: `${progressPct}%`, height: '100%', backgroundColor: '#10b981' }} />
            </div>
          </div>

          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>
              Deadline
            </span>
            {request.status === 'open' ? (
              <LiveCountdown requiredBy={request.required_by} />
            ) : (
              <strong>{new Date(request.required_by).toLocaleString()}</strong>
            )}
          </div>

          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>
              Created On
            </span>
            <strong>{new Date(request.created_at).toLocaleString('en-GB')}</strong>
          </div>
        </div>

        {request.ward_notes && (
          <p style={{ margin: '1rem 0 0 0', fontSize: '0.92rem', color: '#334155' }}>
            <strong>Ward Notes:</strong> {request.ward_notes}
          </p>
        )}
      </section>

      {/* Ranked Matched Donors Section */}
      <section className="donor-card">
        <div className="card-title-row">
          <h2 className="card-title">
            <Users size={20} style={{ color: 'var(--color-primary)' }} />
            Ranked Eligible Matched Donors ({matches.length})
          </h2>
          <button
            type="button"
            onClick={fetchDetail}
            className="btn btn-outline"
            style={{ padding: '0.3rem 0.7rem', fontSize: '0.8rem' }}
          >
            <RefreshCw size={14} style={{ marginRight: '4px' }} />
            Refresh Matches
          </button>
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: 0 }}>
          Donor phone numbers remain strictly masked until the donor explicitly clicks <strong>Accept</strong>.
        </p>

        {matches.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--color-text-muted)' }}>
            No eligible donors matched for this request yet.
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank & Score</th>
                  <th>Donor</th>
                  <th>Blood Group</th>
                  <th>City</th>
                  <th>Status</th>
                  <th>Phone (Privacy Guard)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((m, idx) => (
                  <tr key={m.match_id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Award size={15} style={{ color: idx === 0 ? '#f59e0b' : '#94a3b8' }} />
                        <strong>#{idx + 1}</strong>
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                          ({m.score}%)
                        </span>
                      </div>
                    </td>
                    <td>
                      <strong>{m.donor_name}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        Response rate: {m.response_rate}%
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          backgroundColor: '#fee2e2',
                          color: '#b91c1c',
                          fontWeight: 700
                        }}
                      >
                        {m.blood_group}
                      </span>
                    </td>
                    <td>{m.city_name}</td>
                    <td>
                      <span className={`status-chip ${m.status}`}>{m.status}</span>
                      {m.decline_reason && (
                        <div style={{ fontSize: '0.75rem', color: '#991b1b', marginTop: '3px' }}>
                          "{m.decline_reason}"
                        </div>
                      )}
                    </td>
                    <td>
                      {m.phone_masked ? (
                        <span className="phone-cell-masked" title="Masked until donor accepts match">
                          <Lock size={13} />
                          {m.phone}
                        </span>
                      ) : (
                        <span className="phone-cell-revealed">
                          <Phone size={13} />
                          {m.phone}
                        </span>
                      )}
                    </td>
                    <td>
                      {(m.status === 'accepted' && (request.status === 'open' || request.status === 'fulfilled')) ||
                      (request.status === 'open' && remainingUnits > 0 && m.status === 'notified') ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDonationModalMatch(m);
                            setDonationUnits(1);
                          }}
                          className="btn btn-primary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                        >
                          <Droplet size={13} style={{ marginRight: '4px' }} />
                          Verify Donation
                        </button>
                      ) : m.status === 'donated' ? (
                        <span style={{ color: '#059669', fontWeight: 700, fontSize: '0.8rem' }}>
                          ✓ Completed
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Verify Donation Modal */}
      <AccessibleModal
        isOpen={Boolean(donationModalMatch)}
        onClose={() => !submittingAction && setDonationModalMatch(null)}
        titleId="verify-donation-title"
      >
        {donationModalMatch && (
          <>
            <h3 id="verify-donation-title" style={{ margin: '0 0 0.5rem 0', color: 'var(--color-navy)' }}>
              Verify Completed Blood Donation
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
              Confirm blood collection from <strong>{donationModalMatch.donor_name}</strong> ({donationModalMatch.blood_group}). This will log the donation, place the donor into 90-day cooldown, increment hospital inventory, and send a confirmation notification.
            </p>
            <form onSubmit={handleRecordDonationSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="donationUnitsInput">
                  Units Collected (Max allowed: {modalMaxUnits})
                </label>
                <input
                  id="donationUnitsInput"
                  type="number"
                  min="1"
                  max={modalMaxUnits}
                  className="form-control"
                  value={donationUnits}
                  onChange={(e) => setDonationUnits(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setDonationModalMatch(null)}
                  disabled={submittingAction}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingAction}
                >
                  {submittingAction ? 'Verifying...' : 'Confirm & Record Donation'}
                </button>
              </div>
            </form>
          </>
        )}
      </AccessibleModal>

      {/* Cancel Request Modal */}
      <AccessibleModal
        isOpen={cancelModalOpen}
        onClose={() => !submittingAction && setCancelModalOpen(false)}
        titleId="cancel-request-title"
      >
        <h3 id="cancel-request-title" style={{ margin: '0 0 0.5rem 0', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={20} aria-hidden="true" />
          Cancel Active Blood Request?
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
          Cancelling an open emergency dispatch after donors have been alerted reduces your hospital's <strong>Trust Score by 5 points</strong> and writes a permanent audit log. If the blood was sourced elsewhere without disruption, use <strong>Close Request</strong> instead.
        </p>
        <form onSubmit={handleCancelSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="cancelReasonInput">
              Cancellation Reason
            </label>
            <textarea
              id="cancelReasonInput"
              rows="3"
              className="form-control"
              placeholder="Provide reason for audit trail..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              maxLength={500}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setCancelModalOpen(false)}
              disabled={submittingAction}
            >
              Keep Open
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submittingAction}
            >
              {submittingAction ? 'Cancelling...' : 'Confirm Cancellation (-5 Trust)'}
            </button>
          </div>
        </form>
      </AccessibleModal>
    </div>
  );
}
