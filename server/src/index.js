import express from 'express';
import ticketRoutes from './routes/ticketRoutes.js';
import aiModeRoutes from './routes/aiModeRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { classifyTicketById } from './services/classificationService.js';
import { getAllTickets } from './services/ticketStore.js';
import { rootRouteHandler } from './routes/rootRoute.js';

const app = express();
const port = Number(process.env.PORT) || 3000;
const allowedOrigins = new Set(
  (process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);

app.use((req, res, next) => {
  const origin = req.get('Origin');
  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({ error: 'This origin is not allowed to access the API.' });
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/', rootRouteHandler);

app.use('/api/ai-mode', aiModeRoutes);
app.use('/api/tickets', ticketRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

app.use(errorHandler);

app.listen(port, '127.0.0.1', () => {
  console.log(`API server listening on http://127.0.0.1:${port}`);
  getAllTickets().then((tickets) => {
    for (const ticket of tickets.filter((item) => item.classificationStatus === 'pending')) {
      setImmediate(() => {
        classifyTicketById(ticket.id).catch((error) => {
          console.error(`Classification recovery failed for ticket ${ticket.id}:`, error.message);
        });
      });
    }
  }).catch((error) => {
    console.error('Could not inspect pending ticket classifications:', error.message);
  });
});
