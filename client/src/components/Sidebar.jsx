import { Icon } from './Icon.jsx';

const links = [
  { label: 'Dashboard', icon: 'dashboard', href: '#dashboard' },
  { label: 'All Tickets', icon: 'ticket', href: '#tickets' },
  { label: 'Create Ticket', icon: 'plus', href: '#create-ticket' },
];

export function Sidebar({ activePage, onNavigate, ticketCount = 0 }) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#dashboard" onClick={(event) => { event.preventDefault(); onNavigate('Dashboard'); }}>
        <span className="brand-mark"><Icon name="inbox" size={20} /></span>
        <span className="brand-word">e2MTicket AI</span>
      </a>
      <div className="workspace-switcher"><span className="workspace-avatar">S</span><span className="workspace-copy"><strong>Summit Studio</strong><small>Support workspace</small></span><Icon name="chevronDown" size={15} /></div>
      <p className="nav-label">WORKSPACE</p>
      <nav className="primary-nav" aria-label="Main navigation">
        {links.map((link) => <a key={link.label} href={link.href} className={`nav-link ${activePage === link.label ? 'active' : ''}`} onClick={(event) => { event.preventDefault(); onNavigate(link.label); }}><Icon name={link.icon} size={18} /><span>{link.label}</span>{link.label === 'All Tickets' && <span className="nav-count">{ticketCount}</span>}</a>)}
      </nav>
      <div className="sidebar-spacer" />
      <div className="plan-card"><div className="plan-icon"><Icon name="sparkles" size={16} /></div><strong>Your inbox, in focus</strong><p>Stay on top of every customer conversation.</p><a href="#tickets">Explore tickets <Icon name="arrowRight" size={14} /></a></div>
    </aside>
  );
}
