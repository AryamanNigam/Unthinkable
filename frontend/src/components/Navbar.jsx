import React from 'react';
import { Wrench, Shield, User, LogOut, Mail, Bell, LayoutDashboard, PlusCircle } from 'lucide-react';

export default function Navbar({ user, activeTab, setActiveTab, onOpenAuth, onLogout, onOpenEmailOutbox, onOpenRaiseModal }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="logo-brand">
          <div className="logo-icon">
            <Wrench size={22} />
          </div>
          <div>
            <span>Society Care</span>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '500' }}>
              Apartment Maintenance & Notices
            </div>
          </div>
        </div>

        {user ? (
          <nav className="nav-tabs">
            {user.role === 'ADMIN' ? (
              <>
                <button
                  className={`nav-tab-btn ${activeTab === 'admin-complaints' ? 'active' : ''}`}
                  onClick={() => setActiveTab('admin-complaints')}
                >
                  <Wrench size={16} /> Complaints Queue
                </button>
                <button
                  className={`nav-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                >
                  <LayoutDashboard size={16} /> Analytics Dashboard
                </button>
              </>
            ) : (
              <>
                <button
                  className={`nav-tab-btn ${activeTab === 'my-complaints' ? 'active' : ''}`}
                  onClick={() => setActiveTab('my-complaints')}
                >
                  <Wrench size={16} /> My Complaints
                </button>
              </>
            )}

            <button
              className={`nav-tab-btn ${activeTab === 'notices' ? 'active' : ''}`}
              onClick={() => setActiveTab('notices')}
            >
              <Bell size={16} /> Notice Board
            </button>
          </nav>
        ) : null}

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {user && user.role === 'RESIDENT' && (
            <button className="btn btn-primary btn-sm" onClick={onOpenRaiseModal}>
              <PlusCircle size={16} /> Raise Complaint
            </button>
          )}

          {user && user.role === 'ADMIN' && (
            <button
              className="btn btn-outline btn-sm"
              onClick={onOpenEmailOutbox}
              title="View Email Notifications Log"
            >
              <Mail size={16} /> Email Outbox Log
            </button>
          )}

          {user ? (
            <div className="user-profile-badge">
              <div className="user-info">
                <div className="user-name">{user.name}</div>
                <div className="user-meta">
                  Flat {user.flatNumber} • <span className={`role-tag ${user.role.toLowerCase()}`}>{user.role}</span>
                </div>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={onLogout}
                title="Logout"
                style={{ padding: '0.4rem 0.6rem' }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button className="btn btn-primary" onClick={onOpenAuth}>
              <User size={16} /> Login / Register
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
