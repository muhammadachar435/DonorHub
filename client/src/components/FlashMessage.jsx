import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function FlashMessage({ type = 'info', message, onDismiss }) {
  if (!message) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={18} aria-hidden="true" />;
      case 'error':
        return <AlertCircle size={18} aria-hidden="true" />;
      default:
        return <Info size={18} aria-hidden="true" />;
    }
  };

  const getStyle = () => {
    switch (type) {
      case 'success':
        return {
          backgroundColor: 'var(--color-success-light)',
          color: 'var(--color-success)',
          border: '1px solid rgba(22, 163, 74, 0.3)'
        };
      case 'error':
        return {
          backgroundColor: 'var(--color-primary-light)',
          color: 'var(--color-primary-dark)',
          border: '1px solid rgba(153, 27, 27, 0.35)'
        };
      default:
        return {
          backgroundColor: '#eff6ff',
          color: '#1d4ed8',
          border: '1px solid rgba(29, 78, 216, 0.3)'
        };
    }
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        ...getStyle(),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.75rem 1rem',
        borderRadius: 'var(--radius-md)',
        marginBottom: '1.25rem',
        fontSize: '0.925rem',
        fontWeight: 500,
        boxShadow: 'var(--shadow-sm)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        {getIcon()}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          style={{
            color: 'inherit',
            opacity: 0.8,
            display: 'flex',
            padding: '2px',
            borderRadius: '4px'
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export default FlashMessage;
