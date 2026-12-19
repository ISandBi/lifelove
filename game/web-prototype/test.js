import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { startServer } from './server.js';
import { World } from './world.js';
import { ROOMS, roomAt, COLLIDERS, WALLS, DOORS, WINDOWS } from './client/layout.js';

// --- pruebas de la casa, sin red ---
const stepFor = (w, secs) => { for (let i = 0; i < secs * 20; i++) w.step(0.05); };
{
  const w = new World(); w.join(1); const p = w.players.get(1);
  // muro sólido: desde la sala hacia el dormitorio, lejos de la puerta
  p.x = 5.0; p.z = 2.5; w.setInput(1, 1, 0); stepFor(w, 2);
  assert.ok(p.x <= 5.25, `atravesó el muro: ${p.x}`);
  console.log('OK: un muro bloquea el paso, x =', p.x.toFixed(2));
  // por la puerta sí se pasa
  p.x = 4.5; p.z = 0.15; w.setInput(1, 1, 0); stepFor(w, 1.5);
  assert.ok(p.x > 6.5, `no pasó por la puerta: ${p.x}`);
  console.log('OK: se pasa por la puerta al dormitorio, x =', p.x.toFixed(2));
  // un jugador no sale de la casa por el fondo ni por la ventana
  p.x = 11.2; p.z = -2.0; w.setInput(1, 1, 0); stepFor(w, 2);
  assert.ok(p.x < 12.0, 'salió por la ventana');
  // se puede llegar a cada habitación desde la sala siguiendo puertas
  const route = [[-2.9, 3.9], [-2.9, 5.2], [-1.8, 7.0], [1.0, 3.9], [1.0, 5.4], [5.0, 7.3], [6.4, 7.3], [4.5, 0.15], [7.0, 0.15], [11.0, 2.7], [11.0, 4.6]];
  const blockedAt = (x, z) => COLLIDERS.some((o) => Math.abs(x - o.cx) < o.hx + 0.3 && Math.abs(z - o.cz) < o.hz + 0.3);
  const bad = route.filter(([x, z]) => blockedAt(x, z));
  assert.deepEqual(bad, [], 'puntos de la ruta bloqueados');
  console.log('OK: los puntos de paso entre habitaciones están libres');
  // desde el spawn de cada jugador no hay muebles encima
  for (const s of [-2, 2]) assert.ok(!blockedAt(s, 0));
  assert.equal(roomAt(9, -1), 'bedroom'); assert.equal(roomAt(0, 0), 'living'); assert.equal(roomAt(9, 7), 'bath');
  console.log('OK: habitaciones detectadas;', Object.keys(ROOMS).length, 'habitaciones,', DOORS.length, 'puertas,', WINDOWS.length, 'ventanas,', WALLS.length, 'tramos de muro');
}

const srv = startServer(8099);
const open = (room) => new Promise((res) => {
  const ws = new WebSocket(`ws://localhost:8099/?room=${room}`);
  ws.state = null; ws.slot = null; ws.lampReply = null;
  ws.on('message', (d) => { const m = JSON.parse(d);
    if (m.t === 'hello') ws.slot = m.slot; if (m.t === 'state') ws.state = m; if (m.t === 'use') ws.lampReply = m; });
  ws.on('open', () => res(ws));
  ws.on('close', (c) => { ws.closeCode = c; });
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const a = await open('sala1'); const b = await open('sala1');
await wait(200);
assert.deepEqual([a.slot, b.slot], [1, 2]);
console.log('OK: dos jugadores en el mismo mundo');

// A intenta hacer trampa pidiendo velocidad 100: el servidor la limita
a.send(JSON.stringify({ t: 'input', dx: 100, dz: 0 }));
await wait(1000);
const px = a.state.players[1].x;
assert.ok(px - -2 <= 3.3, `A avanzó demasiado: ${px}`);
console.log('OK: velocidad limitada por el servidor, x =', px);

// A se detiene; pasado un momento, A y B ven la misma posición
a.send(JSON.stringify({ t: 'input', dx: 0, dz: 0 })); await wait(300);
assert.deepEqual(b.state.players[1], a.state.players[1]);
console.log('OK: B ve la misma posición de A');

// Usar la lámpara desde lejos se rechaza
a.send(JSON.stringify({ t: 'use' })); await wait(100);
assert.equal(a.lampReply.ok, false);
console.log('OK: lámpara rechazada desde lejos');

// Acercarse a la lámpara (0,-4) y usarla
b.send(JSON.stringify({ t: 'input', dx: -1, dz: -1 })); await wait(1500);
b.send(JSON.stringify({ t: 'input', dx: 0, dz: 0 }));
b.send(JSON.stringify({ t: 'use' })); await wait(150);
assert.equal(b.lampReply.ok, true);
await wait(100);
assert.equal(a.state.on.lamp, true);
console.log('OK: lámpara aceptada de cerca y A la ve encendida');

// Un mueble bloquea el paso (el árbol está en x -3.8, z -2.8)
const e = await open('sala3'); await wait(150);
// apunta al centro del árbol: sin colisión acabaría pasando por su centro (a ~1.2 m más allá)
e.send(JSON.stringify({ t: 'input', dx: -1.8, dz: -2.8 })); await wait(1500);
const { x: ex, z: ez } = e.state.players[1];
const inTree = Math.abs(ex + 3.8) < 0.7 && Math.abs(ez + 2.8) < 0.7;
assert.ok(!inTree && Math.hypot(ex + 3.8, ez + 2.8) < 2.2, `atravesó el árbol: ${ex}, ${ez}`);
console.log('OK: el árbol bloquea el paso, posición', ex, ez);
e.close();

// Tercera persona rechazada; mensajes basura no tumban el servidor
const c = await open('sala1'); await wait(150);
assert.equal(c.closeCode, 4001);
a.send('esto no es json'); a.send(JSON.stringify({ t: 'input', dx: 'x', dz: NaN })); await wait(100);
assert.ok(a.state.tick > 0);
console.log('OK: sala llena y entradas inválidas toleradas');

// Salas aisladas
const d = await open('sala2'); await wait(200);
assert.equal(d.slot, 1); assert.deepEqual(Object.keys(d.state.players), ['1']);
console.log('OK: salas aisladas');

[a, b, d].forEach((w) => w.close()); srv.close(); process.exit(0);
