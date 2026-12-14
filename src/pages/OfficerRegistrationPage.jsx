import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEmergency } from '../context/EmergencyContext';
import { Shield, User, Mail, Phone, Lock, BadgeCheck, CheckCircle2 } from 'lucide-react';
import FormInput from '../components/FormInput';
import FormSelect from '../components/FormSelect';

export default function OfficerRegistrationPage() {
  const { registerOfficerApplication } = useAuth();
  const { showToast } = useEmergency();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    badgeId: '',
    requestedRole: 'responder',
    agencyCode: 'AGY-AMB-01',
    rank: 'Field Officer',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roleOptions = [
    { value: 'responder', label: 'Ambulance / Paramedic Responder' },
    { value: 'dispatcher', label: 'Command Center Dispatcher' },
    { value: 'police', label: 'Police / Fire Unit Officer' },
    { value: 'hospital', label: 'Hospital ER Coordinator' },
  ];

  const agencyOptions = [
    { value: 'AGY-AMB-01', label: 'Chandigarh Ambulance Fleet' },
    { value: 'POL-17', label: 'Sector 17 Police Station' },
    { value: 'POL-34', label: 'Sector 34 Police Station' },
    { value: 'FS-17', label: 'Sector 17 Fire Station' },
    { value: 'AGY-CMD-01', label: 'SOSync Central Command' },
  ];

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    if (serverError) setServerError('');
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      newErrors.name = 'Full name is required (min 2 characters)';
    }
    if (!formData.email.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(formData.email.trim())) {
      newErrors.email = 'Valid official email is required';
    }
    if (!formData.phone.trim()) newErrors.phone = 'Contact phone is required';
    if (!formData.badgeId.trim() || formData.badgeId.trim().length < 3) {
      newErrors.badgeId = 'Badge / Authorization ID is required (min 3 characters)';
    }
    if (!formData.password || formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setServerError('');

    const result = await registerOfficerApplication(formData);
    setIsSubmitting(false);

    if (result.success) {
      setSubmittedMsg(result.message);
      showToast('Officer application submitted for admin review.', 'success');
    } else {
      setServerError(result.message || 'Application submission failed');
      showToast(result.message || 'Application submission failed', 'error');
    }
  };

  return (
    <div className="page-animate" style={{ paddingTop: '8rem', paddingBottom: '6rem', display: 'flex', justifyContent: 'center' }}>
      <div className="container" style={{ maxWidth: 540 }}>
        <div className="glass-panel" style={{ padding: '2.5rem', backgroundColor: 'var(--bg-surface-solid)' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(220,38,38,0.15)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Shield size={28} />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Officer Access Application</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Submit your badge credentials for administrator verification. New applications start in <strong>Pending Approval</strong> status without privileged access.
            </p>
          </div>

          {submittedMsg ? (
            <div style={{ padding: '1.5rem', borderRadius: 10, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', textAlign: 'center' }}>
              <CheckCircle2 size={34} color="#22C55E" style={{ margin: '0 auto 0.75rem auto' }} />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.5rem' }}>Application Recorded</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{submittedMsg}</p>
              <Link to="/officer-login" className="btn btn-primary">Return to Officer Login</Link>
            </div>
          ) : (
            <>
              {serverError && (
                <div role="alert" style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: 8, background: 'rgba(220,38,38,0.12)', color: '#fca5a5', fontSize: '0.85rem' }}>
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <FormInput id="off-name" label="Full Name" type="text" name="name" value={formData.name} onChange={handleChange} required icon={User} error={errors.name} />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                  <FormInput id="off-email" label="Official Email" type="email" name="email" value={formData.email} onChange={handleChange} required icon={Mail} error={errors.email} />
                  <FormInput id="off-phone" label="Phone Number" type="tel" name="phone" value={formData.phone} onChange={handleChange} required icon={Phone} error={errors.phone} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                  <FormInput id="off-badge" label="Badge / License ID" type="text" name="badgeId" value={formData.badgeId} onChange={handleChange} placeholder="e.g. BADGE-204" required icon={BadgeCheck} error={errors.badgeId} />
                  <FormInput id="off-rank" label="Rank / Title" type="text" name="rank" value={formData.rank} onChange={handleChange} placeholder="Inspector / Paramedic" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                  <FormSelect id="off-role" label="Requested Role" name="requestedRole" options={roleOptions} value={formData.requestedRole} onChange={handleChange} required />
                  <FormSelect id="off-agency" label="Assigned Agency" name="agencyCode" options={agencyOptions} value={formData.agencyCode} onChange={handleChange} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                  <FormInput id="off-password" label="Password" type="password" name="password" value={formData.password} onChange={handleChange} required icon={Lock} error={errors.password} />
                  <FormInput id="off-confirm" label="Confirm Password" type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required icon={Lock} error={errors.confirmPassword} />
                </div>

                <button type="submit" className="btn btn-primary" style={{ padding: '0.9rem', opacity: isSubmitting ? 0.6 : 1 }} disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting Application…' : 'Submit Officer Application'}
                </button>
              </form>

              <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.85rem' }}>
                Already approved? <Link to="/officer-login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Sign in to Officer Portal</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
