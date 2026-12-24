export function rootRouteHandler(_request, response) {
  response.json({
    name: 'e2MTicket AI API',
    status: 'running',
    endpoints: {
      health: '/api/health',
      aiMode: '/api/ai-mode',
      tickets: '/api/tickets',
    },
  });
}
