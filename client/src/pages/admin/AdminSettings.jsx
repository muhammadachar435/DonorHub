import React, { useState, useEffect, useMemo } from 'react';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import { AdminTableSkeleton } from '../../components/AdminUiPrimitives.jsx';
import {
  Sliders,
  Save,
  RotateCcw,
  ShieldAlert,
  Users,
  Clock,
  Scale,
  RefreshCw
} from 'lucide-react';
import '../../styles/admin.css';

const SETTING_SECTIONS = [
  {
    id: 'clinical',
    title: 'Clinical Safety & Expiry Policies',
    description: 'Configure mandatory donor recovery intervals and automatic request expiration windows.',
    icon: ShieldAlert,
    fields: [
      {
        key: 'cool_down_days',
        label: 'Clinical Cooldown Period',
        unit: 'days',
        min: 30,
        max: 365,
        step: 1,
        hint: 'Minimum recovery window before a donor becomes eligible again.'
      },
      {
        key: 'critical_expiry_hours',
        label: 'Critical Request Default Expiry',
        unit: 'hrs',
        min: 1,
        max: 24,
        step: 1,
        hint: 'Default horizon applied when creating Critical emergency requisitions.'
      },
      {
        key: 'urgent_expiry_hours',
        label: 'Urgent Request Default Expiry',
        unit: 'hrs',
        min: 1,
        max: 72,
        step: 1,
        hint: 'Default horizon applied when creating Urgent blood requisitions.'
      }
    ]
  },
  {
    id: 'dispatch',
    title: 'Dispatch Batch Sizes & Escalation Windows',
    description: 'Control how many ranked donors are alerted per wave and when ExpiryJob escalates.',
    icon: Clock,
    fields: [
      {
        key: 'top_n',
        label: 'Standard Dispatch Batch Size (Top-N)',
        unit: 'donors',
        min: 1,
        max: 50,
        step: 1,
        hint: 'Local eligible donors notified immediately on Normal/Urgent requests.'
      },
      {
        key: 'critical_top_n',
        label: 'Critical Widened Batch Size',
        unit: 'donors',
        min: 1,
        max: 100,
        step: 1,
        hint: 'Expanded multi-city donor batch size used for Critical requests.'
      },
      {
        key: 'critical_match_response_window_minutes',
        label: 'Critical Donor Response Window',
        unit: 'mins',
        min: 5,
        max: 240,
        step: 1,
        hint: 'Minutes before unacknowledged Critical alerts time out to no_response.'
      },
      {
        key: 'match_response_window_minutes',
        label: 'Standard Donor Response Window',
        unit: 'mins',
        min: 15,
        max: 720,
        step: 1,
        hint: 'Minutes before unacknowledged Urgent/Normal alerts trigger next-batch escalation.'
      },
      {
        key: 'max_broadcast_radius_km',
        label: 'Broadcast Radius Guideline',
        unit: 'km',
        min: 5,
        max: 500,
        step: 1,
        hint: 'Configured regional dispatch coverage threshold.'
      }
    ]
  },
  {
    id: 'weights',
    title: 'Matching Algorithm Scoring Weights',
    description: 'Tune positive suitability ranking weights evaluated by MatchingService.',
    icon: Scale,
    fields: [
      {
        key: 'match_weight_exact_group',
        label: 'Exact Blood Group Bonus',
        unit: 'pts',
        min: 0,
        max: 100,
        step: 1,
        hint: 'Reward when donor ABO/Rh group matches recipient identically.'
      },
      {
        key: 'match_weight_same_city',
        label: 'Same City Proximity Bonus',
        unit: 'pts',
        min: 0,
        max: 100,
        step: 1,
        hint: 'Reward for donors residing in the requesting hospital city.'
      },
      {
        key: 'match_weight_nearby_city',
        label: 'Same-Province Nearby Bonus (Critical)',
        unit: 'pts',
        min: 0,
        max: 100,
        step: 1,
        hint: 'Bonus applied to out-of-city same-province donors in Critical widened pools.'
      },
      {
        key: 'match_weight_recency',
        label: 'Donor Rest / Recency Weight',
        unit: 'pts',
        min: 0,
        max: 100,
        step: 1,
        hint: 'Max points awarded linearly up to 180 days since last verified donation.'
      },
      {
        key: 'match_weight_response_rate',
        label: 'Historical Response Rate Weight',
        unit: 'pts',
        min: 0,
        max: 100,
        step: 1,
        hint: 'Max points scaled by donor acceptance responsiveness (0–100%).'
      }
    ]
  },
  {
    id: 'fairness',
    title: 'Donor Fatigue & Fairness Penalties',
    description: 'Prevent alert fatigue by penalizing recently contacted or recently declining donors.',
    icon: Users,
    fields: [
      {
        key: 'match_penalty_recent_notification_24h',
        label: '24-Hour Notification Fatigue Penalty',
        unit: '-pts',
        min: 0,
        max: 100,
        step: 1,
        hint: 'Points subtracted if the donor was already notified in the last 24 hours.'
      },
      {
        key: 'match_penalty_recent_decline',
        label: 'Recent Decline Penalty (7 Days)',
        unit: '-pts',
        min: 0,
        max: 100,
        step: 1,
        hint: 'Points subtracted if the donor declined a match within the past 7 days.'
      }
    ]
  }
];

const ALL_FIELDS = SETTING_SECTIONS.flatMap((s) => s.fields);

export default function AdminSettings() {
  const [values, setValues] = useState({});
  const [initialValues, setInitialValues] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(null);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/settings');
      const data = res.data?.data || {};
      setValues(data);
      setInitialValues(data);
      setErrors({});
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load platform settings.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const isDirty = useMemo(
    () =>
      ALL_FIELDS.some(
        (f) => String(values[f.key] ?? '') !== String(initialValues[f.key] ?? '')
      ),
    [values, initialValues]
  );

  const maxLocalScore = useMemo(() => {
    const keys = [
      'match_weight_exact_group',
      'match_weight_same_city',
      'match_weight_recency',
      'match_weight_response_rate'
    ];
    return keys.reduce((sum, k) => sum + (Number(values[k]) || 0), 0);
  }, [values]);

  const handleChange = (field, rawVal) => {
    setValues((prev) => ({ ...prev, [field.key]: rawVal }));
    const num = Number(rawVal);
    const nextErrors = { ...errors };
    if (rawVal === '' || isNaN(num) || num < field.min || num > field.max) {
      nextErrors[field.key] = `Must be between ${field.min} and ${field.max}.`;
    } else {
      delete nextErrors[field.key];
    }
    setErrors(nextErrors);
  };

  const handleDiscard = () => {
    setValues(initialValues);
    setErrors({});
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validationErrors = {};
    const payload = {};

    for (const f of ALL_FIELDS) {
      const raw = values[f.key];
      const num = Number(raw);
      if (raw === undefined || raw === '' || isNaN(num) || num < f.min || num > f.max) {
        validationErrors[f.key] = `Must be between ${f.min} and ${f.max}.`;
      } else {
        payload[f.key] = num;
      }
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFlash({ type: 'error', message: 'Please correct invalid settings bounds before saving.' });
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient.put('/admin/settings', payload);
      const updated = res.data?.data || values;
      setValues(updated);
      setInitialValues(updated);
      setFlash({
        type: 'success',
        message: 'Platform clinical, matching, and expiry settings saved and audit-logged.'
      });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save system settings.'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">
            <Sliders size={25} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
            Platform Settings & Rule Weights
          </h1>
          <p className="admin-page-subtitle">
            Configure clinical cooldown thresholds, matching engine scoring weights, and escalation timeouts without restarting the backend.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={loadSettings}
            disabled={loading || saving}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Reload
          </button>
        </div>
      </div>

      {loading ? (
        <div className="admin-table-card">
          <AdminTableSkeleton rows={6} />
        </div>
      ) : (
        <form onSubmit={handleSave} className="admin-settings-sections" noValidate>
          {SETTING_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <section key={section.id} className="admin-surface-card">
                <div className="admin-settings-section-head">
                  <div>
                    <h2 className="admin-settings-section-title">
                      <Icon size={18} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
                      {section.title}
                    </h2>
                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                      {section.description}
                    </p>
                  </div>

                  {section.id === 'weights' && (
                    <span className="admin-badge info">
                      Max Local Match Score: {maxLocalScore} pts
                    </span>
                  )}
                </div>

                <div className="admin-settings-grid">
                  {section.fields.map((field) => (
                    <div className="form-group" key={field.key} style={{ marginBottom: 0 }}>
                      <label className="form-label" htmlFor={`setting-${field.key}`}>
                        {field.label}
                      </label>
                      <div className="admin-input-wrap">
                        <input
                          id={`setting-${field.key}`}
                          type="number"
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          className={`form-control admin-input-with-unit ${errors[field.key] ? 'is-invalid' : ''}`}
                          aria-invalid={Boolean(errors[field.key])}
                          value={values[field.key] ?? ''}
                          onChange={(e) => handleChange(field, e.target.value)}
                          required
                        />
                        <span className="admin-input-unit">{field.unit}</span>
                      </div>
                      <span className="form-helper-text">
                        {field.hint} (Range: {field.min}–{field.max})
                      </span>
                      {errors[field.key] && (
                        <span className="invalid-feedback" role="alert">
                          {errors[field.key]}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}

          <div className="admin-sticky-savebar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.85rem' }}>
              {Object.keys(errors).length > 0 ? (
                <span className="admin-badge danger">Fix validation errors to save</span>
              ) : isDirty ? (
                <span className="admin-badge warning">Unsaved changes pending</span>
              ) : (
                <span className="admin-badge success">All settings synced with database</span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              {isDirty && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleDiscard}
                  disabled={saving}
                >
                  <RotateCcw size={15} aria-hidden="true" /> Discard Changes
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving || Object.keys(errors).length > 0}
              >
                <Save size={16} aria-hidden="true" />
                {saving ? 'Saving Parameters...' : 'Save Platform Settings'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
