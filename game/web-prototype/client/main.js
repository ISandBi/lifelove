import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BOUNDS, ROOMS, INTERACTABLES, roomAt } from '/layout.js';
import { rand, std, add, canvasTex } from './util.js';
import { buildHouse } from './house.js';
import { buildRooms } from './rooms.js';
import { makeCharacter } from './character.js';

const params = new URLSearchParams(location.search);
const room = params.get('room') || 'demo';
const LOW = params.get('calidad') === 'baja';
const DEBUG_CAM = params.get('cam')?.split(',').map(Number);          // ?cam=x,y,z,tx,ty,tz : cámara libre (para pruebas)
const FADE = params.get('fade') !== '0';
const FORCE_ON = params.get('encender')?.split(',');                  // ?encender=tv,desk : fuerza luces encendidas (solo para pruebas visuales)
const hud = document.getElementById('hud'), hint = document.getElementById('hint');
const COLORS = { 1: '#e0584f', 2: '#4f8fe0' };

// ---------- render ----------
const renderer = new THREE.WebGLRenderer({ antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(LOW ? 1 : Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d1a);
scene.fog = new THREE.Fog(0x232c52, 38, 90);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 100);

let composer = null;
if (!LOW) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.5, 1.0));
  composer.addPass(new OutputPass());
}

// ---------- exterior: cielo, luna, nieve ----------
const skyTex = canvasTex(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#050816'); gr.addColorStop(.6, '#1a2650'); gr.addColorStop(1, '#3b4a7e');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.3 + rand() * .7})`; g.fillRect(rand() * w, rand() * h * .8, 1 + rand() * 1.6, 1 + rand() * 1.6); }
});
skyTex.wrapS = THREE.RepeatWrapping; skyTex.repeat.set(2, 1);
const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, toneMapped: false, fog: false }));
sky.position.set(3, 0, 2.5); scene.add(sky);
const ground = add(scene, new THREE.PlaneGeometry(200, 200), std(0x7f90b8, 1), 3, -0.4, 2.5, false); ground.rotation.x = -Math.PI / 2;
const moon = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff4d8, toneMapped: false, fog: false })); moon.position.set(-18, 32, -65); scene.add(moon);
// copos: alrededor de toda la casa (no dentro de ella)
const FLAKES = LOW ? 700 : 1600, flakePos = new Float32Array(FLAKES * 3);
for (let i = 0; i < FLAKES; i++) {
  let x, z; do { x = -13 + rand() * 31; z = -12 + rand() * 29; } while (x > BOUNDS.minX - 0.3 && x < BOUNDS.maxX + 0.3 && z > BOUNDS.minZ - 0.3 && z < BOUNDS.maxZ + 0.3);
  flakePos.set([x, rand() * 9, z], i * 3);
}
const flakeGeo = new THREE.BufferGeometry(); flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
scene.add(new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, transparent: true, opacity: 0.9 })));

// ---------- luces globales ----------
scene.add(new THREE.HemisphereLight(0x6877b0, 0x3a2a22, 0.4));
const moonLight = new THREE.DirectionalLight(0x9db8ff, 1.3);
moonLight.position.set(-2, 15, -7); moonLight.target.position.set(3, 0, 2.5);
moonLight.castShadow = true; moonLight.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(moonLight.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 45 });
moonLight.shadow.bias = -0.0005; moonLight.shadow.normalBias = 0.04; moonLight.shadow.radius = 3;
scene.add(moonLight, moonLight.target);

// ---------- casa ----------
const house = buildHouse(scene);
const rooms = buildRooms(scene, LOW);

// ---------- personajes ----------
const avatars = new Map();
function avatar(slot) {
  if (!avatars.has(slot)) { const c = makeCharacter(slot, slot === mySlot ? 'Tú' : 'Tu pareja'); scene.add(c.g); avatars.set(slot, { ...c, target: new THREE.Vector3(), face: slot === 1 ? 0.5 : -0.5, speed: 0 }); }
  return avatars.get(slot);
}

// ---------- red ----------
let mySlot = null, on = Object.fromEntries(INTERACTABLES.map((i) => [i.id, i.on])), playerCount = 0;
const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/?room=${encodeURIComponent(room)}`);
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.t === 'hello') mySlot = m.slot;
  if (m.t === 'state') {
    for (const [slot, p] of Object.entries(m.players)) { const a = avatar(+slot); if (!a.seen) { a.g.position.set(p.x, 0, p.z); a.seen = true; } a.target.set(p.x, 0, p.z); }
    for (const slot of [...avatars.keys()]) if (!m.players[slot]) { scene.remove(avatars.get(slot).g); avatars.delete(slot); }
    on = m.on; if (FORCE_ON) for (const id of FORCE_ON) on[id] = true; playerCount = Object.keys(m.players).length;
  }
};
ws.onclose = (e) => { hud.textContent = e.code === 4001 ? 'La sala ya tiene dos jugadores. Prueba otro código: ?room=otro' : e.code === 4000 ? 'Código de sala inválido: usa 4 a 16 letras o números (por ejemplo ?room=casa2025).' : 'Desconectado.'; };

// ---------- entrada (se envía la intención, nunca la posición) ----------
const keys = new Set(); let yaw = 0, dist = 7.5, last = '', lastSent = 0;
function sendInput(force) {
  const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const r = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  const dx = +(r * Math.cos(yaw) - f * Math.sin(yaw)).toFixed(3), dz = +(-r * Math.sin(yaw) - f * Math.cos(yaw)).toFixed(3);
  const msg = JSON.stringify({ t: 'input', dx, dz }), now = performance.now();
  if (msg !== last && ws.readyState === 1 && (force || now - lastSent > 50)) { ws.send(msg); last = msg; lastSent = now; }
}
addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (k === 'e' && !e.repeat && ws.readyState === 1) ws.send(JSON.stringify({ t: 'use' })); keys.add(k); sendInput(true); });
addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); sendInput(true); });
addEventListener('blur', () => { keys.clear(); sendInput(true); });
let drag = false;
renderer.domElement.addEventListener('pointerdown', () => { drag = true; });
addEventListener('pointerup', () => { drag = false; });
addEventListener('pointermove', (e) => { if (drag) yaw -= e.movementX * 0.006; });
addEventListener('wheel', (e) => { dist = Math.min(13, Math.max(3, dist + e.deltaY * 0.005)); }, { passive: true });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer?.setSize(innerWidth, innerHeight); });

// ---------- bucle ----------
let prev = performance.now(), t = 0, lastHud = '';
const camGoal = new THREE.Vector3(), look = new THREE.Vector3(0, 1, 0), tmpV = new THREE.Vector3();
function frame() {
  const now = performance.now(), dt = Math.min((now - prev) / 1000, 0.1); prev = now; t += dt;
  const k = 1 - Math.exp(-dt * 14);
  sendInput(false);
  for (const a of avatars.values()) {
    const dx = a.target.x - a.g.position.x, dz = a.target.z - a.g.position.z, d = Math.hypot(dx, dz);
    a.g.position.x += dx * k; a.g.position.z += dz * k;
    a.speed = d * 14;
    if (a.speed > 0.4) { const want = Math.atan2(dx, dz); let diff = want - a.face; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); a.face += diff * (1 - Math.exp(-dt * 12)); }
    a.g.rotation.y = a.face;
    a.animate(dt, a.speed, t);
  }
  const me = avatars.get(mySlot);
  if (DEBUG_CAM) { camera.position.set(...DEBUG_CAM.slice(0, 3)); camera.lookAt(...DEBUG_CAM.slice(3, 6)); }
  else if (me) {
    look.lerp(tmpV.set(me.g.position.x, 1.0, me.g.position.z), 1 - Math.exp(-dt * 6));
    camGoal.set(look.x + Math.sin(yaw) * dist, 2.2 + dist * 0.38, look.z + Math.cos(yaw) * dist);
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 6)); camera.lookAt(look);
  } else { camera.position.set(3, 9, 16); camera.lookAt(3, 0.5, 2); }

  // texto de pantalla: habitación actual y objeto cercano
  if (me) {
    const rid = roomAt(me.g.position.x, me.g.position.z);
    let near = null, nd = Infinity;
    for (const i of INTERACTABLES) { const d = Math.hypot(me.g.position.x - i.x, me.g.position.z - i.z); if (d < i.r && d < nd) { near = i; nd = d; } }
    const color = COLORS[mySlot] || '#fff';
    const txt = `<b>${rid ? ROOMS[rid].name : 'Fuera de las habitaciones'}</b> · sala <b>${room}</b> · jugador <b style="color:${color}">${mySlot}</b> · ${playerCount}/2 en casa<br>WASD / flechas: moverte · arrastra: girar cámara · rueda: zoom · E: usar`;
    if (txt !== lastHud) { hud.innerHTML = txt; lastHud = txt; }
    hint.style.opacity = near ? 1 : 0;
    if (near) hint.innerHTML = `Pulsa <b>E</b> para ${on[near.id] ? 'apagar' : 'encender'} ${near.label}`;
  }

  house.update(camera.position, me ? me.g.position : look, dt, FADE && !DEBUG_CAM);
  rooms.update(t, dt, on);
  const p = flakeGeo.attributes.position;
  for (let i = 0; i < FLAKES; i++) { let y = p.getY(i) - dt * (0.6 + (i % 5) * 0.12); if (y < -0.3) y = 9; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * 0.15); }
  p.needsUpdate = true;
  composer ? composer.render() : renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
