import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import LiveCountdown from '../../components/LiveCountdown.jsx';
import HospitalVerificationNotice from '../../components/HospitalVerificationNotice.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import {
  Building2,
  PlusCircle,
  Boxes,
  Search,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Users
} from 'lucide-react';
import '../../styles/hospital.css';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function HospitalDashboard() {
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [listLoading, setListLoading] = useState(false);
  const [flash, setFlash] = useState(null);

  // Filters & 300ms Debounced Live Search
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('');
  const [bloodGroupFilter, setBloodGroupFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setProfileLoading(true);
        const res = await apiClient.get('/hospital/profile');
        setProfile(res.data?.data || null);
      } catch (err) {
        setFlash({
          type: 'error',
          message: err.response?.data?.message || 'Failed to load hospital profile.'
        });
      } finally {
        setProfileLoading(false);
      }
    };
    loadProfile();
  }, []);

  const fetchRequests = useCallback(async () => {
    if (!profile || profile.verification_status !== 'verified') return;

    try {
      setListLoading(true);
      const res = await apiClient.get('/hospital/requests', {
        params: {
          search: debouncedSearch || undefined,
          status: statusFilter || undefined,
          urgency: urgencyFilter || undefined,
          blood_group: bloodGroupFilter || undefined,
          sort_by: sortBy,
          sort_order: sortBy === 'required_by' || sortBy === 'urgency' ? 'ASC' : 'DESC',
          page,
          limit: 10
        }
      });
      setRequests(res.data?.data?.requests || []);
      setPagination(
        res.data?.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load blood requests.'
      });
    } finally {
      setListLoading(false);
    }
  }, [profile, debouncedSearch, statusFilter, urgencyFilter, bloodGroupFilter, sortBy, page]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  if (profileLoading) {
    return (
      <div className="hospital-container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <RefreshCw className="animate-spin" size={36} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem' }} />
        <p style={{ color: 'var(--color-text-muted)' }}>Loading hospital facility portal...</p>
      </div>
    );
  }

  // Show pending or rejected verification notice if not verified
  if (profile && profile.verification_status !== 'verified') {
    return <HospitalVerificationNotice profile={profile} />;
  }

  return (
    <div className="hospital-container">
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      {/* Header */}
      <div className="hospital-header">
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
            <h1 className="hospital-title">
              <Building2 size={28} style={{ color: 'var(--color-primary)' }} />
              {profile?.hospital_name || 'Hospital Emergency Portal'}
            </h1>
            <span className={`trust-pill ${(profile?.trust_score ?? 100) < 70 ? 'low' : ''}`}>
              <ShieldCheck size={14} />
              Trust Score: {profile?.trust_score ?? 100}/100
            </span>
          </div>
          <p className="hospital-subtitle">
            Licence: <strong>{profile?.licence_no}</strong> | {profile?.city_name}, {profile?.province} | Verified Facility
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link
            to="/hospital/inventory"
            className="btn btn-outline"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Boxes size={16} />
            Blood Inventory
          </Link>
          <Link
            to="/hospital/requests/new"
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <PlusCircle size={16} />
            New Blood Request
          </Link>
        </div>
      </div>

      {/* Filters & Debounced Live Search */}
      <section className="hospital-filters-bar" aria-label="Filter and search hospital requests">
        <div className="search-input-wrap">
          <Search size={16} className="search-input-icon" aria-hidden="true" />
          <input
            type="search"
            className="form-control search-input-field"
            placeholder="Search ward notes, blood group, or ID..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search blood requests"
          />
        </div>

        <select
          className="form-control"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by request status"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="closed">Closed</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </select>

        <select
          className="form-control"
          value={urgencyFilter}
          onChange={(e) => {
            setUrgencyFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by urgency"
        >
          <option value="">All Urgencies</option>
          <option value="critical">Critical</option>
          <option value="urgent">Urgent</option>
          <option value="normal">Normal</option>
        </select>

        <select
          className="form-control"
          value={bloodGroupFilter}
          onChange={(e) => {
            setBloodGroupFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by blood group"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg}
            </option>
          ))}
        </select>

        <select
          className="form-control"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
          aria-label="Sort requests"
        >
          <option value="created_at">Newest First</option>
          <option value="urgency">Highest Urgency</option>
          <option value="required_by">Nearest Deadline</option>
          <option value="units_needed">Most Units</option>
          <option value="status">Status</option>
        </select>
      </section>

      {/* Requests Table */}
      <section className="hospital-table-card" aria-label="Blood requests list">
        {listLoading ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
            <RefreshCw className="animate-spin" size={28} style={{ color: 'var(--color-primary)', margin: '0 auto 0.5rem' }} />
            <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>Searching requisitions...</p>
          </div>
        ) : requests.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              No blood requests match the selected criteria.
            </p>
            <Link to="/hospital/requests/new" className="btn btn-primary">
              Create Emergency Blood Request
            </Link>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table hospital-requests-table">
              <thead>
                <tr>
                  <th className="col-blood">Blood</th>
                  <th className="col-urgency">Urgency</th>
                  <th className="col-progress">Progress</th>
                  <th className="col-deadline">Deadline</th>
                  <th className="col-status">Status</th>
                  <th className="col-matches">Matches</th>
                  <th className="col-notes">Ward Notes</th>
                  <th className="col-action">Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => {
                  const needed = Math.max(1, Number(req.units_needed) || 1);
                  const fulfilled = Math.max(0, Number(req.units_fulfilled) || 0);
                  const pct = Math.min(100, Math.round((fulfilled / needed) * 100));

                  return (
                    <tr key={req.id}>
                      <td className="col-blood">
                        <span className="blood-group-pill">{req.blood_group}</span>
                      </td>
                      <td className="col-urgency">
                        <span className={`urgency-chip ${req.urgency}`}>
                          <span className="chip-dot" aria-hidden="true" />
                          {req.urgency}
                        </span>
                      </td>
                      <td className="col-progress">
                        <div className="progress-cell">
                          <div className="progress-meta">
                            <strong>
                              {fulfilled} / {needed}
                            </strong>{' '}
                            <span>{needed === 1 ? 'unit' : 'units'}</span>
                          </div>
                          <div
                            className="progress-track"
                            role="progressbar"
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${fulfilled} of ${needed} units fulfilled`}
                          >
                            <div
                              className={`progress-fill ${pct >= 100 ? 'complete' : ''}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="col-deadline">
                        {req.status === 'open' ? (
                          <LiveCountdown requiredBy={req.required_by} />
                        ) : (
                          <span className="deadline-past-text">
                            {new Date(req.required_by).toLocaleString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        )}
                      </td>
                      <td className="col-status">
                        <span className={`status-chip ${req.status}`}>
                          <span className="chip-dot" aria-hidden="true" />
                          {req.status}
                        </span>
                      </td>
                      <td className="col-matches">
                        <div className="matches-cell">
                          <span className="matches-total">
                            <Users size={14} aria-hidden="true" style={{ color: 'var(--color-text-muted)' }} />
                            <strong>{req.match_count}</strong>
                            <span>notified</span>
                          </span>
                          {req.accepted_count > 0 && (
                            <span className="matches-accepted-badge">
                              {req.accepted_count} accepted
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="col-notes">
                        {req.ward_notes ? (
                          <span className="ward-notes-text" title={req.ward_notes}>
                            {req.ward_notes}
                          </span>
                        ) : (
                          <span className="ward-notes-empty">—</span>
                        )}
                      </td>
                      <td className="col-action">
                        <Link
                          to={`/hospital/requests/${req.id}`}
                          className="btn btn-outline btn-table-action"
                        >
                          Details <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="hospital-pagination">
            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{ padding: '0.3rem 0.6rem', minHeight: '34px' }}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                style={{ padding: '0.3rem 0.6rem', minHeight: '34px' }}
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
