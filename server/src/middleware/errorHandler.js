export function errorHandler(error, _req, res, _next) {
  console.error('API request failed:', error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
  const message = status === 400 ? 'Request body must contain valid JSON.' : status === 413 ? 'Request body is too large.' : 'An unexpected server error occurred.';
  res.status(status).json({ error: message });
}
