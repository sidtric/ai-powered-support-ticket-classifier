import { useState } from 'react';
import { FormField } from './FormField.jsx';

const emptyForm = { customer: '', email: '', subject: '', message: '' };
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function TicketForm({ onSubmitTicket, onCancel }) {
  const [values, setValues] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  function updateField(field) {
    return (event) => {
      const value = event.target.value;
      setValues((current) => ({ ...current, [field]: value }));
      if (errors[field]) setErrors((current) => ({ ...current, [field]: '' }));
      if (submitError) setSubmitError('');
    };
  }

  async function submit(event) {
    event.preventDefault();
    const cleanValues = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
    const nextErrors = {};

    if (!cleanValues.customer) nextErrors.customer = 'Enter the customer’s name.';
    if (!cleanValues.email) nextErrors.email = 'Enter the customer’s email address.';
    else if (!emailPattern.test(cleanValues.email)) nextErrors.email = 'Enter a valid email address.';
    if (!cleanValues.subject) nextErrors.subject = 'Enter an email subject.';
    if (!cleanValues.message) nextErrors.message = 'Enter a message with at least one non-space character.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      await onSubmitTicket(cleanValues);
    } catch (error) {
      setSubmitError(error.message || 'Ticket submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="ticket-form" onSubmit={submit} noValidate>
      <div className="form-grid">
        <FormField id="customer" label="Customer name" value={values.customer} onChange={updateField('customer')} error={errors.customer} placeholder="e.g. Jordan Lee" autoComplete="name" disabled={submitting} />
        <FormField id="email" label="Customer email" type="email" value={values.email} onChange={updateField('email')} error={errors.email} placeholder="jordan@example.com" autoComplete="email" disabled={submitting} />
        <FormField className="form-field-wide" id="subject" label="Subject" value={values.subject} onChange={updateField('subject')} error={errors.subject} placeholder="Summarize the customer’s request" disabled={submitting} />
        <FormField className="form-field-wide" id="message" label="Message content" value={values.message} onChange={updateField('message')} error={errors.message} placeholder="Paste or write the customer’s message here..." multiline rows={7} disabled={submitting} />
      </div>
      {submitError && <div className="form-submit-error" role="alert">{submitError}</div>}
      <div className="form-bottom-row"><span><span aria-hidden="true">*</span> Required fields</span><div className="form-actions"><button className="form-cancel" type="button" onClick={onCancel} disabled={submitting}>Cancel</button><button className="form-submit" type="submit" disabled={submitting}>{submitting && <span className="button-spinner" aria-hidden="true" />} {submitting ? 'Submitting…' : 'Submit ticket'} {!submitting && <span aria-hidden="true">→</span>}</button></div></div>
    </form>
  );
}
