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
import { useAuth } from '../../hooks/useAuth.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import {
  Users,
  Ban,
  CheckCircle2,
  RefreshCw,
  Download,
  RotateCcw,
  ShieldAlert
} from 'lucide-react';
import '../../styles/admin.css';
import '../../styles/hospital.css';

const API_ORIGIN =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api';

const ROLE_TABS = [
  { value: '', label: 'All Roles' },
  { value: 'donor', label: 'Donors' },
  { value: 'hospital', label: 'Hospitals' },
  { value: 'admin', label: 'Admins' }
];

const ROLE_BADGE_CLASS = {
  admin: 'danger',
  hospital: 'info',
  donor: 'neutral'
};

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 300);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [page, setPage] = useState(1);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/users', {
        params: {
          search: debouncedSearch || undefined,
          role: roleFilter || undefined,
          status: statusFilter || undefined,
          sort_by: sortBy,
          sort_order: sortBy === 'name' || sortBy === 'email' ? 'ASC' : 'DESC',
          page,
          limit: 10
        }
      });
      setUsers(res.data?.data?.users || []);
      setPagination(res.data?.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load users list.'
      });
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, statusFilter, sortBy, page]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const hasActiveFilters = Boolean(searchInput || roleFilter || statusFilter);

  const handleResetFilters = () => {
    setSearchInput('');
    setRoleFilter('');
    setStatusFilter('');
    setSortBy('created_at');
    setPage(1);
  };

  const handleConfirmToggleBlock = async () => {
    if (!confirmTarget) return;
    const u = confirmTarget;
    const shouldBlock = u.status !== 'blocked';
    const actionLabel = shouldBlock ? 'block' : 'unblock';

    setUpdatingId(u.id);
    try {
      await apiClient.patch(`/admin/users/${u.id}/${actionLabel}`);
      setFlash({
        type: 'success',
        message: `Account ${u.email} ${shouldBlock ? 'blocked and active sessions revoked' : 'unblocked'}.`
      });
      setConfirmTarget(null);
      fetchUsers();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || `Failed to ${actionLabel} user.`
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const getInitials = (name = '') => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase() || 'U';
  };

  return (
    <div>
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">
            <Users size={25} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
            Users Moderation & Access Control
          </h1>
          <p className="admin-page-subtitle">
            Search donor, hospital, and admin accounts, inspect statuses, and block or restore portal access with instant session revocation.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchUsers}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
          <a
            href={`${API_ORIGIN}/admin/export/donors`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
          >
            <Download size={14} aria-hidden="true" /> Export Donors CSV
          </a>
        </div>
      </div>

      {/* Toolbar: Segmented Roles + Search + Status + Sort */}
      <div className="admin-toolbar-card">
        <div className="admin-toolbar-top">
          <div className="admin-segmented-group" role="group" aria-label="Filter users by role">
            {ROLE_TABS.map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                className={`admin-segmented-btn ${roleFilter === tab.value ? 'active' : ''}`}
                onClick={() => {
                  setRoleFilter(tab.value);
                  setPage(1);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button type="button" className="btn btn-outline btn-sm" onClick={handleResetFilters}>
              <RotateCcw size={13} aria-hidden="true" /> Reset Filters
            </button>
          )}
        </div>

        <div className="admin-filter-grid cols-4">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="user-search-input" className="form-label">Search Accounts</label>
            <AdminSearchInput
              id="user-search-input"
              value={searchInput}
              onChange={setSearchInput}
              onClear={() => setSearchInput('')}
              placeholder="Search by full name or email..."
              ariaLabel="Search users"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="user-status-filter" className="form-label">Account Status</label>
            <select
              id="user-status-filter"
              className="form-control"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by account status"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="user-sort-by" className="form-label">Sort By</label>
            <select
              id="user-sort-by"
              className="form-control"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort users by"
            >
              <option value="created_at">Joined Date (Newest)</option>
              <option value="name">Name (A-Z)</option>
              <option value="email">Email (A-Z)</option>
              <option value="role">Role</option>
              <option value="status">Status</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <span className="form-label">Total Matching</span>
            <div
              className="form-control"
              style={{ backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', fontWeight: 700 }}
              aria-readonly="true"
            >
              {pagination.total} account{pagination.total === 1 ? '' : 's'}
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="admin-table-card">
        {loading ? (
          <AdminTableSkeleton rows={6} />
        ) : users.length === 0 ? (
          <AdminEmptyState
            title="No user accounts matched"
            description="Adjust your search term, role filter, or account status filter."
            actionLabel={hasActiveFilters ? 'Reset Filters' : undefined}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Account Holder</th>
                  <th>Role</th>
                  <th>Region & Profile Detail</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th className="align-right">Access Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const isBlocked = u.status === 'blocked';
                  const statusTone = isBlocked ? 'blocked' : u.status === 'pending' ? 'pending' : 'active';
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="admin-user-cell">
                          <span className="admin-avatar" aria-hidden="true">
                            {getInitials(u.name)}
                          </span>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--color-navy)' }}>{u.name}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`admin-badge ${ROLE_BADGE_CLASS[u.role] || 'neutral'}`} style={{ textTransform: 'uppercase' }}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span>{u.city_name || 'Platform-Wide'}</span>
                        {u.blood_group && (
                          <span className="admin-code-pill" style={{ marginLeft: '0.45rem', color: '#991b1b', backgroundColor: '#fef2f2', borderColor: '#fecaca' }}>
                            {u.blood_group}
                          </span>
                        )}
                        {u.hospital_name && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                            {u.hospital_name}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`admin-badge ${statusTone}`}>
                          <span className="admin-badge-dot" aria-hidden="true" />
                          {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                        {u.created_at ? new Date(u.created_at).toLocaleDateString('en-GB') : '—'}
                      </td>
                      <td className="align-right">
                        {isSelf ? (
                          <span className="admin-badge neutral">Current Session</span>
                        ) : (
                          <button
                            type="button"
                            disabled={updatingId === u.id}
                            onClick={() => setConfirmTarget(u)}
                            className={`btn btn-sm ${isBlocked ? 'btn-success-outline' : 'btn-danger-outline'}`}
                          >
                            {isBlocked ? <CheckCircle2 size={14} aria-hidden="true" /> : <Ban size={14} aria-hidden="true" />}
                            {isBlocked ? 'Unblock' : 'Block'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          entityLabel="users"
          onPageChange={setPage}
        />
      </div>

      {/* Accessible Block / Unblock Confirmation Modal */}
      <AccessibleModal
        isOpen={Boolean(confirmTarget)}
        onClose={() => !updatingId && setConfirmTarget(null)}
        titleId="confirm-user-moderation-title"
        maxWidth="480px"
      >
        {confirmTarget && (
          <>
            <h3
              id="confirm-user-moderation-title"
              style={{ margin: '0 0 0.5rem 0', color: 'var(--color-navy)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <ShieldAlert
                size={20}
                style={{ color: confirmTarget.status === 'blocked' ? 'var(--color-success)' : 'var(--color-primary)' }}
                aria-hidden="true"
              />
              {confirmTarget.status === 'blocked' ? 'Restore User Access?' : 'Block User Account?'}
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '1rem', lineHeight: 1.5 }}>
              {confirmTarget.status === 'blocked'
                ? 'Unblocking restores this account so the user can authenticate again.'
                : 'Blocking immediately revokes all active sessions and prevents portal login until unblocked.'}
            </p>

            <div className="admin-modal-meta-grid">
              <div>
                <span className="admin-meta-label">Account Name</span>
                <span className="admin-meta-value">{confirmTarget.name}</span>
              </div>
              <div>
                <span className="admin-meta-label">Role</span>
                <span className="admin-meta-value" style={{ textTransform: 'uppercase' }}>{confirmTarget.role}</span>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <span className="admin-meta-label">Email</span>
                <span className="admin-meta-value">{confirmTarget.email}</span>
              </div>
            </div>

            <div
              className="admin-modal-actions"
              style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}
            >
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmTarget(null)}
                disabled={Boolean(updatingId)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${confirmTarget.status === 'blocked' ? 'btn-success' : 'btn-primary'}`}
                onClick={handleConfirmToggleBlock}
                disabled={Boolean(updatingId)}
              >
                {updatingId
                  ? 'Updating...'
                  : confirmTarget.status === 'blocked'
                  ? 'Confirm Unblock'
                  : 'Confirm Block'}
              </button>
            </div>
          </>
        )}
      </AccessibleModal>
    </div>
  );
}
