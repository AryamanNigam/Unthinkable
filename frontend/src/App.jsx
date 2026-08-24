import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LoginRegisterModal from './components/LoginRegisterModal';
import RaiseComplaintModal from './components/RaiseComplaintModal';
import ComplaintHistoryModal from './components/ComplaintHistoryModal';
import ComplaintCard from './components/ComplaintCard';
import NoticeBoard from './components/NoticeBoard';
import DashboardAnalytics from './components/DashboardAnalytics';
import EmailOutboxModal from './components/EmailOutboxModal';
import { Filter, Search, PlusCircle, AlertTriangle, ShieldCheck, UserCheck, Wrench, Sparkles } from 'lucide-react';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('society_token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('society_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('my-complaints');
  const [complaints, setComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  // Filters
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isRaiseOpen, setIsRaiseOpen] = useState(false);
  const [isEmailOutboxOpen, setIsEmailOutboxOpen] = useState(false);
  const [selectedHistoryComplaint, setSelectedHistoryComplaint] = useState(null);

  // Auto set active tab based on role
  useEffect(() => {
    if (user) {
      if (user.role === 'ADMIN' && activeTab === 'my-complaints') {
        setActiveTab('admin-complaints');
      } else if (user.role === 'RESIDENT' && (activeTab === 'admin-complaints' || activeTab === 'dashboard')) {
        setActiveTab('my-complaints');
      }
    }
  }, [user]);

  // Fetch Complaints
  const fetchComplaints = async () => {
    if (!token || !user) return;
    setLoadingComplaints(true);

    try {
      let url = '/api/complaints/my';
      if (user.role === 'ADMIN') {
        const params = new URLSearchParams();
        if (filterCategory !== 'ALL') params.append('category', filterCategory);
        if (filterStatus !== 'ALL') params.append('status', filterStatus);
        if (searchQuery) params.append('search', searchQuery);
        if (overdueOnly) params.append('overdueOnly', 'true');
        url = `/api/complaints/all?${params.toString()}`;
      }

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setComplaints(data.complaints || []);
      }
    } catch (err) {
      console.error('Fetch complaints error:', err);
    } finally {
      setLoadingComplaints(false);
    }
  };

  useEffect(() => {
    if (token && user && (activeTab === 'my-complaints' || activeTab === 'admin-complaints')) {
      fetchComplaints();
    }
  }, [token, user, activeTab, filterCategory, filterStatus, searchQuery, overdueOnly]);

  const handleLoginSuccess = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('society_token', newToken);
    localStorage.setItem('society_user', JSON.stringify(newUser));
    setActiveTab(newUser.role === 'ADMIN' ? 'admin-complaints' : 'my-complaints');
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('society_token');
    localStorage.removeItem('society_user');
    setComplaints([]);
  };

  const handleUpdatePriority = async (id, priority) => {
    try {
      const res = await fetch(`/api/complaints/${id}/priority`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ priority })
      });
      if (res.ok) {
        fetchComplaints();
      }
    } catch (err) {
      console.error('Update priority error:', err);
    }
  };

  const handleUpdateStatus = async (id, status, note) => {
    try {
      const res = await fetch(`/api/complaints/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status, note })
      });
      if (res.ok) {
        fetchComplaints();
      }
    } catch (err) {
      console.error('Update status error:', err);
    }
  };

  const handleComplaintCreated = () => {
    fetchComplaints();
    setActiveTab('my-complaints');
  };

  return (
    <div className="app-container">
      <Navbar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
        onOpenEmailOutbox={() => setIsEmailOutboxOpen(true)}
        onOpenRaiseModal={() => setIsRaiseOpen(true)}
      />

      <main className="main-wrapper">
        {!user ? (
          /* Welcome Banner for Guest Users */
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '80px',
              height: '80px',
              background: 'linear-gradient(135deg, var(--primary), #8b5cf6)',
              borderRadius: 'var(--radius-xl)',
              color: '#fff',
              marginBottom: '1.5rem',
              boxShadow: '0 10px 30px var(--primary-glow)'
            }}>
              <Wrench size={40} />
            </div>

            <h1 style={{ fontSize: '2.5rem', fontWeight: '800', letterSpacing: '-0.02em', marginBottom: '1rem' }}>
              Apartment Maintenance & Complaint Platform
            </h1>
            <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', maxWidth: '640px', margin: '0 auto 2.5rem auto', lineHeight: '1.6' }}>
              Streamlined maintenance requests, photo attachments, transparent status lifecycle auditing, automated resident email updates, and society notice board.
            </p>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" style={{ padding: '0.8rem 1.75rem', fontSize: '1rem' }} onClick={() => setIsAuthOpen(true)}>
                Get Started / Sign In
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* TABS CONTENT */}
            {activeTab === 'my-complaints' && (
              <div>
                <div className="page-header">
                  <div className="page-title-group">
                    <h1>My Complaints & Service Requests</h1>
                    <p>Track progress, view photo updates, and inspect full status change timelines.</p>
                  </div>

                  <button className="btn btn-primary" onClick={() => setIsRaiseOpen(true)}>
                    <PlusCircle size={18} /> Raise New Complaint
                  </button>
                </div>

                {loadingComplaints ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
                    Fetching your complaints...
                  </div>
                ) : complaints.length === 0 ? (
                  <div style={{
                    background: 'var(--bg-card)',
                    border: '1px dashed var(--border-color)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '3rem',
                    textAlign: 'center',
                    color: 'var(--text-muted)'
                  }}>
                    <Wrench size={36} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                    <h3>No Complaints Raised Yet</h3>
                    <p>Click "Raise New Complaint" to log a maintenance issue for your apartment.</p>
                  </div>
                ) : (
                  <div className="cards-grid">
                    {complaints.map((c) => (
                      <ComplaintCard
                        key={c.id}
                        complaint={c}
                        user={user}
                        onUpdatePriority={handleUpdatePriority}
                        onUpdateStatus={handleUpdateStatus}
                        onViewHistory={(comp) => setSelectedHistoryComplaint(comp)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'admin-complaints' && (
              <div>
                <div className="page-header">
                  <div className="page-title-group">
                    <h1>Society Complaints Queue (Admin)</h1>
                    <p>Manage resident complaints, assign priority, trigger status updates, and track overdue SLA items.</p>
                  </div>
                </div>

                {/* Toolbar Filters */}
                <div className="toolbar">
                  <div className="search-input-group">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Search title, description, resident name or flat..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Filter size={16} color="var(--text-muted)" />
                    <select
                      className="form-control"
                      style={{ width: 'auto' }}
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                    >
                      <option value="ALL">All Categories</option>
                      <option value="Plumbing">Plumbing</option>
                      <option value="Electrical">Electrical</option>
                      <option value="Elevator">Elevator</option>
                      <option value="Security">Security</option>
                      <option value="Sanitation">Sanitation</option>
                      <option value="General">General</option>
                    </select>

                    <select
                      className="form-control"
                      style={{ width: 'auto' }}
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: '#f87171', fontWeight: '700', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={overdueOnly}
                      onChange={(e) => setOverdueOnly(e.target.checked)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <AlertTriangle size={15} /> Show Overdue Only
                  </label>
                </div>

                {loadingComplaints ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
                    Loading complaints queue...
                  </div>
                ) : complaints.length === 0 ? (
                  <div style={{
                    background: 'var(--bg-card)',
                    border: '1px dashed var(--border-color)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '3rem',
                    textAlign: 'center',
                    color: 'var(--text-muted)'
                  }}>
                    <h3>No complaints match your selected filters</h3>
                  </div>
                ) : (
                  <div className="cards-grid">
                    {complaints.map((c) => (
                      <ComplaintCard
                        key={c.id}
                        complaint={c}
                        user={user}
                        onUpdatePriority={handleUpdatePriority}
                        onUpdateStatus={handleUpdateStatus}
                        onViewHistory={(comp) => setSelectedHistoryComplaint(comp)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notices' && (
              <NoticeBoard token={token} user={user} />
            )}

            {activeTab === 'dashboard' && user?.role === 'ADMIN' && (
              <DashboardAnalytics token={token} />
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <LoginRegisterModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      <RaiseComplaintModal
        isOpen={isRaiseOpen}
        onClose={() => setIsRaiseOpen(false)}
        token={token}
        onComplaintCreated={handleComplaintCreated}
      />

      <ComplaintHistoryModal
        complaint={selectedHistoryComplaint}
        isOpen={Boolean(selectedHistoryComplaint)}
        onClose={() => setSelectedHistoryComplaint(null)}
      />

      <EmailOutboxModal
        token={token}
        isOpen={isEmailOutboxOpen}
        onClose={() => setIsEmailOutboxOpen(false)}
      />
    </div>
  );
}
