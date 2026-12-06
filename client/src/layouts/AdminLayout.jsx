import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  MapPin,
  Sliders,
  FileSearch
} from 'lucide-react';
import '../styles/admin.css';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Analytics Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/hospitals', label: 'Hospitals Audit', icon: Building2 },
  { to: '/admin/users', label: 'Users Moderation', icon: Users },
  { to: '/admin/cities', label: 'Cities Directory', icon: MapPin },
  { to: '/admin/settings', label: 'System Settings', icon: Sliders },
  { to: '/admin/audit-logs', label: 'Audit Logs & CSV', icon: FileSearch }
];

export function AdminLayout() {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin Navigation Panel">
        <p className="admin-sidebar-title">Administration</p>
        <nav aria-label="Admin Portal Navigation">
          <ul className="admin-nav-list">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  );
}

export default AdminLayout;
