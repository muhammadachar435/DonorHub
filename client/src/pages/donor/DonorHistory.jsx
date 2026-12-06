import React, { useState, useEffect } from 'react';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import {
  Award,
  History,
  CheckCircle2,
  Lock,
  Building2,
  Calendar,
  Droplet,
  ShieldAlert,
  RefreshCw
} from 'lucide-react';
import '../../styles/donor.css';

export default function DonorHistory() {
  const [history, setHistory] = useState([]);
  const [badgeData, setBadgeData] = useState({ total_donations: 0, badges: [] });
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);

  const fetchHistoryAndBadges = async () => {
    try {
      setLoading(true);
      const [histRes, badgeRes] = await Promise.all([
        apiClient.get('/donor/history'),
        apiClient.get('/donor/badges')
      ]);
      setHistory(histRes.data?.data || []);
      setBadgeData(badgeRes.data?.data || { total_donations: 0, badges: [] });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load donation history and badges.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistoryAndBadges();
  }, []);

  if (loading) {
    return (
      <div className="donor-container">
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <RefreshCw className="animate-spin" size={36} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--color-text-muted)' }}>Loading your donation milestones and impact...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="donor-container">
      {flash && (
        <FlashMessage
          type={flash.type}
          message={flash.message}
          onClose={() => setFlash(null)}
        />
      )}

      <div className="donor-header">
        <div>
          <h1 className="donor-title">
            <Award size={28} style={{ color: '#f59e0b' }} />
            Donation History & Lifesaver Milestones
          </h1>
          <p className="donor-subtitle">
            Every donation verified by a certified healthcare professional earns nationwide recognition.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              fontSize: '1rem',
              fontWeight: 700,
              padding: '0.4rem 1rem',
              borderRadius: '20px',
              backgroundColor: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0'
            }}
          >
            Total Verified Donations: {badgeData.total_donations}
          </span>
        </div>
      </div>

      {/* 1. Milestone Badges Showcase */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', color: 'var(--color-navy)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Award size={22} style={{ color: '#f59e0b' }} />
          Honorary Badges & Milestones
        </h2>

        <div className="badges-grid">
          {badgeData.badges.map((badge) => {
            const progressPct = Math.min(
              100,
              Math.round((badgeData.total_donations / badge.threshold) * 100)
            );

            return (
              <div
                key={badge.id}
                className={`badge-card ${badge.unlocked ? 'unlocked' : 'locked'}`}
              >
                <div className="badge-icon">
                  {badge.unlocked ? (
                    <Award size={32} />
                  ) : (
                    <Lock size={28} />
                  )}
                </div>

                <span className={`badge-level ${badge.level.toLowerCase()}`}>
                  {badge.level} Tier
                </span>

                <h3 className="badge-name">{badge.name}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', margin: '0 0 1rem 0', flex: 1 }}>
                  {badge.description}
                </p>

                {/* Progress or Unlocked Date */}
                {badge.unlocked ? (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.8rem',
                      color: '#059669',
                      fontWeight: 600,
                      backgroundColor: '#ecfdf5',
                      padding: '4px 10px',
                      borderRadius: '12px'
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>
                      Earned {badge.unlocked_at ? new Date(badge.unlocked_at).toLocaleDateString() : 'Active'}
                    </span>
                  </div>
                ) : (
                  <div style={{ width: '100%' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.75rem',
                        color: 'var(--color-text-muted)',
                        marginBottom: '4px'
                      }}
                    >
                      <span>Progress</span>
                      <span>
                        {badgeData.total_donations} / {badge.threshold}
                      </span>
                    </div>
                    <div
                      style={{
                        height: '6px',
                        backgroundColor: '#e2e8f0',
                        borderRadius: '3px',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${progressPct}%`,
                          backgroundColor: '#f59e0b',
                          transition: 'width 0.4s ease'
                        }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Verified Donation History Log */}
      <section className="donor-card">
        <h2 style={{ fontSize: '1.25rem', color: 'var(--color-navy)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <History size={22} style={{ color: 'var(--color-primary)' }} />
          Verified Donation Records
        </h2>

        {history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
            <Droplet size={36} style={{ color: '#cbd5e1', margin: '0 auto 0.75rem auto' }} />
            <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
              No verified blood donations recorded yet. When a hospital confirms your emergency blood donation, it will automatically appear here.
            </p>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Hospital</th>
                  <th>City</th>
                  <th>Blood Group</th>
                  <th>Units</th>
                  <th>Verified By</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((record) => (
                  <tr key={record.donation_id}>
                    <td>
                      <strong>
                        {new Date(record.donated_on).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </strong>
                    </td>
                    <td>{record.hospital_name}</td>
                    <td>{record.city_name}, {record.province}</td>
                    <td>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          backgroundColor: '#fee2e2',
                          color: '#b91c1c',
                          fontWeight: 700
                        }}
                      >
                        {record.blood_group}
                      </span>
                    </td>
                    <td>
                      <strong>{record.units} Unit(s)</strong>
                    </td>
                    <td>{record.verified_by_name || 'Hospital Clinical Officer'}</td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          color: '#059669',
                          fontSize: '0.8rem',
                          fontWeight: 600
                        }}
                      >
                        <CheckCircle2 size={13} /> Verified
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
