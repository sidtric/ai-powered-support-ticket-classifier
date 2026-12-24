import { useEffect, useState } from 'react';
import { Badge } from './Badge.jsx';
import { Icon } from './Icon.jsx';

function formattedDate(value) {
  if (!value) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

const ticketStatuses = ['Open', 'In Progress', 'Resolved'];

export function TicketDetailsDialog({ ticket, onClose, onGenerateResponse, onSaveResponse, onUpdateStatus, onEditTicket, onDeleteTicket }) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeletingTicket, setIsDeletingTicket] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isEditingTicket, setIsEditingTicket] = useState(false);
  const [ticketEdits, setTicketEdits] = useState({ subject: ticket.subject, email: ticket.email, message: ticket.message });
  const [ticketEditErrors, setTicketEditErrors] = useState({});
  const [isSavingTicket, setIsSavingTicket] = useState(false);
  const [draft, setDraft] = useState(ticket.editedResponse || ticket.generatedResponse || '');
  const [selectedStatus, setSelectedStatus] = useState(ticket.status);
  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [responseError, setResponseError] = useState('');
  const [responseNotice, setResponseNotice] = useState('');

  useEffect(() => {
    setDraft(ticket.editedResponse || ticket.generatedResponse || '');
    setResponseError('');
    setResponseNotice('');
  }, [ticket.id, ticket.responseGeneratedAt, ticket.responseEditedAt, ticket.editedResponse, ticket.generatedResponse]);

  useEffect(() => {
    setSelectedStatus(ticket.status);
    setStatusError('');
    setStatusNotice('');
  }, [ticket.id, ticket.status]);

  useEffect(() => {
    setTicketEdits({ subject: ticket.subject, email: ticket.email, message: ticket.message });
    setTicketEditErrors({});
    setIsEditingTicket(false);
  }, [ticket.id, ticket.subject, ticket.email, ticket.message]);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const classificationStatus = ticket.classificationStatus || 'not_requested';

  async function generateResponse() {
    setIsGenerating(true);
    setResponseError('');
    setResponseNotice('');
    try {
      const updated = await onGenerateResponse(ticket.id);
      setDraft(updated.editedResponse || updated.generatedResponse || '');
      setResponseNotice('New AI draft generated. Review it before use.');
    } catch (error) {
      setResponseError(error.message || 'Could not generate a response. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }

  async function saveResponse() {
    setIsSaving(true);
    setResponseError('');
    setResponseNotice('');
    try {
      await onSaveResponse(ticket.id, draft);
      setResponseNotice('Draft edits saved.');
    } catch (error) {
      setResponseError(error.message || 'Could not save draft edits. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function saveStatus() {
    if (selectedStatus === ticket.status) return;
    setIsSavingStatus(true);
    setStatusError('');
    setStatusNotice('');
    try {
      await onUpdateStatus(ticket.id, selectedStatus);
      setStatusNotice('Ticket status updated.');
    } catch (error) {
      setStatusError(error.message || 'Could not update ticket status. Please try again.');
    } finally {
      setIsSavingStatus(false);
    }
  }

  async function saveTicketEdits(event) {
    event.preventDefault();
    const cleaned = {
      subject: ticketEdits.subject.trim(),
      email: ticketEdits.email.trim(),
      message: ticketEdits.message.trim(),
    };
    const errors = {};
    if (!cleaned.subject) errors.subject = 'Subject is required.';
    if (!cleaned.email) errors.email = 'Customer email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned.email)) errors.email = 'Enter a valid email address.';
    if (!cleaned.message) errors.message = 'Message content is required.';
    setTicketEditErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSavingTicket(true);
    try {
      await onEditTicket(ticket.id, cleaned);
      setIsEditingTicket(false);
    } catch (error) {
      setTicketEditErrors({ form: error.message || 'Could not save ticket changes. Please try again.' });
    } finally {
      setIsSavingTicket(false);
    }
  }

  async function confirmDeleteTicket() {
    setIsDeletingTicket(true);
    setDeleteError('');
    try {
      await onDeleteTicket(ticket.id);
    } catch (error) {
      setDeleteError(error.message || 'Could not delete ticket. Please try again.');
      setIsDeletingTicket(false);
    }
  }

  return (
    <div className="ticket-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="ticket-dialog" role="dialog" aria-modal="true" aria-labelledby="ticket-dialog-title">
        <header className="ticket-dialog-header">
          <div><p className="eyebrow">SUPPORT TICKET</p><h2 id="ticket-dialog-title">{ticket.id}</h2></div>
          <button type="button" className="dialog-close" onClick={onClose} aria-label="Close ticket details"><Icon name="x" size={19} /></button>
        </header>
        <div className="ticket-dialog-body">
          <div className="ticket-detail-customer"><span className="avatar avatar-sky">{ticket.customer.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><div><strong>{ticket.customer}</strong><span>{ticket.email}</span></div><span className="detail-created">Created {formattedDate(ticket.createdAt)}</span></div>
          <section className="ticket-status-editor" aria-label="Ticket status">
            <label htmlFor="ticket-status-select">Status</label>
            <select id="ticket-status-select" value={selectedStatus} onChange={(event) => { setSelectedStatus(event.target.value); setStatusError(''); setStatusNotice(''); }} disabled={isSavingStatus}>
              {ticketStatuses.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <button type="button" onClick={saveStatus} disabled={isSavingStatus || selectedStatus === ticket.status}>{isSavingStatus ? <><span className="button-spinner" />Saving…</> : 'Save status'}</button>
            {statusError && <p className="ticket-status-error" role="alert">{statusError}</p>}
            {statusNotice && <p className="ticket-status-success" role="status">{statusNotice}</p>}
            <button type="button" className="ticket-delete-trigger" onClick={() => { setDeleteError(''); setIsConfirmingDelete(true); }}>Delete ticket</button>
          </section>
          {isEditingTicket ? <form className="ticket-edit-form" onSubmit={saveTicketEdits} noValidate>
            <div className={`form-field ${ticketEditErrors.subject ? 'has-error' : ''}`}><label htmlFor="edit-ticket-subject">Subject <span>*</span></label><input id="edit-ticket-subject" value={ticketEdits.subject} onChange={(event) => setTicketEdits({ ...ticketEdits, subject: event.target.value })} required aria-invalid={Boolean(ticketEditErrors.subject)} />{ticketEditErrors.subject && <small className="field-error">{ticketEditErrors.subject}</small>}</div>
            <div className={`form-field ${ticketEditErrors.email ? 'has-error' : ''}`}><label htmlFor="edit-ticket-email">Customer email <span>*</span></label><input id="edit-ticket-email" type="email" value={ticketEdits.email} onChange={(event) => setTicketEdits({ ...ticketEdits, email: event.target.value })} required aria-invalid={Boolean(ticketEditErrors.email)} />{ticketEditErrors.email && <small className="field-error">{ticketEditErrors.email}</small>}</div>
            <div className={`form-field ${ticketEditErrors.message ? 'has-error' : ''}`}><label htmlFor="edit-ticket-message">Message <span>*</span></label><textarea id="edit-ticket-message" value={ticketEdits.message} onChange={(event) => setTicketEdits({ ...ticketEdits, message: event.target.value })} required aria-invalid={Boolean(ticketEditErrors.message)} rows={6} />{ticketEditErrors.message && <small className="field-error">{ticketEditErrors.message}</small>}</div>
            {ticketEditErrors.form && <p className="ticket-edit-error" role="alert">{ticketEditErrors.form}</p>}
            <div className="ticket-edit-actions"><button type="button" className="response-secondary-button" onClick={() => { setIsEditingTicket(false); setTicketEditErrors({}); }} disabled={isSavingTicket}>Cancel</button><button type="submit" className="response-primary-button" disabled={isSavingTicket}>{isSavingTicket ? <><span className="button-spinner" />Saving…</> : 'Save changes'}</button></div>
          </form> : <div className="ticket-detail-copy"><div className="ticket-subject-heading"><div><p className="eyebrow">SUBJECT</p><h3>{ticket.subject}</h3></div><button type="button" className="ticket-edit-trigger" onClick={() => setIsEditingTicket(true)}>Edit ticket</button></div><p className="message-content">{ticket.message}</p></div>}

          <section className="classification-panel" aria-live="polite">
            <div className="classification-heading"><span className="classification-icon"><Icon name="sparkles" size={16} /></span><div><h3>AI classification</h3><p>Ticket assessment</p></div>{ticket.classificationSource === 'demo' && <span className="demo-data-badge">Demo Data</span>}</div>
            {classificationStatus === 'pending' && <div className="classification-state"><span className="loading-spinner" /><div><strong>Classifying this ticket…</strong><span>Category, priority, and sentiment are being assessed.</span></div></div>}
            {classificationStatus === 'failed' && <div className="classification-error" role="status"><strong>Classification is unavailable</strong><span>{ticket.classificationError || 'The ticket was saved, but its classification could not be completed.'} Switch to Demo Mode above to classify pending tickets without Groq.</span></div>}
            {classificationStatus === 'not_requested' && <div className="classification-error"><strong>No AI classification available</strong><span>This sample ticket was created before AI classification was enabled.</span></div>}
            {classificationStatus === 'complete' && <>
              <div className="classification-badges"><Badge kind="category">{ticket.category}</Badge><Badge kind={ticket.priority}>{ticket.priority} priority</Badge><Badge kind={`sentiment ${ticket.sentiment}`}>{ticket.sentiment}</Badge></div>
              <div className="classification-detail-block"><span>Summary</span><p>{ticket.summary}</p></div>
              <div className="classification-detail-block"><span>Suggested department</span><p>{ticket.department}</p></div>
              {ticket.humanReviewRequired && <div className="human-review-warning"><Icon name="alert" size={17} /><div><strong>Human review required</strong><p>{ticket.humanReviewReason}</p></div></div>}
            </>}
          </section>

          <section className="response-panel" aria-live="polite">
            <div className="response-heading"><span className="classification-icon"><Icon name="sparkles" size={16} /></span><div><h3>AI response draft</h3><p>Generated for agent review</p></div>{ticket.responseSource === 'demo' && <span className="demo-data-badge">Demo Data</span>}</div>
            <div className="response-review-note"><Icon name="alert" size={16} /><span>AI-generated draft. Requires human review before use. Nothing is sent automatically.</span></div>
            {ticket.responseGenerationStatus === 'pending' || isGenerating ? <div className="classification-state"><span className="loading-spinner" /><div><strong>Generating a customer response…</strong><span>This can take a few moments.</span></div></div> : null}
            {ticket.responseGenerationStatus === 'failed' && !isGenerating && <p className="response-error">The previous generation attempt failed. Switch to Demo Mode above and retry if Groq is unavailable.</p>}
            {ticket.classificationStatus === 'pending' && !draft && <p className="response-pending-note">Waiting for ticket classification so the draft can use its assessment.</p>}
            {draft && <label className="response-draft-label">Editable draft<textarea value={draft} onChange={(event) => { setDraft(event.target.value); setResponseNotice(''); }} rows={8} maxLength={6000} /></label>}
            {responseError && <p className="response-error" role="alert">{responseError}</p>}
            {responseNotice && <p className="response-success" role="status">{responseNotice}</p>}
            <div className="response-actions"><button type="button" className="response-primary-button" onClick={generateResponse} disabled={isGenerating || ticket.responseGenerationStatus === 'pending' || ticket.classificationStatus === 'pending'}><Icon name="sparkles" size={15} />{isGenerating || ticket.responseGenerationStatus === 'pending' ? 'Generating…' : ticket.classificationStatus === 'pending' ? 'Waiting for classification…' : draft ? 'Regenerate draft' : 'Generate AI response'}</button>{draft && <button type="button" className="response-secondary-button" onClick={saveResponse} disabled={isSaving || draft.trim().length < 30}>{isSaving ? 'Saving…' : 'Save edits'}</button>}</div>
          </section>
        </div>
      </section>
      {isConfirmingDelete && <div className="delete-confirm-backdrop"><section className="delete-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-ticket-title" aria-describedby="delete-ticket-description"><span className="delete-confirm-icon"><Icon name="alert" size={19} /></span><h2 id="delete-ticket-title">Delete this ticket?</h2><p id="delete-ticket-description">This permanently removes <strong>{ticket.id}</strong> and its saved details from ticket storage. This action can’t be undone.</p>{deleteError && <p className="delete-ticket-error" role="alert">{deleteError}</p>}<div className="delete-confirm-actions"><button type="button" className="response-secondary-button" onClick={() => setIsConfirmingDelete(false)} disabled={isDeletingTicket}>Cancel</button><button type="button" className="delete-confirm-button" onClick={confirmDeleteTicket} disabled={isDeletingTicket}>{isDeletingTicket ? <><span className="button-spinner" />Deleting…</> : 'Delete permanently'}</button></div></section></div>}
    </div>
  );
}
