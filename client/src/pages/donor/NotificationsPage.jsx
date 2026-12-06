import React, { useState, useEffect } from 'react';
import apiClient from '../../api/axios.js';
import FlashMessage from '../../components/FlashMessage.jsx';
import {
  Bell,
  CheckCheck,
  Check,
  Clock,
  RefreshCw,
  Inbox
} from 'lucide-react';
import '../../styles/donor.css';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/notifications');
      const data = res.data?.data;
      setNotifications(data?.notifications || []);
      setUnreadCount(data?.unread_count || 0);
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load notifications.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update notification.'
      });
    }
  };

  const handleMarkAllAsRead = async () => {
    setUpdating(true);
    try {
      await apiClient.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      setFlash({
        type: 'success',
        message: 'All notifications marked as read.'
      });
    } catch (err) {
      setFlash({
        type: 'error',
        message: err.response?.data?.message || 'Failed to mark all as read.'
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="donor-container">
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <RefreshCw className="animate-spin" size={36} style={{ color: 'var(--color-primary)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--color-text-muted)' }}>Loading your alerts...</p>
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
            <Bell size={28} style={{ color: 'var(--color-primary)' }} />
            System Notifications
          </h1>
          <p className="donor-subtitle">
            Emergency match alerts, account status updates, and donation confirmations.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              disabled={updating}
              className="btn btn-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 1rem' }}
            >
              <CheckCheck size={16} />
              Mark All as Read ({unreadCount})
            </button>
          )}
          <button
            type="button"
            onClick={fetchNotifications}
            className="btn btn-outline"
            style={{ padding: '0.45rem 0.75rem' }}
            title="Refresh"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="donor-card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <Inbox size={48} style={{ color: '#cbd5e1', margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '1.25rem', color: 'var(--color-navy)', margin: '0 0 0.5rem 0' }}>
            No Notifications Yet
          </h3>
          <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
            You have no notifications or activity alerts at this time.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {notifications.map((n) => (
            <div
              key={n.id}
              className="donor-card"
              style={{
                padding: '1.15rem 1.25rem',
                backgroundColor: n.is_read ? '#ffffff' : '#f0f9ff',
                borderColor: n.is_read ? 'var(--color-border)' : '#bae6fd',
                transition: 'background-color 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    {!n.is_read && (
                      <span
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: '#0284c7',
                          display: 'inline-block'
                        }}
                      ></span>
                    )}
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} />
                      {new Date(n.created_at).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--color-navy)', lineHeight: 1.5 }}>
                    {n.message}
                  </p>
                </div>

                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => handleMarkAsRead(n.id)}
                    className="btn btn-outline"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                    title="Mark as read"
                  >
                    <Check size={13} style={{ marginRight: '3px' }} />
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
