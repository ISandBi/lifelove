import * as THREE from 'three';

const hud = document.getElementById('hud');
const room = new URLSearchParams(location.search).get('room') || 'demo';
const COLORS = { 1: 0xe5736b, 2: 0x6bb3e5 };
const LAMP = new THREE.Vector3(0, 0, -4); // misma posición que en world.js

// ---- escena: el apartamento hecho de bloques ----
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1620);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100);

const box = (w, h, d, color, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color }));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
};
box(11, 0.1, 9, 0x8a6a4b, 0, -0.05, 0);          // suelo (cubre los límites -5..5, -4..4)
box(11, 2.6, 0.2, 0xd8cfc4, 0, 1.3, -4.6);       // pared del fondo
box(0.2, 2.6, 9, 0xd8cfc4, -5.6, 1.3, 0);        // pared izquierda
box(0.2, 2.6, 9, 0xd8cfc4, 5.6, 1.3, 0);         // pared derecha
box(3, 0.6, 1.2, 0x7a5c8c, 2.5, 0.3, 3);         // sofá
box(1.8, 0.1, 1.2, 0xb08a5a, -3, 0.4, 2);        // mesa
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const sun = new THREE.DirectionalLight(0xffffff, 0.5); sun.position.set(3, 8, 5); sun.castShadow = true; scene.add(sun);

const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.25), new THREE.MeshStandardMaterial({ color: 0x555555 }));
lampBulb.position.set(LAMP.x, 1.4, LAMP.z); scene.add(lampBulb);
box(0.1, 1.3, 0.1, 0x333333, LAMP.x, 0.65, LAMP.z);
const lampLight = new THREE.PointLight(0xffd9a0, 0, 12); lampLight.position.copy(lampBulb.position); scene.add(lampLight);

// ---- jugadores ----
const avatars = new Map(); // slot -> {mesh, target}
function avatar(slot) {
  if (!avatars.has(slot)) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.8, 4, 12), new THREE.MeshStandardMaterial({ color: COLORS[slot] }));
    mesh.position.y = 0.7; mesh.castShadow = true; scene.add(mesh);
    avatars.set(slot, { mesh, target: new THREE.Vector3(0, 0.7, 0) });
  }
  return avatars.get(slot);
}

// ---- red ----
let mySlot = null;
const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/?room=${encodeURIComponent(room)}`);
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.t === 'hello') mySlot = m.slot;
  if (m.t === 'state') {
    for (const [slot, p] of Object.entries(m.players)) avatar(+slot).target.set(p.x, 0.7, p.z);
    for (const slot of [...avatars.keys()]) if (!m.players[slot]) { scene.remove(avatars.get(slot).mesh); avatars.delete(slot); }
    lampLight.intensity = m.lamp ? 30 : 0;
    lampBulb.material.color.set(m.lamp ? 0xffe9b0 : 0x555555);
    hud.innerHTML = `Sala <b>${room}</b> · eres el jugador <b style="color:#${COLORS[mySlot]?.toString(16)}">${mySlot}</b> · jugadores: ${Object.keys(m.players).length}/2<br>WASD o flechas: moverte · E: usar la lámpara`;
  }
  if (m.t === 'lamp' && !m.ok) hud.insertAdjacentText('beforeend', ' · (acércate a la lámpara)');
};
ws.onclose = (e) => { hud.textContent = e.code === 4001 ? 'La sala ya tiene dos jugadores. Prueba otro código: ?room=otro' : 'Desconectado.'; };

// ---- entrada: se envía la intención, nunca la posición ----
const keys = new Set();
let last = '';
function sendInput() {
  const dx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  const dz = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const msg = JSON.stringify({ t: 'input', dx, dz });
  if (msg !== last && ws.readyState === 1) { ws.send(msg); last = msg; }
}
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'e' && !e.repeat && ws.readyState === 1) ws.send(JSON.stringify({ t: 'lamp' }));
  keys.add(k); sendInput();
});
addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); sendInput(); });
addEventListener('blur', () => { keys.clear(); sendInput(); });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---- cada pestaña tiene su propia cámara ----
const camGoal = new THREE.Vector3();
function frame() {
  for (const a of avatars.values()) a.mesh.position.lerp(a.target, 0.25);
  const me = avatars.get(mySlot);
  const base = me ? me.mesh.position : new THREE.Vector3(0, 0.7, 0);
  camGoal.set(base.x, 4.5, base.z + 6);
  camera.position.lerp(camGoal, 0.1);
  camera.lookAt(base.x, 0.8, base.z);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
