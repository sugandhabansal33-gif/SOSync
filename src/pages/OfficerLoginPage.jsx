import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEmergency } from '../context/EmergencyContext';
import { Shield, Lock, Mail, Clock } from 'lucide-react';
import FormInput from '../components/FormInput';

export default function OfficerLoginPage() {
  const { loginOfficer } = useAuth();
  const { showToast } = useEmergency();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverMessage, setServerMessage] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = e => {
    const { name, value } = e.target;
    if (name === 'email') setEmail(value);
    else if (name === 'password') setPassword(value);
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    if (serverMessage) {
      setServerMessage('');
      setIsPending(false);
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!email.trim()) newErrors.email = 'Official email address is required';
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) newErrors.email = 'Enter a valid email address';
    if (!password.trim()) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getRoleLandingRoute = (role) => {
    switch (role) {
      case 'responder':
        return '/ambulances';
      case 'hospital':
        return '/hospitals';
      case 'police':
        return '/police';
      case 'dispatcher':
        return '/command-center';
      case 'admin':
      default:
        return '/dashboard';
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setServerMessage('');
    setIsPending(false);

    const result = await loginOfficer(email, password);
    setIsSubmitting(false);

    if (result.success) {
      showToast(`Officer session authorized (${result.user.role})`, 'success');
      const fromPath = location.state?.from?.pathname;
      if (fromPath && !['/login', '/register', '/officer-login', '/officer-register'].includes(fromPath)) {
        navigate(fromPath, { replace: true });
      } else {
        navigate(getRoleLandingRoute(result.user.role), { replace: true });
      }
    } else {
      setIsPending(Boolean(result.pendingApproval));
      setServerMessage(result.message || 'Officer authorization failed.');
      showToast(result.message || 'Officer authorization failed.', result.pendingApproval ? 'info' : 'error');
    }
  };

  return (
    <div className="page-animate" style={{ paddingTop: '8rem', paddingBottom: '6rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="container" style={{ maxWidth: 460 }}>
        <div className="glass-panel" style={{ padding: '2.5rem', backgroundColor: 'var(--bg-surface-solid)' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(220,38,38,0.15)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
              <Shield size={28} />
            </div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-primary)', marginBottom: '0.25rem' }}>
              Authorized Personnel Portal
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Agency Officer Login</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Sign in with your approved officer or agency email and password.
            </p>
          </div>

          {serverMessage && (
            <div
              role="alert"
              style={{
                marginBottom: '1rem',
                padding: '0.8rem',
                borderRadius: 8,
                background: isPending ? 'rgba(245,158,11,0.14)' : 'rgba(220,38,38,0.14)',
                color: isPending ? '#fbbf24' : '#fca5a5',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.5rem',
              }}
            >
              {isPending && <Clock size={16} style={{ flexShrink: 0, marginTop: 2 }} />}
              <span>{serverMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <FormInput
              id="officer-email"
              label="Official Email Address"
              type="email"
              name="email"
              value={email}
              onChange={handleChange}
              placeholder="officer@sosync.gov.in"
              required
              icon={Mail}
              error={errors.email}
            />
            <FormInput
              id="officer-password"
              label="Password"
              type="password"
              name="password"
              value={password}
              onChange={handleChange}
              placeholder="Enter password"
              required
              icon={Lock}
              error={errors.password}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0.9rem', opacity: isSubmitting ? 0.6 : 1 }} disabled={isSubmitting}>
              {isSubmitting ? 'Verifying Clearance…' : 'Authorize Officer Access'}
            </button>
          </form>

          <div style={{ marginTop: '1.15rem', textAlign: 'center', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div>
              Need officer access?{' '}
              <Link to="/officer-register" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Apply for Officer Account</Link>
            </div>
            <div style={{ color: 'var(--text-muted)' }}>
              Public citizen?{' '}
              <Link to="/login" style={{ color: 'var(--color-accent)', fontWeight: 600 }}>Go to Citizen Login</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
