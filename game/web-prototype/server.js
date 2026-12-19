import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { World, TICK_HZ } from './world.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
// Carpetas públicas: solo el cliente y el build de three.js
const ROOTS = {
  '/vendor/three-addons/': path.join(here, 'node_modules/three/examples/jsm'),
  '/vendor/three/': path.join(here, 'node_modules/three/build'),
  '/': path.join(here, 'client'),
};

function serveStatic(req, res) {
  const url = new URL(req.url, 'http://x').pathname;
  const prefix = Object.keys(ROOTS).find((p) => url.startsWith(p));
  const rel = url === '/' ? 'index.html' : url.slice(prefix.length);
  const file = path.resolve(ROOTS[prefix], rel);
  // evita salir de la carpeta (../)
  if (!file.startsWith(ROOTS[prefix] + path.sep) || !TYPES[path.extname(file)]) { res.writeHead(404).end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] }).end(data);
  });
}

export function startServer(port = 8080) {
  const rooms = new Map(); // código de sala -> {world, sockets: Map(slot, ws)}
  const httpServer = http.createServer(serveStatic).listen(port);
  const wss = new WebSocketServer({ server: httpServer, maxPayload: 1024 });

  wss.on('connection', (ws, req) => {
    const room = new URL(req.url, 'http://x').searchParams.get('room') || '';
    if (!/^[a-z0-9]{4,16}$/i.test(room)) return ws.close(4000, 'sala invalida');
    let r = rooms.get(room);
    if (!r) rooms.set(room, (r = { world: new World(), sockets: new Map() }));
    const slot = [1, 2].find((s) => !r.sockets.has(s));
    if (!slot) return ws.close(4001, 'sala llena');
    r.sockets.set(slot, ws);
    r.world.join(slot);
    ws.send(JSON.stringify({ t: 'hello', slot }));

    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (m.t === 'input') r.world.setInput(slot, m.dx, m.dz);
      else if (m.t === 'use') { const id = r.world.use(slot); ws.send(JSON.stringify({ t: 'use', ok: !!id, id })); }
    });
    ws.on('close', () => {
      r.sockets.delete(slot); r.world.leave(slot);
      if (!r.sockets.size) rooms.delete(room);
    });
  });

  const timer = setInterval(() => {
    for (const r of rooms.values()) {
      r.world.step(1 / TICK_HZ);
      const msg = JSON.stringify({ t: 'state', ...r.world.snapshot() });
      for (const ws of r.sockets.values()) if (ws.readyState === 1) ws.send(msg);
    }
  }, 1000 / TICK_HZ);

  return { close: () => { clearInterval(timer); wss.close(); httpServer.close(); } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  startServer(Number(process.env.PORT) || 8080);
  console.log('Abre http://localhost:' + (process.env.PORT || 8080) + '/?room=demo en dos pestañas');
}
