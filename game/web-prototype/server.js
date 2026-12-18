import { WebSocketServer } from 'ws';
import { World, TICK_HZ } from './world.js';

export function startServer(port = 8080) {
  const rooms = new Map(); // código de sala -> {world, sockets: Map(slot, ws)}
  const wss = new WebSocketServer({ port, maxPayload: 1024 });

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
      else if (m.t === 'lamp') ws.send(JSON.stringify({ t: 'lamp', ok: r.world.useLamp(slot) }));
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

  return { close: () => { clearInterval(timer); wss.close(); } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer(Number(process.env.PORT) || 8080);
  console.log('Mundo en ws://localhost:' + (process.env.PORT || 8080) + '/?room=demo');
}
