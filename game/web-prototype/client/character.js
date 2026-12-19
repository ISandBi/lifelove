import * as THREE from 'three';
import { std, add, rbox, canvasTex, group } from './util.js';

// Diseño de cada persona. Son personajes originales, no basados en nadie en concreto.
const LOOKS = {
  1: { height: 1.68, skin: 0xe3b48f, hair: 0x4a2c1a, hairStyle: 'long', sweater: 0xb83a3a, pattern: 0xf3e6d0, pants: 0x34405a, scarf: 0xe9e1cf, eyes: 0x4b7a53 },
  2: { height: 1.80, skin: 0xa8714b, hair: 0x15110e, hairStyle: 'short', sweater: 0x2f5f8f, pattern: 0xe6eef5, pants: 0x3b3b40, scarf: 0xb8342f, eyes: 0x2a1a10, beard: true },
};

function knit(base, pattern) { // suéter navideño tejido
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#' + base.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 0; y < w; y += 4) g.fillRect(0, y, w, 1.5);
    g.fillStyle = '#' + pattern.toString(16).padStart(6, '0');
    for (const y of [70, 190]) for (let x = 0; x < w; x += 32) { // copos en diamante
      g.beginPath(); g.moveTo(x + 16, y - 10); g.lineTo(x + 26, y); g.lineTo(x + 16, y + 10); g.lineTo(x + 6, y); g.fill();
      g.fillRect(x + 14, y - 16, 4, 6); g.fillRect(x + 14, y + 10, 4, 6);
    }
    g.fillRect(0, 120, w, 6); g.fillRect(0, 124, w, 2);
  }, [2, 1]);
}
const tube = (parent, r0, r1, len, mat, y = 0) => add(parent, new THREE.CylinderGeometry(r0, r1, len, 14), mat, 0, y, 0);

export function makeCharacter(slot, tagText) {
  const phys = (c, r, extra) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...extra });
  const L = LOOKS[slot], skin = phys(L.skin, 0.55, { sheen: 0.6, sheenColor: new THREE.Color(0xffaa88) }), root = new THREE.Group();
  const body = group(root, 0, 0, 0);
  const sweaterMap = knit(L.sweater, L.pattern);
  const cloth = std(0xffffff, 0.95, 0, { map: sweaterMap }), sleeve = std(L.sweater, 0.95), jeans = std(L.pants, 0.85), boots = std(0x2a1d16, 0.5);

  // cadera y torso (perfil suave de revolución, aplanado en z)
  const prof = [[0.0, 0], [0.155, 0.03], [0.17, 0.14], [0.165, 0.28], [0.18, 0.42], [0.2, 0.5], [0.185, 0.56], [0.07, 0.6], [0.0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y));
  const chest = group(body, 0, 0.9, 0);
  const torso = add(chest, new THREE.LatheGeometry(prof, 24), cloth, 0, 0, 0); torso.scale.z = 0.66;
  add(body, new THREE.SphereGeometry(0.165, 16, 12), jeans, 0, 0.93, 0).scale.set(1, 0.65, 0.72);
  // cuello, cabeza y cara
  add(chest, new THREE.CylinderGeometry(0.052, 0.06, 0.11, 12), skin, 0, 0.62, 0);
  const head = group(chest, 0, 0.8, 0);
  const skull = add(head, new THREE.SphereGeometry(0.105, 28, 22), skin, 0, 0.03, 0); skull.scale.set(0.92, 1.12, 1.0);
  const jaw = add(head, new THREE.SphereGeometry(0.085, 20, 14), skin, 0, -0.055, 0.015); jaw.scale.set(0.95, 0.9, 0.95);
  add(head, new THREE.SphereGeometry(0.014, 10, 8), skin, 0, -0.005, 0.105);          // nariz
  add(head, new THREE.SphereGeometry(0.02, 10, 8), skin, 0, -0.03, 0.098).scale.set(1.2, 0.7, 0.8);
  for (const s of [-1, 1]) {
    add(head, new THREE.SphereGeometry(0.022, 10, 8), skin, s * 0.098, 0.0, 0).scale.set(0.5, 1, 0.8);        // orejas
    add(head, new THREE.BoxGeometry(0.04, 0.007, 0.01), std(L.hair, 0.8), s * 0.04, 0.062, 0.098, false).rotation.z = -s * 0.12; // cejas
  }
  const eyes = group(head, 0, 0.03, 0.093); const eyeW = std(0xf8f6f2, 0.2), iris = std(L.eyes, 0.3), dark = std(0x050505, 0.2);
  for (const s of [-1, 1]) {
    const e = group(eyes, s * 0.04, 0, 0);
    add(e, new THREE.SphereGeometry(0.015, 12, 10), eyeW, 0, 0, 0, false).scale.set(1.1, 0.8, 0.6);
    add(e, new THREE.SphereGeometry(0.008, 10, 8), iris, 0, 0, 0.007, false);
    add(e, new THREE.SphereGeometry(0.0045, 8, 6), dark, 0, 0, 0.011, false);
  }
  add(head, new THREE.BoxGeometry(0.04, 0.006, 0.01), std(0x9a4a4a, 0.5), 0, -0.07, 0.1, false);                  // boca
  if (L.beard) add(head, new THREE.SphereGeometry(0.088, 20, 14, 0, 6.283, 1.45, 1.4), std(L.hair, 0.95, 0, { transparent: true, opacity: 0.45 }), 0, -0.04, 0.015, false);
  // pelo
  const hairMat = phys(L.hair, 0.7, { sheen: 1, sheenColor: new THREE.Color(0x886644) });
  const cap = add(head, new THREE.SphereGeometry(0.112, 28, 18, 0, 6.283, 0, 1.75), hairMat, 0, 0.035, -0.008); cap.scale.set(0.94, 1.1, 1.04); cap.rotation.x = -0.55;
  if (L.hairStyle === 'long') {
    add(head, new THREE.CapsuleGeometry(0.095, 0.22, 6, 14), hairMat, 0, -0.1, -0.06).scale.set(1, 1, 0.65);
    for (const s of [-1, 1]) add(head, new THREE.CapsuleGeometry(0.03, 0.18, 4, 8), hairMat, s * 0.098, -0.07, 0.01);
    add(head, new THREE.BoxGeometry(0.17, 0.035, 0.05), hairMat, 0, 0.1, 0.085, false).rotation.x = -0.35;      // fleco
  } else add(head, new THREE.BoxGeometry(0.15, 0.03, 0.05), hairMat, 0, 0.1, 0.09, false).rotation.x = -0.5;
  // bufanda
  const scarf = add(chest, new THREE.TorusGeometry(0.085, 0.04, 10, 24), std(L.scarf, 0.95), 0, 0.58, 0.005); scarf.rotation.x = Math.PI / 2; scarf.scale.set(1, 1, 1);
  add(chest, rbox(0.075, 0.3, 0.035, 0.012), std(L.scarf, 0.95), 0.07, 0.43, 0.1);

  // brazos: hombro → codo → mano
  const arm = (s) => {
    const sh = group(chest, s * 0.215, 0.52, 0), el = group(sh, 0, -0.29, 0);
    add(sh, new THREE.SphereGeometry(0.058, 12, 10), sleeve, 0, 0, 0);
    tube(sh, 0.055, 0.045, 0.29, sleeve, -0.145);
    add(el, new THREE.SphereGeometry(0.046, 10, 8), sleeve, 0, 0, 0);
    tube(el, 0.045, 0.036, 0.26, sleeve, -0.13);
    add(el, new THREE.CylinderGeometry(0.039, 0.039, 0.03, 12), std(L.pattern, 0.9), 0, -0.26, 0);
    const hand = add(el, new THREE.SphereGeometry(0.038, 12, 10), skin, 0, -0.31, 0.005); hand.scale.set(0.9, 1.25, 0.65);
    add(el, new THREE.CapsuleGeometry(0.011, 0.03, 3, 6), skin, s * -0.03, -0.31, 0.03).rotation.z = s * 0.4; // pulgar
    return { sh, el };
  };
  const armL = arm(-1), armR = arm(1);
  // piernas: cadera → rodilla → pie
  const leg = (s) => {
    const hip = group(body, s * 0.085, 0.92, 0), kn = group(hip, 0, -0.44, 0);
    tube(hip, 0.085, 0.063, 0.44, jeans, -0.22);
    add(kn, new THREE.SphereGeometry(0.062, 10, 8), jeans, 0, 0, 0);
    tube(kn, 0.062, 0.045, 0.43, jeans, -0.215);
    add(kn, rbox(0.1, 0.085, 0.27, 0.035), boots, 0, -0.45, 0.05);
    add(kn, new THREE.CylinderGeometry(0.052, 0.058, 0.11, 12), boots, 0, -0.4, 0);
    return { hip, kn };
  };
  const legL = leg(-1), legR = leg(1);

  // etiqueta con el nombre
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = 'rgba(20,14,24,.65)'; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 18); g.fill();
    g.fillStyle = '#ffe7bd'; g.font = '600 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tagText, w / 2, h / 2 + 2);
  }), depthTest: false, transparent: true }));
  tag.scale.set(0.8, 0.2, 1); tag.position.y = 2.05; tag.renderOrder = 10; root.add(tag);

  root.scale.setScalar(L.height / 1.76);
  const st = { phase: 0, blink: 2 + slot, t: 0 };
  return {
    g: root,
    // moving: ¿se desplaza?; speed: m/s; t: tiempo global
    animate(dt, speed, t) {
      const moving = speed > 0.4, amp = Math.min(1, speed / 2.5);
      if (moving) st.phase += dt * Math.min(speed, 3.2) * 2.7; else st.phase += (Math.round(st.phase / Math.PI) * Math.PI - st.phase) * (1 - Math.exp(-dt * 8));
      const p = st.phase, a = moving ? amp : 0;
      legL.hip.rotation.x = -Math.sin(p) * 0.6 * a;   legR.hip.rotation.x = Math.sin(p) * 0.6 * a;
      legL.kn.rotation.x = Math.max(0, Math.cos(p)) * 0.95 * a; legR.kn.rotation.x = Math.max(0, -Math.cos(p)) * 0.95 * a;
      armL.sh.rotation.x = Math.sin(p) * 0.5 * a;     armR.sh.rotation.x = -Math.sin(p) * 0.5 * a;
      armL.el.rotation.x = -(0.15 + 0.35 * Math.max(0, -Math.sin(p)) * a); armR.el.rotation.x = -(0.15 + 0.35 * Math.max(0, Math.sin(p)) * a);
      armL.sh.rotation.z = -0.06; armR.sh.rotation.z = 0.06;
      chest.rotation.y = Math.sin(p) * 0.1 * a; chest.rotation.x = 0.04 * a;
      head.rotation.y = -chest.rotation.y * 0.8 + (moving ? 0 : Math.sin(t * 0.5 + slot) * 0.18);
      body.position.y = (1 - Math.cos(2 * p)) * 0.011 * a;
      chest.scale.y = 1 + Math.sin(t * 1.8 + slot) * 0.008;                       // respiración
      st.blink -= dt; eyes.scale.y = st.blink < 0.12 && st.blink > 0 ? 0.1 : 1; if (st.blink < 0) st.blink = 2.5 + Math.random() * 3;
    },
  };
}
