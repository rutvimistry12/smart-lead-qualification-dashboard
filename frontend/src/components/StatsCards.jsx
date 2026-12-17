import { AlertTriangle, CheckCircle2, Clock, Users } from 'lucide-react';

export default function StatsCards({ stats, isLoading }) {
  const pct = (count) => {
    if (!stats.total) return '0%';
    return `${Math.round((count / stats.total) * 100)}%`;
  };

  const cards = [
    {
      key: 'total',
      label: 'Total Leads',
      value: stats.total,
      badge: 'Pipeline',
      caption: 'All captured customer inquiries',
      icon: Users,
      variant: 'total',
    },
    {
      key: 'high',
      label: 'High Priority Leads',
      value: stats.high,
      badge: isLoading ? '—' : pct(stats.high),
      caption: 'Score 40+ · Immediate follow-up',
      icon: AlertTriangle,
      variant: 'high',
    },
    {
      key: 'medium',
      label: 'Medium Priority Leads',
      value: stats.medium,
      badge: isLoading ? '—' : pct(stats.medium),
      caption: 'Score 20–39 · Standard queue',
      icon: Clock,
      variant: 'medium',
    },
    {
      key: 'low',
      label: 'Low Priority Leads',
      value: stats.low,
      badge: isLoading ? '—' : pct(stats.low),
      caption: 'Score below 20 · Nurture track',
      icon: CheckCircle2,
      variant: 'low',
    },
  ];

  return (
    <section className="stats-grid" aria-label="Lead qualification statistics">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article key={card.key} className={`stat-card stat-accent-${card.variant}`}>
            <div className="stat-main">
              <div className="stat-label-row">
                <p className="stat-label">{card.label}</p>
                <span className={`stat-share-pill ${card.variant}`}>{card.badge}</span>
              </div>
              <p className="stat-value">{isLoading ? '—' : card.value}</p>
              <p className="stat-caption">{card.caption}</p>
            </div>
            <div className={`stat-icon ${card.variant}`} aria-hidden="true">
              <Icon size={20} />
            </div>
          </article>
        );
      })}
    </section>
  );
}
