import React from 'react';
import { Link } from 'react-router-dom';
import { SearchX, Home, ShieldAlert } from 'lucide-react';
import '../../styles/errors.css';

export function NotFound404() {
  return (
    <div className="container">
      <div className="error-container" role="alert">
        <span className="error-badge error-badge-404">404 Missing</span>
        <h1 className="error-code">404</h1>
        <h2 className="error-title">Page Not Found</h2>
        <p className="error-description">
          The page or emergency request route you are looking for does not exist or may have expired.
          Please check the URL or navigate back to the main portal.
        </p>
        <div className="error-actions">
          <Link to="/" className="btn btn-primary">
            <Home size={18} />
            Go to Homepage
          </Link>
          <Link to="/emergency" className="btn btn-outline">
            <ShieldAlert size={18} />
            Emergency Requests
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFound404;
