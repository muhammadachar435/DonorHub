import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, LogIn, Home } from 'lucide-react';
import '../../styles/errors.css';

export function Unauthorized401() {
  return (
    <div className="container">
      <div className="error-container" role="alert">
        <span className="error-badge error-badge-401">401 Error</span>
        <h1 className="error-code">401</h1>
        <h2 className="error-title">Authentication Required</h2>
        <p className="error-description">
          You must be logged in to access this section of DonorNexa.
          Please authenticate with your Donor, Hospital, or Administrator credentials to continue.
        </p>
        <div className="error-actions">
          <Link to="/login" className="btn btn-primary">
            <LogIn size={18} />
            Log In to Portal
          </Link>
          <Link to="/" className="btn btn-outline">
            <Home size={18} />
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Unauthorized401;
