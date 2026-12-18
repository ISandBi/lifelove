import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LAMP, BOUNDS } from '/layout.js';

const params = new URLSearchParams(location.search);
const room = params.get('room') || 'demo';
const LOW = params.get('calidad') === 'baja';
const hud = document.getElementById('hud');
const hint = document.getElementById('hint');
const COLORS = { 1: 0xc2453f, 2: 0x3f7fc2 };
const HAT = { 1: 0x2f7d46, 2: 0xb8342f };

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
scene.fog = new THREE.Fog(0x232c52, 28, 75);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.28;
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 80);

let composer = null;
if (!LOW) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.35, 0.5, 1.0));
  composer.addPass(new OutputPass());
}

// ---------- utilidades ----------
const rand = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(42); // aleatorio fijo: la escena es igual cada vez
const std = (color, rough = 0.7, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
function add(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
const rbox = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, r);
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}

// ---------- texturas procedurales ----------
const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  const n = 8, pw = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    const l = 38 + rand() * 14, hue = 26 + rand() * 6;
    g.fillStyle = `hsl(${hue} 52% ${l}%)`; g.fillRect(i * pw, j * (h / 4) + (i % 2) * 40, pw - 2, h / 4 - 2);
    for (let k = 0; k < 14; k++) { g.strokeStyle = `hsla(${hue} 45% ${l - 9}% / .35)`; g.lineWidth = 1;
      const y0 = j * (h / 4) + rand() * (h / 4); g.beginPath(); g.moveTo(i * pw, y0); g.bezierCurveTo(i * pw + pw * .3, y0 + 3, i * pw + pw * .7, y0 - 3, (i + 1) * pw, y0); g.stroke(); }
  }
}, [2.2, 1.8]);
const rugTex = canvasTex(512, 512, (g, w) => {
  const c = w / 2; g.fillStyle = '#7d1f2a'; g.fillRect(0, 0, w, w);
  [[.46, '#e8d6b0'], [.42, '#7d1f2a'], [.34, '#2f5b45'], [.3, '#7d1f2a'], [.2, '#e8d6b0'], [.17, '#a1303b']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r * w, 0, 7); g.fill(); });
  g.strokeStyle = '#e8d6b0'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(c + Math.cos(a) * w * .06, c + Math.sin(a) * w * .06); g.lineTo(c + Math.cos(a) * w * .17, c + Math.sin(a) * w * .17); g.stroke(); }
});
const skyTex = canvasTex(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#050816'); gr.addColorStop(.6, '#1a2650'); gr.addColorStop(1, '#3b4a7e');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.3 + rand() * .7})`; g.fillRect(rand() * w, rand() * h * .8, 1 + rand() * 1.6, 1 + rand() * 1.6); }
});

// ---------- estructura ----------
const wallMat = std(0xe6d8c4, 0.92);
const trimMat = std(0xf2ead9, 0.6);
add(scene, new THREE.BoxGeometry(11.4, 0.2, 9.4), std(0xffffff, 0.45, 0, { map: floorTex }), 0, -0.1, 0);
add(scene, new THREE.BoxGeometry(0.2, 2.9, 9.4), wallMat, -5.6, 1.35, 0);
add(scene, new THREE.BoxGeometry(0.2, 2.9, 9.4), wallMat, 5.6, 1.35, 0);
// pared del fondo con hueco de ventana (x -2.5..-0.5, y 0.9..2.2)
add(scene, new THREE.BoxGeometry(3.1, 2.9, 0.2), wallMat, -4.05, 1.35, -4.6);
add(scene, new THREE.BoxGeometry(5.1, 2.9, 0.2), wallMat, 3.05, 1.35, -4.6);
add(scene, new THREE.BoxGeometry(2, 0.9, 0.2), wallMat, -1.5, 0.45, -4.6);
add(scene, new THREE.BoxGeometry(2, 0.7, 0.2), wallMat, -1.5, 2.55, -4.6);
for (const [w, h, d, x, y, z] of [[11.2, 0.14, 0.05, 0, 0.07, -4.47], [0.05, 0.14, 9.2, -5.47, 0.07, 0], [0.05, 0.14, 9.2, 5.47, 0.07, 0]])
  add(scene, new THREE.BoxGeometry(w, h, d), trimMat, x, y, z, false);
// marco de la ventana
for (const [w, h, x, y] of [[2.1, 0.08, -1.5, 0.92], [2.1, 0.08, -1.5, 2.2], [0.08, 1.3, -2.5, 1.56], [0.08, 1.3, -0.5, 1.56], [0.05, 1.3, -1.5, 1.56]])
  add(scene, new THREE.BoxGeometry(w, h, 0.12), trimMat, x, y, -4.55, false);
add(scene, new THREE.BoxGeometry(2.3, 0.06, 0.3), trimMat, -1.5, 0.88, -4.4, false);

// exterior: cielo nocturno, nieve en el suelo y copos
skyTex.wrapS = THREE.RepeatWrapping; skyTex.repeat.set(2, 1);
const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, toneMapped: false, fog: false }));
scene.add(sky);
const snowGround = add(scene, new THREE.PlaneGeometry(160, 160), std(0x7f90b8, 1), 0, -0.4, 0, false); snowGround.rotation.x = -Math.PI / 2;
const moon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff4d8, toneMapped: false }));
moon.position.set(-12, 22, -50); scene.add(moon);
const FLAKES = 900, flakePos = new Float32Array(FLAKES * 3);
for (let i = 0; i < FLAKES; i++) { flakePos[i * 3] = -10 + rand() * 18; flakePos[i * 3 + 1] = rand() * 9; flakePos[i * 3 + 2] = -5.5 - rand() * 8; }
const flakeGeo = new THREE.BufferGeometry(); flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
scene.add(new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, transparent: true, opacity: 0.9 })));

// ---------- luces ----------
scene.add(new THREE.HemisphereLight(0x6877b0, 0x3a2a22, 0.35));
const moonLight = new THREE.DirectionalLight(0x9db8ff, 2.2);
moonLight.position.set(-4, 5, -12); moonLight.target.position.set(-0.5, 0, -1);
moonLight.castShadow = true; moonLight.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(moonLight.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 35 });
moonLight.shadow.bias = -0.0004; moonLight.shadow.normalBias = 0.03; moonLight.shadow.radius = 4;
scene.add(moonLight, moonLight.target);

// ---------- chimenea ----------
const fire = new THREE.Group(); fire.position.set(2.2, 0, -4.3); scene.add(fire);
const stone = std(0x8a8077, 0.95);
add(fire, rbox(2.4, 1.3, 0.55, 0.03), stone, 0, 0.65, 0);
add(fire, new THREE.BoxGeometry(2.7, 0.12, 0.7), std(0x5a3d28, 0.6), 0, 1.36, 0.02);
add(fire, new THREE.BoxGeometry(1.2, 0.8, 0.4), std(0x0e0907, 1), 0, 0.5, 0.18, false);
const flames = [];
for (const [x, s] of [[-0.25, 0.8], [0, 1.1], [0.25, 0.7]]) {
  const f = new THREE.Mesh(new THREE.ConeGeometry(0.17 * s, 0.55 * s, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false }));
  f.position.set(x, 0.3 + 0.2 * s, 0.25); fire.add(f); flames.push(f);
}
add(fire, new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), std(0x3a2418, 1), 0, 0.12, 0.25).rotation.z = Math.PI / 2;
const fireLight = new THREE.PointLight(0xff7a2a, 9, 0, 2); fireLight.position.set(2.2, 0.7, -3.7); scene.add(fireLight);
for (const x of [-0.6, 0.55]) { // calcetines
  add(fire, rbox(0.14, 0.4, 0.1, 0.03), std(0xb8342f, 0.9), x, 1.1, 0.3, false);
  add(fire, rbox(0.15, 0.08, 0.11, 0.02), std(0xffffff, 1), x, 1.3, 0.3, false);
}

// ---------- sofá, mesas, cocina ----------
const sofa = new THREE.Group(); sofa.position.set(2.5, 0, 3); scene.add(sofa);
const velvet = std(0x7a2f45, 0.85);
add(sofa, rbox(3, 0.45, 1.2, 0.1), velvet, 0, 0.3, 0);
add(sofa, rbox(3, 0.75, 0.3, 0.12), velvet, 0, 0.7, 0.45);
for (const x of [-1.42, 1.42]) add(sofa, rbox(0.26, 0.65, 1.2, 0.1), velvet, x, 0.45, 0);
for (const x of [-0.7, 0.7]) add(sofa, rbox(1.3, 0.2, 0.9, 0.08), std(0x8d3a52, 0.9), x, 0.62, -0.05);
add(sofa, rbox(0.5, 0.45, 0.14, 0.06), std(0xe4c9a0, 0.95), -1, 0.9, 0.2).rotation.z = 0.15;
add(sofa, rbox(0.5, 0.45, 0.14, 0.06), std(0x2f5b45, 0.95), 1, 0.9, 0.2).rotation.z = -0.15;
const wood = std(0x6e4a2e, 0.5);
const coffee = new THREE.Group(); coffee.position.set(2.5, 0, 1.3); scene.add(coffee);
add(coffee, rbox(1.6, 0.07, 0.8, 0.03), wood, 0, 0.42, 0);
for (const [x, z] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) add(coffee, new THREE.CylinderGeometry(0.03, 0.025, 0.4, 8), wood, x, 0.2, z);
add(coffee, new THREE.CylinderGeometry(0.07, 0.06, 0.1, 16), std(0xf3efe6, 0.3), 0.4, 0.5, 0.1);        // taza
const candle = add(coffee, new THREE.CylinderGeometry(0.04, 0.04, 0.16, 12), std(0xf6ecd6, 0.8), -0.4, 0.53, -0.1);
const candleFlame = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc261, toneMapped: false }));
candleFlame.position.set(-0.4, 0.64, -0.1); coffee.add(candleFlame);
const candleLight = new THREE.PointLight(0xffb55a, 1.6, 0, 2); candleLight.position.set(2.1, 0.75, 1.2); scene.add(candleLight);

const dining = new THREE.Group(); dining.position.set(-3, 0, 2); scene.add(dining);
add(dining, rbox(1.8, 0.07, 1, 0.03), wood, 0, 0.75, 0);
for (const [x, z] of [[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]]) add(dining, new THREE.CylinderGeometry(0.04, 0.035, 0.74, 8), wood, x, 0.37, z);
for (const z of [-0.85, 0.85]) { add(dining, rbox(0.5, 0.06, 0.5, 0.03), std(0x4a3320, 0.6), 0, 0.46, z);
  add(dining, rbox(0.5, 0.5, 0.05, 0.02), std(0x4a3320, 0.6), 0, 0.75, z + Math.sign(z) * 0.22);
  for (const [x, zz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) add(dining, new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6), wood, x, 0.22, z + zz); }
add(dining, new THREE.CylinderGeometry(0.1, 0.07, 0.25, 16), std(0x9fb8d6, 0.15, 0.1), 0, 0.91, 0);   // jarrón
for (let i = 0; i < 6; i++) add(dining, new THREE.SphereGeometry(0.07, 8, 8), std(i % 2 ? 0xd8453a : 0xf2e9d8, 0.8), (rand() - .5) * 0.18, 1.08 + rand() * 0.1, (rand() - .5) * 0.18, false);

const counter = new THREE.Group(); counter.position.set(4.4, 0, -2.5); scene.add(counter);
add(counter, rbox(1.2, 0.86, 3, 0.03), std(0xe9e6df, 0.7), 0, 0.43, 0);
add(counter, rbox(1.3, 0.06, 3.1, 0.02), std(0x2d2f33, 0.25, 0.1), 0, 0.89, 0);
add(counter, new THREE.CylinderGeometry(0.2, 0.17, 0.12, 20), std(0xd9a441, 0.4, 0.5), 0, 0.98, -0.8);   // cuenco
for (let i = 0; i < 5; i++) add(counter, new THREE.SphereGeometry(0.06, 10, 10), std([0xc23b2e, 0xe3b02d, 0x4d8c3a][i % 3], 0.5), (rand() - .5) * 0.2, 1.06, -0.8 + (rand() - .5) * 0.2, false);

// ---------- árbol de Navidad ----------
const tree = new THREE.Group(); tree.position.set(-3.8, 0, -2.8); scene.add(tree);
add(tree, new THREE.CylinderGeometry(0.12, 0.16, 0.4, 10), std(0x4a2e1c, 1), 0, 0.2, 0);
const needle = std(0x1b5a2c, 0.9);
[[0.95, 0.95, 0.35], [0.8, 0.9, 0.95], [0.62, 0.85, 1.5], [0.42, 0.8, 2.0]].forEach(([r, h, y]) => add(tree, new THREE.ConeGeometry(r, h, 24), needle, 0, y + 0.15, 0));
const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false })); star.position.y = 2.82; tree.add(star);
const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), 90);
const lcols = [0xffd27a, 0xff6b5e, 0x8fd0ff, 0xb6ff9a], tmp = new THREE.Object3D();
for (let i = 0; i < 90; i++) { const t = rand(), y = 0.55 + t * 2.1, r = (1 - t) * 0.82 * (0.8 + rand() * 0.2), a = rand() * 6.283;
  tmp.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tmp.updateMatrix(); lights.setMatrixAt(i, tmp.matrix); lights.setColorAt(i, new THREE.Color(lcols[i % 4])); }
tree.add(lights);
for (let i = 0; i < 16; i++) { const t = rand() * 0.9, y = 0.6 + t * 1.9, r = (1 - t) * 0.78, a = rand() * 6.283;
  add(tree, new THREE.SphereGeometry(0.075, 14, 14), std(i % 2 ? 0xd8362e : 0xe6b84a, 0.2, 0.8), Math.cos(a) * r, y, Math.sin(a) * r, false); }
const wrap = [0xc23b2e, 0x2f6f9e, 0xe3b02d];
[[0.95, 0.55], [1.2, -0.25], [0.7, -0.95]].forEach(([x, z], i) => { const s = 0.28 + i * 0.05, c = wrap[i];
  add(tree, rbox(s, s, s, 0.02), std(c, 0.5), x - 0.2, s / 2, z); add(tree, new THREE.BoxGeometry(s + 0.01, s + 0.01, 0.05), std(0xf2e6c8, 0.4), x - 0.2, s / 2, z, false); });

// ---------- lámpara de pie, planta, estantería, guirnalda, muérdago ----------
const lampG = new THREE.Group(); lampG.position.set(LAMP.x, 0, LAMP.z + 0.15); scene.add(lampG);
add(lampG, new THREE.CylinderGeometry(0.2, 0.22, 0.05, 20), std(0x25262b, 0.4, 0.7), 0, 0.025, 0);
add(lampG, new THREE.CylinderGeometry(0.02, 0.02, 1.35, 8), std(0x25262b, 0.4, 0.7), 0, 0.7, 0);
const shadeMat = new THREE.MeshStandardMaterial({ color: 0xf3e6c8, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffb860, emissiveIntensity: 0 });
const shade = add(lampG, new THREE.CylinderGeometry(0.22, 0.34, 0.45, 24, 1, true), shadeMat, 0, 1.5, 0, false);
const lampLight = new THREE.PointLight(0xffc877, 0, 0, 2); lampLight.position.set(LAMP.x, 1.5, LAMP.z + 0.5); lampLight.castShadow = !LOW;
lampLight.shadow.mapSize.set(1024, 1024); lampLight.shadow.bias = -0.002; scene.add(lampLight);

const plant = new THREE.Group(); plant.position.set(-4.5, 0, 3.3); scene.add(plant);
add(plant, new THREE.CylinderGeometry(0.28, 0.2, 0.45, 16), std(0xb35f3c, 0.8), 0, 0.22, 0);
for (let i = 0; i < 16; i++) { const l = add(plant, new THREE.SphereGeometry(0.2, 10, 8), std(0x2f7a3d + (i % 3) * 0x0a1a05, 0.7), (rand() - .5) * 0.5, 0.75 + rand() * 0.6, (rand() - .5) * 0.5, false); l.scale.set(1, 0.35, 0.6); l.rotation.set(rand() * 3, rand() * 3, rand() * 3); }

const shelf = new THREE.Group(); shelf.position.set(-5.35, 0, -0.1); scene.add(shelf);
add(shelf, rbox(0.4, 2.2, 2.4, 0.02), std(0x5b3d26, 0.6), 0, 1.1, 0);
for (let r = 0; r < 5; r++) { let z = -1.05;
  while (z < 1.0) { const w = 0.05 + rand() * 0.06, h = 0.28 + rand() * 0.14;
    add(shelf, new THREE.BoxGeometry(0.26, h, w), std(new THREE.Color().setHSL(rand(), 0.45, 0.4), 0.8), 0.07, 0.28 + r * 0.42 + h / 2, z + w / 2, false); z += w + 0.01; } }

const wreath = new THREE.Group(); wreath.position.set(5.46, 1.7, 0.6); wreath.rotation.y = -Math.PI / 2; scene.add(wreath);
add(wreath, new THREE.TorusGeometry(0.4, 0.1, 12, 32), std(0x1f6a30, 0.9), 0, 0, 0, false);
add(wreath, new THREE.BoxGeometry(0.2, 0.08, 0.04), std(0xc23b2e, 0.6), -0.08, -0.4, 0.08, false);
add(wreath, new THREE.BoxGeometry(0.2, 0.08, 0.04), std(0xc23b2e, 0.6), 0.08, -0.4, 0.08, false);
for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(wreath, new THREE.SphereGeometry(0.04, 8, 8), std(0xd8362e, 0.4), Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.09, false); }

const mistle = new THREE.Group(); mistle.position.set(-1.5, 2.15, -4.42); scene.add(mistle);   // el muérdago, colgado del marco de la ventana
add(mistle, new THREE.CylinderGeometry(0.004, 0.004, 0.2, 4), std(0xc23b2e, 0.5), 0, -0.1, 0, false);
for (let i = 0; i < 14; i++) { const l = add(mistle, new THREE.SphereGeometry(0.06, 8, 6), std(0x4f8f3a, 0.6), (rand() - .5) * 0.22, -0.3 - rand() * 0.14, (rand() - .5) * 0.1, false); l.scale.set(1, 0.4, 0.7); l.rotation.z = rand() * 3; }
for (const [x, y] of [[-0.05, -0.36], [0.04, -0.34], [0, -0.42]]) add(mistle, new THREE.SphereGeometry(0.025, 8, 8), std(0xf8f4ea, 0.3), x, y, 0.05, false);
add(mistle, new THREE.BoxGeometry(0.1, 0.05, 0.02), std(0xc23b2e, 0.5), 0, -0.2, 0.04, false);

const rug = new THREE.Mesh(new THREE.CircleGeometry(2.1, 48), std(0xffffff, 1, 0, { map: rugTex }));
rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.012, 0.4); rug.receiveShadow = true; scene.add(rug);

// ---------- personajes ----------
function makeCharacter(slot) {
  const g = new THREE.Group(), skin = std(slot === 1 ? 0xf0c4a0 : 0xc99068, 0.6), cloth = std(COLORS[slot], 0.85), dark = std(0x2b2430, 0.9);
  const hip = (x) => { const p = new THREE.Group(); p.position.set(x, 0.62, 0); g.add(p); add(p, new THREE.CapsuleGeometry(0.075, 0.42, 4, 8), dark, 0, -0.28, 0); return p; };
  const legL = hip(-0.1), legR = hip(0.1);
  const sh = (x) => { const p = new THREE.Group(); p.position.set(x, 1.12, 0); g.add(p); add(p, new THREE.CapsuleGeometry(0.06, 0.38, 4, 8), cloth, 0, -0.22, 0); add(p, new THREE.SphereGeometry(0.06, 8, 8), skin, 0, -0.5, 0); return p; };
  const armL = sh(-0.26), armR = sh(0.26);
  add(g, new THREE.CapsuleGeometry(0.2, 0.34, 6, 12), cloth, 0, 0.92, 0);
  add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8), skin, 0, 1.2, 0);
  const head = add(g, new THREE.SphereGeometry(0.19, 20, 16), skin, 0, 1.43, 0);
  add(g, new THREE.SphereGeometry(0.195, 20, 12, 0, 6.283, 0, 1.45), std(slot === 1 ? 0x4a2c1a : 0x16110f, 0.7), 0, 1.45, -0.02, false);
  for (const x of [-0.07, 0.07]) add(g, new THREE.SphereGeometry(0.022, 8, 8), std(0x111111, 0.2), x, 1.45, 0.175, false);
  add(g, new THREE.ConeGeometry(0.17, 0.32, 16), std(HAT[slot], 0.8), 0, 1.7, -0.03, false).rotation.x = -0.25;
  add(g, new THREE.TorusGeometry(0.17, 0.045, 8, 20), std(0xffffff, 1), 0, 1.58, -0.01, false).rotation.x = Math.PI / 2 - 0.1;
  add(g, new THREE.SphereGeometry(0.05, 10, 10), std(0xffffff, 1), 0, 1.85, -0.12, false);
  return { g, legL, legR, armL, armR, phase: 0, face: 0 };
}
const avatars = new Map();
function avatar(slot) {
  if (!avatars.has(slot)) { const c = makeCharacter(slot); scene.add(c.g); avatars.set(slot, { ...c, target: new THREE.Vector3() }); }
  return avatars.get(slot);
}

// ---------- red ----------
let mySlot = null, lampOn = false, playerCount = 0;
const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/?room=${encodeURIComponent(room)}`);
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.t === 'hello') mySlot = m.slot;
  if (m.t === 'state') {
    for (const [slot, p] of Object.entries(m.players)) { const a = avatar(+slot); if (!a.seen) { a.g.position.set(p.x, 0, p.z); a.seen = true; } a.target.set(p.x, 0, p.z); }
    for (const slot of [...avatars.keys()]) if (!m.players[slot]) { scene.remove(avatars.get(slot).g); avatars.delete(slot); }
    lampOn = m.lamp; playerCount = Object.keys(m.players).length;
    const color = '#' + (COLORS[mySlot] || 0xffffff).toString(16).padStart(6, '0');
    hud.innerHTML = `Sala <b>${room}</b> · eres el jugador <b style="color:${color}">${mySlot}</b> · ${playerCount}/2 en casa<br>WASD / flechas: moverte · arrastra: girar la cámara · rueda: zoom · E: lámpara`;
  }
};
ws.onclose = (e) => { hud.textContent = e.code === 4001 ? 'La sala ya tiene dos jugadores. Prueba otro código: ?room=otro' : 'Desconectado.'; };

// ---------- entrada (se envía la intención, nunca la posición) ----------
const keys = new Set(); let yaw = 0, dist = 7.5, last = '', lastSent = 0;
function sendInput(force) {
  const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const r = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  // "adelante" es alejarse de la cámara
  const dx = +(r * Math.cos(yaw) - f * Math.sin(yaw)).toFixed(3), dz = +(-r * Math.sin(yaw) - f * Math.cos(yaw)).toFixed(3);
  const msg = JSON.stringify({ t: 'input', dx, dz }), now = performance.now();
  if (msg !== last && ws.readyState === 1 && (force || now - lastSent > 50)) { ws.send(msg); last = msg; lastSent = now; }
}
addEventListener('keydown', (e) => { const k = e.key.toLowerCase();
  if (k === 'e' && !e.repeat && ws.readyState === 1) ws.send(JSON.stringify({ t: 'lamp' }));
  keys.add(k); sendInput(true); });
addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); sendInput(true); });
addEventListener('blur', () => { keys.clear(); sendInput(true); });
let drag = false;
renderer.domElement.addEventListener('pointerdown', () => { drag = true; });
addEventListener('pointerup', () => { drag = false; });
addEventListener('pointermove', (e) => { if (drag) yaw -= e.movementX * 0.006; });
addEventListener('wheel', (e) => { dist = Math.min(12, Math.max(3.5, dist + e.deltaY * 0.005)); }, { passive: true });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer?.setSize(innerWidth, innerHeight); });

// ---------- bucle ----------
let prev = performance.now(), t = 0;
const camGoal = new THREE.Vector3(), look = new THREE.Vector3(0, 1, 0);
function frame() {
  const now = performance.now(), dt = Math.min((now - prev) / 1000, 0.1); prev = now; t += dt;
  const k = 1 - Math.exp(-dt * 14);
  sendInput(false);
  for (const a of avatars.values()) {
    const dx = a.target.x - a.g.position.x, dz = a.target.z - a.g.position.z, d = Math.hypot(dx, dz);
    a.g.position.x += dx * k; a.g.position.z += dz * k;
    const speed = d * 14, moving = speed > 0.4;
    if (moving) { const want = Math.atan2(dx, dz); let diff = want - a.face; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); a.face += diff * (1 - Math.exp(-dt * 12)); a.g.rotation.y = a.face; a.phase += dt * Math.min(speed, 3.2) * 3.2; }
    const sw = moving ? Math.sin(a.phase) * 0.7 : 0;
    a.legL.rotation.x = sw; a.legR.rotation.x = -sw; a.armL.rotation.x = -sw * 0.8; a.armR.rotation.x = sw * 0.8;
    a.g.position.y = moving ? Math.abs(Math.sin(a.phase)) * 0.03 : 0;
  }
  const me = avatars.get(mySlot);
  if (me) { look.lerp(new THREE.Vector3(me.g.position.x, 1.0, me.g.position.z), 1 - Math.exp(-dt * 6));
    camGoal.set(look.x + Math.sin(yaw) * dist, 2.2 + dist * 0.38, look.z + Math.cos(yaw) * dist);
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 6)); camera.lookAt(look);
    hint.style.opacity = Math.hypot(me.g.position.x - LAMP.x, me.g.position.z - LAMP.z) < 2 ? 1 : 0; }
  else { camera.position.set(0, 5, 8); camera.lookAt(0, 1, 0); }

  shadeMat.emissiveIntensity += ((lampOn ? 0.7 : 0) - shadeMat.emissiveIntensity) * k;
  lampLight.intensity += ((lampOn ? 7 : 0) - lampLight.intensity) * k;
  fireLight.intensity = 8 + Math.sin(t * 13) * 1.5 + Math.sin(t * 29) + Math.random() * 0.8;
  flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 11 + i) * 0.12, 1 + Math.sin(t * 17 + i * 2) * 0.22, 1); });
  candleLight.intensity = 1.5 + Math.sin(t * 21) * 0.2; candleFlame.scale.y = 1 + Math.sin(t * 19) * 0.25;
  star.rotation.y = t; lights.material.color.setScalar(0.85 + Math.sin(t * 2.4) * 0.15);
  const p = flakeGeo.attributes.position;
  for (let i = 0; i < FLAKES; i++) { let y = p.getY(i) - dt * (0.6 + (i % 5) * 0.12); if (y < -0.3) y = 9; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * 0.15); }
  p.needsUpdate = true;
  composer ? composer.render() : renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
