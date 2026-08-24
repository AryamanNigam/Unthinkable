import React from 'react';
import { Clock, User, Shield, AlertTriangle, FileText, CheckCircle2, Circle } from 'lucide-react';

export default function ComplaintHistoryModal({ complaint, isOpen, onClose }) {
  if (!isOpen || !complaint) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Complaint ID: #{complaint.id.slice(0, 8)}</div>
            <div className="modal-title" style={{ marginTop: '0.2rem' }}>{complaint.title}</div>
          </div>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>

        {/* Complaint Summary Card */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '1.25rem',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <span className="category-pill">{complaint.category}</span>
            <span className={`priority-tag priority-${complaint.priority.toLowerCase()}`}>
              Priority: {complaint.priority}
            </span>
            <span className={`badge badge-${complaint.status.toLowerCase().replace(' ', '-')}`}>
              {complaint.status}
            </span>
            {complaint.isOverdue && (
              <span className="badge badge-overdue">
                <AlertTriangle size={12} /> OVERDUE
              </span>
            )}
          </div>

          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', whiteSpace: 'pre-line' }}>
            {complaint.description}
          </p>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
            <div><strong>Raised By:</strong> {complaint.resident?.name || 'Resident'} ({complaint.resident?.flatNumber || 'N/A'})</div>
            <div><strong>Date:</strong> {new Date(complaint.createdAt).toLocaleString()}</div>
          </div>

          {complaint.photoUrl && (
            <div style={{ marginTop: '1rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Attached Photo:</div>
              <img
                src={complaint.photoUrl}
                alt="Complaint attachment"
                style={{ width: '100%', maxHeight: '240px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}
              />
            </div>
          )}
        </div>

        {/* Timeline section */}
        <h4 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Clock size={18} color="var(--primary)" /> Status Change History & Audit Logs
        </h4>

        <div className="timeline">
          {complaint.historyLogs && complaint.historyLogs.length > 0 ? (
            complaint.historyLogs.map((log) => (
              <div key={log.id} className="timeline-item">
                <div className="timeline-dot" style={{
                  background: log.status === 'Resolved' ? 'var(--success)' : log.status === 'In Progress' ? 'var(--warning)' : 'var(--primary)'
                }} />
                <div className="timeline-box">
                  <div className="timeline-header">
                    <div>
                      <span className={`badge badge-${log.status.toLowerCase().replace(' ', '-')}`}>
                        {log.status}
                      </span>
                    </div>
                    <span className="timeline-time">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    {log.actorRole === 'ADMIN' ? <Shield size={14} color="#a78bfa" /> : <User size={14} color="#60a5fa" />}
                    Updated by <strong>{log.actorName}</strong> ({log.actorRole})
                  </div>

                  {log.note && (
                    <div className="timeline-note">
                      "{log.note}"
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No history records available.</div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
