import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import { LayoutDashboard, Download, RefreshCw } from 'lucide-react';
import '../../styles/admin.css';

const API_ORIGIN =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/dashboard');
      setData(res.data?.data || null);
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load dashboard analytics.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <RefreshCw className="animate-spin" size={34} style={{ color: 'var(--color-primary)', margin: '0 auto 0.75rem' }} />
        <p style={{ color: 'var(--color-text-muted)' }}>Computing national telemetry & analytics...</p>
      </div>
    );
  }

  const counts = data?.counts || {};
  const fulfilment = data?.fulfilmentRate || { requestLevelPct: 0, unitLevelPct: 0, trend: [] };
  const gaugePct = Math.min(100, Math.max(0, Number(fulfilment.unitLevelPct || 0)));
  const radius = 56;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (gaugePct / 100) * circumference;

  return (
    <div>
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">
            <LayoutDashboard size={26} style={{ color: 'var(--color-primary)' }} />
            Command Analytics Dashboard
          </h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
            Real-time national demand, supply coverage, and weekly fulfillment metrics.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {[
            { type: 'requests', label: 'Requests CSV' },
            { type: 'donors', label: 'Donors CSV' },
            { type: 'hospitals', label: 'Hospitals CSV' }
          ].map((exp) => (
            <a
              key={exp.type}
              href={`${API_ORIGIN}/admin/export/${exp.type}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Download size={14} /> {exp.label}
            </a>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Eligible Donors</div>
          <div className="admin-kpi-value" style={{ color: '#059669' }}>
            {counts.eligibleDonors ?? 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            of {counts.activeDonors ?? 0} active donors
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Verified Hospitals</div>
          <div className="admin-kpi-value">{counts.verifiedHospitals ?? 0}</div>
          <div style={{ fontSize: '0.75rem', color: counts.pendingHospitals > 0 ? '#d97706' : 'var(--color-text-muted)', fontWeight: 600 }}>
            {counts.pendingHospitals ?? 0} pending review
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Open Requests</div>
          <div className="admin-kpi-value" style={{ color: 'var(--color-primary)' }}>
            {counts.openRequests ?? 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            {counts.totalRequests ?? 0} total historical
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Units Donated</div>
          <div className="admin-kpi-value" style={{ color: '#1d4ed8' }}>
            {counts.totalDonationsUnits ?? 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Verified clinical bags
          </div>
        </div>
      </div>

      {/* Recharts Grid */}
      <div className="admin-charts-grid">
        {/* 1. Bar Chart: Requests Per Week (Last 8 Weeks) */}
        <div className="admin-chart-card">
          <h2 className="admin-chart-title">Emergency Requests Per Week (Last 8 Weeks)</h2>
          <p className="admin-chart-subtitle">Total requisitions vs. critical cases and fulfilled outcomes</p>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={data?.requestsPerWeek || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week_label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total_requests" name="Total Requests" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="critical_count" name="Critical" fill="#dc2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fulfilled_count" name="Fulfilled" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Fulfilment Rate Gauge & Weekly Trend */}
        <div className="admin-chart-card">
          <h2 className="admin-chart-title">Fulfilment Rate & Weekly Trend</h2>
          <p className="admin-chart-subtitle">
            Unit fulfilment: <strong>{fulfilment.unitLevelPct}%</strong> | Request fulfilment:{' '}
            <strong>{fulfilment.requestLevelPct}%</strong>
          </p>

          <div className="fulfilment-gauge-wrap">
            <svg width="160" height="92" viewBox="0 0 160 92" aria-label={`Fulfilment gauge ${gaugePct}%`}>
              <path
                d="M 24 76 A 56 56 0 0 1 136 76"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M 24 76 A 56 56 0 0 1 136 76"
                fill="none"
                stroke={gaugePct >= 60 ? '#10b981' : gaugePct >= 30 ? '#f59e0b' : '#dc2626'}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
              <text x="80" y="70" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0f172a">
                {gaugePct}%
              </text>
            </svg>
          </div>

          <div style={{ width: '100%', height: 155 }}>
            <ResponsiveContainer>
              <LineChart data={fulfilment.trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week_label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="fulfilment_rate"
                  name="Fulfilment %"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Grouped Bar Chart: Blood-Group Demand vs Supply */}
        <div className="admin-chart-card full-width">
          <h2 className="admin-chart-title">Blood-Group Demand vs. Supply Coverage</h2>
          <p className="admin-chart-subtitle">
            Comparison of demanded blood units against fulfilled units, verified hospital stock, and eligible donors
          </p>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={data?.demandVsSupply || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="blood_group" tick={{ fontSize: 12, fontWeight: 700 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="units_demanded" name="Units Demanded" fill="#dc2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="units_fulfilled" name="Units Fulfilled" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="hospital_stock_units" name="Hospital Stock" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="eligible_donors_count" name="Eligible Donors" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
