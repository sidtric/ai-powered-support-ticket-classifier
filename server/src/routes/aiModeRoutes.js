import { Router } from 'express';
import { getAIMode, isLiveAIConfigured, setAIMode } from '../services/aiMode.js';
import { getAllTickets, updateTicketClassification } from '../services/ticketStore.js';
import { classifyTicketById } from '../services/classificationService.js';

const router = Router();

router.get('/', (_request, response) => {
  response.json({ mode: getAIMode(), liveConfigured: isLiveAIConfigured() });
});

router.patch('/', async (request, response, next) => {
  const mode = request.body?.mode;
  if (!['live', 'demo'].includes(mode)) return response.status(400).json({ error: 'AI mode must be either live or demo.' });

  try {
    setAIMode(mode);
    if (mode === 'demo') {
      const tickets = await getAllTickets();
      for (const ticket of tickets.filter((item) => item.classificationStatus !== 'complete')) {
        await updateTicketClassification(ticket.id, {
          classificationStatus: 'pending',
          classificationError: null,
        });
        setImmediate(() => {
          classifyTicketById(ticket.id).catch((error) => {
            console.error(`Demo classification failed for ticket ${ticket.id}:`, error.message);
          });
        });
      }
    }
    response.json({ mode, liveConfigured: isLiveAIConfigured() });
  } catch (error) {
    next(error);
  }
});

export default router;
