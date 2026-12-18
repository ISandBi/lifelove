import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { startServer } from './server.js';

const srv = startServer(8099);
const open = (room) => new Promise((res) => {
  const ws = new WebSocket(`ws://localhost:8099/?room=${room}`);
  ws.state = null; ws.slot = null; ws.lampReply = null;
  ws.on('message', (d) => { const m = JSON.parse(d);
    if (m.t === 'hello') ws.slot = m.slot; if (m.t === 'state') ws.state = m; if (m.t === 'lamp') ws.lampReply = m; });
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
a.send(JSON.stringify({ t: 'lamp' })); await wait(100);
assert.equal(a.lampReply.ok, false);
console.log('OK: lámpara rechazada desde lejos');

// Acercarse a la lámpara (0,-4) y usarla
b.send(JSON.stringify({ t: 'input', dx: -1, dz: -1 })); await wait(1500);
b.send(JSON.stringify({ t: 'input', dx: 0, dz: 0 }));
b.send(JSON.stringify({ t: 'lamp' })); await wait(150);
assert.equal(b.lampReply.ok, true);
await wait(100);
assert.equal(a.state.lamp, true);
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
