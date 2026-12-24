import { Icon } from '../../components/Icon.jsx';
import { TicketForm } from '../../components/TicketForm.jsx';

export function CreateTicketPage({ onSubmitTicket, onCancel }) {
  return (
    <div className="page-content create-ticket-page" id="create-ticket">
      <div className="create-page-intro">
        <div>
          <p className="eyebrow">SUPPORT WORKSPACE / NEW TICKET</p>
          <h1>Create a ticket</h1>
          <p className="welcome-copy">Add an email conversation to your support inbox.</p>
        </div>
        <span className="manual-label"><Icon name="ticket" size={15} /> Manual entry</span>
      </div>

      <section className="create-card" aria-labelledby="ticket-details-heading">
        <div className="create-card-heading">
          <div className="create-card-icon"><Icon name="inbox" size={19} /></div>
          <div><h2 id="ticket-details-heading">Ticket details</h2><p>Enter the customer information and message below.</p></div>
        </div>
        <TicketForm onSubmitTicket={onSubmitTicket} onCancel={onCancel} />
      </section>
      <p className="create-hint"><Icon name="sparkles" size={15} /> New tickets are added with Open status. Category and priority can be reviewed in the dashboard.</p>
    </div>
  );
}
