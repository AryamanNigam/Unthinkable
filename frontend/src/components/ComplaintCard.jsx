import React, { useState } from 'react';
import { AlertTriangle, Clock, History, CheckCircle2, ChevronRight, User } from 'lucide-react';

export default function ComplaintCard({ complaint, user, onUpdatePriority, onUpdateStatus, onViewHistory }) {
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState(complaint.status);
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const handlePriorityChange = (e) => {
    const priority = e.target.value;
    onUpdatePriority(complaint.id, priority);
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    await onUpdateStatus(complaint.id, newStatus, statusNote);
    setUpdating(false);
    setShowStatusModal(false);
    setStatusNote('');
  };

  return (
    <div className={`card ${complaint.isOverdue ? 'is-overdue' : ''}`}>
      {complaint.isOverdue && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.15)',
          color: '#f87171',
          borderBottom: '1px solid rgba(239, 68, 68, 0.3)',
          padding: '0.4rem 0.85rem',
          margin: '-1.5rem -1.5rem 1rem -1.5rem',
          fontSize: '0.75rem',
          fontWeight: '700',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}>
          <AlertTriangle size={14} className="badge-overdue" style={{ animation: 'none' }} />
          OVERDUE COMPLAINT (Open past configurable threshold)
        </div>
      )}

      <div className="card-header">
        <div>
          <span className="category-pill">{complaint.category}</span>
          <h3 className="card-title">{complaint.title}</h3>
        </div>
        <span className={`badge badge-${complaint.status.toLowerCase().replace(' ', '-')}`}>
          {complaint.status}
        </span>
      </div>

      <p className="card-description">
        {complaint.description}
      </p>

      {complaint.photoUrl && (
        <div className="photo-thumbnail-container" onClick={() => onViewHistory(complaint)}>
          <img src={complaint.photoUrl} alt="Photo attachment" className="photo-thumbnail" />
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Priority:</span>
          {user?.role === 'ADMIN' ? (
            <select
              value={complaint.priority}
              onChange={handlePriorityChange}
              style={{
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                padding: '2px 6px',
                fontSize: '0.75rem',
                fontWeight: '600'
              }}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          ) : (
            <span className={`priority-tag priority-${complaint.priority.toLowerCase()}`}>
              {complaint.priority}
            </span>
          )}
        </div>

        <button
          className="btn btn-outline btn-sm"
          onClick={() => onViewHistory(complaint)}
          style={{ fontSize: '0.75rem' }}
        >
          <History size={14} /> Full History ({complaint.historyLogs?.length || 0})
        </button>
      </div>

      <div className="card-meta">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <User size={13} /> {complaint.resident?.name || 'Resident'} ({complaint.resident?.flatNumber || 'N/A'})
        </div>
        <div>
          {new Date(complaint.createdAt).toLocaleDateString()}
        </div>
      </div>

      {user?.role === 'ADMIN' && (
        <div style={{ marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border-color)' }}>
          <button
            className="btn btn-primary btn-sm"
            style={{ width: '100%' }}
            onClick={() => {
              setNewStatus(complaint.status);
              setShowStatusModal(true);
            }}
          >
            Update Complaint Status
          </button>
        </div>
      )}

      {/* Admin Status Change Modal */}
      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Update Status & Notify Resident</div>
              <button className="close-btn" onClick={() => setShowStatusModal(false)}>&times;</button>
            </div>

            <form onSubmit={handleStatusSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Select New Status *
                </label>
                <select
                  className="form-control"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved (Closes Complaint)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Status Change Notes / Instructions (Optional)
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="e.g. Technician assigned. Plumber visit scheduled for tomorrow 11 AM..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
                <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
                  An automated status update email will be sent to <strong>{complaint.resident?.email}</strong>.
                </small>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Saving...' : 'Save & Send Email Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
