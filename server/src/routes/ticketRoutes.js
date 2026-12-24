import { Router } from 'express';
import { classifyTicketById } from '../services/classificationService.js';
import { generateResponseForTicket } from '../services/responseGenerationService.js';
import { validateTicketDetails, validateTicketUpdate } from '../services/ticketValidation.js';
import { createTicket, deleteTicket, getAllTickets, getTicketById, updateTicket, updateTicketResponse } from '../services/ticketStore.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    res.json({ tickets: await getAllTickets() });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  const { details, errors } = validateTicketDetails(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ error: 'Please correct the ticket fields.', errors });

  try {
    const ticket = await createTicket(details);
    res.status(201).json({ ticket });
    setImmediate(() => {
      classifyTicketById(ticket.id).catch((error) => {
        console.error(`Classification failed for ticket ${ticket.id}:`, error.message);
      });
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', async (req, res, next) => {
  const { changes, errors } = validateTicketUpdate(req.body ?? {});
  if (Object.keys(errors).length > 0) return res.status(400).json({ error: errors.request ? errors.request : 'Please correct the ticket fields.', errors });

  try {
    const previousTicket = await getTicketById(req.params.id);
    const ticket = await updateTicket(req.params.id, changes);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ ticket });
    if (previousTicket && (previousTicket.subject !== ticket.subject || previousTicket.message !== ticket.message)) {
      setImmediate(() => {
        classifyTicketById(ticket.id).catch((error) => console.error(`Classification failed for edited ticket ${ticket.id}:`, error.message));
      });
    }
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const ticket = await deleteTicket(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ deleted: true, id: ticket.id });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/generate-response', async (req, res, next) => {
  try {
    const ticket = await generateResponseForTicket(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ ticket });
  } catch (error) {
    res.status(502).json({ error: error.message || 'AI response generation failed. Please try again.' });
  }
});

router.patch('/:id/response', async (req, res, next) => {
  const editedResponse = typeof req.body?.editedResponse === 'string' ? req.body.editedResponse.trim() : '';
  if (editedResponse.length < 30 || editedResponse.length > 6000) {
    return res.status(400).json({ error: 'Draft must be between 30 and 6000 characters.' });
  }
  try {
    const ticket = await updateTicketResponse(req.params.id, {
      editedResponse,
      responseEditedAt: new Date().toISOString(),
    });
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ ticket });
  } catch (error) {
    next(error);
  }
});

export default router;
