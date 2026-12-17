import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  PlusCircle,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { createLead, extractApiError } from '../services/api';

const INITIAL_FORM = {
  name: '',
  email: '',
  company: '',
  message: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function LeadForm({ onLeadCreated }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const livePreview = useMemo(() => {
    const emailValid = EMAIL_REGEX.test(formData.email.trim());
    const hasCompany = Boolean(formData.company.trim());
    const hasUrgent = /\burgent\b/i.test(formData.message);

    const score = (hasUrgent ? 30 : 0) + (hasCompany ? 20 : 0) + (emailValid ? 10 : 0);
    const priority = score >= 40 ? 'High' : score >= 20 ? 'Medium' : 'Low';

    return { score, priority, emailValid, hasCompany, hasUrgent };
  }, [formData.email, formData.company, formData.message]);

  const validate = () => {
    const nextErrors = {};
    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedMessage = formData.message.trim();

    if (!trimmedName) {
      nextErrors.name = 'Full name is required.';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address (e.g. name@company.com).';
    }

    if (!trimmedMessage) {
      nextErrors.message = 'Inquiry message is required.';
    } else if (trimmedMessage.length < 5) {
      nextErrors.message = 'Inquiry message must be at least 5 characters.';
    }

    return nextErrors;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (feedback) {
      setFeedback(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback({
        type: 'error',
        message: 'Please fix the highlighted fields before submitting.',
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const createdLead = await createLead({
        name: formData.name.trim(),
        email: formData.email.trim(),
        company: formData.company.trim(),
        message: formData.message.trim(),
      });

      setFormData(INITIAL_FORM);
      setErrors({});
      setFeedback({
        type: 'success',
        message: `Lead #${createdLead.id} submitted — Score: ${createdLead.score} (${createdLead.priority} Priority).`,
      });

      if (onLeadCreated) {
        await onLeadCreated(createdLead);
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        message: extractApiError(error, 'Failed to submit lead. Please try again.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="card" aria-labelledby="lead-form-title">
      <div className="card-header">
        <div className="card-title-group">
          <div className="card-title-icon" aria-hidden="true">
            <PlusCircle size={18} />
          </div>
          <div>
            <h2 id="lead-form-title" className="card-title">
              Submit New Lead
            </h2>
            <p className="card-subtitle">
              Real-time scoring &amp; automatic prioritization
            </p>
          </div>
        </div>
      </div>

      <div className="card-body">
        <form className="lead-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="lead-name">
              <span>
                Full Name<span className="required-mark">*</span>
              </span>
            </label>
            <div className="input-with-icon">
              <User size={15} className="input-icon" aria-hidden="true" />
              <input
                id="lead-name"
                name="name"
                type="text"
                className={`form-input has-icon ${errors.name ? 'has-error' : ''}`}
                placeholder="e.g. Sarah Jenkins"
                value={formData.name}
                onChange={handleChange}
                disabled={isSubmitting}
                autoComplete="name"
              />
            </div>
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="lead-email">
              <span>
                Email Address<span className="required-mark">*</span>
              </span>
            </label>
            <div className="input-with-icon">
              <Mail size={15} className="input-icon" aria-hidden="true" />
              <input
                id="lead-email"
                name="email"
                type="email"
                className={`form-input has-icon ${errors.email ? 'has-error' : ''}`}
                placeholder="e.g. sarah@company.com"
                value={formData.email}
                onChange={handleChange}
                disabled={isSubmitting}
                autoComplete="email"
              />
            </div>
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="lead-company">
              <span>Company Name</span>
              <span className="optional-tag">Optional · +20 pts</span>
            </label>
            <div className="input-with-icon">
              <Building2 size={15} className="input-icon" aria-hidden="true" />
              <input
                id="lead-company"
                name="company"
                type="text"
                className="form-input has-icon"
                placeholder="e.g. Acme Technologies"
                value={formData.company}
                onChange={handleChange}
                disabled={isSubmitting}
                autoComplete="organization"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="lead-message">
              <span>
                Inquiry Message<span className="required-mark">*</span>
              </span>
            </label>
            <div className="input-with-icon textarea-wrap">
              <MessageSquare size={15} className="input-icon textarea-icon" aria-hidden="true" />
              <textarea
                id="lead-message"
                name="message"
                className={`form-textarea has-icon ${errors.message ? 'has-error' : ''}`}
                placeholder="Describe the customer's inquiry, timeline, or urgent needs..."
                value={formData.message}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </div>
            {errors.message && <span className="field-error">{errors.message}</span>}
          </div>

          <div className="scoring-preview-box">
            <div className="scoring-preview-top">
              <span className="scoring-preview-label">
                <Sparkles size={14} />
                Estimated Score
              </span>
              <div className="scoring-preview-value">
                <strong>{livePreview.score} pts</strong>
                <span className={`priority-badge ${livePreview.priority.toLowerCase()}`}>
                  <span className="badge-dot" />
                  {livePreview.priority}
                </span>
              </div>
            </div>
            <div className="rule-chips">
              <span className={`rule-chip ${livePreview.hasUrgent ? 'matched' : ''}`}>
                +30 &ldquo;urgent&rdquo;
              </span>
              <span className={`rule-chip ${livePreview.hasCompany ? 'matched' : ''}`}>
                +20 Company
              </span>
              <span className={`rule-chip ${livePreview.emailValid ? 'matched' : ''}`}>
                +10 Valid Email
              </span>
            </div>
          </div>

          {feedback && (
            <div
              className={`form-feedback ${feedback.type}`}
              role={feedback.type === 'error' ? 'alert' : 'status'}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              ) : (
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>Submitting Lead...</span>
              </>
            ) : (
              <>
                <Send size={16} />
                <span>Submit Lead</span>
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
}
