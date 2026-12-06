import React from 'react';
import { Building2 } from 'lucide-react';

export function HospitalPortal() {
  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div className="card" style={{ maxWidth: '700px', margin: '0 auto', textAlign: 'center', padding: '3rem 1.5rem' }}>
        <Building2 size={48} style={{ color: 'var(--color-navy)', margin: '0 auto 1rem' }} />
        <h1 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Hospital Emergency Portal</h1>
        <p style={{ color: 'var(--color-text-muted)', lineHeight: '1.6' }}>
          Verified healthcare facilities can broadcast urgent blood requisitions, view responses from eligible matched donors, and track units.
        </p>
      </div>
    </div>
  );
}

export default HospitalPortal;
