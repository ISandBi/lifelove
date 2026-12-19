import * as THREE from 'three';
import { rand, std, rbox, cyl, add, canvasTex, group, picture, pointLight } from './util.js';
import { LAMP, INTERACTABLES } from '/layout.js';

const flat = (parent, w, d, x, z, tex, y = 0.012) => { // alfombra plana
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(0xffffff, 1, 0, { map: tex })); m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
};
const stripes = (a, b, c) => canvasTex(256, 256, (g, w) => { g.fillStyle = a; g.fillRect(0, 0, w, w); g.fillStyle = b; g.fillRect(14, 14, w - 28, w - 28); g.fillStyle = a; g.fillRect(24, 24, w - 48, w - 48);
  for (let i = 0; i < w; i += 16) { g.fillStyle = c; g.fillRect(i + 4, 24, 5, w - 48); } });

export function buildRooms(scene, LOW) {
  const lv = Object.fromEntries(INTERACTABLES.map((i) => [i.id, i.on ? 1 : 0]));
  const bound = [], glow = [], ticks = [];
  const bindLight = (id, light, max, flick = 0) => { bound.push({ id, light, max, flick }); return light; };
  const bindGlow = (id, mat, max) => glow.push({ id, mat, max });
  const wood = std(0x6e4a2e, 0.5), darkWood = std(0x4a3320, 0.6), white = std(0xf3efe6, 0.35);

  // =============== SALA Y COCINA ===============
  {
    const fire = group(scene, 2.2, 0, -4.3), stone = std(0x8a8077, 0.95);
    add(fire, rbox(2.4, 1.3, 0.55, 0.03), stone, 0, 0.65, 0);
    add(fire, new THREE.BoxGeometry(2.7, 0.12, 0.7), std(0x5a3d28, 0.6), 0, 1.36, 0.02);
    add(fire, new THREE.BoxGeometry(1.2, 0.8, 0.4), std(0x0e0907, 1), 0, 0.5, 0.18, false);
    const flames = [];
    for (const [x, s] of [[-0.25, 0.8], [0, 1.1], [0.25, 0.7]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.17 * s, 0.55 * s, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false })); f.position.set(x, 0.3 + 0.2 * s, 0.25); fire.add(f); flames.push(f); }
    add(fire, cyl(0.06, 0.06, 0.9, 8), std(0x3a2418, 1), 0, 0.12, 0.25).rotation.z = Math.PI / 2;
    bindLight('fire', pointLight(scene, 0xff7a2a, 0, 2.2, 0.7, -3.7), 8, 1);
    for (const x of [-0.6, 0.55]) { add(fire, rbox(0.14, 0.4, 0.1, 0.03), std(0xb8342f, 0.9), x, 1.1, 0.3, false); add(fire, rbox(0.15, 0.08, 0.11, 0.02), std(0xffffff, 1), x, 1.3, 0.3, false); }
    add(fire, rbox(0.9, 0.5, 0.05, 0.02), std(0x1a1512, 0.6), 0, 2.0, 0.05, false); // marco sobre la repisa
    ticks.push((t) => flames.forEach((f, i) => { f.visible = lv.fire > 0.05; f.scale.set(lv.fire * (1 + Math.sin(t * 11 + i) * 0.12), lv.fire * (1 + Math.sin(t * 17 + i * 2) * 0.22), 1); }));

    const sofa = group(scene, 2.5, 0, 3), velvet = std(0x7a2f45, 0.85);
    add(sofa, rbox(3, 0.45, 1.2, 0.1), velvet, 0, 0.3, 0); add(sofa, rbox(3, 0.75, 0.3, 0.12), velvet, 0, 0.7, 0.45);
    for (const x of [-1.42, 1.42]) add(sofa, rbox(0.26, 0.65, 1.2, 0.1), velvet, x, 0.45, 0);
    for (const x of [-0.7, 0.7]) add(sofa, rbox(1.3, 0.2, 0.9, 0.08), std(0x8d3a52, 0.9), x, 0.62, -0.05);
    add(sofa, rbox(0.5, 0.45, 0.14, 0.06), std(0xe4c9a0, 0.95), -1, 0.9, 0.2).rotation.z = 0.15;
    add(sofa, rbox(0.5, 0.45, 0.14, 0.06), std(0x2f5b45, 0.95), 1, 0.9, 0.2).rotation.z = -0.15;
    add(sofa, rbox(1.1, 0.06, 0.8, 0.03), std(0xb59a6a, 1), 0.7, 0.76, -0.1).rotation.y = 0.2; // manta

    const coffee = group(scene, 2.5, 0, 1.3);
    add(coffee, rbox(1.6, 0.07, 0.8, 0.03), wood, 0, 0.42, 0);
    for (const [x, z] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) add(coffee, cyl(0.03, 0.025, 0.4, 8), wood, x, 0.2, z);
    add(coffee, cyl(0.07, 0.06, 0.1, 16), white, 0.4, 0.5, 0.1);
    add(coffee, rbox(0.3, 0.04, 0.22, 0.01), std(0x7a1f2a, 0.8), 0.1, 0.47, 0.18, false); add(coffee, rbox(0.28, 0.03, 0.2, 0.01), std(0xe8d6b0, 0.8), 0.1, 0.5, 0.18, false); // libros
    add(coffee, cyl(0.04, 0.04, 0.16, 12), std(0xf6ecd6, 0.8), -0.4, 0.53, -0.1);
    const cf = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc261, toneMapped: false })); cf.position.set(-0.4, 0.64, -0.1); coffee.add(cf);
    const cl = pointLight(scene, 0xffb55a, 1.6, 2.1, 0.75, 1.2); ticks.push((t) => { cl.intensity = 1.5 + Math.sin(t * 21) * 0.2; cf.scale.y = 1 + Math.sin(t * 19) * 0.25; });

    const dining = group(scene, -3, 0, 2);
    add(dining, rbox(1.8, 0.07, 1, 0.03), wood, 0, 0.75, 0);
    for (const [x, z] of [[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]]) add(dining, cyl(0.04, 0.035, 0.74, 8), wood, x, 0.37, z);
    for (const z of [-0.85, 0.85]) { add(dining, rbox(0.5, 0.06, 0.5, 0.03), darkWood, 0, 0.46, z); add(dining, rbox(0.5, 0.5, 0.05, 0.02), darkWood, 0, 0.75, z + Math.sign(z) * 0.22);
      for (const [x, zz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) add(dining, cyl(0.02, 0.02, 0.44, 6), wood, x, 0.22, z + zz); }
    add(dining, cyl(0.1, 0.07, 0.25, 16), std(0x9fb8d6, 0.15, 0.1), 0, 0.91, 0);
    for (let i = 0; i < 6; i++) add(dining, new THREE.SphereGeometry(0.07, 8, 8), std(i % 2 ? 0xd8453a : 0xf2e9d8, 0.8), (rand() - .5) * 0.18, 1.08 + rand() * 0.1, (rand() - .5) * 0.18, false);
    for (const x of [-0.5, 0.5]) { add(dining, cyl(0.12, 0.1, 0.02, 20), white, x, 0.79, 0.25, false); add(dining, cyl(0.12, 0.1, 0.02, 20), white, x, 0.79, -0.25, false); }

    const counter = group(scene, 4.4, 0, -2.5);
    add(counter, rbox(1.2, 0.86, 3, 0.03), std(0xe9e6df, 0.7), 0, 0.43, 0); add(counter, rbox(1.3, 0.06, 3.1, 0.02), std(0x2d2f33, 0.25, 0.1), 0, 0.89, 0);
    add(counter, cyl(0.2, 0.17, 0.12, 20), std(0xd9a441, 0.4, 0.5), 0, 0.98, -0.8);
    for (let i = 0; i < 5; i++) add(counter, new THREE.SphereGeometry(0.06, 10, 10), std([0xc23b2e, 0xe3b02d, 0x4d8c3a][i % 3], 0.5), (rand() - .5) * 0.2, 1.06, -0.8 + (rand() - .5) * 0.2, false);
    add(counter, rbox(0.5, 0.05, 0.4, 0.01), std(0x2a2a2e, 0.3, 0.6), 0, 0.93, 0.5);            // placa
    add(counter, cyl(0.15, 0.14, 0.2, 16), std(0xb7bcc4, 0.3, 0.9), 0, 1.02, 1.1);              // olla
    add(counter, cyl(0.012, 0.012, 0.3, 6), std(0x8a5a30, 0.7), 0.1, 1.1, 1.1).rotation.z = 1.2; // cuchara

    const tree = group(scene, -3.8, 0, -2.8);
    add(tree, cyl(0.12, 0.16, 0.4, 10), std(0x4a2e1c, 1), 0, 0.2, 0);
    const needle = std(0x1b5a2c, 0.9);
    [[0.95, 0.95, 0.35], [0.8, 0.9, 0.95], [0.62, 0.85, 1.5], [0.42, 0.8, 2.0]].forEach(([r, h, y]) => add(tree, new THREE.ConeGeometry(r, h, 24), needle, 0, y + 0.15, 0));
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false }), star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), starMat); star.position.y = 2.82; tree.add(star);
    const li = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), 90), lc = [0xffd27a, 0xff6b5e, 0x8fd0ff, 0xb6ff9a], tmp = new THREE.Object3D();
    for (let i = 0; i < 90; i++) { const t = rand(), y = 0.55 + t * 2.1, r = (1 - t) * 0.82 * (0.8 + rand() * 0.2), a = rand() * 6.283; tmp.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tmp.updateMatrix(); li.setMatrixAt(i, tmp.matrix); li.setColorAt(i, new THREE.Color(lc[i % 4])); }
    tree.add(li);
    for (let i = 0; i < 16; i++) { const t = rand() * 0.9, y = 0.6 + t * 1.9, r = (1 - t) * 0.78, a = rand() * 6.283; add(tree, new THREE.SphereGeometry(0.075, 14, 14), std(i % 2 ? 0xd8362e : 0xe6b84a, 0.2, 0.8), Math.cos(a) * r, y, Math.sin(a) * r, false); }
    [[0.95, 0.55], [1.2, -0.25], [0.7, -0.95]].forEach(([x, z], i) => { const s = 0.28 + i * 0.05; add(tree, rbox(s, s, s, 0.02), std([0xc23b2e, 0x2f6f9e, 0xe3b02d][i], 0.5), x - 0.2, s / 2, z); add(tree, new THREE.BoxGeometry(s + 0.01, s + 0.01, 0.05), std(0xf2e6c8, 0.4), x - 0.2, s / 2, z, false); });
    if (!LOW) bindLight('tree', pointLight(scene, 0xffd9a0, 0, -3.8, 1.6, -2.8), 2.2);
    ticks.push((t) => { starMat.color.setRGB(1, 0.88, 0.54).multiplyScalar(0.2 + 0.8 * lv.tree); star.rotation.y = t; li.material.color.setScalar(lv.tree * (0.85 + Math.sin(t * 2.4) * 0.15)); });

    const lampG = group(scene, LAMP.x, 0, LAMP.z + 0.15);
    add(lampG, cyl(0.2, 0.22, 0.05, 20), std(0x25262b, 0.4, 0.7), 0, 0.025, 0); add(lampG, cyl(0.02, 0.02, 1.35, 8), std(0x25262b, 0.4, 0.7), 0, 0.7, 0);
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0xf3e6c8, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffb860, emissiveIntensity: 0 });
    add(lampG, new THREE.CylinderGeometry(0.22, 0.34, 0.45, 24, 1, true), shadeMat, 0, 1.5, 0, false); bindGlow('lamp', shadeMat, 0.7);
    const ll = bindLight('lamp', pointLight(scene, 0xffc877, 0, LAMP.x, 1.5, LAMP.z + 0.5, !LOW), 7);

    const plant = group(scene, -4.5, 0, 3.3);
    add(plant, cyl(0.28, 0.2, 0.45, 16), std(0xb35f3c, 0.8), 0, 0.22, 0);
    for (let i = 0; i < 16; i++) { const l = add(plant, new THREE.SphereGeometry(0.2, 10, 8), std(0x2f7a3d + (i % 3) * 0x0a1a05, 0.7), (rand() - .5) * 0.5, 0.75 + rand() * 0.6, (rand() - .5) * 0.5, false); l.scale.set(1, 0.35, 0.6); l.rotation.set(rand() * 3, rand() * 3, rand() * 3); }

    const shelf = group(scene, -5.35, 0, -0.1);
    add(shelf, rbox(0.4, 2.2, 2.4, 0.02), std(0x5b3d26, 0.6), 0, 1.1, 0);
    for (let r = 0; r < 5; r++) { let z = -1.05; while (z < 1.0) { const w = 0.05 + rand() * 0.06, h = 0.28 + rand() * 0.14; add(shelf, new THREE.BoxGeometry(0.26, h, w), std(new THREE.Color().setHSL(rand(), 0.45, 0.4), 0.8), 0.07, 0.28 + r * 0.42 + h / 2, z + w / 2, false); z += w + 0.01; } }

    const wreath = group(scene, 5.46, 1.7, -2.5, -Math.PI / 2);
    add(wreath, new THREE.TorusGeometry(0.4, 0.1, 12, 32), std(0x1f6a30, 0.9), 0, 0, 0, false);
    for (const x of [-0.08, 0.08]) add(wreath, new THREE.BoxGeometry(0.2, 0.08, 0.04), std(0xc23b2e, 0.6), x, -0.4, 0.08, false);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(wreath, new THREE.SphereGeometry(0.04, 8, 8), std(0xd8362e, 0.4), Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.09, false); }

    const mistle = group(scene, -1.5, 2.15, -4.42);   // el muérdago, colgado del marco de la ventana
    add(mistle, cyl(0.004, 0.004, 0.2, 4), std(0xc23b2e, 0.5), 0, -0.1, 0, false);
    for (let i = 0; i < 14; i++) { const l = add(mistle, new THREE.SphereGeometry(0.06, 8, 6), std(0x4f8f3a, 0.6), (rand() - .5) * 0.22, -0.3 - rand() * 0.14, (rand() - .5) * 0.1, false); l.scale.set(1, 0.4, 0.7); l.rotation.z = rand() * 3; }
    for (const [x, y] of [[-0.05, -0.36], [0.04, -0.34], [0, -0.42]]) add(mistle, new THREE.SphereGeometry(0.025, 8, 8), std(0xf8f4ea, 0.3), x, y, 0.05, false);
    add(mistle, new THREE.BoxGeometry(0.1, 0.05, 0.02), std(0xc23b2e, 0.5), 0, -0.2, 0.04, false);

    const rugTex = canvasTex(512, 512, (g, w) => { const c = w / 2; g.fillStyle = '#7d1f2a'; g.fillRect(0, 0, w, w);
      [[.46, '#e8d6b0'], [.42, '#7d1f2a'], [.34, '#2f5b45'], [.3, '#7d1f2a'], [.2, '#e8d6b0'], [.17, '#a1303b']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r * w, 0, 7); g.fill(); }); });
    const rug = new THREE.Mesh(new THREE.CircleGeometry(2.1, 48), std(0xffffff, 1, 0, { map: rugTex })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.012, 0.4); rug.receiveShadow = true; scene.add(rug);
    picture(scene, 3.4, 1.8, 4.47, Math.PI, 1.1, 0.75); picture(scene, -0.95, 1.7, 4.47, Math.PI, 0.7, 0.9, 0xc9a45c);
  }

  // =============== DORMITORIO ===============
  {
    const bed = group(scene, 8.6, 0, -3.3), frame = std(0x5b3d26, 0.55), sheet = std(0xf1ece2, 0.9), duvet = std(0x7f2f3d, 0.9);
    add(bed, rbox(2.2, 0.25, 2.4, 0.04), frame, 0, 0.22, 0);
    add(bed, rbox(2.1, 0.26, 2.3, 0.1), sheet, 0, 0.47, 0);
    add(bed, rbox(2.3, 1.3, 0.12, 0.04), frame, 0, 0.8, -1.18);                                  // cabecero
    add(bed, rbox(2.15, 0.2, 1.5, 0.09), duvet, 0, 0.66, 0.42);
    add(bed, rbox(2.18, 0.1, 0.5, 0.05), std(0xe6d2a0, 0.9), 0, 0.72, 0.1);                        // pie doblado
    for (const x of [-0.5, 0.5]) { add(bed, rbox(0.8, 0.2, 0.45, 0.09), sheet, x, 0.68, -0.85).rotation.x = -0.25; }
    add(bed, rbox(0.55, 0.16, 0.35, 0.07), std(0x2f5b45, 0.9), 0, 0.8, -0.55).rotation.x = -0.3;
    const bs = [], mkNight = (x, side) => {
      const n = group(scene, x, 0, -4.2); add(n, rbox(0.5, 0.5, 0.45, 0.03), darkWood, 0, 0.25, 0); add(n, rbox(0.46, 0.02, 0.01), std(0xb59a6a, 0.4, 0.6), 0, 0.3, 0.23, false);
      add(n, cyl(0.07, 0.09, 0.04, 14), std(0x222, 0.4, 0.6), 0, 0.52, 0); add(n, cyl(0.015, 0.015, 0.26, 6), std(0x222, 0.4, 0.6), 0, 0.65, 0);
      const mat = new THREE.MeshStandardMaterial({ color: 0xf3e0be, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffa550, emissiveIntensity: 0 });
      add(n, new THREE.CylinderGeometry(0.1, 0.16, 0.2, 18, 1, true), mat, 0, 0.84, 0, false); bindGlow('bedlamp', mat, 0.8);
      bindLight('bedlamp', pointLight(scene, 0xffb067, 0, x, 1.0, -3.9), 2.4);
    };
    mkNight(7.0); mkNight(10.2);
    const closet = group(scene, 11.9, 0, 1.3, -Math.PI / 2);   // el frente mira hacia -x
    add(closet, rbox(2.2, 2.3, 0.6, 0.02), std(0xd9cdb8, 0.7), 0, 1.15, 0);
    for (const x of [-0.55, 0, 0.55]) { add(closet, new THREE.BoxGeometry(0.01, 2.1, 0.02), std(0x8a7d68, 0.6), x + 0.275, 1.15, 0.31, false); add(closet, cyl(0.012, 0.012, 0.3, 6), std(0xb7bcc4, 0.3, 0.9), x + 0.2, 1.1, 0.34, false); }
    const dresser = group(scene, 6.1, 0, -2.8, Math.PI / 2);
    add(dresser, rbox(1.6, 0.85, 0.5, 0.02), wood, 0, 0.43, 0);
    for (const [x, y] of [[-0.4, 0.62], [0.4, 0.62], [-0.4, 0.25], [0.4, 0.25]]) { add(dresser, new THREE.BoxGeometry(0.72, 0.3, 0.02), darkWood, x, y, 0.26, false); add(dresser, new THREE.SphereGeometry(0.025, 8, 8), std(0xd9a441, 0.3, 0.8), x, y, 0.29, false); }
    add(dresser, cyl(0.07, 0.05, 0.2, 12), std(0xcfd9ea, 0.1, 0.2), 0.5, 0.95, 0, false);
    add(dresser, rbox(0.4, 0.3, 0.03, 0.01), std(0x2a2118, 0.6), -0.3, 1.0, 0, false);
    const mir = group(scene, 5.69, 1.55, -2.8, Math.PI / 2); add(mir, rbox(0.9, 1.2, 0.05, 0.02), std(0xc9a45c, 0.35, 0.6), 0, 0, 0, false); add(mir, new THREE.PlaneGeometry(0.8, 1.1), std(0xdde8f2, 0.03, 1), 0, 0, 0.03);
    const arm = group(scene, 6.5, 0, 2.6, Math.PI * 0.75), fab = std(0x3d5a73, 0.9);
    add(arm, rbox(0.9, 0.35, 0.85, 0.1), fab, 0, 0.3, 0); add(arm, rbox(0.9, 0.75, 0.2, 0.1), fab, 0, 0.62, -0.35);
    for (const x of [-0.42, 0.42]) add(arm, rbox(0.14, 0.55, 0.85, 0.06), fab, x, 0.42, 0);
    add(arm, rbox(0.7, 0.13, 0.6, 0.06), std(0x4a6e8c, 0.9), 0, 0.5, 0.05);
    const bench = group(scene, 8.6, 0, -0.9);
    add(bench, rbox(1.6, 0.14, 0.44, 0.05), std(0x8a5a35, 0.6), 0, 0.42, 0); add(bench, rbox(1.5, 0.05, 0.4, 0.02), std(0xb8342f, 0.9), 0, 0.5, 0);
    for (const x of [-0.7, 0.7]) add(bench, cyl(0.03, 0.03, 0.4, 8), std(0x2a2118, 0.5), x, 0.2, 0, false);
    flat(scene, 3.2, 2.6, 8.6, -1.5, stripes('#e9dcc0', '#8a3b4a', '#e9dcc0'));
    // luces de hadas sobre el cabecero
    const nF = 22, fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), nF), c = new THREE.Object3D();
    for (let i = 0; i < nF; i++) { const u = i / (nF - 1); c.position.set(6.1 + u * 5.5, 2.55 - Math.sin(u * Math.PI * 3) * 0.12 - 0.15 * Math.sin(u * Math.PI), -4.44); c.updateMatrix(); fl.setMatrixAt(i, c.matrix); fl.setColorAt(i, new THREE.Color([0xffd27a, 0xff9a6e, 0xfff0c0][i % 3])); }
    scene.add(fl); ticks.push((t) => fl.material.color.setScalar(0.5 + lv.bedlamp * 0.5 * (0.85 + Math.sin(t * 3) * 0.15)));
    picture(scene, 8.6, 2.0, -4.47, 0, 1.3, 0.8, 0xe9dcc0); picture(scene, 10.5, 1.9, 3.38, Math.PI, 0.7, 0.9);
  }

  // =============== BAÑO ===============
  {
    const tile = std(0xf2f6f8, 0.15), tub = group(scene, 11.65, 0, 6.2);
    add(tub, rbox(0.9, 0.58, 1.9, 0.12), tile, 0, 0.29, 0);
    const water = add(tub, new THREE.PlaneGeometry(0.72, 1.7), new THREE.MeshStandardMaterial({ color: 0x6fb4d8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }), 0, 0.5, 0, false); water.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 14; i++) add(tub, new THREE.SphereGeometry(0.06 + rand() * 0.05, 8, 8), std(0xffffff, 0.2, 0, { transparent: true, opacity: 0.9 }), (rand() - .5) * 0.6, 0.54, (rand() - .5) * 1.4, false);
    add(tub, cyl(0.02, 0.02, 0.3, 8), std(0xcfd6df, 0.2, 1), 0.3, 0.75, -0.8); add(tub, new THREE.TorusGeometry(0.1, 0.02, 6, 12, 3.2), std(0xcfd6df, 0.2, 1), 0.22, 0.9, -0.8).rotation.y = Math.PI / 2;
    const candles = [];
    for (const z of [0.5, 0.7, 0.85]) { add(tub, cyl(0.035, 0.035, 0.1 + (z % 0.3), 10), std(0xf6ecd6, 0.8), -0.38, 0.66, z, false);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffc261, toneMapped: false })); f.position.set(-0.38, 0.75, z); tub.add(f); candles.push(f); }
    if (!LOW) { const bl = pointLight(scene, 0xffb55a, 1.4, 11.2, 0.9, 6.5); ticks.push((t) => { bl.intensity = 1.3 + Math.sin(t * 17) * 0.2; }); }
    const van = group(scene, 6.0, 0, 5.2, Math.PI / 2);
    add(van, rbox(2.0, 0.78, 0.55, 0.02), std(0x4a6a72, 0.6), 0, 0.39, 0); add(van, rbox(2.06, 0.05, 0.6, 0.015), std(0xf2f6f8, 0.25), 0, 0.8, 0);
    for (const x of [-0.5, 0.5]) { add(van, cyl(0.2, 0.15, 0.08, 20), tile, x, 0.85, 0, false); add(van, cyl(0.015, 0.015, 0.2, 6), std(0xcfd6df, 0.2, 1), x, 0.95, -0.2, false); add(van, new THREE.BoxGeometry(0.03, 0.03, 0.12), std(0xcfd6df, 0.2, 1), x, 1.05, -0.15, false); }
    for (const x of [-0.5, 0.5]) { const m = group(scene, 5.69, 1.6, 5.2 + x, Math.PI / 2); add(m, rbox(0.8, 1.0, 0.04, 0.02), std(0xcfd6df, 0.3, 0.8), 0, 0, 0, false); add(m, new THREE.PlaneGeometry(0.72, 0.92), std(0xdde8f2, 0.03, 1), 0, 0, 0.025); }
    const wc = group(scene, 8.8, 0, 9.25, Math.PI);
    add(wc, rbox(0.4, 0.78, 0.2, 0.04), tile, 0, 0.55, -0.2); add(wc, cyl(0.2, 0.17, 0.4, 18), tile, 0, 0.2, 0.05).scale.z = 1.3;
    add(wc, cyl(0.2, 0.2, 0.05, 18), std(0xe9eef0, 0.2), 0, 0.42, 0.06).scale.z = 1.35; add(wc, cyl(0.03, 0.03, 0.02, 8), std(0xcfd6df, 0.2, 1), 0, 0.96, -0.2, false);
    flat(scene, 1.3, 0.8, 8.4, 6.9, stripes('#2f6f8a', '#e9f1f4', '#2f6f8a'));
    const tw = group(scene, 7.8, 1.5, 3.7); add(tw, cyl(0.014, 0.014, 0.9, 6), std(0xcfd6df, 0.2, 1), 0, 0, 0, false).rotation.z = Math.PI / 2;
    for (const [x, c] of [[-0.25, 0xd8453a], [0.05, 0xf2ead9], [0.3, 0x2f6f8a]]) add(tw, rbox(0.24, 0.6, 0.04, 0.015), std(c, 0.95), x, -0.3, 0.05, false);
    const cb = group(scene, 6.4, 0, 8.9); add(cb, new THREE.CylinderGeometry(0.22, 0.18, 0.4, 14, 1, true), std(0xb59a6a, 0.9, 0, { side: THREE.DoubleSide }), 0, 0.2, 0);
    for (const c of [0xf2ead9, 0xd8453a]) add(cb, rbox(0.3, 0.14, 0.2, 0.05), std(c, 0.95), (rand() - .5) * 0.1, 0.4, (rand() - .5) * 0.1, false);
    if (!LOW) pointLight(scene, 0xcfe3ff, 2.8, 8.7, 2.5, 6.5);
    picture(scene, 9.2, 1.9, 3.7, 0, 0.7, 0.9, 0xe9f1f4);
    ticks.push((t) => candles.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 19 + i) * 0.25; }));
  }

  // =============== ESTUDIO Y CINE ===============
  {
    const sofa2 = group(scene, -4.9, 0, 6.6, Math.PI / 2), fab = std(0x2e3d5b, 0.9);
    add(sofa2, rbox(2.0, 0.4, 1.0, 0.1), fab, 0, 0.26, 0); add(sofa2, rbox(2.0, 0.7, 0.25, 0.1), fab, 0, 0.62, -0.4);
    for (const x of [-0.92, 0.92]) add(sofa2, rbox(0.2, 0.6, 1.0, 0.08), fab, x, 0.4, 0);
    for (const x of [-0.45, 0.45]) add(sofa2, rbox(0.85, 0.16, 0.72, 0.07), std(0x3d4f73, 0.9), x, 0.54, 0.05);
    add(sofa2, rbox(0.45, 0.4, 0.13, 0.06), std(0xd8453a, 0.95), -0.7, 0.8, -0.1).rotation.z = 0.2; add(sofa2, rbox(0.45, 0.4, 0.13, 0.06), std(0xe6c36a, 0.95), 0.7, 0.8, -0.1).rotation.z = -0.2;
    const pouf = group(scene, -2.9, 0, 6.6); add(pouf, cyl(0.33, 0.33, 0.4, 24), std(0x8d3a52, 0.95), 0, 0.2, 0);
    flat(scene, 3.0, 2.4, -3.0, 6.8, stripes('#1f2a44', '#c9b27c', '#1f2a44'));
    // tele con pantalla animada
    const tvc = document.createElement('canvas'); tvc.width = 320; tvc.height = 180; const tg = tvc.getContext('2d');
    const tvTex = new THREE.CanvasTexture(tvc); tvTex.colorSpace = THREE.SRGBColorSpace;
    const tvMat = new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false, color: 0x000000 });
    const stand = group(scene, -0.8, 0, 5.9, -Math.PI / 2);
    add(stand, rbox(2.0, 0.45, 0.45, 0.02), darkWood, 0, 0.23, 0);
    for (const x of [-0.5, 0.5]) add(stand, new THREE.BoxGeometry(0.46, 0.3, 0.02), std(0x2a2118, 0.6), x, 0.23, 0.23, false);
    const tv = group(scene, -0.47, 1.3, 5.9, -Math.PI / 2);
    add(tv, rbox(1.8, 1.05, 0.06, 0.02), std(0x111114, 0.3, 0.5), 0, 0, 0, false); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.95), tvMat); scr.position.z = 0.035; tv.add(scr);
    bindLight('tv', pointLight(scene, 0x9ec6ff, 0, -1.3, 1.3, 5.9), 3.2);
    let acc = 0;
    ticks.push((t, dt) => { acc += dt; if (acc < 0.08) return; acc = 0;
      if (lv.tv < 0.03) { tvMat.color.setScalar(0.05); tg.fillStyle = '#05060a'; tg.fillRect(0, 0, 320, 180); tvTex.needsUpdate = true; return; }
      tvMat.color.setScalar(lv.tv);
      const gr = tg.createLinearGradient(0, 0, 320, 180); gr.addColorStop(0, `hsl(${200 + Math.sin(t * .6) * 40} 70% 18%)`); gr.addColorStop(1, `hsl(${280 + Math.cos(t * .5) * 40} 70% 30%)`); tg.fillStyle = gr; tg.fillRect(0, 0, 320, 180);
      for (let i = 0; i < 5; i++) { tg.fillStyle = `hsla(${120 + i * 30 + t * 20} 80% 60% / .25)`; tg.beginPath(); for (let x = 0; x <= 320; x += 16) tg.lineTo(x, 90 + Math.sin(x * .02 + t * (0.6 + i * .2) + i) * (28 + i * 6) - i * 8); tg.lineTo(320, 180); tg.lineTo(0, 180); tg.fill(); }
      tg.fillStyle = '#fff'; tg.font = 'bold 18px system-ui'; tg.textAlign = 'center'; tg.fillText('MISTLETOE CINEMA', 160, 28); tg.font = '12px system-ui'; tg.fillText('Una noche juntos', 160, 46);
      tvTex.needsUpdate = true; });
    // escritorio
    const desk = group(scene, -2.6, 0, 9.2, Math.PI);
    add(desk, rbox(1.8, 0.05, 0.7, 0.02), wood, 0, 0.75, 0); for (const x of [-0.85, 0.85]) add(desk, rbox(0.05, 0.75, 0.65, 0.01), darkWood, x, 0.37, 0);
    add(desk, rbox(0.6, 0.5, 0.6, 0.02), darkWood, 0.5, 0.45, 0, false);
    const mc = document.createElement('canvas'); mc.width = 256; mc.height = 160; const mg = mc.getContext('2d'); const mTex = new THREE.CanvasTexture(mc); mTex.colorSpace = THREE.SRGBColorSpace;
    const mMat = new THREE.MeshBasicMaterial({ map: mTex, toneMapped: false, color: 0x000000 });
    add(desk, rbox(0.62, 0.38, 0.03, 0.01), std(0x111114, 0.3, 0.5), 0, 1.07, -0.1, false); const ms = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.34), mMat); ms.position.set(0, 1.07, -0.082); desk.add(ms);
        add(desk, cyl(0.02, 0.02, 0.15, 6), std(0x222, 0.4, 0.6), 0, 0.84, -0.1, false); add(desk, rbox(0.25, 0.01, 0.15, 0.005), std(0x222, 0.4, 0.6), 0, 0.78, -0.1, false);
    add(desk, rbox(0.4, 0.02, 0.13, 0.008), std(0xdcdce0, 0.5), 0, 0.78, 0.12, false);  // teclado
    const dlm = new THREE.MeshStandardMaterial({ color: 0xe9d9a6, roughness: 0.8, side: THREE.DoubleSide, emissive: 0xffb860, emissiveIntensity: 0 });
    add(desk, cyl(0.07, 0.08, 0.02, 12), std(0x222, 0.4, 0.6), -0.7, 0.79, 0.1, false); add(desk, cyl(0.01, 0.01, 0.35, 6), std(0x222, 0.4, 0.6), -0.7, 0.97, 0.1, false);
    add(desk, new THREE.ConeGeometry(0.1, 0.12, 14, 1, true), dlm, -0.65, 1.16, 0.02, false).rotation.z = 0.5; bindGlow('desk', dlm, 0.9);
    bindLight('desk', pointLight(scene, 0xffd9a0, 0, -3.1, 1.5, 9.0), 2.2);
    add(desk, cyl(0.05, 0.04, 0.1, 12), std(0xd8453a, 0.4), 0.8, 0.83, 0.2, false);
    let mAcc = 0; ticks.push((t, dt) => { mAcc += dt; if (mAcc < 0.25) return; mAcc = 0;
      if (lv.desk < 0.03) { mMat.color.setScalar(0.04); mg.fillStyle = '#030406'; mg.fillRect(0, 0, 256, 160); mTex.needsUpdate = true; return; }
      mMat.color.setScalar(lv.desk); mg.fillStyle = '#10161f'; mg.fillRect(0, 0, 256, 160);
      for (let i = 0; i < 11; i++) { mg.fillStyle = ['#7fd0ff', '#ffd27a', '#b6ff9a', '#ff8fa0'][i % 4]; mg.fillRect(12 + (i % 3) * 14, 12 + i * 12, 30 + ((i * 37 + Math.floor(t)) % 90), 5); }
      mTex.needsUpdate = true; });
    const chair = group(scene, -2.6, 0, 8.5, 0.15), cm = std(0x25262b, 0.5, 0.3);
    add(chair, rbox(0.5, 0.08, 0.5, 0.03), std(0x8d3a52, 0.8), 0, 0.5, 0); add(chair, rbox(0.46, 0.55, 0.07, 0.03), std(0x8d3a52, 0.8), 0, 0.82, -0.23); add(chair, cyl(0.02, 0.02, 0.3, 6), cm, 0, 0.3, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; add(chair, rbox(0.3, 0.02, 0.04, 0.005), cm, Math.cos(a) * 0.15, 0.1, Math.sin(a) * 0.15, false).rotation.y = -a; }
    const sh = group(scene, -4.5, 0, 9.35, Math.PI);
    add(sh, rbox(1.2, 2.0, 0.4, 0.02), std(0x5b3d26, 0.6), 0, 1.0, 0);
    for (let r = 0; r < 5; r++) { let x = -0.52; while (x < 0.5) { const w = 0.04 + rand() * 0.05, h = 0.22 + rand() * 0.12; add(sh, new THREE.BoxGeometry(w, h, 0.26), std(new THREE.Color().setHSL(rand(), 0.4, 0.4), 0.8), x + w / 2, 0.15 + r * 0.38 + h / 2 + 0.03, 0.06, false); x += w + 0.008; } }
    picture(scene, -4.8, 1.8, 4.73, 0, 1.0, 0.7, 0xc9a45c); picture(scene, -5.47, 1.8, 5.4, Math.PI / 2, 0.6, 0.8);
    const ph = group(scene, -5.47, 1.2, 8.6, Math.PI / 2); for (let i = 0; i < 3; i++) add(ph, rbox(0.3, 0.38, 0.03, 0.01), std(0xd8c9a8, 0.6), 0, i * 0.45 - 0.2, 0, false);
    if (!LOW) pointLight(scene, 0xffd9a0, 1.4, -2.6, 2.6, 7.2);
  }

  // =============== RECIBIDOR ===============
  {
    const dm = std(0x6a4a2e, 0.55);
    const handle = group(scene, 3.0, 1.0, 9.58); add(handle, cyl(0.02, 0.02, 0.14, 8), std(0xd9a441, 0.3, 0.9), 0, 0, 0, false).rotation.x = Math.PI / 2; add(handle, cyl(0.012, 0.012, 0.12, 8), std(0xd9a441, 0.3, 0.9), 0, 0, -0.06, false);
    const outW = group(scene, 2.6, 1.7, 9.83);   // corona en el exterior de la puerta
    add(outW, new THREE.TorusGeometry(0.3, 0.08, 10, 28), std(0x1f6a30, 0.9), 0, 0, 0, false); add(outW, new THREE.BoxGeometry(0.2, 0.08, 0.03), std(0xc23b2e, 0.6), 0, -0.3, 0.07, false);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; add(outW, new THREE.SphereGeometry(0.035, 8, 8), std(0xd8362e, 0.4), Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.08, false); }
    add(scene, new THREE.BoxGeometry(1.4, 0.02, 0.7), std(0x7a5a3a, 1), 2.6, 0.01, 10.2, false);
    const rack = group(scene, 0.4, 0, 9.3);
    add(rack, cyl(0.025, 0.025, 1.8, 8), std(0x25262b, 0.4, 0.7), 0, 0.9, 0); add(rack, cyl(0.2, 0.22, 0.04, 16), std(0x25262b, 0.4, 0.7), 0, 0.02, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; add(rack, cyl(0.012, 0.012, 0.18, 6), std(0x25262b, 0.4, 0.7), Math.cos(a) * 0.09, 1.7, Math.sin(a) * 0.09, false).rotation.z = Math.PI / 2 - a * 0; }
    const coat = (c, ry, y) => { const k = group(rack, Math.cos(ry) * 0.12, y, Math.sin(ry) * 0.12, -ry); add(k, new THREE.ConeGeometry(0.2, 0.9, 12, 1, true), std(c, 0.95, 0, { side: THREE.DoubleSide }), 0, -0.4, 0); add(k, new THREE.SphereGeometry(0.1, 8, 8), std(c, 0.95), 0, 0.02, 0, false); };
    coat(0x7a2f45, 0, 1.68); coat(0x2e3d5b, Math.PI * 0.9, 1.65);
    const bench = group(scene, 4.6, 0, 9.3, Math.PI);
    add(bench, rbox(1.4, 0.08, 0.5, 0.03), std(0x8a5a35, 0.6), 0, 0.46, 0); for (const x of [-0.6, 0.6]) add(bench, rbox(0.06, 0.44, 0.44, 0.01), darkWood, x, 0.22, 0, false);
    add(bench, rbox(1.3, 0.05, 0.36, 0.02), std(0x3a5a46, 0.95), 0, 0.52, 0, false);
    add(bench, rbox(0.4, 0.26, 0.3, 0.1), std(0x2a1d16, 0.5), -0.4, 0.68, 0, false);       // botas
    const cons = group(scene, 4.0, 0, 5.0);
    add(cons, rbox(1.6, 0.05, 0.5, 0.02), wood, 0, 0.8, 0); for (const x of [-0.7, 0.7]) add(cons, rbox(0.05, 0.8, 0.45, 0.01), darkWood, x, 0.4, 0, false); add(cons, rbox(1.4, 0.03, 0.4, 0.01), darkWood, 0, 0.25, 0, false);
    const cm = group(scene, 4.0, 1.7, 4.72); add(cm, new THREE.CircleGeometry(0.4, 32), std(0xdde8f2, 0.03, 1), 0, 0, 0.03); add(cm, new THREE.TorusGeometry(0.4, 0.04, 8, 32), std(0xc9a45c, 0.35, 0.6), 0, 0, 0.02, false);
    add(cons, cyl(0.08, 0.1, 0.22, 14), std(0x9fb8d6, 0.15, 0.1), -0.5, 0.93, 0, false);
    for (let i = 0; i < 4; i++) add(cons, new THREE.SphereGeometry(0.06, 8, 6), std(0xd8453a, 0.6), -0.5 + (rand() - .5) * 0.1, 1.1 + rand() * 0.1, (rand() - .5) * 0.08, false);
    add(cons, rbox(0.3, 0.2, 0.15, 0.02), std(0x7a1f2a, 0.7), 0.4, 0.92, 0, false);     // caja de regalo
    const pl = group(scene, 5.0, 0, 9.2); add(pl, cyl(0.22, 0.16, 0.4, 14), std(0x5d7a8a, 0.7), 0, 0.2, 0);
    for (let i = 0; i < 12; i++) { const l = add(pl, new THREE.SphereGeometry(0.18, 8, 6), std(0x2f7a3d + (i % 3) * 0x0a1a05, 0.7), (rand() - .5) * 0.4, 0.6 + rand() * 0.8, (rand() - .5) * 0.4, false); l.scale.set(0.6, 1.3, 0.4); l.rotation.set(rand() * .8, rand() * 6, rand() * .8); }
    flat(scene, 1.1, 3.8, 2.2, 7.1, stripes('#7a1f2a', '#e9dcc0', '#7a1f2a'));
    for (const [x, z, ry] of [[-0.21, 6.0, Math.PI / 2], [5.49, 9.0, -Math.PI / 2]]) {
      const sc = group(scene, x, 1.8, z, ry); add(sc, rbox(0.1, 0.18, 0.06, 0.02), std(0x25262b, 0.4, 0.7), 0, 0, 0.03, false);
      const sm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false })); sm.position.set(0, 0.12, 0.09); sc.add(sm);
      if (!LOW) pointLight(scene, 0xffc877, 1.1, x + Math.sin(ry) * 0.4, 1.9, z);
    }
    if (!LOW) pointLight(scene, 0xffd9a0, 2.4, 2.5, 2.5, 7.2);
    picture(scene, 1.6, 1.8, 9.57, Math.PI, 0.7, 0.9, 0xc9a45c);
  }

  return {
    // on: estado de cada interruptor ({lamp,fire,tree,bedlamp,tv,desk}) → true/false
    update(t, dt, on) {
      const k = 1 - Math.exp(-dt * 7);
      for (const id of Object.keys(lv)) lv[id] += ((on[id] ? 1 : 0) - lv[id]) * k;
      for (const b of bound) { const v = lv[b.id]; b.light.intensity = v * (b.max + (b.flick ? Math.sin(t * 13) * 1.5 + Math.sin(t * 29) + Math.random() * 0.8 : 0)); }
      for (const g of glow) g.mat.emissiveIntensity = lv[g.id] * g.max;
      for (const f of ticks) f(t, dt);
    },
  };
}
