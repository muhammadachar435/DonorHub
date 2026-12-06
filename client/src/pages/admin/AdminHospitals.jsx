import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import AccessibleModal from '../../components/AccessibleModal.jsx';
import {
  AdminSearchInput,
  AdminTableSkeleton,
  AdminEmptyState,
  AdminPagination
} from '../../components/AdminUiPrimitives.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import {
  Building2,
  CheckCircle2,
  XCircle,
  ExternalLink,
  RefreshCw,
  FileText,
  Download,
  RotateCcw,
  ShieldCheck
} from 'lucide-react';
import '../../styles/admin.css';
import '../../styles/hospital.css';

const SERVER_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'
).replace('/api', '');

const API_ORIGIN =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api';

const STATUS_TABS = [
  { value: '', label: 'All Facilities' },
  { value: 'pending', label: 'Pending Audit' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' }
];

export default function AdminHospitals() {
  const [hospitals, setHospitals] = useState([]);
  const [cities, setCities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);

  // Search (300ms debounced) & Filters
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [page, setPage] = useState(1);

  // Verify / Reject Modal
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiClient
      .get('/admin/cities')
      .then((res) => setCities(res.data?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const fetchHospitals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/hospitals', {
        params: {
          search: debouncedSearch || undefined,
          verification_status: statusFilter || undefined,
          city_id: cityFilter || undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
          page,
          limit: 10
        }
      });
      setHospitals(res.data?.data?.hospitals || []);
      setPagination(res.data?.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load hospitals directory.'
      });
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, cityFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  const hasActiveFilters = Boolean(searchInput || statusFilter || cityFilter);

  const handleResetFilters = () => {
    setSearchInput('');
    setStatusFilter('');
    setCityFilter('');
    setSortBy('created_at');
    setSortOrder('DESC');
    setPage(1);
  };

  const handleVerifyAction = async (action) => {
    if (!selectedHospital) return;

    if (action === 'reject' && rejectionReason.trim().length < 5) {
      setReasonError('Please provide a specific rejection reason (at least 5 characters).');
      return;
    }

    setReasonError('');
    setSubmitting(true);
    try {
      await apiClient.patch(`/admin/hospitals/${selectedHospital.id}/verify`, {
        action,
        rejection_reason: action === 'reject' ? rejectionReason.trim() : undefined
      });
      setFlash({
        type: 'success',
        message: `${selectedHospital.hospital_name} has been ${action === 'approve' ? 'verified' : 'rejected'}.`
      });
      setSelectedHospital(null);
      setRejectionReason('');
      fetchHospitals();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Verification action failed.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getTrustTierClass = (score) => {
    if (score >= 80) return '';
    if (score >= 50) return 'medium';
    return 'low';
  };

  return (
    <div>
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">
            <Building2 size={25} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
            Hospital Licence Audit & Verification
          </h1>
          <p className="admin-page-subtitle">
            Inspect submitted healthcare licences, monitor facility trust scores, and approve or reject hospital institutions.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchHospitals}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
          <a
            href={`${API_ORIGIN}/admin/export/hospitals`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
          >
            <Download size={14} aria-hidden="true" /> Export CSV
          </a>
        </div>
      </div>

      {/* Toolbar: Segmented Status Tabs + Search + City + Sort */}
      <div className="admin-toolbar-card">
        <div className="admin-toolbar-top">
          <div className="admin-segmented-group" role="group" aria-label="Filter hospitals by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                className={`admin-segmented-btn ${statusFilter === tab.value ? 'active' : ''}`}
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleResetFilters}
            >
              <RotateCcw size={13} aria-hidden="true" /> Reset Filters
            </button>
          )}
        </div>

        <div className="admin-filter-grid cols-4">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="hospital-search-input" className="form-label">Search Facilities</label>
            <AdminSearchInput
              id="hospital-search-input"
              value={searchInput}
              onChange={setSearchInput}
              onClear={() => setSearchInput('')}
              placeholder="Search hospital name, licence no, or email..."
              ariaLabel="Search hospitals"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="hospital-city-filter" className="form-label">City</label>
            <select
              id="hospital-city-filter"
              className="form-control"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter hospitals by city"
            >
              <option value="">All Cities</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.city_name} ({c.province})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="hospital-sort-by" className="form-label">Sort By</label>
            <select
              id="hospital-sort-by"
              className="form-control"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort hospitals by"
            >
              <option value="created_at">Registered Date</option>
              <option value="hospital_name">Hospital Name</option>
              <option value="verification_status">Status</option>
              <option value="trust_score">Trust Score</option>
              <option value="city_name">City</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="hospital-sort-order" className="form-label">Order</label>
            <select
              id="hospital-sort-order"
              className="form-control"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sort direction"
            >
              <option value="DESC">Newest / Highest</option>
              <option value="ASC">Oldest / Lowest</option>
            </select>
          </div>
        </div>
      </div>

      {/* Hospitals Table */}
      <div className="admin-table-card">
        {loading ? (
          <AdminTableSkeleton rows={6} />
        ) : hospitals.length === 0 ? (
          <AdminEmptyState
            title="No hospital facilities found"
            description="No hospitals match your current search or filter selection."
            actionLabel={hasActiveFilters ? 'Clear All Filters' : undefined}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Hospital Facility</th>
                  <th>Licence No.</th>
                  <th>Region</th>
                  <th>Trust Score</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--color-navy)' }}>{h.hospital_name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                        {h.coordinator_name ? `${h.coordinator_name} · ` : ''}{h.email}
                      </div>
                    </td>
                    <td>
                      <span className="admin-code-pill">{h.licence_no}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{h.city_name}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{h.province}</div>
                    </td>
                    <td>
                      <div className="admin-trust-wrap">
                        <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{h.trust_score}/100</span>
                        <div className="admin-trust-track" aria-hidden="true">
                          <div
                            className={`admin-trust-fill ${getTrustTierClass(h.trust_score)}`}
                            style={{ width: `${Math.max(0, Math.min(100, h.trust_score))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`admin-badge ${h.verification_status}`}>
                        <span className="admin-badge-dot" aria-hidden="true" />
                        {h.verification_status === 'pending'
                          ? 'Pending Audit'
                          : h.verification_status.charAt(0).toUpperCase() + h.verification_status.slice(1)}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                      {h.created_at ? new Date(h.created_at).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="align-right">
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedHospital(h);
                            setRejectionReason(h.rejection_reason || '');
                            setReasonError('');
                          }}
                          className="btn btn-outline btn-sm"
                        >
                          <ShieldCheck size={14} aria-hidden="true" /> Review / Verify
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          entityLabel="facilities"
          onPageChange={setPage}
        />
      </div>

      {/* Verify / Reject Modal */}
      <AccessibleModal
        isOpen={Boolean(selectedHospital)}
        onClose={() => !submitting && setSelectedHospital(null)}
        titleId="verify-hosp-title"
        maxWidth="600px"
      >
        {selectedHospital && (
          <>
            <h3 id="verify-hosp-title" style={{ margin: '0 0 0.25rem 0', color: 'var(--color-navy)', fontSize: '1.2rem' }}>
              Audit Hospital Verification
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              Verify institutional documentation before authorizing emergency blood requisitions.
            </p>

            <div className="admin-modal-meta-grid">
              <div>
                <span className="admin-meta-label">Hospital Name</span>
                <span className="admin-meta-value">{selectedHospital.hospital_name}</span>
              </div>
              <div>
                <span className="admin-meta-label">Location</span>
                <span className="admin-meta-value">{selectedHospital.city_name}, {selectedHospital.province}</span>
              </div>
              <div>
                <span className="admin-meta-label">Licence Number</span>
                <span className="admin-code-pill" style={{ marginTop: '0.2rem' }}>{selectedHospital.licence_no}</span>
              </div>
              <div>
                <span className="admin-meta-label">Coordinator Email</span>
                <span className="admin-meta-value">{selectedHospital.email}</span>
              </div>
              <div>
                <span className="admin-meta-label">Current Status</span>
                <div style={{ marginTop: '0.2rem' }}>
                  <span className={`admin-badge ${selectedHospital.verification_status}`}>
                    <span className="admin-badge-dot" aria-hidden="true" />
                    {selectedHospital.verification_status}
                  </span>
                </div>
              </div>
              <div>
                <span className="admin-meta-label">Submitted Licence PDF</span>
                <div style={{ marginTop: '0.25rem' }}>
                  {selectedHospital.licence_url ? (
                    <a
                      href={`${SERVER_ORIGIN}${selectedHospital.licence_url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                    >
                      <FileText size={14} aria-hidden="true" /> Open Licence PDF <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ) : (
                    <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>No document uploaded</span>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rejectionReasonInput">
                Rejection Reason (Required if rejecting)
              </label>
              <textarea
                id="rejectionReasonInput"
                rows="3"
                className={`form-control ${reasonError ? 'is-invalid' : ''}`}
                aria-invalid={Boolean(reasonError)}
                placeholder="Enter specific compliance reason if rejecting this facility's application (min 5 chars)..."
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  if (reasonError && e.target.value.trim().length >= 5) setReasonError('');
                }}
              />
              {reasonError ? (
                <div className="invalid-feedback" role="alert">
                  {reasonError}
                </div>
              ) : (
                <span className="form-helper-text">
                  Sent directly to the hospital coordinator and recorded in immutable audit logs.
                </span>
              )}
            </div>

            <div
              className="admin-modal-actions"
              style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1.25rem' }}
            >
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSelectedHospital(null)}
                disabled={submitting}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={() => handleVerifyAction('reject')}
                disabled={submitting}
              >
                <XCircle size={15} aria-hidden="true" /> {submitting ? 'Processing...' : 'Reject Facility'}
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={() => handleVerifyAction('approve')}
                disabled={submitting}
              >
                <CheckCircle2 size={15} aria-hidden="true" /> {submitting ? 'Processing...' : 'Approve & Verify'}
              </button>
            </div>
          </>
        )}
      </AccessibleModal>
    </div>
  );
}
