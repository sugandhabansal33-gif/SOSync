import React from 'react';
import { Link } from 'react-router-dom';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';

export default function MyEmergenciesPage() {
  const { emergencies } = useEmergency();
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="container page-animate" style={{ paddingTop: '8rem', textAlign: 'center' }}>
        <p>Please log in to view your emergencies.</p>
      </div>
    );
  }

  const myEmergencies = emergencies.filter(e => e.requesterId === user?.id);

  return (
    <div className="page-animate" style={{ paddingTop: '6rem', paddingBottom: '5rem' }}>
      <div className="container">
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '1rem' }}>My Reported Emergencies</h1>
        {myEmergencies.length === 0 ? (
          <div className="glass-panel" style={{ padding: '2rem', backgroundColor: 'var(--bg-surface-solid)' }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
              You have not reported any emergencies under your account yet.
            </p>
            <Link to="/emergency" className="btn btn-primary">Report an Emergency</Link>
          </div>
        ) : (
          <div className="glass-panel" style={{ padding: '1.5rem', backgroundColor: 'var(--bg-surface-solid)', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '0.65rem' }}>ID</th>
                  <th style={{ padding: '0.65rem' }}>Type</th>
                  <th style={{ padding: '0.65rem' }}>Sector</th>
                  <th style={{ padding: '0.65rem' }}>Priority</th>
                  <th style={{ padding: '0.65rem' }}>Reported</th>
                  <th style={{ padding: '0.65rem' }}>Status</th>
                  <th style={{ padding: '0.65rem' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {myEmergencies.map(e => (
                  <tr key={e.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.65rem', fontWeight: 700 }}>{e.id}</td>
                    <td style={{ padding: '0.65rem' }}>{e.type}</td>
                    <td style={{ padding: '0.65rem' }}>{e.sector}</td>
                    <td style={{ padding: '0.65rem' }}>{e.priority}</td>
                    <td style={{ padding: '0.65rem' }}>{new Date(e.reportedTime).toLocaleString()}</td>
                    <td style={{ padding: '0.65rem' }}>{e.status}</td>
                    <td style={{ padding: '0.65rem' }}>
                      <Link to={`/emergency/${e.id}`} style={{ color: 'var(--color-accent)', fontWeight: 600 }}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
