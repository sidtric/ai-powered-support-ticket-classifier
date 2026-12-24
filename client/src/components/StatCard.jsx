import { Icon } from './Icon.jsx';

export function StatCard({ label, value, change, detail, icon, tone, onClick, isActive = false }) {
  return (
    <button type="button" className={`stat-card${isActive ? ' active' : ''}`} onClick={onClick} aria-pressed={isActive} aria-label={`Show ${label.toLowerCase()} in the ticket list`}>
      <div className={`stat-icon ${tone}`}><Icon name={icon} size={19} /></div>
      <div className="stat-meta"><span>{label}</span><span className="stat-menu" aria-hidden="true">···</span></div>
      <strong className="stat-value">{value}</strong>
      <div className="stat-foot"><span className={tone === 'amber' || tone === 'rose' ? 'stat-emphasis' : 'stat-change'}>{change}</span><span>{detail}</span></div>
    </button>
  );
}
