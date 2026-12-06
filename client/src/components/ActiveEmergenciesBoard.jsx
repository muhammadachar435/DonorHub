import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldAlert,
  MapPin,
  Droplets,
  Filter,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import api from '../api/axios.js';
import { useLocale } from '../hooks/useLocale.js';
import { LiveCountdown } from './LiveCountdown.jsx';

const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const CITIES = [
  { id: '', name: 'All Cities' },
  { id: '1', name: 'Karachi' },
  { id: '2', name: 'Lahore' },
  { id: '3', name: 'Islamabad' },
  { id: '4', name: 'Rawalpindi' },
  { id: '5', name: 'Peshawar' },
  { id: '6', name: 'Quetta' },
  { id: '7', name: 'Faisalabad' },
  { id: '8', name: 'Multan' }
];

function renderUrgencyBadge(urgency) {
  switch (urgency) {
    case 'critical':
      return (
        <span className="badge badge-emergency" style={{ animation: 'pulse 1.5s infinite' }}>
          CRITICAL
        </span>
      );
    case 'urgent':
      return (
        <span
          className="badge"
          style={{
            backgroundColor: 'var(--color-warning-light)',
            color: 'var(--color-warning)',
            border: '1px solid rgba(180, 83, 9, 0.35)'
          }}
        >
          URGENT
        </span>
      );
    default:
      return (
        <span
          className="badge"
          style={{
            backgroundColor: 'var(--color-secondary-light)',
            color: 'var(--color-secondary)',
            border: '1px solid rgba(3, 105, 161, 0.35)'
          }}
        >
          NORMAL
        </span>
      );
  }
}

const EmergencyCard = React.memo(function EmergencyCard({ emergency }) {
  const unitsLeft = Math.max(0, emergency.units_needed - emergency.units_fulfilled);

  return (
    <article
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderLeft: `4px solid ${
          emergency.urgency === 'critical'
            ? 'var(--color-primary)'
            : emergency.urgency === 'urgent'
            ? 'var(--color-warning)'
            : 'var(--color-secondary)'
        }`,
        gap: '1rem',
        padding: '1.25rem'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary-dark)',
              fontSize: '1.25rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-sans)'
            }}
          >
            {emergency.blood_group}
          </div>
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                color: 'var(--color-text-muted)',
                fontWeight: 600
              }}
            >
              Blood Needed
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-navy)' }}>
              {unitsLeft} {unitsLeft === 1 ? 'Unit' : 'Units'} Required
            </div>
          </div>
        </div>

        {renderUrgencyBadge(emergency.urgency)}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          color: 'var(--color-text-muted)',
          fontSize: '0.9rem'
        }}
      >
        <MapPin size={16} aria-hidden="true" style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
        <span>
          <strong>{emergency.city_name}</strong>, {emergency.province}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '0.75rem',
          borderTop: '1px solid var(--color-border)',
          fontSize: '0.8rem'
        }}
      >
        <span style={{ color: 'var(--color-text-muted)' }}>Required by:</span>
        <LiveCountdown requiredBy={emergency.required_by} />
      </div>
    </article>
  );
});

export function ActiveEmergenciesBoard({ initialLimit = 6, showFilters = true }) {
  const { t } = useLocale();
  const [emergencies, setEmergencies] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: initialLimit,
    total: 0,
    totalPages: 1
  });
  const [bloodGroup, setBloodGroup] = useState('');
  const [cityId, setCityId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEmergencies = useCallback(
    async (pageToFetch = 1) => {
      setLoading(true);
      setError(null);
      try {
        const params = {
          page: pageToFetch,
          limit: pagination.limit
        };
        if (bloodGroup) params.blood_group = bloodGroup;
        if (cityId) params.city_id = cityId;

        const res = await api.get('/public/emergencies', { params });
        if (res.data?.data) {
          setEmergencies(res.data.data.emergencies || []);
          setPagination(res.data.data.pagination);
        }
      } catch (err) {
        setError(err.message || 'Failed to load active emergencies');
      } finally {
        setLoading(false);
      }
    },
    [bloodGroup, cityId, pagination.limit]
  );

  useEffect(() => {
    fetchEmergencies(1);
  }, [fetchEmergencies]);

  const renderedCards = useMemo(
    () => emergencies.map((em) => <EmergencyCard key={em.id} emergency={em} />),
    [emergencies]
  );

  return (
    <section aria-labelledby="emergencies-heading" style={{ margin: '2.5rem 0' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}
      >
        <div>
          <h2
            id="emergencies-heading"
            style={{
              fontSize: '1.65rem',
              fontWeight: 800,
              color: 'var(--color-navy)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <ShieldAlert size={26} aria-hidden="true" style={{ color: 'var(--color-primary)' }} />
            {t('emergencies.heading', 'Active Emergency Broadcasts')}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            {t(
              'emergencies.subheading',
              'Live emergency blood requests from verified medical institutions across Pakistan.'
            )}
          </p>
        </div>

        {showFilters && (
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.85rem',
                color: 'var(--color-text-muted)'
              }}
            >
              <Filter size={15} aria-hidden="true" />
              <span>Filter:</span>
            </div>

            <label htmlFor="filter-blood-group" className="sr-only">
              Filter by Blood Group
            </label>
            <select
              id="filter-blood-group"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              style={{
                padding: '0.45rem 0.65rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border-dark)',
                fontSize: '0.85rem',
                backgroundColor: '#ffffff',
                color: 'var(--color-text)'
              }}
            >
              <option value="">All Blood Groups</option>
              {BLOOD_GROUPS.filter(Boolean).map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>

            <label htmlFor="filter-city" className="sr-only">
              Filter by City
            </label>
            <select
              id="filter-city"
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              style={{
                padding: '0.45rem 0.65rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border-dark)',
                fontSize: '0.85rem',
                backgroundColor: '#ffffff',
                color: 'var(--color-text)'
              }}
            >
              {CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading && (
        <div className="responsive-grid-cards" aria-busy="true" aria-label="Loading emergencies">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="card"
              style={{
                height: '160px',
                backgroundColor: '#e2e8f0',
                animation: 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite'
              }}
            />
          ))}
        </div>
      )}

      {error && !loading && (
        <div
          className="card"
          role="alert"
          aria-live="assertive"
          style={{
            textAlign: 'center',
            padding: '2.5rem',
            backgroundColor: 'var(--color-primary-light)'
          }}
        >
          <p style={{ color: 'var(--color-primary-dark)', fontWeight: 600, marginBottom: '0.75rem' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={() => fetchEmergencies(pagination.page)}
            className="btn btn-outline"
            style={{ fontSize: '0.85rem' }}
          >
            <RefreshCw size={15} aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {!loading && !error && emergencies.length === 0 && (
        <div
          className="card"
          style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--color-text-muted)' }}
        >
          <Droplets
            size={40}
            aria-hidden="true"
            style={{ color: 'var(--color-text-muted)', margin: '0 auto 0.75rem' }}
          />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--color-navy)' }}>
            No Active Emergencies
          </h3>
          <p style={{ fontSize: '0.9rem', marginTop: '0.25rem' }}>
            There are currently no open emergency blood requests matching the selected filters.
          </p>
        </div>
      )}

      {!loading && !error && emergencies.length > 0 && (
        <div className="responsive-grid-cards">{renderedCards}</div>
      )}

      {!loading && !error && pagination.totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '1rem',
            marginTop: '2rem',
            flexWrap: 'wrap'
          }}
        >
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => fetchEmergencies(pagination.page - 1)}
            className="btn btn-outline"
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
            aria-label="Previous Page"
          >
            <ChevronLeft size={16} aria-hidden="true" /> Previous
          </button>

          <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
            Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> (
            {pagination.total} total)
          </span>

          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => fetchEmergencies(pagination.page + 1)}
            className="btn btn-outline"
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
            aria-label="Next Page"
          >
            Next <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}

export default ActiveEmergenciesBoard;
