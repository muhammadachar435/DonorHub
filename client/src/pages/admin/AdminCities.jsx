import React, { useState, useEffect, useMemo } from 'react';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import AccessibleModal from '../../components/AccessibleModal.jsx';
import {
  AdminSearchInput,
  AdminTableSkeleton,
  AdminEmptyState
} from '../../components/AdminUiPrimitives.jsx';
import { MapPin, Plus, Trash2, Edit2, RefreshCw, Save, X, RotateCcw } from 'lucide-react';
import '../../styles/admin.css';

export default function AdminCities() {
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);

  // Search & Province Filter
  const [searchInput, setSearchInput] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');

  // Add / Edit Form State
  const [cityName, setCityName] = useState('');
  const [province, setProvince] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [editingCity, setEditingCity] = useState(null);
  const [saving, setSaving] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCities = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/cities');
      setCities(res.data?.data || []);
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load cities.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCities();
  }, []);

  const provinces = useMemo(
    () => Array.from(new Set(cities.map((c) => c.province).filter(Boolean))).sort(),
    [cities]
  );

  const filteredCities = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return cities.filter((c) => {
      const matchesQuery =
        !q ||
        c.city_name.toLowerCase().includes(q) ||
        c.province.toLowerCase().includes(q);
      const matchesProvince = !provinceFilter || c.province === provinceFilter;
      return matchesQuery && matchesProvince;
    });
  }, [cities, searchInput, provinceFilter]);

  const validateCityForm = (nameVal, provVal) => {
    const errs = {};
    if (nameVal.trim().length < 2) {
      errs.cityName = 'City name must be at least 2 characters.';
    }
    if (provVal.trim().length < 2) {
      errs.province = 'Province / territory must be at least 2 characters.';
    }
    return errs;
  };

  const resetForm = () => {
    setEditingCity(null);
    setCityName('');
    setProvince('');
    setFieldErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateCityForm(cityName, province);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFlash({ type: 'error', message: 'Please fix the highlighted fields before saving.' });
      return;
    }

    setSaving(true);
    try {
      if (editingCity) {
        await apiClient.put(`/admin/cities/${editingCity.id}`, {
          city_name: cityName.trim(),
          province: province.trim()
        });
        setFlash({ type: 'success', message: `${cityName.trim()} updated successfully.` });
      } else {
        await apiClient.post('/admin/cities', {
          city_name: cityName.trim(),
          province: province.trim()
        });
        setFlash({ type: 'success', message: `${cityName.trim()} added to regional directory.` });
      }
      resetForm();
      fetchCities();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save city.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/admin/cities/${deleteTarget.id}`);
      setFlash({ type: 'success', message: `${deleteTarget.city_name} deleted from directory.` });
      if (editingCity?.id === deleteTarget.id) {
        resetForm();
      }
      setDeleteTarget(null);
      fetchCities();
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Cannot delete city with linked donors or hospitals.'
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(searchInput || provinceFilter);

  return (
    <div>
      {flash && (
        <FlashMessage type={flash.type} message={flash.message} onClose={() => setFlash(null)} />
      )}

      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">
            <MapPin size={25} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
            Pakistani Cities Directory
          </h1>
          <p className="admin-page-subtitle">
            Manage municipal operating regions for hospital blood dispatch, regional proximity scoring, and donor registration.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchCities}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {/* Add / Edit City Form Card */}
      <form onSubmit={handleSubmit} className="admin-surface-card" noValidate>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-navy)' }}>
            {editingCity ? `Editing City: ${editingCity.city_name}` : 'Add New Operating City'}
          </h2>
          {editingCity && (
            <span className="admin-badge warning">Editing Mode</span>
          )}
        </div>

        <div className="admin-filter-grid cols-4" style={{ alignItems: 'start' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="cityNameInput">City Name</label>
            <div className="admin-input-wrap">
              <MapPin size={15} className="admin-input-icon-left" aria-hidden="true" />
              <input
                id="cityNameInput"
                type="text"
                className={`form-control admin-input-with-icon ${fieldErrors.cityName ? 'is-invalid' : ''}`}
                aria-invalid={Boolean(fieldErrors.cityName)}
                value={cityName}
                onChange={(e) => {
                  setCityName(e.target.value);
                  if (fieldErrors.cityName && e.target.value.trim().length >= 2) {
                    setFieldErrors((prev) => ({ ...prev, cityName: undefined }));
                  }
                }}
                placeholder="e.g., Hyderabad"
                required
              />
            </div>
            {fieldErrors.cityName && (
              <span className="invalid-feedback" role="alert">{fieldErrors.cityName}</span>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="provinceInput">Province / Territory</label>
            <input
              id="provinceInput"
              type="text"
              className={`form-control ${fieldErrors.province ? 'is-invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.province)}
              value={province}
              onChange={(e) => {
                setProvince(e.target.value);
                if (fieldErrors.province && e.target.value.trim().length >= 2) {
                  setFieldErrors((prev) => ({ ...prev, province: undefined }));
                }
              }}
              placeholder="e.g., Sindh"
              required
            />
            {fieldErrors.province && (
              <span className="invalid-feedback" role="alert">{fieldErrors.province}</span>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: 0, gridColumn: 'span 2' }}>
            <span className="form-label" aria-hidden="true" style={{ visibility: 'hidden' }}>Action</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {editingCity ? <Save size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                {saving ? 'Saving...' : editingCity ? 'Update City' : 'Add City'}
              </button>
              {editingCity && (
                <button type="button" className="btn btn-outline" onClick={resetForm} disabled={saving}>
                  <X size={15} aria-hidden="true" /> Cancel Edit
                </button>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Search & Province Filter Bar */}
      <div className="admin-toolbar-card">
        <div className="admin-filter-grid cols-4" style={{ alignItems: 'end' }}>
          <div className="form-group" style={{ marginBottom: 0, gridColumn: 'span 2' }}>
            <label htmlFor="city-search-input" className="form-label">Search Cities</label>
            <AdminSearchInput
              id="city-search-input"
              value={searchInput}
              onChange={setSearchInput}
              onClear={() => setSearchInput('')}
              placeholder="Search city or province name..."
              ariaLabel="Search cities"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="city-province-filter" className="form-label">Province / Territory</label>
            <select
              id="city-province-filter"
              className="form-control"
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              aria-label="Filter cities by province"
            >
              <option value="">All Provinces</option>
              {provinces.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', minHeight: '42px' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
              {filteredCities.length} of {cities.length} cities
            </span>
            {hasFilters && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setSearchInput('');
                  setProvinceFilter('');
                }}
              >
                <RotateCcw size={13} aria-hidden="true" /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cities Table */}
      <div className="admin-table-card">
        {loading ? (
          <AdminTableSkeleton rows={5} />
        ) : filteredCities.length === 0 ? (
          <AdminEmptyState
            title="No cities matched"
            description="No municipal regions match your search or province filter."
            actionLabel={hasFilters ? 'Clear Filters' : undefined}
            onAction={
              hasFilters
                ? () => {
                    setSearchInput('');
                    setProvinceFilter('');
                  }
                : undefined
            }
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>City</th>
                  <th>Province / Territory</th>
                  <th>Donors</th>
                  <th>Hospitals</th>
                  <th>Directory Status</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCities.map((c) => {
                  const inUse = Number(c.donors_count) > 0 || Number(c.hospitals_count) > 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.city_name}</strong>
                      </td>
                      <td>{c.province}</td>
                      <td>
                        <span className="admin-code-pill">{c.donors_count}</span>
                      </td>
                      <td>
                        <span className="admin-code-pill">{c.hospitals_count}</span>
                      </td>
                      <td>
                        <span className={`admin-badge ${inUse ? 'active' : 'neutral'}`}>
                          <span className="admin-badge-dot" aria-hidden="true" />
                          {inUse ? 'In Active Use' : 'Standby Region'}
                        </span>
                      </td>
                      <td className="align-right">
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            aria-label={`Edit ${c.city_name}`}
                            onClick={() => {
                              setEditingCity(c);
                              setCityName(c.city_name);
                              setProvince(c.province);
                              setFieldErrors({});
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                          >
                            <Edit2 size={13} aria-hidden="true" /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            aria-label={`Delete ${c.city_name}`}
                            onClick={() => setDeleteTarget(c)}
                          >
                            <Trash2 size={13} aria-hidden="true" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete City Modal */}
      <AccessibleModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        titleId="delete-city-title"
        maxWidth="460px"
      >
        {deleteTarget && (
          <>
            <h3 id="delete-city-title" style={{ margin: '0 0 0.5rem 0', color: 'var(--color-navy)' }}>
              Delete {deleteTarget.city_name}?
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '1rem', lineHeight: 1.5 }}>
              {Number(deleteTarget.donors_count) > 0 || Number(deleteTarget.hospitals_count) > 0
                ? `${deleteTarget.city_name} currently has ${deleteTarget.donors_count} donor(s) and ${deleteTarget.hospitals_count} hospital(s). PostgreSQL foreign-key protection will prevent deletion while records remain linked.`
                : `This removes ${deleteTarget.city_name}, ${deleteTarget.province} from the active regional list.`}
            </p>
            <div
              className="admin-modal-actions"
              style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}
            >
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete City'}
              </button>
            </div>
          </>
        )}
      </AccessibleModal>
    </div>
  );
}
