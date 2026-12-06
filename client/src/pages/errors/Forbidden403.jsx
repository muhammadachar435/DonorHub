import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldX, Home } from 'lucide-react';
import '../../styles/errors.css';

export function Forbidden403() {
  return (
    <div className="container">
      <div className="error-container" role="alert">
        <span className="error-badge error-badge-403">403 Restricted</span>
        <h1 className="error-code">403</h1>
        <h2 className="error-title">Access Forbidden</h2>
        <p className="error-description">
          You do not have the required role or authorization level to view this resource.
          Donor records, hospital dispatch tools, and audit logs are role-segregated for patient safety.
        </p>
        <div className="error-actions">
          <Link to="/" className="btn btn-primary">
            <Home size={18} />
            Back to Safety
          </Link>
          <Link to="/emergency" className="btn btn-outline">
            View Public Emergency Board
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Forbidden403;
