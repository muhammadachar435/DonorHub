import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { Activity, ShieldAlert } from 'lucide-react';

export function ProtectedRoute({ roles = [], requireVerified = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container flex-center" style={{ minHeight: '50vh', gap: '0.75rem' }}>
        <Activity size={24} style={{ color: 'var(--color-primary)' }} className="animate-spin" />
        <span style={{ color: 'var(--color-text-muted)' }}>Verifying credentials...</span>
      </div>
    );
  }

  // Not logged in -> Redirect to login with return path
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Role restriction check
  if (roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  // Hospital verification gate check
  if (requireVerified && user.role === 'hospital') {
    const isVerified =
      user.verification_status === 'verified' ||
      user.hospital?.verification_status === 'verified';

    if (!isVerified) {
      return (
        <div className="container" style={{ padding: '2rem 1rem' }}>
          <div className="card" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
            <ShieldAlert size={48} style={{ color: 'var(--color-warning)', margin: '0 auto 1rem' }} />
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Hospital License Verification Pending</h2>
            <p style={{ color: 'var(--color-text-muted)', lineHeight: '1.6', marginBottom: '1.5rem' }}>
              Your healthcare facility registration is currently under review by the health commission audit team.
              To preserve emergency network integrity, direct requisition broadcasts remain locked until verification is approved.
            </p>
            <span className="badge" style={{ backgroundColor: 'var(--color-warning-light)', color: 'var(--color-warning)' }}>
              Status: Verification Pending
            </span>
          </div>
        </div>
      );
    }
  }

  return <Outlet />;
}

export default ProtectedRoute;
