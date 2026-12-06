import React from 'react';
import { Clock, XCircle, ShieldAlert, FileCheck } from 'lucide-react';
import '../styles/hospital.css';

export default function HospitalVerificationNotice({ profile }) {
  const isRejected = profile?.verification_status === 'rejected';

  return (
    <div className="hospital-container">
      <div className={`verification-notice-card ${isRejected ? 'rejected' : 'pending'}`} role="status">
        <div className="verification-icon-circle" aria-hidden="true">
          {isRejected ? <XCircle size={32} /> : <Clock size={32} />}
        </div>

        <span className={`status-chip ${isRejected ? 'rejected' : 'pending'}`} style={{ marginBottom: '0.75rem' }}>
          {isRejected ? 'Verification Rejected' : 'Verification Pending Audit'}
        </span>

        <h1 style={{ fontSize: '1.5rem', color: 'var(--color-navy)', margin: '0.5rem 0' }}>
          {isRejected
            ? 'Hospital Registration Requires Attention'
            : 'Your Healthcare Facility Is Awaiting Verification'}
        </h1>

        <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
          {isRejected
            ? 'Unfortunately, the platform health commission audit team could not approve your institution with the submitted credentials.'
            : 'Thank you for registering with DonorNexa. To protect donor safety and emergency network integrity, blood requisition broadcasts and inventory controls remain locked until an administrator verifies your facility license.'}
        </p>

        {isRejected && profile?.rejection_reason && (
          <div
            style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              color: '#991b1b',
              marginBottom: '1.5rem',
              textAlign: 'left',
              fontSize: '0.9rem'
            }}
          >
            <strong>Auditor Remarks:</strong> {profile.rejection_reason}
          </div>
        )}

        <div
          style={{
            backgroundColor: '#f8fafc',
            borderRadius: 'var(--radius-md)',
            padding: '1rem 1.25rem',
            textAlign: 'left',
            fontSize: '0.875rem',
            display: 'grid',
            gap: '0.5rem',
            border: '1px solid var(--color-border)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Institution Name</span>
            <strong>{profile?.hospital_name}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Healthcare Licence No.</span>
            <strong>{profile?.licence_no}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>City / Region</span>
            <strong>
              {profile?.city_name}, {profile?.province}
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Uploaded License</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#059669', fontWeight: 600 }}>
              <FileCheck size={14} /> Document Submitted
            </span>
          </div>
        </div>

        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '1.25rem', marginBottom: 0 }}>
          <ShieldAlert size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
          Need expedited emergency verification? Contact the provincial health desk at{' '}
          <strong>admin@donornexa.pk</strong>.
        </p>
      </div>
    </div>
  );
}
