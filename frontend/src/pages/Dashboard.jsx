import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import Header from '../components/Header';
import StatsCards from '../components/StatsCards';
import LeadForm from '../components/LeadForm';
import LeadsTable from '../components/LeadsTable';
import LeadDetailModal from '../components/LeadDetailModal';
import { checkApiHealth, extractApiError, fetchLeads } from '../services/api';

export default function Dashboard() {
  const [allLeads, setAllLeads] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [selectedPriority, setSelectedPriority] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLead, setSelectedLead] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [apiError, setApiError] = useState('');

  const loadDashboardData = useCallback(
    async (priority = selectedPriority, { silent = false } = {}) => {
      if (!silent) {
        setIsLoading(true);
      }
      setIsRefreshing(true);
      setApiError('');

      try {
        await checkApiHealth();
        setIsOnline(true);

        const [allData, priorityData] = await Promise.all([
          fetchLeads({ priority: 'All' }),
          priority === 'All' ? Promise.resolve(null) : fetchLeads({ priority }),
        ]);

        setAllLeads(allData);
        setFilteredLeads(priority === 'All' ? allData : priorityData);
      } catch (error) {
        setIsOnline(false);
        setApiError(extractApiError(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [selectedPriority]
  );

  useEffect(() => {
    loadDashboardData(selectedPriority);
  }, [selectedPriority, loadDashboardData]);

  const stats = useMemo(() => {
    return allLeads.reduce(
      (acc, lead) => {
        acc.total += 1;
        if (lead.priority === 'High') acc.high += 1;
        else if (lead.priority === 'Medium') acc.medium += 1;
        else if (lead.priority === 'Low') acc.low += 1;
        return acc;
      },
      { total: 0, high: 0, medium: 0, low: 0 }
    );
  }, [allLeads]);

  const handlePriorityChange = (nextPriority) => {
    setSelectedPriority(nextPriority);
  };

  const handleLeadCreated = async () => {
    await loadDashboardData(selectedPriority, { silent: true });
  };

  const handleLeadUpdated = (updatedLead) => {
    setSelectedLead(updatedLead);
    setAllLeads((prev) =>
      prev.map((item) => (item.id === updatedLead.id ? updatedLead : item))
    );
    setFilteredLeads((prev) =>
      prev.map((item) => (item.id === updatedLead.id ? updatedLead : item))
    );
  };

  return (
    <div className="app-shell">
      <Header
        isOnline={isOnline}
        isRefreshing={isRefreshing}
        onRefresh={() => loadDashboardData(selectedPriority, { silent: true })}
        highPriorityCount={stats.high}
      />

      <main className="main-content">
        <div className="container">
          {apiError && (
            <div className="alert-banner error" role="alert">
              <div className="alert-left">
                <AlertCircle size={18} />
                <span>{apiError}</span>
              </div>
              <button
                type="button"
                className="alert-close"
                onClick={() => setApiError('')}
                aria-label="Dismiss error message"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <StatsCards stats={stats} isLoading={isLoading} />

          <div className="dashboard-grid">
            <LeadForm onLeadCreated={handleLeadCreated} />

            <LeadsTable
              leads={filteredLeads}
              selectedPriority={selectedPriority}
              onPriorityChange={handlePriorityChange}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              isLoading={isLoading}
              onSelectLead={setSelectedLead}
            />
          </div>
        </div>
      </main>

      <LeadDetailModal
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onLeadUpdated={handleLeadUpdated}
      />
    </div>
  );
}
