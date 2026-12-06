import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

/**
 * Live Countdown Timer Component
 * Computes remaining time until emergency requisition deadline (required_by).
 * Automatically ticks every 1000ms.
 * Displays "Expired" badge when deadline has elapsed.
 */
export function LiveCountdown({ requiredBy }) {
  const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft(requiredBy));

  function calculateTimeLeft(targetIsoDate) {
    if (!targetIsoDate) return { expired: true, text: 'No deadline' };

    const target = new Date(targetIsoDate).getTime();
    const now = Date.now();
    const diff = target - now;

    if (diff <= 0) {
      return { expired: true, text: 'Expired' };
    }

    const totalSeconds = Math.floor(diff / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const pad = (num) => String(num).padStart(2, '0');

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      const remHours = hours % 24;
      return {
        expired: false,
        text: `${days}d ${remHours}h ${pad(minutes)}m`,
        critical: false
      };
    }

    return {
      expired: false,
      text: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
      critical: hours < 2 // Less than 2 hours remaining
    };
  }

  useEffect(() => {
    setTimeLeft(calculateTimeLeft(requiredBy));
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(requiredBy));
    }, 1000);

    return () => clearInterval(timer);
  }, [requiredBy]);

  if (timeLeft.expired) {
    return (
      <span
        className="badge"
        role="status"
        aria-label="Requisition deadline expired"
        style={{
          backgroundColor: '#f1f5f9',
          color: '#475569',
          border: '1px solid #cbd5e1',
          fontSize: '0.75rem',
          padding: '0.2rem 0.5rem',
          gap: '4px'
        }}
      >
        <AlertTriangle size={12} />
        Expired
      </span>
    );
  }

  return (
    <span
      role="timer"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.85rem',
        fontWeight: 700,
        color: timeLeft.critical ? 'var(--color-primary-dark)' : 'var(--color-navy)',
        backgroundColor: timeLeft.critical ? 'var(--color-primary-light)' : '#f8fafc',
        padding: '0.2rem 0.55rem',
        borderRadius: 'var(--radius-sm)',
        border: `1px solid ${timeLeft.critical ? 'rgba(220, 38, 38, 0.3)' : 'var(--color-border)'}`
      }}
    >
      <Clock size={13} style={{ opacity: 0.8 }} />
      <span>{timeLeft.text}</span>
    </span>
  );
}

export default LiveCountdown;
