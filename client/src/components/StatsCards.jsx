import React, { useState, useEffect, useMemo } from 'react';
import { Activity, Users, HeartHandshake, Building2, RefreshCw } from 'lucide-react';
import api from '../api/axios.js';
import { useLocale } from '../hooks/useLocale.js';

const StatCard = React.memo(function StatCard({ title, value, icon, color, bg }) {
  return (
    <article
      className="card"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        padding: '1.25rem'
      }}
    >
      <div
        style={{
          width: '48px',
          height: '48px',
          borderRadius: 'var(--radius-md)',
          backgroundColor: bg,
          color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        {icon}
      </div>
      <div>
        <p
          style={{
            fontSize: '0.8rem',
            color: 'var(--color-text-muted)',
            fontWeight: 600,
            marginBottom: '0.2rem'
          }}
        >
          {title}
        </p>
        <p style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--color-navy)' }}>{value}</p>
      </div>
    </article>
  );
});

export function StatsCards() {
  const { t } = useLocale();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const res = await api.get('/public/stats');
      if (res.data?.data) {
        setStats(res.data.data);
        setError(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to update platform statistics');
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(true);
    const interval = setInterval(() => {
      fetchStats(false);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const items = useMemo(
    () => [
      {
        title: t('stats.activeRequests', 'Active Emergency Requisitions'),
        value: stats?.activeRequests ?? 0,
        icon: <Activity size={24} aria-hidden="true" />,
        color: 'var(--color-primary-dark)',
        bg: 'var(--color-primary-light)'
      },
      {
        title: t('stats.registeredDonors', 'Registered Voluntary Donors'),
        value: stats?.registeredDonors ?? 0,
        icon: <Users size={24} aria-hidden="true" />,
        color: 'var(--color-secondary)',
        bg: 'var(--color-secondary-light)'
      },
      {
        title: t('stats.unitsFulfilled', 'Blood Units Fulfilled'),
        value: stats?.unitsFulfilled ?? 0,
        icon: <HeartHandshake size={24} aria-hidden="true" />,
        color: 'var(--color-success)',
        bg: 'var(--color-success-light)'
      },
      {
        title: t('stats.verifiedHospitals', 'Verified Partner Hospitals'),
        value: stats?.verifiedHospitals ?? 0,
        icon: <Building2 size={24} aria-hidden="true" />,
        color: 'var(--color-navy)',
        bg: '#e2e8f0'
      }
    ],
    [stats, t]
  );

  if (loading) {
    return (
      <section aria-label="Loading Platform Statistics" className="stats-grid-cards">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="card"
            style={{
              height: '104px',
              backgroundColor: '#e2e8f0',
              animation: 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite'
            }}
          />
        ))}
      </section>
    );
  }

  if (error && !stats) {
    return (
      <section
        className="card"
        role="alert"
        aria-live="polite"
        style={{
          margin: '2rem 0',
          textAlign: 'center',
          backgroundColor: 'var(--color-primary-light)',
          border: '1px solid rgba(153, 27, 27, 0.25)'
        }}
      >
        <p style={{ color: 'var(--color-primary-dark)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
          {error}
        </p>
        <button
          type="button"
          onClick={() => fetchStats(true)}
          className="btn btn-outline"
          style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
        >
          <RefreshCw size={14} aria-hidden="true" /> Retry Statistics
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="platform-stats-heading">
      <h2 id="platform-stats-heading" className="sr-only">
        Live Platform Statistics
      </h2>
      <div className="stats-grid-cards">
        {items.map((item) => (
          <StatCard
            key={item.title}
            title={item.title}
            value={item.value}
            icon={item.icon}
            color={item.color}
            bg={item.bg}
          />
        ))}
      </div>
    </section>
  );
}

export default StatsCards;
