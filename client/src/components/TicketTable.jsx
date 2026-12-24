import { Badge } from './Badge.jsx';

export function TicketTable({ tickets, onSelectTicket }) {
  return (
    <div className="table-scroll">
      <table className="ticket-table">
        <thead><tr><th>Ticket ID</th><th>Customer</th><th>Subject</th><th>Category</th><th>Priority</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>{tickets.map((ticket) => {
          const initials = ticket.initials || ticket.customer.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
          const date = ticket.date || new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date(ticket.createdAt));
          return <tr key={ticket.id}>
            <td><button className="ticket-id ticket-id-button" type="button" onClick={() => onSelectTicket(ticket.id)} aria-label={`Open ticket ${ticket.id}`}>{ticket.id}</button></td>
            <td><div className="customer-cell"><span className={`avatar ${ticket.avatarTone || 'avatar-sky'}`}>{initials}</span><span><strong>{ticket.customer}</strong><small>{ticket.email}</small></span></div></td>
            <td className="subject-cell">{ticket.subject}</td>
            <td><Badge kind="category">{ticket.category}</Badge>{ticket.classificationSource === 'demo' && <span className="demo-data-table-label">Demo Data</span>}</td>
            <td><Badge kind={ticket.priority}>{ticket.priority}</Badge></td>
            <td><Badge kind={ticket.status}>{ticket.status}</Badge></td>
            <td className="date-cell">{date}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  );
}
