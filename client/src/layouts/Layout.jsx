import React, { useState } from 'react';
import { Outlet, Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useLocale } from '../hooks/useLocale.js';
import {
  HeartPulse,
  Menu,
  X,
  ShieldAlert,
  PhoneCall,
  Building2,
  UserPlus,
  LogIn,
  LogOut,
  User,
  Languages
} from 'lucide-react';
import NotificationBell from '../components/NotificationBell.jsx';
import '../styles/layout.css';

export function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { locale, toggleLocale, t, isRtl } = useLocale();

  const toggleMobileMenu = () => setMobileMenuOpen((prev) => !prev);
  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    closeMobileMenu();
    await logout();
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        {t('common.skipToContent', 'Skip to main content')}
      </a>

      {/* 1 & 2. Site Header (Helpline Banner + Primary Sticky Navbar inside banner landmark) */}
      <header className="site-header" role="banner">
        <div className="emergency-banner">
          <div
            className="container"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '100%',
              flexWrap: 'wrap',
              gap: '0.5rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PhoneCall size={14} aria-hidden="true" />
              <span>
                Pakistan Emergency Helplines: <strong>Rescue 1122</strong> |{' '}
                <strong>Edhi 115</strong> | <strong>Chhipa 1020</strong>
              </span>
            </div>
            <span style={{ fontSize: '0.75rem' }}>Real-Time Emergency Blood Dispatch</span>
          </div>
        </div>

        <div className="container header-inner">
          <Link
            to="/"
            className="brand-logo"
            onClick={closeMobileMenu}
            aria-label="DonorNexa Home"
          >
            <HeartPulse size={28} aria-hidden="true" />
            <span>
              Donor<span className="brand-highlight">Nexa</span>
            </span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={toggleLocale}
              className="locale-toggle-btn"
              title={t('common.langTitle', 'Switch labels to Urdu')}
            >
              <Languages size={14} aria-hidden="true" />
              <span>{t('common.langLabel', 'اردو')}</span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={toggleMobileMenu}
              aria-expanded={mobileMenuOpen}
              aria-controls="primary-navigation"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
            </button>
          </div>

          <nav id="primary-navigation" aria-label="Primary Navigation">
            <ul className={`nav-links ${mobileMenuOpen ? 'nav-open' : ''}`}>
              <li>
                <NavLink
                  to="/"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMobileMenu}
                  end
                >
                  {t('nav.home', 'Home')}
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/emergency"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  <ShieldAlert
                    size={16}
                    aria-hidden="true"
                    style={{ verticalAlign: 'middle', marginRight: '4px' }}
                  />
                  {t('nav.emergencyBoard', 'Emergency Board')}
                </NavLink>
              </li>

              {!user && (
                <>
                  <li>
                    <NavLink
                      to="/register-donor"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      <UserPlus
                        size={16}
                        aria-hidden="true"
                        style={{ verticalAlign: 'middle', marginRight: '4px' }}
                      />
                      {t('nav.becomeDonor', 'Become a Donor')}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/register-hospital"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      <Building2
                        size={16}
                        aria-hidden="true"
                        style={{ verticalAlign: 'middle', marginRight: '4px' }}
                      />
                      {t('nav.hospitalPortal', 'Hospital Portal')}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/login"
                      className="btn btn-primary"
                      onClick={closeMobileMenu}
                      style={{ padding: '0.45rem 1rem', fontSize: '0.875rem' }}
                    >
                      <LogIn size={15} aria-hidden="true" />
                      {t('nav.login', 'Login')}
                    </NavLink>
                  </li>
                </>
              )}

              {user && user.role === 'donor' && (
                <>
                  <li>
                    <NavLink
                      to="/donor/dashboard"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      Dashboard
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/donor/matches"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      Matches
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/donor/history"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      History &amp; Badges
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/notifications"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      Notifications
                    </NavLink>
                  </li>
                </>
              )}

              {user && user.role === 'hospital' && (
                <>
                  <li>
                    <NavLink
                      to="/hospital"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                      end
                    >
                      Hospital Portal
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/hospital/requests/new"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      New Request
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/hospital/inventory"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      Inventory
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/notifications"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={closeMobileMenu}
                    >
                      Notifications
                    </NavLink>
                  </li>
                </>
              )}

              {user && user.role === 'admin' && (
                <li>
                  <NavLink
                    to="/admin"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={closeMobileMenu}
                  >
                    Admin Panel
                  </NavLink>
                </li>
              )}

              {user && (
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <NotificationBell onNavigate={closeMobileMenu} />
                  <Link
                    to={
                      user.role === 'admin'
                        ? '/admin'
                        : user.role === 'hospital'
                        ? '/hospital'
                        : '/donor/profile'
                    }
                    onClick={closeMobileMenu}
                    style={{
                      textDecoration: 'none',
                      color: 'inherit',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: '0.875rem',
                      fontWeight: 600
                    }}
                    title="View Profile"
                  >
                    <User size={16} aria-hidden="true" style={{ color: 'var(--color-primary)' }} />
                    <span>{user.name}</span>
                    <span
                      className="badge"
                      style={{
                        fontSize: '0.65rem',
                        padding: '2px 6px',
                        backgroundColor: 'var(--color-navy)',
                        color: '#ffffff'
                      }}
                    >
                      {user.role}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn btn-outline"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                  >
                    <LogOut size={14} aria-hidden="true" />
                    {t('nav.logout', 'Logout')}
                  </button>
                </li>
              )}
            </ul>
          </nav>
        </div>
      </header>

      {/* 3. Main Content Landmark */}
      <main
        id="main-content"
        className="site-main"
        role="main"
        tabIndex={-1}
        dir={isRtl ? 'rtl' : 'ltr'}
        lang={locale}
      >
        <Outlet />
      </main>

      {/* 4. Site Footer */}
      <footer className="site-footer" role="contentinfo">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="brand-logo" style={{ color: '#ffffff', marginBottom: '0.75rem' }}>
                <HeartPulse size={24} aria-hidden="true" />
                <span>
                  Donor<span style={{ color: '#fca5a5' }}>Nexa</span>
                </span>
              </div>
              <p style={{ fontSize: '0.9rem', lineHeight: '1.6', maxWidth: '380px' }}>
                A secure, role-based, database-driven emergency blood coordination portal engineered
                for Pakistan. Balancing emergency dispatch speed, donor confidentiality, and
                allocation fairness.
              </p>
            </div>

            <div>
              <h2 className="footer-title">Platform Portals</h2>
              <ul className="footer-links">
                <li>
                  <Link to="/emergency">Emergency Matching</Link>
                </li>
                <li>
                  <Link to="/register-donor">Voluntary Donor Network</Link>
                </li>
                <li>
                  <Link to="/register-hospital">Registered Hospital Gateway</Link>
                </li>
                <li>
                  <Link to="/admin">Governance &amp; Audit</Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="footer-title">Standards &amp; Protocol</h2>
              <ul className="footer-links">
                <li>
                  <Link to="/emergency">Privacy &amp; Masked Calling</Link>
                </li>
                <li>
                  <Link to="/register-donor">Fairness Decay Index</Link>
                </li>
                <li>
                  <Link to="/register-hospital">Hospital License Check</Link>
                </li>
                <li>
                  <Link to="/">2G / 3G Optimization</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <p>
              © {new Date().getFullYear()} DonorNexa Pakistan. Built for high-availability
              healthcare coordination.
            </p>
            <p className="footer-meta-note">
              Timezone: Asia/Karachi (PKT) | ISO 27001 &amp; OWASP Top-10 Aware
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

export default Layout;
