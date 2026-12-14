import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useEmergency } from '../context/EmergencyContext';
import {
  Sun,
  Moon,
  Search,
  AlertOctagon,
  Menu,
  X,
  Bell,
  User,
  LogOut,
  ShieldAlert,
  MapPin,
  HeartPulse,
  Activity,
  FileText,
  PhoneCall
} from 'lucide-react';

export default function Navbar({ onOpenLogin }) {
  const { isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const { notifications, showToast, triggerSimulatedCall } = useEmergency();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  const isOfficerSession = Boolean(
    isAuthenticated &&
    user?.role &&
    ['admin', 'dispatcher', 'responder', 'police', 'hospital'].includes(user.role.toLowerCase())
  );

  const handleSosClick = () => {
    showToast("CRITICAL SOS BROADCAST SIGNAL DETECTED! Triangulating coordinates...", "error");
    navigate('/emergency');
  };

  return (
    <header className="header" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: 'var(--header-height)',
      zIndex: 1000,
      backgroundColor: 'var(--glass-bg)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--glass-border)',
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div className="container" style={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: isOfficerSession ? '0.75rem' : '1rem'
      }}>
        {/* Brand Logo */}
        <NavLink to="/" className="logo" style={{
          display: 'flex',
          alignItems: 'center',
          gap: isOfficerSession ? '0.6rem' : '0.75rem',
          fontWeight: 800,
          fontSize: isOfficerSession ? '1.5rem' : '1.6rem',
          letterSpacing: '-0.03em',
          color: 'var(--text-main)',
          flexShrink: isOfficerSession ? 0 : undefined
        }}>
          <svg className="logo-svg" viewBox="0 0 100 100" fill="none" style={{ width: 40, height: 40 }}>
            <circle cx="50" cy="50" r="45" stroke="#DC2626" strokeWidth="8" fill="none" />
            <path d="M50 20V80" stroke="#DC2626" strokeWidth="9" strokeLinecap="round" />
            <path d="M20 50H80" stroke="#DC2626" strokeWidth="9" strokeLinecap="round" />
            <circle cx="50" cy="50" r="12" fill="#2563EB" />
            <path d="M44 50H56M50 44V56" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="logo-text">SO<span style={{ color: 'var(--color-primary)' }}>Sync</span></div>
        </NavLink>

        {/* Desktop Navigation Links */}
        <nav className={`nav-menu ${mobileMenuOpen ? 'active' : ''}`} style={
          isOfficerSession
            ? {
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                flex: '1 1 auto',
                minWidth: 0,
                overflowX: 'auto',
                scrollbarWidth: 'none',
                padding: '0.25rem 0'
              }
            : {
                display: 'flex',
                alignItems: 'center',
                gap: '1.25rem'
              }
        }>
          {/* Define role‑based navigation */}
          {(() => {
            // Common links visible to all users (including unauthenticated)
            const commonLinks = [
              { to: '/', label: 'Home', end: true },
              { to: '/emergency', label: 'Report Emergency' }
            ];

            // Role‑specific navigation configuration
            const roleLinks = {
              citizen: [
                { to: '/my-emergencies', label: 'My Emergencies' },
                { to: '/hospitals', label: 'Hospitals' },
                { to: '/my-requests', label: 'My Hospital Requests' }
              ],
              admin: [
                { to: '/admin', label: 'Approvals & Admin' },
                { to: '/officer-requests', label: 'Officer Requests' },
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/command-center', label: 'Command Center' },
                { to: '/reports', label: 'Reports' },
                { to: '/history', label: 'Emergency History' }
              ],
              dispatcher: [
                { to: '/command-center', label: 'Command Center' },
                { to: '/officer-requests', label: 'Officer Requests' },
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/reports', label: 'Reports' }
              ],
              responder: [
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/ambulances', label: 'Ambulances' },
                { to: '/command-center', label: 'Command Center' }
              ],
              hospital: [
                { to: '/hospitals', label: 'Hospitals' },
                { to: '/officer-requests', label: 'ER Requests' },
                { to: '/dashboard', label: 'Dashboard' }
              ],
              police: [
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/police', label: 'Police' },
                { to: '/fire', label: 'Fire' },
                { to: '/reports', label: 'Reports' }
              ]
            };

            // Build final link list based on authentication and role
            let links = [...commonLinks];
            const userRoleKey = user?.role?.toLowerCase();
            if (isAuthenticated && userRoleKey && roleLinks[userRoleKey]) {
              links = links.concat(roleLinks[userRoleKey]);
            }

            // Add public informational pages (About, Contact)
            links.push({ to: '/about', label: 'About' });
            links.push({ to: '/contact', label: 'Contact' });

            return links.map((link, idx) => (
              <NavLink
                key={idx}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                style={isOfficerSession ? { whiteSpace: 'nowrap', flexShrink: 0, fontSize: '0.88rem' } : undefined}
              >
                {link.label}
              </NavLink>
            ));
          })()}
        </nav>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: isOfficerSession ? '0.5rem' : '0.85rem', flexShrink: isOfficerSession ? 0 : undefined }}>
          {/* Notifications Dropdown (Authenticated Only) */}
          {isAuthenticated && (
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
              className="theme-toggle-btn"
              title="Notifications Ticker"
            >
              <Bell size={18} />
              {notifications.length > 0 && (
                <span style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 8,
                  height: 8,
                  backgroundColor: 'var(--color-primary)',
                  borderRadius: '50%'
                }} />
              )}
            </button>

            {notifDropdownOpen && (
              <div className="glass-panel" style={{
                position: 'absolute',
                top: '120%',
                right: 0,
                width: 320,
                maxHeight: 380,
                overflowY: 'auto',
                padding: '1rem',
                zIndex: 1050,
                backgroundColor: 'var(--bg-surface-solid)',
                boxShadow: 'var(--shadow-lg)'
              }}>
                <h4 style={{ fontSize: '0.9rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  Live Telemetry Alerts
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)' }}>{notifications.length} Logs</span>
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {notifications.map(item => (
                    <div key={item.id} style={{
                      padding: '0.5rem 0.75rem',
                      background: 'rgba(255,255,255,0.03)',
                      borderRadius: '4px',
                      fontSize: '0.8rem',
                      borderLeft: '3px solid var(--color-primary)'
                    }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-light)', marginBottom: '0.15rem' }}>{item.time}</div>
                      <div>{item.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          )}

          {/* Dark Mode Toggle */}
          <button onClick={toggleTheme} className="theme-toggle-btn" title="Toggle Light/Dark Theme">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* CALL 112 Direct Dial Button */}
          <button 
            onClick={() => triggerSimulatedCall('Emergency Services', '112')}
            className="btn btn-sos" 
            style={{ 
              padding: isOfficerSession ? '0.5rem 0.85rem' : '0.6rem 1.1rem', 
              fontSize: isOfficerSession ? '0.82rem' : '0.85rem',
              backgroundColor: '#DC2626',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: isOfficerSession ? '0.35rem' : '0.4rem',
              whiteSpace: isOfficerSession ? 'nowrap' : undefined
            }}
            title="Direct Dial National Emergency Service"
          >
            <PhoneCall size={isOfficerSession ? 15 : 16} />
            CALL 112
          </button>

          {/* SOS Emergency Button */}
          <button onClick={handleSosClick} className="btn btn-secondary" style={{ padding: isOfficerSession ? '0.5rem 0.75rem' : '0.6rem 1rem', fontSize: isOfficerSession ? '0.82rem' : '0.85rem', color: '#EF4444', borderColor: 'rgba(220, 38, 38, 0.4)', whiteSpace: isOfficerSession ? 'nowrap' : undefined }}>
            <AlertOctagon size={isOfficerSession ? 15 : 16} />
            SOS
          </button>

          {/* Profile or Separate User / Officer Login */}
          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: isOfficerSession ? '0.45rem' : '0.5rem', flexShrink: isOfficerSession ? 0 : undefined }}>
              <NavLink to="/profile" className="btn btn-secondary" style={{ padding: isOfficerSession ? '0.5rem 0.8rem' : '0.6rem 1rem', fontSize: isOfficerSession ? '0.82rem' : '0.85rem', whiteSpace: isOfficerSession ? 'nowrap' : undefined }}>
                <User size={isOfficerSession ? 15 : 16} />
                <span style={isOfficerSession ? { maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : undefined}>
                  {(user?.name || 'User').split(' ')[0]}
                </span>
              </NavLink>
              <button onClick={async () => { await logout(); navigate('/'); }} className="theme-toggle-btn" title="Sign Out" aria-label="Sign Out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <NavLink to="/login" className="btn btn-secondary" style={{ padding: '0.6rem 0.95rem', fontSize: '0.82rem' }}>
                User Login
              </NavLink>
              <button onClick={onOpenLogin} className="btn btn-secondary" style={{ padding: '0.6rem 0.95rem', fontSize: '0.82rem' }}>
                Officer Login
              </button>
            </div>
          )}

          {/* Mobile Hamburger Toggle */}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="menu-toggle"
            style={{ display: 'none', background: 'none' }}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
}
