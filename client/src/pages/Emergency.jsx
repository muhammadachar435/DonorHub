import React from 'react';
import { ActiveEmergenciesBoard } from '../components/ActiveEmergenciesBoard.jsx';

export function Emergency() {
  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <h1
        style={{
          fontSize: 'clamp(1.65rem, 4vw, 2.25rem)',
          fontWeight: 800,
          color: 'var(--color-navy)',
          marginBottom: '0.25rem'
        }}
      >
        Pakistan Live Emergency Blood Board
      </h1>
      <ActiveEmergenciesBoard initialLimit={12} showFilters={true} />
    </div>
  );
}

export default Emergency;
