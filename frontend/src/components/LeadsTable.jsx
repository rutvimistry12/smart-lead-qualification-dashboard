import {
  Eye,
  Inbox,
  Loader2,
  Search,
  Table2,
  X,
} from 'lucide-react';

const PRIORITY_OPTIONS = ['All', 'High', 'Medium', 'Low'];

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function LeadsTable({
  leads,
  selectedPriority,
  onPriorityChange,
  searchQuery,
  onSearchChange,
  isLoading,
  onSelectLead,
}) {
  const normalizedSearch = searchQuery.trim().toLowerCase();

  const displayedLeads = normalizedSearch
    ? leads.filter(
        (lead) =>
          lead.name.toLowerCase().includes(normalizedSearch) ||
          lead.email.toLowerCase().includes(normalizedSearch)
      )
    : leads;

  return (
    <section className="card" aria-labelledby="leads-table-title">
      <div className="card-header">
        <div className="card-title-group">
          <div className="card-title-icon" aria-hidden="true">
            <Table2 size={18} />
          </div>
          <div>
            <h2 id="leads-table-title" className="card-title">
              Qualified Leads Pipeline
            </h2>
            <p className="card-subtitle">
              {isLoading
                ? 'Loading leads...'
                : `Showing ${displayedLeads.length} ${
                    displayedLeads.length === 1 ? 'lead' : 'leads'
                  }${selectedPriority !== 'All' ? ` (${selectedPriority} priority)` : ''}`}
            </p>
          </div>
        </div>
        <div className="threshold-legend">
          <span>High &ge; 40</span>
          <span>&middot;</span>
          <span>Medium 20–39</span>
          <span>&middot;</span>
          <span>Low &lt; 20</span>
        </div>
      </div>

      <div className="leads-controls">
        <div className="filter-pills" role="group" aria-label="Filter leads by priority">
          {PRIORITY_OPTIONS.map((option) => {
            const isActive = selectedPriority === option;
            const variantClass = option !== 'All' ? option.toLowerCase() : '';
            return (
              <button
                key={option}
                type="button"
                className={`filter-pill ${variantClass} ${isActive ? 'active' : ''}`}
                onClick={() => onPriorityChange(option)}
                aria-pressed={isActive}
              >
                {option}
              </button>
            );
          })}
        </div>

        <div className="search-box">
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            type="text"
            className="search-input"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search leads by name or email"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="state-panel">
          <div className="state-icon">
            <Loader2 size={22} className="spin" />
          </div>
          <h3 className="state-title">Loading leads from database...</h3>
          <p className="state-desc">
            Fetching the latest customer inquiries and qualification scores.
          </p>
        </div>
      ) : displayedLeads.length === 0 ? (
        <div className="state-panel">
          <div className="state-icon">
            <Inbox size={22} />
          </div>
          <h3 className="state-title">No leads found</h3>
          <p className="state-desc">
            {normalizedSearch || selectedPriority !== 'All'
              ? 'No leads match your current filter or search criteria. Try clearing filters.'
              : 'Submit your first lead using the form on the left to see automatic scoring and prioritization.'}
          </p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="leads-table">
            <thead>
              <tr>
                <th>Lead ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Company</th>
                <th>Score</th>
                <th>Priority</th>
                <th>Created Date</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {displayedLeads.map((lead) => {
                const priorityClass = lead.priority.toLowerCase();
                const scorePercent = Math.min(100, Math.round((lead.score / 60) * 100));
                return (
                  <tr
                    key={lead.id}
                    onClick={() => onSelectLead(lead)}
                    title="Click to view full inquiry details"
                  >
                    <td className="lead-id-cell">#{lead.id}</td>
                    <td>
                      <div className="lead-person">
                        <span className={`lead-avatar ${priorityClass}`} aria-hidden="true">
                          {getInitials(lead.name)}
                        </span>
                        <span className="lead-name">{lead.name}</span>
                      </div>
                    </td>
                    <td className="lead-email">{lead.email}</td>
                    <td className="lead-company">
                      {lead.company ? (
                        lead.company
                      ) : (
                        <span className="muted-empty">Not provided</span>
                      )}
                    </td>
                    <td>
                      <div className="score-cell">
                        <span>{lead.score}</span>
                        <div className="score-bar-track" aria-hidden="true">
                          <div
                            className={`score-bar-fill ${priorityClass}`}
                            style={{ width: `${scorePercent}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`priority-badge ${priorityClass}`}>
                        <span className="badge-dot" />
                        {lead.priority}
                      </span>
                    </td>
                    <td className="date-cell">{formatDate(lead.created_at)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-view-details"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLead(lead);
                        }}
                      >
                        <Eye size={14} />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
