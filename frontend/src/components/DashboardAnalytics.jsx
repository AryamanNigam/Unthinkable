import React, { useState, useEffect } from 'react';
import { LayoutDashboard, AlertTriangle, Clock, CheckCircle2, Wrench, Settings, RefreshCw, BarChart2 } from 'lucide-react';

export default function DashboardAnalytics({ token }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [thresholdDays, setThresholdDays] = useState(3);
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [msg, setMsg] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setStats(data);
        setThresholdDays(data.overdueThresholdDays || 3);
      }
    } catch (err) {
      console.error('Fetch stats error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchStats();
  }, [token]);

  const handleUpdateThreshold = async (e) => {
    e.preventDefault();
    setSavingThreshold(true);
    setMsg('');

    try {
      const res = await fetch('/api/config/overdue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ days: thresholdDays })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update threshold');

      setMsg(`Overdue threshold updated to ${thresholdDays} days!`);
      fetchStats();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingThreshold(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
        Loading analytical metrics...
      </div>
    );
  }

  const { totalComplaints = 0, byStatus = {}, byCategory = {}, overdueCount = 0 } = stats || {};

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Admin Analytics Dashboard</h1>
          <p>Real-time complaints breakdown, overdue SLA tracking, and resolution metrics.</p>
        </div>

        <button className="btn btn-secondary btn-sm" onClick={fetchStats}>
          <RefreshCw size={14} /> Refresh Data
        </button>
      </div>

      {/* Counter Metric Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}>
            <Wrench size={24} />
          </div>
          <div>
            <div className="stat-number">{totalComplaints}</div>
            <div className="stat-label">Total Complaints</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}>
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-number">{byStatus.Open || 0}</div>
            <div className="stat-label">Open Complaints</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}>
            <RefreshCw size={24} />
          </div>
          <div>
            <div className="stat-number">{byStatus['In Progress'] || 0}</div>
            <div className="stat-label">In Progress</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="stat-number">{byStatus.Resolved || 0}</div>
            <div className="stat-label">Resolved</div>
          </div>
        </div>

        <div className="stat-card" style={{ border: overdueCount > 0 ? '1px solid rgba(239, 68, 68, 0.5)' : undefined }}>
          <div className="stat-icon" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <div className="stat-number" style={{ color: overdueCount > 0 ? '#f87171' : undefined }}>{overdueCount}</div>
            <div className="stat-label">Overdue Complaints</div>
          </div>
        </div>
      </div>

      {/* Configurable Overdue Threshold Settings Box */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.5rem',
        marginBottom: '2rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Settings size={20} color="var(--primary)" /> Configurable Overdue Detection SLA Threshold
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Complaints open or in-progress longer than this number of days will be flagged as overdue and surfaced at the top of the admin feed.
            </p>
          </div>

          <form onSubmit={handleUpdateThreshold} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <input
              type="number"
              min="1"
              max="30"
              className="form-control"
              style={{ width: '100px', textAlign: 'center' }}
              value={thresholdDays}
              onChange={(e) => setThresholdDays(e.target.value)}
              required
            />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Days</span>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingThreshold}>
              {savingThreshold ? 'Saving...' : 'Save SLA'}
            </button>
          </form>
        </div>
        {msg && <div style={{ fontSize: '0.85rem', color: '#34d399', marginTop: '0.5rem' }}>{msg}</div>}
      </div>

      {/* Category Breakdown Progress Bars */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.5rem'
      }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <BarChart2 size={20} color="var(--primary)" /> Complaints by Maintenance Category
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {Object.keys(byCategory).length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No categorized complaints recorded yet.</div>
          ) : (
            Object.entries(byCategory).map(([catName, count]) => {
              const percentage = totalComplaints > 0 ? Math.round((count / totalComplaints) * 100) : 0;
              return (
                <div key={catName}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{catName}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{count} issues ({percentage}%)</span>
                  </div>
                  <div style={{ height: '8px', background: 'var(--bg-surface)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${percentage}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, var(--primary) 0%, #8b5cf6 100%)',
                      borderRadius: '999px',
                      transition: 'width 0.5s ease'
                    }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
