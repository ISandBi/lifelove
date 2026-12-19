import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// aleatorio con semilla fija: la casa se ve igual cada vez
export const rand = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(42);
export const std = (color, rough = 0.7, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
export const rbox = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, r);
export const cyl = (rt, rb, h, seg = 14) => new THREE.CylinderGeometry(rt, rb, h, seg);
export function add(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function group(parent, x, y, z, ry = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; }

// cuadro de pared con arte abstracto generado (la pared mira hacia +z local)
export function picture(parent, x, y, z, ry, w, h, frameColor = 0x2b2118) {
  const g = group(parent, x, y, z, ry);
  add(g, rbox(w + 0.1, h + 0.1, 0.05, 0.015), std(frameColor, 0.5), 0, 0, 0, false);
  const hue = rand() * 360;
  const art = canvasTex(256, Math.round(256 * h / w), (c, cw, ch) => {
    const gr = c.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, `hsl(${hue} 55% 28%)`); gr.addColorStop(1, `hsl(${hue + 50} 60% 62%)`);
    c.fillStyle = gr; c.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 6; i++) { c.fillStyle = `hsla(${hue + rand() * 120} 60% ${40 + rand() * 40}% / .7)`; c.beginPath(); c.arc(rand() * cw, rand() * ch, 15 + rand() * 50, 0, 7); c.fill(); }
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: art, roughness: 0.6 }));
  p.position.z = 0.03; g.add(p); return g;
}

// luz puntual que se registra para poder apagarla/encenderla suavemente
export function pointLight(scene, color, intensity, x, y, z, shadow = false) {
  const l = new THREE.PointLight(color, intensity, 0, 2); l.position.set(x, y, z);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.002; }
  scene.add(l); return l;
}
