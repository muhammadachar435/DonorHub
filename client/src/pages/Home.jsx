import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Scale,
  Lock,
  Zap,
  CheckCircle2,
  AlertCircle,
  Building2,
  UserCheck,
  ShieldCheck
} from 'lucide-react';
import api from '../api/axios.js';
import { useLocale } from '../hooks/useLocale.js';
import { StatsCards } from '../components/StatsCards.jsx';
import { ActiveEmergenciesBoard } from '../components/ActiveEmergenciesBoard.jsx';

export function Home() {
  const { t } = useLocale();
  const [healthStatus, setHealthStatus] = useState({
    loading: true,
    connected: false,
    latencyMs: null,
    error: null
  });

  useEffect(() => {
    let isMounted = true;
    api
      .get('/health')
      .then((res) => {
        if (isMounted) {
          setHealthStatus({
            loading: false,
            connected: res.data?.data?.database?.status === 'CONNECTED',
            latencyMs: res.data?.data?.database?.latencyMs,
            error: null
          });
        }
      })
      .catch((err) => {
        if (isMounted) {
          setHealthStatus({
            loading: false,
            connected: false,
            latencyMs: null,
            error: err.message || 'Failed to reach API health service'
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="container">
      {/* 1. Hero Section */}
      <section style={{ padding: '2.5rem 0 1.25rem', textAlign: 'center' }} aria-labelledby="hero-heading">
        <div style={{ display: 'inline-flex', marginBottom: '1.25rem' }} aria-live="polite">
          {healthStatus.loading ? (
            <span className="badge" style={{ backgroundColor: '#e2e8f0', color: 'var(--color-navy)' }}>
              <Activity size={14} aria-hidden="true" style={{ marginRight: '6px' }} /> Checking
              Node &amp; PostgreSQL Link...
            </span>
          ) : healthStatus.connected ? (
            // <span className="badge badge-success">
            //   {/* <CheckCircle2 size={14} aria-hidden="true" style={{ marginRight: '6px' }} /> */}
            //   {/* Live System Status: Connected to Database ({healthStatus.latencyMs}ms) */}
            // </span>
            <span></span>
          ) : (
            // <span className="badge badge-emergency">
            //   <AlertCircle size={14} aria-hidden="true" style={{ marginRight: '6px' }} />
            //   System Warning: Backend Offline ({healthStatus.error})
            // </span>
            <span></span>
          )}
        </div>

        <h1
          id="hero-heading"
          style={{
            fontSize: 'clamp(1.85rem, 5vw, 3.25rem)',
            fontWeight: 800,
            lineHeight: 1.15,
            color: 'var(--color-navy)',
            marginBottom: '1rem',
            letterSpacing: '-0.02em'
          }}
        >
          {t('hero.titleLead', 'Every Second Counts in')}{' '}
          <span style={{ color: 'var(--color-primary)' }}>
            {t('hero.titleHighlight', 'Saving Lives')}
          </span>
        </h1>

        <p
          style={{
            fontSize: 'clamp(1rem, 2.5vw, 1.15rem)',
            color: 'var(--color-text-muted)',
            maxWidth: '720px',
            margin: '0 auto 2rem',
            lineHeight: 1.6
          }}
        >
          {t(
            'hero.subtitle',
            'DonorNexa connects verified Pakistani healthcare facilities with eligible blood donors in real time during critical emergencies while upholding patient confidentiality and donor fairness.'
          )}
        </p>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link
            to="/emergency"
            className="btn btn-primary"
            style={{ padding: '0.85rem 1.75rem', fontSize: '1rem' }}
          >
            <Zap size={20} aria-hidden="true" />
            {t('hero.ctaEmergency', 'Live Emergency Board')}
          </Link>
          <Link
            to="/register-donor"
            className="btn btn-secondary"
            style={{ padding: '0.85rem 1.75rem', fontSize: '1rem' }}
          >
            <UserCheck size={20} aria-hidden="true" />
            {t('hero.ctaDonor', 'Register as Blood Donor')}
          </Link>
          <Link
            to="/register-hospital"
            className="btn btn-outline"
            style={{ padding: '0.85rem 1.75rem', fontSize: '1rem' }}
          >
            <Building2 size={20} aria-hidden="true" />
            {t('hero.ctaHospital', 'Hospital Registration')}
          </Link>
        </div>
      </section>

      {/* 2. Platform Statistics Cards (Auto-refreshes every 30 seconds via AJAX) */}
      <StatsCards />

      {/* 3. Live Active Emergencies Broadcast Board */}
      <ActiveEmergenciesBoard initialLimit={6} showFilters={true} />

      {/* 4. Core Architectural Pillars */}
      <section style={{ padding: '2.5rem 0' }} aria-labelledby="pillars-heading">
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 id="pillars-heading" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-navy)' }}>
            Engineered For Emergency Realities in Pakistan
          </h2>
          <p style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
            Balancing speed, security, and ethics under high-pressure healthcare scenarios.
          </p>
        </div>

        <div className="responsive-grid-cards">
          <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '8px',
                backgroundColor: 'var(--color-primary-light)',
                color: 'var(--color-primary-dark)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Zap size={24} aria-hidden="true" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Emergency Speed vs Verification</h3>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.925rem', lineHeight: 1.5 }}>
              Hospitals undergo license verification, enabling instant broadcast of emergency blood
              requisitions without delayed manual overhead during critical surgical operations.
            </p>
          </article>

          <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '8px',
                backgroundColor: 'var(--color-secondary-light)',
                color: 'var(--color-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Lock size={24} aria-hidden="true" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Donor Privacy vs Hospital Need</h3>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.925rem', lineHeight: 1.5 }}>
              Strict role-based isolation. Donors’ personal contacts are shielded and masked. Only
              verified hospitals with active emergency requests can trigger contact protocols.
            </p>
          </article>

          <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '8px',
                backgroundColor: 'var(--color-success-light)',
                color: 'var(--color-success)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Scale size={24} aria-hidden="true" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Urgency vs Donor Fairness</h3>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.925rem', lineHeight: 1.5 }}>
              Smart rotation algorithms prevent donor burnout. Donors who recently contributed or
              accepted alerts are placed on cooldown, ensuring fair distribution across Pakistan’s
              volunteer donor pool.
            </p>
          </article>
        </div>
      </section>

      {/* 5. Fast Performance & Accessibility Commitment */}
      <section
        className="card"
        aria-labelledby="accessibility-heading"
        style={{
          marginTop: '1.5rem',
          backgroundColor: '#f1f5f9',
          border: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '0.75rem'
        }}
      >
        <ShieldCheck size={32} aria-hidden="true" style={{ color: 'var(--color-navy)' }} />
        <h2 id="accessibility-heading" style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--color-navy)' }}>
          Mobile-First &amp; 2G/3G Optimized
        </h2>
        <p style={{ color: 'var(--color-text-muted)', maxWidth: '640px', fontSize: '0.925rem' }}>
          Lightweight semantic markup and modular CSS ensure instant rendering (&lt; 2 seconds)
          even on budget smartphones and fluctuating 3G cellular connections in rural and urban areas
          of Pakistan.
        </p>
      </section>
    </div>
  );
}

export default Home;
