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
import {
  FileSearch,
  Download,
  RefreshCw,
  Eye,
  RotateCcw,
  Calendar,
  UserCheck,
  X
} from 'lucide-react';
import '../../styles/admin.css';

const API_ORIGIN =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api';

const QUICK_ACTIONS = [
  { value: '', label: 'All Events' },
  { value: 'CONTACT_REVEALED', label: 'Contact Revealed' },
  { value: 'VERIFY_HOSPITAL', label: 'Hospital Audit' },
  { value: 'ACCEPT_MATCH', label: 'Match Accepted' },
  { value: 'RECORD_DONATION', label: 'Donation Verified' },
  { value: 'BLOCK_USER', label: 'User Blocked' },
  { value: 'REQUEST_EXPIRED', label: 'Cron Expired' }
];

function getActionBadgeTone(action = '') {
  if (/(BLOCK|REJECT|CANCEL|REVEALED)/i.test(action)) return 'danger';
  if (/(VERIFY|APPROVED|ACCEPT|DONATION|UNBLOCK|FULFILLED)/i.test(action)) return 'success';
  if (/(EXPIRED|TIMEOUT|NO_RESPONSE)/i.test(action)) return 'warning';
  if (/(CREATE|UPDATE|NOTIFY|LOGIN)/i.test(action)) return 'info';
  return 'neutral';
}

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);

  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [page, setPage] = useState(1);

  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/audit-logs', {
        params: {
          action: actionFilter.trim() || undefined,
          entity: entityFilter || undefined,
          user_id: userFilter.trim() || undefined,
          start_date: startDate ? new Date(startDate).toISOString() : undefined,
          end_date: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
          page,
          limit: 20
        }
      });
      setLogs(res.data?.data?.logs || []);
      setPagination(res.data?.data?.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to retrieve audit logs.'
      });
    } finally {
      setLoading(false);
    }
  }, [actionFilter, entityFilter, userFilter, startDate, endDate, sortBy, sortOrder, page]);

  useEffect(() => {
    const t = setTimeout(fetchLogs, 250);
    return () => clearTimeout(t);
  }, [fetchLogs]);

  const hasActiveFilters = Boolean(
    actionFilter || entityFilter || userFilter || startDate || endDate
  );

  const handleResetFilters = () => {
    setActionFilter('');
    setEntityFilter('');
    setUserFilter('');
    setStartDate('');
    setEndDate('');
    setSortBy('created_at');
    setSortOrder('DESC');
    setPage(1);
  };

  return (
    <div>
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">
            <FileSearch size={25} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
            Immutable Audit Trail & CSV Exports
          </h1>
          <p className="admin-page-subtitle">
            Inspect tamper-proof chronological logs of security events, contact reveals, verifications, and automated system jobs.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchLogs}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
          <a
            href={`${API_ORIGIN}/admin/export/audit-logs`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
          >
            <Download size={14} aria-hidden="true" /> Export Audit Logs CSV
          </a>
        </div>
      </div>

      {/* Filters Card */}
      <div className="admin-toolbar-card">
        <div className="admin-toolbar-top">
          <div className="admin-segmented-group" role="group" aria-label="Quick audit event filters">
            {QUICK_ACTIONS.map((qa) => (
              <button
                key={qa.value || 'all'}
                type="button"
                className={`admin-segmented-btn ${actionFilter === qa.value ? 'active' : ''}`}
                onClick={() => {
                  setActionFilter(qa.value);
                  setPage(1);
                }}
              >
                {qa.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button type="button" className="btn btn-outline btn-sm" onClick={handleResetFilters}>
              <RotateCcw size={13} aria-hidden="true" /> Reset Filters
            </button>
          )}
        </div>

        <div className="admin-filter-grid cols-audit">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="audit-action-filter" className="form-label">Action Name</label>
            <AdminSearchInput
              id="audit-action-filter"
              value={actionFilter}
              onChange={(val) => {
                setActionFilter(val);
                setPage(1);
              }}
              onClear={() => {
                setActionFilter('');
                setPage(1);
              }}
              placeholder="e.g., CONTACT_REVEALED or VERIFY"
              ariaLabel="Filter by audit action"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="audit-entity-filter" className="form-label">Target Entity</label>
            <select
              id="audit-entity-filter"
              className="form-control"
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Entities</option>
              <option value="users">users</option>
              <option value="hospitals">hospitals</option>
              <option value="blood_requests">blood_requests</option>
              <option value="request_matches">request_matches</option>
              <option value="donations">donations</option>
              <option value="settings">settings</option>
              <option value="cities">cities</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="audit-actor-filter" className="form-label">Actor UUID or &apos;system&apos;</label>
            <div className="admin-input-wrap">
              <UserCheck size={15} className="admin-input-icon-left" aria-hidden="true" />
              <input
                id="audit-actor-filter"
                type="text"
                className="form-control admin-input-with-icon"
                style={{ paddingRight: '2.25rem' }}
                placeholder="system or user UUID..."
                value={userFilter}
                onChange={(e) => {
                  setUserFilter(e.target.value);
                  setPage(1);
                }}
              />
              {userFilter && (
                <button
                  type="button"
                  className="admin-clear-btn"
                  onClick={() => {
                    setUserFilter('');
                    setPage(1);
                  }}
                  aria-label="Clear actor filter"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="audit-start-date" className="form-label">
              <Calendar size={13} aria-hidden="true" /> From Date
            </label>
            <input
              id="audit-start-date"
              type="date"
              className="form-control"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="audit-end-date" className="form-label">
              <Calendar size={13} aria-hidden="true" /> To Date
            </label>
            <input
              id="audit-end-date"
              type="date"
              className="form-control"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="audit-sort-order" className="form-label">Sort Order</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <select
                id="audit-sort-by"
                className="form-control"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort audit logs by"
              >
                <option value="created_at">Timestamp</option>
                <option value="action">Action</option>
                <option value="entity">Entity</option>
              </select>
              <select
                id="audit-sort-order"
                className="form-control"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="DESC">Newest First</option>
                <option value="ASC">Oldest First</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="admin-table-card">
        {loading ? (
          <AdminTableSkeleton rows={7} />
        ) : logs.length === 0 ? (
          <AdminEmptyState
            title="No audit log entries found"
            description="No audit trail records match the selected event, entity, actor, or date range filters."
            actionLabel={hasActiveFilters ? 'Reset Filters' : undefined}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Event Action</th>
                  <th>Entity / Target ID</th>
                  <th>Client IP</th>
                  <th className="align-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap', color: 'var(--color-text-muted)' }}>
                      <strong style={{ color: 'var(--color-navy)', display: 'block' }}>
                        {new Date(log.created_at).toLocaleDateString('en-GB')}
                      </strong>
                      {new Date(log.created_at).toLocaleTimeString('en-GB')}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{log.actor_name}</div>
                      {log.actor_email && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                          {log.actor_email}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={`admin-badge ${getActionBadgeTone(log.action)}`}>
                        <span className="admin-badge-dot" aria-hidden="true" />
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{log.entity}</span>
                      {log.entity_id && (
                        <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>
                          {String(log.entity_id).slice(0, 18)}
                          {String(log.entity_id).length > 18 ? '…' : ''}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="admin-code-pill">{log.ip_address || '—'}</span>
                    </td>
                    <td className="align-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="btn btn-outline btn-sm"
                      >
                        <Eye size={13} aria-hidden="true" /> Inspect
                      </button>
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
          entityLabel="logs"
          onPageChange={setPage}
        />
      </div>

      {/* JSON Diff Inspector Modal */}
      <AccessibleModal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        titleId="audit-diff-title"
        maxWidth="660px"
      >
        {selectedLog && (
          <>
            <h3 id="audit-diff-title" style={{ margin: '0 0 0.75rem 0', color: 'var(--color-navy)' }}>
              Audit Event Details
            </h3>

            <div className="admin-modal-meta-grid">
              <div>
                <span className="admin-meta-label">Action</span>
                <div style={{ marginTop: '0.2rem' }}>
                  <span className={`admin-badge ${getActionBadgeTone(selectedLog.action)}`}>
                    {selectedLog.action}
                  </span>
                </div>
              </div>
              <div>
                <span className="admin-meta-label">Timestamp</span>
                <span className="admin-meta-value">
                  {new Date(selectedLog.created_at).toLocaleString('en-GB')}
                </span>
              </div>
              <div>
                <span className="admin-meta-label">Actor</span>
                <span className="admin-meta-value">
                  {selectedLog.actor_name} {selectedLog.actor_email ? `(${selectedLog.actor_email})` : ''}
                </span>
              </div>
              <div>
                <span className="admin-meta-label">Entity &amp; Target ID</span>
                <span className="admin-meta-value">
                  {selectedLog.entity} · <code>{selectedLog.entity_id || 'N/A'}</code>
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.85rem' }}>
              <div>
                <span className="admin-meta-label">Previous State (old_value)</span>
                <pre className="admin-json-pre">
                  {selectedLog.old_value ? JSON.stringify(selectedLog.old_value, null, 2) : 'null'}
                </pre>
              </div>
              <div>
                <span className="admin-meta-label">New State (new_value)</span>
                <pre className="admin-json-pre">
                  {selectedLog.new_value ? JSON.stringify(selectedLog.new_value, null, 2) : 'null'}
                </pre>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelectedLog(null)}>
                Close
              </button>
            </div>
          </>
        )}
      </AccessibleModal>
    </div>
  );
}
