import { classifyEmail } from './groqService.js';
import { classifyTicketInDemoMode } from './demoAiService.js';
import { getAIMode } from './aiMode.js';
import { getTicketById, updateTicketClassification } from './ticketStore.js';

export async function classifyTicketById(ticketId) {
  const ticket = await getTicketById(ticketId);
  if (!ticket) return null;

  const mode = getAIMode();
  try {
    const classification = mode === 'demo'
      ? classifyTicketInDemoMode(ticket)
      : await classifyEmail({ subject: ticket.subject, message: ticket.message });
    const latestTicket = await getTicketById(ticketId);
    if (!latestTicket || latestTicket.subject !== ticket.subject || latestTicket.message !== ticket.message) return latestTicket;
    return await updateTicketClassification(ticketId, {
      ...classification,
      classificationSource: mode === 'demo' ? 'demo' : 'groq',
      classificationStatus: 'complete',
      classificationError: null,
      classifiedAt: new Date().toISOString(),
    });
  } catch (error) {
    const latestTicket = await getTicketById(ticketId);
    if (!latestTicket || latestTicket.subject !== ticket.subject || latestTicket.message !== ticket.message) return latestTicket;
    await updateTicketClassification(ticketId, {
      classificationStatus: 'failed',
      classificationError: 'AI classification could not be completed.',
      classifiedAt: new Date().toISOString(),
    });
    throw error;
  }
}
