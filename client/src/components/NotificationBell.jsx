import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import apiClient from '../api/axios.js';

const POLL_INTERVAL_MS = 30000;

export default function NotificationBell({ onNavigate }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await apiClient.get('/notifications/unread-count');
      const count = Number(res.data?.data?.unread_count ?? 0);
      setUnreadCount(count);
    } catch {
      // Fail silently on periodic background poll to preserve UX
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();

    const intervalId = setInterval(() => {
      fetchUnreadCount();
    }, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [fetchUnreadCount, location.pathname]);

  return (
    <Link
      to="/notifications"
      onClick={onNavigate}
      className="notification-bell-link"
      aria-label={`Notifications (${unreadCount} unread)`}
      title="Notifications"
    >
      <Bell size={19} aria-hidden="true" />
      {unreadCount > 0 && (
        <span className="notification-bell-badge" aria-live="polite">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
