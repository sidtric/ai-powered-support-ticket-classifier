import test from 'node:test';
import assert from 'node:assert/strict';
import { rootRouteHandler } from '../src/routes/rootRoute.js';

test('root route reports the API status and available endpoint paths', () => {
  let responseBody;
  rootRouteHandler({}, { json: (body) => { responseBody = body; } });

  assert.deepEqual(responseBody, {
    name: 'e2MTicket AI API',
    status: 'running',
    endpoints: {
      health: '/api/health',
      aiMode: '/api/ai-mode',
      tickets: '/api/tickets',
    },
  });
});
