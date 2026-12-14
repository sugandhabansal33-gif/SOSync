import React, { useState, useEffect, useCallback } from 'react';
import { sosyncSupabase, isSosyncSupabaseConfigured } from '../config/sosyncSupabaseClient';
import { useEmergency } from '../context/EmergencyContext';
import { ShieldCheck, CheckCircle2, XCircle, RefreshCw, Clock } from 'lucide-react';

const OFFICER_ROLE_OPTIONS = ['dispatcher', 'responder', 'police', 'hospital'];

export default function AdminPage() {
  const { showToast } = useEmergency();
  const [applications, setApplications] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async () => {
    if (!isSosyncSupabaseConfigured || !sosyncSupabase) {
      setLoading(false);
      setError('Supabase is not configured in .env.');
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await sosyncSupabase
      .from('officers')
      .select('officer_id, user_id, name, badge_id, email, phone, rank, requested_role, status, approval_status, created_at, agencies(name, code)')
      .order('created_at', { ascending: false });

    if (fetchErr) {
      setError(fetchErr.message || 'Unable to load officer applications.');
    } else {
      const list = data || [];
      setApplications(list);
      const roleMap = {};
      list.forEach(item => {
        roleMap[item.officer_id] = item.requested_role || 'responder';
      });
      setSelectedRoles(roleMap);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleDecision = async (officerId, decision) => {
    if (!sosyncSupabase) return;
    setBusyId(officerId);
    const assignedRole = selectedRoles[officerId] || 'responder';

    const { error: rpcErr } = await sosyncSupabase.rpc('approve_sosync_officer', {
      target_officer_id: officerId,
      decision,
      assigned_role: decision === 'approved' ? assignedRole : null,
    });

    setBusyId(null);

    if (rpcErr) {
      showToast(rpcErr.message || 'Failed to update officer application.', 'error');
      return;
    }

    showToast(
      decision === 'approved'
        ? `Officer approved with role "${assignedRole}".`
        : 'Officer application rejected.',
      decision === 'approved' ? 'success' : 'info'
    );
    loadApplications();
  };

  return (
    <div className="page-animate" style={{ paddingTop: '6rem', paddingBottom: '5rem' }}>
      <div className="container" style={{ maxWidth: 1100 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Trusted Role Assignment
            </div>
            <h1 style={{ fontSize: '2.25rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <ShieldCheck size={28} color="var(--color-primary)" />
              Officer Approvals &amp; Admin Console
            </h1>
            <p style={{ color: 'var(--text-muted)' }}>
              Review pending officer applications and assign approved SOSync roles via `approve_sosync_officer`.
            </p>
          </div>
          <button onClick={loadApplications} className="btn btn-secondary" disabled={loading}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {error && (
          <div role="alert" style={{ padding: '0.85rem 1rem', borderRadius: 8, background: 'rgba(220,38,38,0.12)', color: '#fca5a5', marginBottom: '1.25rem' }}>
            {error}
          </div>
        )}

        <div className="glass-panel" style={{ padding: '1.5rem', backgroundColor: 'var(--bg-surface-solid)' }}>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading officer roster…</div>
          ) : applications.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No officer applications found.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-light)', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                    <th style={{ padding: '0.75rem' }}>Applicant</th>
                    <th style={{ padding: '0.75rem' }}>Badge ID</th>
                    <th style={{ padding: '0.75rem' }}>Agency</th>
                    <th style={{ padding: '0.75rem' }}>Approval</th>
                    <th style={{ padding: '0.75rem' }}>Assigned Role</th>
                    <th style={{ padding: '0.75rem' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map(app => {
                    const isPending = app.approval_status === 'pending';
                    return (
                      <tr key={app.officer_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '0.85rem 0.75rem' }}>
                          <div style={{ fontWeight: 700 }}>{app.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{app.email || 'Seeded Officer'}</div>
                        </td>
                        <td style={{ padding: '0.85rem 0.75rem', fontWeight: 600 }}>{app.badge_id}</td>
                        <td style={{ padding: '0.85rem 0.75rem' }}>{app.agencies?.name || 'Unassigned'}</td>
                        <td style={{ padding: '0.85rem 0.75rem' }}>
                          <span style={{
                            padding: '0.2rem 0.65rem',
                            borderRadius: 14,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            background:
                              app.approval_status === 'approved'
                                ? 'rgba(34,197,94,0.15)'
                                : app.approval_status === 'pending'
                                  ? 'rgba(245,158,11,0.15)'
                                  : 'rgba(220,38,38,0.15)',
                            color:
                              app.approval_status === 'approved'
                                ? '#22C55E'
                                : app.approval_status === 'pending'
                                  ? '#F59E0B'
                                  : '#EF4444',
                          }}>
                            {isPending && <Clock size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />}
                            {app.approval_status}
                          </span>
                        </td>
                        <td style={{ padding: '0.85rem 0.75rem' }}>
                          <select
                            value={selectedRoles[app.officer_id] || app.requested_role}
                            onChange={(e) => setSelectedRoles(prev => ({ ...prev, [app.officer_id]: e.target.value }))}
                            disabled={busyId === app.officer_id}
                            style={{
                              padding: '0.45rem 0.6rem',
                              background: 'var(--bg-surface-solid)',
                              border: '1px solid var(--border-color)',
                              borderRadius: 6,
                              color: 'var(--text-main)',
                            }}
                          >
                            {OFFICER_ROLE_OPTIONS.map(r => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </td>
                        <td style={{ padding: '0.85rem 0.75rem' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => handleDecision(app.officer_id, 'approved')}
                              disabled={busyId === app.officer_id}
                              className="btn btn-success"
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
                            >
                              <CheckCircle2 size={14} /> Approve
                            </button>
                            <button
                              onClick={() => handleDecision(app.officer_id, 'rejected')}
                              disabled={busyId === app.officer_id}
                              className="btn btn-danger"
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
                            >
                              <XCircle size={14} /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
