const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const allowedTicketStatuses = new Set(['Open', 'In Progress', 'Resolved']);

export function validateTicketDetails(body = {}) {
  const details = {
    customer: typeof body.customer === 'string' ? body.customer.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim() : '',
    subject: typeof body.subject === 'string' ? body.subject.trim() : '',
    message: typeof body.message === 'string' ? body.message.trim() : '',
  };
  const errors = {};
  if (!details.customer) errors.customer = 'Customer name is required.';
  if (!details.email) errors.email = 'Customer email is required.';
  else if (!emailPattern.test(details.email)) errors.email = 'A valid customer email is required.';
  if (!details.subject) errors.subject = 'Subject is required.';
  if (!details.message) errors.message = 'Message content is required.';
  return { details, errors };
}

export function validateTicketUpdate(body = {}) {
  const changes = {};
  const errors = {};

  if (Object.hasOwn(body, 'status')) {
    const status = typeof body.status === 'string' ? body.status.trim() : '';
    if (!allowedTicketStatuses.has(status)) errors.status = `Status must be one of: ${[...allowedTicketStatuses].join(', ')}.`;
    else changes.status = status;
  }

  const contentKeys = ['subject', 'email', 'message'];
  if (contentKeys.some((key) => Object.hasOwn(body, key))) {
    const { details, errors: detailErrors } = validateTicketDetails({
      customer: 'Ticket customer',
      subject: body.subject,
      email: body.email,
      message: body.message,
    });
    Object.assign(errors, detailErrors);
    Object.assign(changes, { subject: details.subject, email: details.email, message: details.message });
  }

  if (Object.keys(errors).length === 0 && Object.keys(changes).length === 0) {
    errors.request = 'Provide a valid status or ticket content update.';
  }
  return { changes, errors };
}
