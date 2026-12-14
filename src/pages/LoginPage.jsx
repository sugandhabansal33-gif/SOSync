import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEmergency } from '../context/EmergencyContext';
import { User, Lock, Mail } from 'lucide-react';
import FormInput from '../components/FormInput';

export default function LoginPage() {
  const { loginCitizen } = useAuth();
  const { showToast } = useEmergency();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = e => {
    const { name, value } = e.target;
    if (name === 'email') setEmail(value);
    else if (name === 'passcode') setPasscode(value);
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    if (serverError) setServerError('');
  };

  const validate = () => {
    const newErrors = {};
    if (!email.trim()) newErrors.email = 'Email address is required';
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) newErrors.email = 'Enter a valid email address';
    if (!passcode.trim()) newErrors.passcode = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setServerError('');
    const result = await loginCitizen(email, passcode);
    setIsSubmitting(false);

    if (result.success) {
      showToast(`Signed in as ${result.user.name} (${result.user.role})`, 'success');
      const fromPath = location.state?.from?.pathname;
      if (fromPath && !['/login', '/register', '/officer-login', '/officer-register'].includes(fromPath)) {
        navigate(fromPath, { replace: true });
      } else {
        navigate(result.user.role === 'citizen' ? '/my-emergencies' : '/dashboard', { replace: true });
      }
    } else {
      setServerError(result.message || 'Login failed');
      showToast(result.message || 'Login failed', 'error');
    }
  };

  return (
    <div className="page-animate" style={{ paddingTop: '8rem', paddingBottom: '6rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="container" style={{ maxWidth: 440 }}>
        <div className="glass-panel" style={{ padding: '2.5rem', backgroundColor: 'var(--bg-surface-solid)' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'rgba(37,99,235,0.15)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
              <User size={28} />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Citizen &amp; User Login</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Sign in with your email and password to report emergencies and track your requests.
            </p>
          </div>

          {serverError && (
            <div role="alert" style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: 8, background: 'rgba(220,38,38,0.12)', color: '#fca5a5', fontSize: '0.85rem' }}>
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <FormInput
              id="email"
              label="Email Address"
              type="email"
              name="email"
              value={email}
              onChange={handleChange}
              placeholder="citizen@example.com"
              required
              icon={Mail}
              error={errors.email}
            />
            <FormInput
              id="passcode"
              label="Password"
              type="password"
              name="passcode"
              value={passcode}
              onChange={handleChange}
              placeholder="Enter your password"
              required
              icon={Lock}
              error={errors.passcode}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0.9rem', opacity: isSubmitting ? 0.6 : 1 }} disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: '1.15rem', textAlign: 'center', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div>
              New citizen? <Link to="/register" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Register here</Link>
            </div>
            <div style={{ color: 'var(--text-muted)' }}>
              Emergency responder or agency staff?{' '}
              <Link to="/officer-login" style={{ color: 'var(--color-accent)', fontWeight: 600 }}>Go to Officer Login</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
