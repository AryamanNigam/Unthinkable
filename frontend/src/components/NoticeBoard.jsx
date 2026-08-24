import React, { useState, useEffect } from 'react';
import { Bell, Pin, PlusCircle, Trash2, Send, AlertCircle, Sparkles } from 'lucide-react';

export default function NoticeBoard({ token, user }) {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isImportant, setIsImportant] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchNotices = async () => {
    try {
      const res = await fetch('/api/notices', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setNotices(data.notices || []);
      }
    } catch (err) {
      console.error('Fetch notices error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchNotices();
  }, [token]);

  const handlePostNotice = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/notices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title, content, isImportant })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to post notice');

      setTitle('');
      setContent('');
      setIsImportant(false);
      setShowAddModal(false);
      setMessage(isImportant ? 'Notice posted and email broadcast sent to all residents!' : 'Notice posted successfully!');
      fetchNotices();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNotice = async (id) => {
    if (!window.confirm('Are you sure you want to delete this notice?')) return;
    try {
      const res = await fetch(`/api/notices/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchNotices();
      }
    } catch (err) {
      console.error('Delete notice error:', err);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Society Notice Board</h1>
          <p>Official announcements, maintenance updates, and important society news.</p>
        </div>

        {user?.role === 'ADMIN' && (
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <PlusCircle size={18} /> Post New Notice
          </button>
        )}
      </div>

      {message && (
        <div style={{
          background: 'rgba(16, 185, 129, 0.15)',
          color: '#34d399',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          padding: '0.85rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          marginBottom: '1.5rem',
          fontSize: '0.9rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <Sparkles size={18} /> {message}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
          Loading society notices...
        </div>
      ) : notices.length === 0 ? (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px dashed var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: '3rem',
          textAlign: 'center',
          color: 'var(--text-muted)'
        }}>
          <Bell size={36} style={{ marginBottom: '1rem', opacity: 0.5 }} />
          <h3>No Notices Posted Yet</h3>
          <p>Important announcements from the admin will appear here.</p>
        </div>
      ) : (
        <div>
          {notices.map((notice) => (
            <div key={notice.id} className={`notice-card ${notice.isImportant ? 'important' : ''}`}>
              {notice.isImportant && (
                <div className="notice-pinned-tag">
                  <Pin size={14} /> Pinned Important Announcement
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
                  {notice.title}
                </h3>
                {user?.role === 'ADMIN' && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteNotice(notice.id)}
                    title="Delete notice"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: '0.85rem 0', whiteSpace: 'pre-line', lineHeight: '1.6' }}>
                {notice.content}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', marginTop: '1rem' }}>
                <div>Posted by: <strong>{notice.createdBy?.name || 'Admin'}</strong></div>
                <div>{new Date(notice.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Notice Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Broadcast Society Notice</div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>&times;</button>
            </div>

            {error && (
              <div style={{ background: 'var(--danger-bg)', color: '#f87171', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.85rem' }}>
                {error}
              </div>
            )}

            <form onSubmit={handlePostNotice} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Notice Title *
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Elevator Maintenance Scheduled"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Announcement Details *
                </label>
                <textarea
                  className="form-control"
                  rows={5}
                  placeholder="Enter full notice message..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
              </div>

              <div style={{
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                <input
                  type="checkbox"
                  id="important-checkbox"
                  checked={isImportant}
                  onChange={(e) => setIsImportant(e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="important-checkbox" style={{ fontSize: '0.85rem', cursor: 'pointer', color: '#fbbf24', fontWeight: '600' }}>
                  Mark as Important (Pins to top & sends email alert to ALL residents)
                </label>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Posting...' : 'Post Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
