const { WebSocketServer } = require('ws');

const clients = new Map(); // projectId -> Set of ws clients

const initWS = (server) => {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws, req) => {
    const params = new URLSearchParams(req.url.replace('/?', ''));
    const projectId = params.get('projectId');

    if (!projectId) { ws.close(); return; }

    if (!clients.has(projectId)) clients.set(projectId, new Set());
    clients.get(projectId).add(ws);

    ws.on('close', () => {
      clients.get(projectId)?.delete(ws);
    });

    ws.send(JSON.stringify({ type: 'connected', projectId }));
  });
};

const broadcast = (projectId, message) => {
  const room = clients.get(projectId.toString());
  if (!room) return;
  const payload = JSON.stringify(message);
  room.forEach(ws => {
    if (ws.readyState === 1) ws.send(payload);
  });
};

module.exports = { initWS, broadcast };