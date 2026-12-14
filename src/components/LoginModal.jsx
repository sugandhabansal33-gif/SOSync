import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEmergency } from '../context/EmergencyContext';
import { Shield, Lock, Mail, X } from 'lucide-react';

export default function LoginModal({ isOpen, onClose }) {
  const { loginOfficer } = useAuth();
  const { showToast } = useEmergency();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');
    setSubmitting(true);
    const result = await loginOfficer(email, passcode);
    setSubmitting(false);

    if (result.success) {
      showToast(`Authorized Officer session (${result.user.role}).`, 'success');
      onClose();
      navigate('/dashboard');
    } else {
      setErrorMsg(result.message || 'Officer authorization failed.');
      showToast(result.message || 'Officer authorization failed.', 'error');
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 2500,
      backgroundColor: 'rgba(2, 6, 23, 0.8)',
      backdropFilter: 'blur(12px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem'
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: 420,
        padding: '2.5rem',
        position: 'relative',
        backgroundColor: 'var(--bg-surface-solid)',
        boxShadow: 'var(--shadow-lg)'
      }}>
        <button
          onClick={onClose}
          style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', cursor: 'pointer' }}
          className="theme-toggle-btn"
          aria-label="Close officer login modal"
        >
          <X size={20} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: 'rgba(220, 38, 38, 0.15)',
            color: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem auto'
          }}>
            <Shield size={28} />
          </div>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Agency Officer Login</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Sign in with your approved officer email and password to access the Operations Console.
          </p>
        </div>

        {errorMsg && (
          <div role="alert" style={{ marginBottom: '1rem', padding: '0.7rem', borderRadius: 8, background: 'rgba(220,38,38,0.14)', color: '#fca5a5', fontSize: '0.82rem' }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem', display: 'block' }}>
              Official Email
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@sosync.gov.in"
                required
                style={{
                  width: '100%',
                  padding: '0.8rem 1rem 0.8rem 2.5rem',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--border-radius-sm)',
                  fontSize: '0.9rem'
                }}
              />
              <Mail size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem', display: 'block' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter password"
                required
                style={{
                  width: '100%',
                  padding: '0.8rem 1rem 0.8rem 2.5rem',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--border-radius-sm)',
                  fontSize: '0.9rem'
                }}
              />
              <Lock size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.9rem', marginTop: '0.25rem' }} disabled={submitting}>
            {submitting ? 'Verifying…' : 'Authorize Access'}
          </button>
        </form>

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
          <Link to="/officer-login" onClick={onClose} style={{ color: 'var(--color-accent)' }}>Full Officer Page</Link>
          <Link to="/officer-register" onClick={onClose} style={{ color: 'var(--color-primary)' }}>Apply for Access</Link>
        </div>
      </div>
    </div>
  );
}
