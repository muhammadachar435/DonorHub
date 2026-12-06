import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import HospitalVerificationNotice from '../../components/HospitalVerificationNotice.jsx';
import {
  Boxes,
  ArrowLeft,
  Save,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import '../../styles/hospital.css';

export default function HospitalInventory() {
  const [profile, setProfile] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const profRes = await apiClient.get('/hospital/profile');
      const hospProfile = profRes.data?.data;
      setProfile(hospProfile);

      if (hospProfile?.verification_status === 'verified') {
        const invRes = await apiClient.get('/hospital/inventory');
        setInventory(invRes.data?.data || []);
      }
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load blood inventory.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUnitChange = (bloodGroup, newUnits) => {
    const parsed = Math.max(0, Math.min(10000, parseInt(newUnits || 0, 10) || 0));
    setInventory((prev) =>
      prev.map((item) =>
        item.blood_group === bloodGroup ? { ...item, units_available: parsed } : item
      )
    );
  };

  const handleAdjust = (bloodGroup, delta) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.blood_group === bloodGroup
          ? { ...item, units_available: Math.max(0, item.units_available + delta) }
          : item
      )
    );
  };

  const handleSaveAll = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const items = inventory.map(({ blood_group, units_available }) => ({
        blood_group,
        units_available: Number(units_available)
      }));
      const res = await apiClient.put('/hospital/inventory', { items });
      setInventory(res.data?.data || inventory);
      setFlash({
        type: 'success',
        message: 'Hospital blood bank inventory saved successfully.'
      });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update blood inventory.'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="hospital-container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <RefreshCw className="animate-spin" size={32} style={{ color: 'var(--color-primary)', margin: '0 auto' }} />
      </div>
    );
  }

  if (profile && profile.verification_status !== 'verified') {
    return <HospitalVerificationNotice profile={profile} />;
  }

  return (
    <div className="hospital-container">
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div style={{ marginBottom: '1rem' }}>
        <Link
          to="/hospital"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}
        >
          <ArrowLeft size={16} /> Back to Hospital Portal
        </Link>
      </div>

      <div className="hospital-header">
        <div>
          <h1 className="hospital-title">
            <Boxes size={28} style={{ color: 'var(--color-primary)' }} />
            Blood Bank Stock Inventory
          </h1>
          <p className="hospital-subtitle">
            Maintain accurate unit counts for {profile?.hospital_name}. Verified donations automatically increment matching groups.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          className="btn btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1.35rem' }}
        >
          <Save size={16} />
          {saving ? 'Saving Inventory...' : 'Save All Changes'}
        </button>
      </div>

      <form onSubmit={handleSaveAll}>
        <div className="inventory-grid">
          {inventory.map((item) => {
            const units = Number(item.units_available);
            const stockClass = units === 0 ? 'empty-stock' : units < 3 ? 'low-stock' : '';

            return (
              <div key={item.blood_group} className={`inventory-card ${stockClass}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      padding: '0.3rem 0.75rem',
                      borderRadius: '8px',
                      backgroundColor: '#fee2e2',
                      color: '#b91c1c'
                    }}
                  >
                    {item.blood_group}
                  </span>

                  {units === 0 ? (
                    <span className="status-chip cancelled">
                      <AlertCircle size={12} /> Empty
                    </span>
                  ) : units < 3 ? (
                    <span className="status-chip pending">Low Stock</span>
                  ) : (
                    <span className="status-chip fulfilled">Adequate</span>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`inv-${item.blood_group}`}
                    style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: '0.35rem' }}
                  >
                    Available Units
                  </label>
                  <div className="inventory-stepper">
                    <button
                      type="button"
                      onClick={() => handleAdjust(item.blood_group, -1)}
                      aria-label={`Decrease ${item.blood_group} units`}
                    >
                      -
                    </button>
                    <input
                      id={`inv-${item.blood_group}`}
                      type="number"
                      min="0"
                      max="10000"
                      className="form-control"
                      value={units}
                      onChange={(e) => handleUnitChange(item.blood_group, e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => handleAdjust(item.blood_group, 1)}
                      aria-label={`Increase ${item.blood_group} units`}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                  Updated:{' '}
                  {item.updated_at
                    ? new Date(item.updated_at).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    : 'Not yet recorded'}
                </div>
              </div>
            );
          })}
        </div>
      </form>
    </div>
  );
}
