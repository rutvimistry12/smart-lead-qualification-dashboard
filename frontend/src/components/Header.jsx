import { Activity, Flame, RefreshCw } from 'lucide-react';

function BrandLogo() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="brand-logo-svg"
    >
      <defs>
        <linearGradient id="logoBg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="55%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id="logoBolt" x1="12" y1="12" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="41" height="41" rx="12" fill="url(#logoBg)" />
      <rect
        x="1.5"
        y="1.5"
        width="41"
        height="41"
        rx="12"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.5"
      />
      {/* Funnel / Qualification Signal Arcs */}
      <path
        d="M11 15.5H33L25.5 24.5V31.5L18.5 28.5V24.5L11 15.5Z"
        fill="url(#logoBolt)"
        fillOpacity="0.95"
      />
      {/* Priority Spark / Qualification Node */}
      <circle cx="32.5" cy="11.5" r="4" fill="#34D399" stroke="#0F172A" strokeWidth="1.5" />
    </svg>
  );
}

export default function Header({ isOnline, isRefreshing, onRefresh, highPriorityCount = 0 }) {
  return (
    <header className="top-header">
      <div className="container header-inner">
        <div className="brand-group">
          <div className="brand-logo-wrap">
            <BrandLogo />
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">Smart Lead Qualification Dashboard</h1>
              <span className="brand-pill">LeadPulse CRM</span>
            </div>
            <p className="brand-subtitle">
              Manage, track, and prioritize customer inquiries.
            </p>
          </div>
        </div>

        <div className="header-actions">
          {highPriorityCount > 0 && (
            <div className="header-urgent-pill" title="High priority leads requiring attention">
              <Flame size={14} />
              <span>{highPriorityCount} High Priority</span>
            </div>
          )}

          <div className="status-pill" title="Backend API connection status">
            <span className={`status-dot ${isOnline ? '' : 'offline'}`} />
            <Activity size={14} />
            <span>{isOnline ? 'API Connected' : 'API Offline'}</span>
          </div>

          <button
            type="button"
            className="btn-refresh-header"
            onClick={onRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw size={15} className={isRefreshing ? 'spin' : ''} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
