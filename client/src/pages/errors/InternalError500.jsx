import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import '../../styles/errors.css';

export function InternalError500({ onRetry }) {
  return (
    <div className="container">
      <div className="error-container" role="alert">
        <span className="error-badge error-badge-500">500 Server Error</span>
        <h1 className="error-code">500</h1>
        <h2 className="error-title">Unexpected Service Interruption</h2>
        <p className="error-description">
          Our servers encountered an unexpected issue while processing your request.
          Emergency services remain operational. If you are experiencing an urgent medical emergency, call 1122 directly.
        </p>
        <div className="error-actions">
          <button
            type="button"
            onClick={onRetry || (() => window.location.reload())}
            className="btn btn-primary"
          >
            <RefreshCw size={18} />
            Retry Request
          </button>
          <a href="/" className="btn btn-outline">
            <Home size={18} />
            Return to Safety
          </a>
        </div>
      </div>
    </div>
  );
}

export default InternalError500;
