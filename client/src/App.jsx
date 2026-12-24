import { useEffect, useMemo, useState } from 'react';
import { Icon } from './components/Icon.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { StatCard } from './components/StatCard.jsx';
import { TicketTable } from './components/TicketTable.jsx';
import { TicketDetailsDialog } from './components/TicketDetailsDialog.jsx';
import { CreateTicketPage } from './features/tickets/CreateTicketPage.jsx';
import './styles.css';

const standardCategories = ['Technical Support', 'Billing and Payments', 'Account and Login', 'Feature Request', 'General Inquiry', 'Complaint'];
const standardPriorities = ['Critical', 'High', 'Medium', 'Low'];

export default function App() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All statuses');
  const [category, setCategory] = useState('All categories');
  const [priority, setPriority] = useState('All priorities');
  const [activePage, setActivePage] = useState('Dashboard');
  const [tickets, setTickets] = useState([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState(true);
  const [ticketLoadError, setTicketLoadError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [aiMode, setAiMode] = useState('live');
  const [liveAIConfigured, setLiveAIConfigured] = useState(null);
  const [isChangingAIMode, setIsChangingAIMode] = useState(false);
  const [aiModeError, setAiModeError] = useState('');

  async function loadTickets() {
    setIsLoadingTickets(true);
    setTicketLoadError('');
    try {
      const response = await fetch('/api/tickets');
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load tickets.');
      if (!Array.isArray(result.tickets)) throw new Error('The server returned an invalid ticket list.');
      setTickets((currentTickets) => {
        const fetchedIds = new Set(result.tickets.map((ticket) => ticket.id));
        const newerLocalTickets = currentTickets.filter((ticket) => !fetchedIds.has(ticket.id));
        return [...newerLocalTickets, ...result.tickets];
      });
    } catch (error) {
      setTicketLoadError(error.message || 'Could not connect to the ticket service. Try again.');
    } finally {
      setIsLoadingTickets(false);
    }
  }

  useEffect(() => {
    loadTickets();
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/ai-mode')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load AI mode.');
        if (!cancelled) {
          setAiMode(result.mode === 'demo' ? 'demo' : 'live');
          setLiveAIConfigured(Boolean(result.liveConfigured));
        }
      })
      .catch((error) => { if (!cancelled) setAiModeError(error.message || 'Could not load AI mode.'); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!tickets.some((ticket) => ticket.classificationStatus === 'pending')) return undefined;
    let timer;
    let cancelled = false;

    async function refreshPendingClassifications() {
      try {
        const response = await fetch('/api/tickets');
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.tickets)) throw new Error('Ticket refresh failed.');
        if (!cancelled) {
          setTickets((currentTickets) => {
            const fetchedIds = new Set(result.tickets.map((ticket) => ticket.id));
            return [...currentTickets.filter((ticket) => !fetchedIds.has(ticket.id)), ...result.tickets];
          });
        }
      } catch {
        // Keep the current ticket and try again while its classification is pending.
      }
      if (!cancelled) timer = window.setTimeout(refreshPendingClassifications, 1800);
    }

    timer = window.setTimeout(refreshPendingClassifications, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const matchesStatus = status === 'All statuses' || ticket.status === status;
      const matchesCategory = category === 'All categories' || ticket.category === category;
      const matchesPriority = priority === 'All priorities' || ticket.priority === priority;
      const searchable = `${ticket.id} ${ticket.subject} ${ticket.customer} ${ticket.email} ${ticket.message} ${ticket.category} ${ticket.priority}`.toLowerCase();
      return matchesStatus && matchesCategory && matchesPriority && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [category, priority, query, status, tickets]);
  const categories = useMemo(() => [...new Set([...standardCategories, ...tickets.map((ticket) => ticket.category).filter(Boolean)])].sort((a, b) => a.localeCompare(b)), [tickets]);
  const priorities = useMemo(() => [...new Set([...standardPriorities, ...tickets.map((ticket) => ticket.priority).filter(Boolean)])].sort((a, b) => a.localeCompare(b)), [tickets]);
  const selectedTicket = tickets.find((ticket) => ticket.id === selectedTicketId);
  const statusStats = [
    { label: 'Total tickets', value: tickets.length, change: 'Current', detail: 'in workspace', icon: 'inbox', tone: 'violet', filter: 'all' },
    { label: 'Open tickets', value: tickets.filter((ticket) => ticket.status === 'Open').length, change: 'Current', detail: 'in workspace', icon: 'ticket', tone: 'blue', filter: 'open' },
    { label: 'In Progress', value: tickets.filter((ticket) => ticket.status === 'In Progress').length, change: 'Current', detail: 'in workspace', icon: 'clock', tone: 'amber', filter: 'in-progress' },
    { label: 'Resolved', value: tickets.filter((ticket) => ticket.status === 'Resolved').length, change: 'Current', detail: 'in workspace', icon: 'check', tone: 'green', filter: 'resolved' },
    { label: 'Critical priority', value: tickets.filter((ticket) => ticket.priority === 'Critical').length, change: 'Current', detail: 'all tickets', icon: 'alert', tone: 'rose', filter: 'critical' },
  ];

  function selectDashboardGroup(group) {
    setQuery('');
    setCategory('All categories');
    if (group === 'all') {
      setStatus('All statuses');
      setPriority('All priorities');
    } else if (group === 'critical') {
      setStatus('All statuses');
      setPriority('Critical');
    } else {
      setPriority('All priorities');
      setStatus(group === 'in-progress' ? 'In Progress' : group === 'resolved' ? 'Resolved' : 'Open');
    }
    window.requestAnimationFrame(() => document.getElementById('tickets')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  async function handleAIModeChange(nextMode) {
    const previousMode = aiMode;
    setIsChangingAIMode(true);
    setAiModeError('');
    try {
      const response = await fetch('/api/ai-mode', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: nextMode }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not change AI mode.');
      setAiMode(result.mode);
      setLiveAIConfigured(Boolean(result.liveConfigured));
      if (result.mode === 'demo') await loadTickets();
    } catch (error) {
      setAiMode(previousMode);
      setAiModeError(error.message || 'Could not change AI mode. Please try again.');
    } finally {
      setIsChangingAIMode(false);
    }
  }

  function navigateTo(page) {
    setActivePage(page);
    const targetId = page === 'Create Ticket' ? 'create-ticket' : page === 'All Tickets' ? 'tickets' : 'dashboard';
    window.history.replaceState(null, '', `#${targetId}`);
    window.requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  async function handleTicketSubmit(details) {
    const response = await fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The server returned an unreadable response. Please try again.');
    }
    if (!response.ok) throw new Error(result.error || 'Ticket submission failed. Please try again.');
    if (!result.ticket?.id) throw new Error('The server did not return the created ticket. Please try again.');

    const ticket = result.ticket;
    setTickets((currentTickets) => [ticket, ...currentTickets.filter((current) => current.id !== ticket.id)]);
    setQuery('');
    setStatus('All statuses');
    setCategory('All categories');
    setPriority('All priorities');
    setTicketLoadError('');
    setSuccessMessage(`Ticket ${ticket.id} was submitted successfully.`);
    setSelectedTicketId(ticket.id);
    setActivePage('Dashboard');
    window.history.replaceState(null, '', '#dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return ticket;
  }

  async function requestTicketUpdate(url, options) {
    const response = await fetch(url, options);
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The server returned an unreadable response. Please try again.');
    }
    if (!response.ok) throw new Error(result.error || 'Ticket update failed. Please try again.');
    if (!result.ticket?.id) throw new Error('The server did not return the updated ticket.');
    setTickets((currentTickets) => currentTickets.map((ticket) => ticket.id === result.ticket.id ? result.ticket : ticket));
    return result.ticket;
  }

  function handleGenerateResponse(ticketId) {
    return requestTicketUpdate(`/api/tickets/${encodeURIComponent(ticketId)}/generate-response`, { method: 'POST' });
  }

  function handleSaveResponse(ticketId, editedResponse) {
    return requestTicketUpdate(`/api/tickets/${encodeURIComponent(ticketId)}/response`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ editedResponse }),
    });
  }

  function handleUpdateTicketStatus(ticketId, nextStatus) {
    return requestTicketUpdate(`/api/tickets/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
  }

  function handleEditTicket(ticketId, changes) {
    return requestTicketUpdate(`/api/tickets/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
  }

  async function handleDeleteTicket(ticketId) {
    const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}`, { method: 'DELETE' });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The server returned an unreadable response. Please try again.');
    }
    if (!response.ok) throw new Error(result.error || 'Ticket deletion failed. Please try again.');
    setTickets((currentTickets) => currentTickets.filter((ticket) => ticket.id !== ticketId));
    setSelectedTicketId((currentId) => currentId === ticketId ? null : currentId);
  }

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={navigateTo} ticketCount={tickets.length} />

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Icon name="inbox" size={18} /></span> e2MTicket AI</div>
          <div className="breadcrumbs"><span>Workspace</span><Icon name="chevronRight" size={14} /><strong>{activePage}</strong></div>
          <div className="topbar-actions">
            <label className="global-search">
              <Icon name="search" size={17} />
              <input aria-label="Search tickets" placeholder="Search anything..." value={query} onChange={(event) => setQuery(event.target.value)} />
              <kbd>⌘ K</kbd>
            </label>
            <span className="icon-button notification-button" aria-label="Notifications">
              <Icon name="bell" size={19} /><span className="notification-dot" />
            </span>
            <label className={`ai-mode-control ${aiMode}`}>
              <span className="ai-mode-indicator"><span className="ai-mode-dot" />{aiMode === 'demo' ? 'Demo Mode' : 'Live AI'}</span>
              <select aria-label="AI provider mode" value={aiMode} disabled={isChangingAIMode} onChange={(event) => handleAIModeChange(event.target.value)}>
                <option value="live">Live AI</option>
                <option value="demo">Demo Mode</option>
              </select>
            </label>
            <div className="profile-button" aria-label="Account for Siddharth Fuloria">
              <span className="avatar avatar-profile">SF</span><span className="profile-name">Siddharth Fuloria</span><Icon name="chevronDown" size={15} />
            </div>
          </div>
        </header>
        {aiModeError && <div className="ai-mode-error" role="alert">{aiModeError}</div>}
        {aiMode === 'live' && liveAIConfigured === false && <div className="ai-mode-hint" role="status">Live AI is selected, but GROQ_API_KEY is not configured. Switch to Demo Mode to continue without Groq.</div>}

        {activePage === 'Create Ticket' ? (
          <CreateTicketPage onSubmitTicket={handleTicketSubmit} onCancel={() => navigateTo('Dashboard')} />
        ) : <div className="page-content">
          {successMessage && <div className="success-banner" role="status"><Icon name="check" size={18} /><span>{successMessage} It’s now at the top of your ticket list.</span></div>}
          <section className="welcome-row">
            <div>
              <p className="eyebrow">THURSDAY, DECEMBER 24, 2026</p>
              <h1>Good morning, Siddharth Fuloria <span aria-hidden="true">✦</span></h1>
              <p className="welcome-copy">Here’s what’s happening with your support inbox today.</p>
            </div>
            <span className="outline-button"><Icon name="calendar" size={17} /> Last 30 days <Icon name="chevronDown" size={15} /></span>
          </section>

          <section className="stats-grid" aria-label="Ticket overview">
            {statusStats.map((stat) => <StatCard key={stat.label} {...stat} onClick={() => selectDashboardGroup(stat.filter)} isActive={stat.filter === 'critical' ? priority === 'Critical' && status === 'All statuses' && category === 'All categories' && !query : stat.filter === 'all' ? status === 'All statuses' && priority === 'All priorities' && category === 'All categories' && !query : status === (stat.filter === 'open' ? 'Open' : stat.filter === 'in-progress' ? 'In Progress' : 'Resolved') && priority === 'All priorities' && category === 'All categories' && !query} />)}
          </section>

          <section className="tickets-panel" id="tickets">
            <div className="panel-heading">
              <div>
                <div className="title-with-count"><h2>Recent tickets</h2><span className="count-pill">{filteredTickets.length}</span></div>
                <p>Keep an eye on the latest conversations from your customers.</p>
              </div>
              <span className="updated-label">LATEST ACTIVITY</span>
            </div>

            <div className="table-toolbar">
              <label className="table-search"><Icon name="search" size={17} /><input aria-label="Search tickets by subject, customer, email, message, category, or priority" placeholder="Search tickets..." value={query} onChange={(event) => setQuery(event.target.value)} /></label>
              <label className="select-wrap"><Icon name="filter" size={16} /><select aria-label="Filter tickets by status" value={status} onChange={(event) => setStatus(event.target.value)}><option>All statuses</option><option>Open</option><option>In Progress</option><option>Resolved</option></select><Icon name="chevronDown" size={15} /></label>
              <label className="select-wrap"><Icon name="filter" size={16} /><select aria-label="Filter tickets by category" value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{categories.map((value) => <option key={value} value={value}>{value}</option>)}</select><Icon name="chevronDown" size={15} /></label>
              <label className="select-wrap"><Icon name="filter" size={16} /><select aria-label="Filter tickets by priority" value={priority} onChange={(event) => setPriority(event.target.value)}><option>All priorities</option>{priorities.map((value) => <option key={value} value={value}>{value}</option>)}</select><Icon name="chevronDown" size={15} /></label>
              <span className="table-view-button" aria-hidden="true"><Icon name="columns" size={17} /></span>
            </div>

            {isLoadingTickets ? <div className="ticket-load-state" role="status"><span className="loading-spinner" /> Loading tickets from your workspace…</div> : ticketLoadError ? <div className="ticket-load-error" role="alert"><div><strong>Tickets couldn’t be loaded</strong><span>{ticketLoadError}</span></div><button type="button" onClick={loadTickets}>Try again</button></div> : <>
              <TicketTable tickets={filteredTickets} onSelectTicket={setSelectedTicketId} />
              {filteredTickets.length === 0 && <div className="empty-state"><span className="empty-icon"><Icon name="search" size={21} /></span><strong>No tickets found</strong><span>Try another search or status filter.</span></div>}
              <div className="panel-footer"><span>Showing <strong>{filteredTickets.length ? 1 : 0}–{filteredTickets.length}</strong> of <strong>{tickets.length}</strong> tickets</span><span className="pagination-label">Sorted by date</span></div>
            </>}
          </section>
          <footer className="page-footer"><span>© 2026 e2MTicket AI</span><span>Sample dashboard</span></footer>
        </div>}
      </main>
      {selectedTicket && <TicketDetailsDialog ticket={selectedTicket} onClose={() => setSelectedTicketId(null)} onGenerateResponse={handleGenerateResponse} onSaveResponse={handleSaveResponse} onUpdateStatus={handleUpdateTicketStatus} onEditTicket={handleEditTicket} onDeleteTicket={handleDeleteTicket} />}
    </div>
  );
}
