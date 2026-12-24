import { generateCustomerResponse } from './groqResponseService.js';
import { generateResponseInDemoMode } from './demoAiService.js';
import { getAIMode } from './aiMode.js';
import { getTicketById, updateTicketResponse } from './ticketStore.js';

export async function generateResponseForTicket(ticketId) {
  const ticket = await getTicketById(ticketId);
  if (!ticket) return null;

  await updateTicketResponse(ticketId, {
    responseGenerationStatus: 'pending',
    responseGenerationError: null,
  });

  const mode = getAIMode();
  try {
    const generatedResponse = mode === 'demo'
      ? generateResponseInDemoMode(ticket)
      : await generateCustomerResponse(ticket);
    const latestTicket = await getTicketById(ticketId);
    if (!latestTicket || latestTicket.subject !== ticket.subject || latestTicket.message !== ticket.message) return latestTicket;
    return await updateTicketResponse(ticketId, {
      generatedResponse,
      editedResponse: generatedResponse,
      responseSource: mode === 'demo' ? 'demo' : 'groq',
      responseGenerationStatus: 'complete',
      responseGenerationError: null,
      responseGeneratedAt: new Date().toISOString(),
      responseEditedAt: null,
    });
  } catch (error) {
    const latestTicket = await getTicketById(ticketId);
    if (!latestTicket || latestTicket.subject !== ticket.subject || latestTicket.message !== ticket.message) return latestTicket;
    await updateTicketResponse(ticketId, {
      responseGenerationStatus: 'failed',
      responseGenerationError: 'AI response generation failed. Please retry after checking the Groq connection.',
    });
    throw error;
  }
}
