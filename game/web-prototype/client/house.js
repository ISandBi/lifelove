import * as THREE from 'three';
import { WALLS, WINDOWS, DOORS, ROOMS, WALL_T } from '/layout.js';
import { std, add, canvasTex, rand, rbox, group } from './util.js';

const floorTextures = {
  wood: () => canvasTex(1024, 1024, (g, w, h) => {
    const n = 8, pw = w / n;
    g.fillStyle = '#5a3a24'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
      const l = 38 + rand() * 14, hue = 26 + rand() * 6;
      g.fillStyle = `hsl(${hue} 52% ${l}%)`; g.fillRect(i * pw, j * (h / 4) + (i % 2) * 40, pw - 2, h / 4 - 2);
      for (let k = 0; k < 14; k++) { g.strokeStyle = `hsla(${hue} 45% ${l - 9}% / .35)`; const y0 = j * (h / 4) + rand() * (h / 4);
        g.beginPath(); g.moveTo(i * pw, y0); g.bezierCurveTo(i * pw + pw * .3, y0 + 3, i * pw + pw * .7, y0 - 3, (i + 1) * pw, y0); g.stroke(); }
    }
  }, [3, 2.4]),
  tileBath: () => canvasTex(512, 512, (g, w) => {
    const n = 6, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#e7eef5' : '#bcd0e4'; g.fillRect(i * s, j * s, s - 3, s - 3); }
    g.fillStyle = '#8da1b5'; for (let i = 0; i <= n; i++) { g.fillRect(i * s - 1.5, 0, 3, w); g.fillRect(0, i * s - 1.5, w, 3); }
  }, [4, 4]),
  stone: () => canvasTex(512, 512, (g, w) => {
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const l = 30 + rand() * 10; g.fillStyle = `hsl(215 8% ${l}%)`; g.fillRect(i * s, j * s, s - 4, s - 4);
      for (let k = 0; k < 60; k++) { g.fillStyle = `hsla(0 0% ${40 + rand() * 30}% / .2)`; g.fillRect(i * s + rand() * s, j * s + rand() * s, 2, 2); } }
  }, [3, 3]),
  carpet: () => canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#3d4a63'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `hsla(220 ${15 + rand() * 15}% ${25 + rand() * 25}% / .5)`; g.fillRect(rand() * w, rand() * w, 1.5, 1.5); }
  }, [6, 5]),
};
const FLOORS = {
  living: ['wood', 0xffffff, 0.45], bedroom: ['wood', 0xe8d6b8, 0.5], bath: ['tileBath', 0xffffff, 0.18],
  study: ['carpet', 0xffffff, 1], entry: ['stone', 0xffffff, 0.35],
};

function segHitsRect(ax, az, bx, bz, w, pad) {
  const x0 = w.cx - w.hx - pad, x1 = w.cx + w.hx + pad, z0 = w.cz - w.hz - pad, z1 = w.cz + w.hz + pad;
  let t0 = 0, t1 = 1; const d = [bx - ax, bz - az], o = [ax, az], lo = [x0, z0], hi = [x1, z1];
  for (let i = 0; i < 2; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return false; continue; }
    let a = (lo[i] - o[i]) / d[i], b = (hi[i] - o[i]) / d[i]; if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false;
  }
  return true;
}

export function buildHouse(scene) {
  const textures = {};
  for (const [id, r] of Object.entries(ROOMS)) {
    const [tex, color, rough] = FLOORS[id]; textures[tex] ??= floorTextures[tex]();
    const w = r.x1 - r.x0 + 0.5, d = r.z1 - r.z0 + 0.5;
    add(scene, new THREE.BoxGeometry(w, 0.2, d), std(color, rough, 0, { map: textures[tex] }), (r.x0 + r.x1) / 2, -0.1, (r.z0 + r.z1) / 2, false);
  }
  // muros: se dibujan desde el mismo plano que usa el servidor para las colisiones
  const wallMat = std(0xe6d8c4, 0.92), doorMat = std(0x6a4a2e, 0.55);
  const pieces = WALLS.map((w) => {
    const h = w.y1 - w.y0, isDoor = w.cz === 9.7 && w.hx === 0.6;
    const geo = new THREE.BoxGeometry(w.hx * 2, h, w.hz * 2); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, isDoor ? doorMat : wallMat); m.position.set(w.cx, w.y0, w.cz);
    m.castShadow = m.receiveShadow = true; scene.add(m);
    return { m, w, h, cur: 1 };
  });
  // marcos de ventana (con cortinas) y de puerta
  const trim = std(0xf2ead9, 0.6), curtainMat = [std(0x8c3b4a, 0.95), std(0x3d5a73, 0.95), std(0xcdb78c, 0.95)];
  const glass = new THREE.MeshStandardMaterial({ color: 0xaac4ee, roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false });
  WINDOWS.forEach((w, i) => {
    const len = w.b - w.a, mid = (w.a + w.b) / 2;
    const g = group(scene, w.axis === 'x' ? mid : w.fixed, 0, w.axis === 'x' ? w.fixed : mid, w.axis === 'x' ? 0 : Math.PI / 2);
    for (const [bw, bh, x, y] of [[len + 0.12, 0.07, 0, 0.9], [len + 0.12, 0.07, 0, 2.2], [0.07, 1.3, -len / 2, 1.55], [0.07, 1.3, len / 2, 1.55], [0.04, 1.3, 0, 1.55], [len, 0.04, 0, 1.55]])
      add(g, new THREE.BoxGeometry(bw, bh, 0.28), trim, x, y, 0, false);
    add(g, new THREE.BoxGeometry(len + 0.3, 0.05, 0.42), trim, 0, 0.88, 0, false);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.3), glass); pane.position.y = 1.55; g.add(pane);
    const cm = curtainMat[i % 3];
    for (const s of [-1, 1]) add(g, rbox(0.34, 2.0, 0.1, 0.03), cm, s * (len / 2 + 0.22), 1.55, 0, false);
  });
  DOORS.forEach((d) => {
    const len = d.b - d.a, mid = (d.a + d.b) / 2;
    const g = group(scene, d.axis === 'x' ? mid : d.fixed, 0, d.axis === 'x' ? d.fixed : mid, d.axis === 'x' ? 0 : Math.PI / 2);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.07, 2.1, 0.28), trim, s * len / 2, 1.05, 0, false);
    add(g, new THREE.BoxGeometry(len + 0.14, 0.07, 0.28), trim, 0, 2.1, 0, false);
  });
  // zócalos en el borde interior de cada habitación
  for (const r of Object.values(ROOMS)) for (const [w, d, x, z] of [[r.x1 - r.x0, 0.04, (r.x0 + r.x1) / 2, r.z0 + 0.02], [r.x1 - r.x0, 0.04, (r.x0 + r.x1) / 2, r.z1 - 0.02], [0.04, r.z1 - r.z0, r.x0 + 0.02, (r.z0 + r.z1) / 2], [0.04, r.z1 - r.z0, r.x1 - 0.02, (r.z0 + r.z1) / 2]])
    add(scene, new THREE.BoxGeometry(w, 0.12, d), trim, x, 0.06, z, false);

  // los muros que tapan al personaje desde la cámara se "bajan" (vista de casa de muñecas)
  const ex = new THREE.Vector2(), tmp = new THREE.Vector2();
  return {
    update(cam, player, dt, enabled = true) {
      const k = 1 - Math.exp(-dt * 10);
      ex.set(cam.x - player.x, cam.z - player.z); const len = ex.length() || 1;
      tmp.set(player.x + ex.x / len * 0.5, player.z + ex.y / len * 0.5); // el extremo se acerca 0.5 m a la cámara
      for (const p of pieces) {
        const occ = enabled && segHitsRect(cam.x, cam.z, tmp.x, tmp.y, p.w, 0.12);
        const target = occ ? (p.w.y0 > 0 ? 0 : Math.min(1, 0.7 / p.h)) : 1;
        p.cur += (target - p.cur) * k;
        p.m.scale.y = Math.max(p.cur, 0.001); p.m.visible = p.cur > 0.02;
      }
    },
  };
}
