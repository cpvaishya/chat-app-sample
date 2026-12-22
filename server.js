const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 3000;
const MAX_MESSAGES = 100;
const MAX_BODY_BYTES = 16 * 1024;
const messages = [];
const clients = new Set();
const indexPath = path.join(__dirname, 'public', 'index.html');

function sendJson(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function broadcast(event, payload) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    if (!client.write(frame)) {
      clients.delete(client);
      client.end();
    }
  }
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
      const error = new Error('Request body is too large');
      error.status = 413;
      throw error;
    }
  }

  try {
    return JSON.parse(body);
  } catch {
    const error = new Error('Request body must be valid JSON');
    error.status = 400;
    throw error;
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/') {
    fs.readFile(indexPath, (error, html) => {
      if (error) return sendJson(res, 500, { error: 'Could not load the chat client' });
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(html);
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/events') {
    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache',
      connection: 'keep-alive'
    });
    res.write(`event: history\ndata: ${JSON.stringify(messages)}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/messages') {
    try {
      const input = await readJson(req);
      const name = typeof input.name === 'string' ? input.name.trim() : '';
      const text = typeof input.text === 'string' ? input.text.trim() : '';

      if (!name || name.length > 30 || !text || text.length > 500) {
        return sendJson(res, 400, { error: 'Name must be 1–30 characters and message 1–500 characters' });
      }

      const message = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        text,
        createdAt: new Date().toISOString()
      };
      messages.push(message);
      if (messages.length > MAX_MESSAGES) messages.shift();
      broadcast('message', message);
      return sendJson(res, 201, message);
    } catch (error) {
      return sendJson(res, error.status || 400, { error: error.message || 'Could not read message' });
    }
  }

  return sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`Chat app listening at http://localhost:${PORT}`);
});
