import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Minus,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { extractApiError, generateLeadSummary } from '../services/api';
import { formatDate, getInitials } from './LeadsTable';

export default function LeadDetailModal({ lead, onClose, onLeadUpdated }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  useEffect(() => {
    setSummaryError('');
    setIsGenerating(false);
  }, [lead?.id]);

  useEffect(() => {
    if (!lead) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lead, onClose]);

  if (!lead) return null;

  const priorityClass = lead.priority.toLowerCase();
  const hasUrgent = /\burgent\b/i.test(lead.message || '');
  const hasCompany = Boolean(lead.company && lead.company.trim());

  const handleGenerateSummary = async () => {
    setIsGenerating(true);
    setSummaryError('');
    try {
      const updatedLead = await generateLeadSummary(lead.id);
      if (onLeadUpdated) {
        onLeadUpdated(updatedLead);
      }
    } catch (error) {
      setSummaryError(
        extractApiError(error, 'Failed to generate AI lead summary.')
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-detail-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="lead-person">
            <span className={`lead-avatar lg ${priorityClass}`} aria-hidden="true">
              {getInitials(lead.name)}
            </span>
            <div>
              <h2 id="lead-detail-title" className="modal-title">
                {lead.name}
              </h2>
              <span className="modal-subtitle">
                Lead #{lead.id} &middot; {formatDate(lead.created_at)}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close lead details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-meta-grid">
            <div className="detail-item">
              <div className="detail-label">Email Address</div>
              <div className="detail-value">{lead.email}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Company</div>
              <div className="detail-value">
                {hasCompany ? lead.company : 'Not provided'}
              </div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Qualification Priority</div>
              <div className="detail-value">
                <span className={`priority-badge ${priorityClass}`}>
                  <span className="badge-dot" />
                  {lead.priority} Priority
                </span>
              </div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Total Lead Score</div>
              <div className="detail-value">{lead.score} / 60 pts</div>
            </div>
          </div>

          <div className="ai-summary-card">
            <div className="ai-summary-header">
              <div className="ai-summary-title">
                <Sparkles size={15} />
                <span>AI Lead Summary</span>
              </div>
              <button
                type="button"
                className="btn-ai-summary"
                onClick={handleGenerateSummary}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={14} className="spin" />
                    <span>Summarizing...</span>
                  </>
                ) : lead.ai_summary ? (
                  <>
                    <RefreshCw size={13} />
                    <span>Regenerate</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    <span>Generate AI Summary</span>
                  </>
                )}
              </button>
            </div>

            {summaryError && (
              <div className="form-feedback error" role="alert">
                <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{summaryError}</span>
              </div>
            )}

            {lead.ai_summary ? (
              <p className="ai-summary-text">{lead.ai_summary}</p>
            ) : (
              <p className="ai-summary-placeholder">
                Click &ldquo;Generate AI Summary&rdquo; to create an instant sales brief using your configured LLM API.
              </p>
            )}
          </div>

          <div>
            <div className="detail-label" style={{ marginBottom: 8 }}>
              Score Breakdown
            </div>
            <div className="breakdown-list">
              <div className="breakdown-row matched">
                <span className="breakdown-status">
                  <Check size={14} /> Valid email address
                </span>
                <strong>+10 pts</strong>
              </div>
              <div className={`breakdown-row ${hasCompany ? 'matched' : ''}`}>
                <span className="breakdown-status">
                  {hasCompany ? <Check size={14} /> : <Minus size={14} />} Company name provided
                </span>
                <strong>{hasCompany ? '+20 pts' : '+0 pts'}</strong>
              </div>
              <div className={`breakdown-row ${hasUrgent ? 'matched' : ''}`}>
                <span className="breakdown-status">
                  {hasUrgent ? <Check size={14} /> : <Minus size={14} />} Message contains &ldquo;urgent&rdquo;
                </span>
                <strong>{hasUrgent ? '+30 pts' : '+0 pts'}</strong>
              </div>
            </div>
          </div>

          <div>
            <div className="detail-label" style={{ marginBottom: 6 }}>
              Full Inquiry Message
            </div>
            <div className="detail-message-box">{lead.message}</div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
