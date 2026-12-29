// The last stop for a request that failed. A request Express couldn't read (broken
// JSON, a body too big) is the sender's fault and keeps its 4xx status; anything
// else is ours, and a 500. The detail goes to the server log, never to the page.

// eslint-disable-next-line no-unused-vars -- Express needs four arguments to see an error handler
export function errorHandler(error, req, res, next) {
  if (error.status >= 400 && error.status < 500) {
    console.warn('Pulse: bad request:', error.message);
    return res.status(error.status).json({ error: 'The server couldn’t read that request.' });
  }
  console.error('Pulse: request failed', error);
  res.status(500).json({ error: 'Something went wrong on the server.' });
}
