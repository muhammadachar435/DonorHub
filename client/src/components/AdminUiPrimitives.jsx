import React from 'react';
import { Search, X, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';

/**
 * Shared SaaS search field with left icon, non-overlapping padding, and accessible clear button.
 */
export function AdminSearchInput({
  id,
  value,
  onChange,
  onClear,
  placeholder,
  ariaLabel,
  className = ''
}) {
  return (
    <div className={`admin-search-wrap ${className}`.trim()}>
      <Search size={16} className="admin-search-icon" aria-hidden="true" />
      <input
        id={id}
        type="search"
        className="form-control admin-search-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
      />
      {value && (
        <button
          type="button"
          className="admin-clear-btn"
          onClick={onClear}
          aria-label="Clear search text"
          title="Clear search"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/**
 * Clean loading skeleton rows matching data-table surfaces.
 */
export function AdminTableSkeleton({ rows = 5 }) {
  return (
    <div className="admin-skeleton-list" role="status" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, idx) => (
        <div className="admin-skeleton-row" key={idx}>
          <div className="admin-skeleton-bar" style={{ width: '80%' }} />
          <div className="admin-skeleton-bar" style={{ width: '65%' }} />
          <div className="admin-skeleton-bar" style={{ width: '55%' }} />
          <div className="admin-skeleton-bar" style={{ width: '70%' }} />
        </div>
      ))}
    </div>
  );
}

/**
 * Consistent empty state when filtered or total lists have 0 rows.
 */
export function AdminEmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="admin-empty-state">
      <div className="admin-empty-icon">
        <Inbox size={22} aria-hidden="true" />
      </div>
      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--color-navy)' }}>
        {title}
      </h3>
      {description && (
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)', maxWidth: '44ch' }}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-outline btn-sm" onClick={onAction} style={{ marginTop: '0.35rem' }}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/**
 * Consistent responsive SaaS table pagination bar.
 */
export function AdminPagination({ page, totalPages, total, limit = 10, entityLabel = 'records', onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="admin-pagination">
      <span className="admin-pagination-info">
        Showing <strong>{start}–{end}</strong> of <strong>{total}</strong> {entityLabel} (Page {page} of {totalPages})
      </span>
      <div className="admin-pagination-controls">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} aria-hidden="true" /> Previous
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          Next <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
