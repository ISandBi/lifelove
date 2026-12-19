// Plano de la casa. Lo usan el servidor (colisiones, interacciones) y el cliente (dibujo).
// Ejes: x hacia la derecha, z hacia el frente (hacia la cámara inicial). Unidades: metros.
export const WALL_T = 0.2, WALL_H = 2.9, WIN_Y0 = 0.9, WIN_Y1 = 2.2, DOOR_H = 2.1;
export const BOUNDS = { minX: -5.5, maxX: 12.2, minZ: -4.5, maxZ: 9.6 };
export const PLAYER_RADIUS = 0.3;
export const LAMP = { x: 0, z: -4 };

export const ROOMS = {
  living:  { name: 'Sala y cocina', x0: -5.5, x1: 5.5,  z0: -4.5, z1: 4.5 },
  bedroom: { name: 'Dormitorio',    x0: 5.7,  x1: 12.2, z0: -4.5, z1: 3.4 },
  bath:    { name: 'Baño',          x0: 5.7,  x1: 12.2, z0: 3.6,  z1: 9.6 },
  study:   { name: 'Estudio y cine', x0: -5.5, x1: -0.4, z0: 4.7,  z1: 9.6 },
  entry:   { name: 'Recibidor',     x0: -0.2, x1: 5.5,  z0: 4.7,  z1: 9.6 },
};
export function roomAt(x, z) {
  for (const [id, r] of Object.entries(ROOMS)) if (x >= r.x0 - 0.1 && x <= r.x1 + 0.1 && z >= r.z0 - 0.1 && z <= r.z1 + 0.1) return id;
  return null;
}

// ---- muros: tramos rectangulares {cx,cz,hx,hz,y0,y1,collide} ----
export const DOORS = [], WINDOWS = [];
function run(axis, fixed, from, to, openings = []) {
  const out = [];
  const seg = (a, b, y0, y1, collide = true) => {
    if (b - a < 0.01) return;
    const mid = (a + b) / 2, half = (b - a) / 2;
    out.push(axis === 'x'
      ? { cx: mid, cz: fixed, hx: half, hz: WALL_T / 2, y0, y1, collide }
      : { cx: fixed, cz: mid, hx: WALL_T / 2, hz: half, y0, y1, collide });
  };
  let cur = from;
  for (const o of [...openings].sort((p, q) => p.a - q.a)) {
    seg(cur, o.a, 0, WALL_H);
    if (o.type === 'window') { seg(o.a, o.b, 0, WIN_Y0); seg(o.a, o.b, WIN_Y1, WALL_H, false); WINDOWS.push({ axis, fixed, a: o.a, b: o.b }); }
    else { seg(o.a, o.b, DOOR_H, WALL_H, false); DOORS.push({ axis, fixed, a: o.a, b: o.b }); }
    cur = o.b;
  }
  seg(cur, to, 0, WALL_H);
  return out;
}
const win = (a, b) => ({ type: 'window', a, b }), door = (a, b) => ({ type: 'door', a, b });

export const WALLS = [
  ...run('x', -4.6, -5.7, 12.4, [win(-2.5, -0.5), win(10.6, 11.8)]),            // fondo
  ...run('x', 9.7, -5.7, 12.4, [win(-3.8, -2.0), door(2.0, 3.2), win(8.4, 10.0)]), // frente (puerta de entrada)
  ...run('z', -5.6, -4.7, 9.8, [win(6.4, 8.0)]),                                 // izquierda
  ...run('z', 12.3, -4.7, 9.8, [win(-3.0, -1.4), win(6.0, 7.4)]),                // derecha
  ...run('x', 4.6, -5.7, 5.7, [door(-3.6, -2.2), door(0.3, 1.8)]),               // sala | estudio y recibidor
  ...run('z', 5.6, -4.7, 9.8, [door(-0.6, 0.9), door(6.6, 8.0)]),                // sala→dormitorio, recibidor→baño
  ...run('x', 3.5, 5.7, 12.4, [door(10.4, 11.7)]),                               // dormitorio | baño
  ...run('z', -0.3, 4.7, 9.8, [door(7.4, 8.8)]),                                 // estudio | recibidor
];
// la puerta de entrada está cerrada: es un tramo sólido que el cliente dibuja como puerta
export const FRONT_DOOR = { cx: 2.6, cz: 9.7, hx: 0.6, hz: 0.1, y0: 0, y1: DOOR_H, collide: true };
WALLS.push(FRONT_DOOR);

// cx, cz = centro; hx, hz = mitad del tamaño
export const OBSTACLES = [
  // sala y cocina
  { id: 'sofa', cx: 2.5, cz: 3, hx: 1.5, hz: 0.6 }, { id: 'coffee', cx: 2.5, cz: 1.3, hx: 0.8, hz: 0.4 },
  { id: 'dining', cx: -3, cz: 2, hx: 0.9, hz: 0.5 }, { id: 'tree', cx: -3.8, cz: -2.8, hx: 0.7, hz: 0.7 },
  { id: 'counter', cx: 4.4, cz: -2.5, hx: 0.6, hz: 1.5 }, { id: 'plant', cx: -4.5, cz: 3.3, hx: 0.3, hz: 0.3 },
  // dormitorio
  { id: 'bed', cx: 8.6, cz: -3.3, hx: 1.1, hz: 1.2 }, { id: 'nightL', cx: 7.0, cz: -4.2, hx: 0.25, hz: 0.25 },
  { id: 'nightR', cx: 10.2, cz: -4.2, hx: 0.25, hz: 0.25 }, { id: 'closet', cx: 11.9, cz: 1.3, hx: 0.3, hz: 1.1 },
  { id: 'dresser', cx: 6.1, cz: -2.8, hx: 0.25, hz: 0.8 }, { id: 'armchair', cx: 6.5, cz: 2.6, hx: 0.45, hz: 0.45 },
  { id: 'bedbench', cx: 8.6, cz: -0.9, hx: 0.8, hz: 0.22 },
  // baño
  { id: 'tub', cx: 11.65, cz: 6.2, hx: 0.45, hz: 0.95 }, { id: 'vanity', cx: 6.0, cz: 5.2, hx: 0.3, hz: 1.0 },
  { id: 'toilet', cx: 8.8, cz: 9.25, hx: 0.25, hz: 0.35 },
  // estudio y cine
  { id: 'sofa2', cx: -4.9, cz: 6.6, hx: 0.55, hz: 1.0 }, { id: 'tvstand', cx: -0.8, cz: 5.9, hx: 0.25, hz: 1.0 },
  { id: 'desk', cx: -2.6, cz: 9.2, hx: 0.9, hz: 0.35 }, { id: 'deskchair', cx: -2.6, cz: 8.5, hx: 0.25, hz: 0.25 },
  { id: 'shelf', cx: -4.5, cz: 9.35, hx: 0.6, hz: 0.22 }, { id: 'pouf', cx: -2.9, cz: 6.6, hx: 0.35, hz: 0.35 },
  // recibidor
  { id: 'entrybench', cx: 4.6, cz: 9.3, hx: 0.7, hz: 0.25 }, { id: 'rack', cx: 0.4, cz: 9.3, hx: 0.2, hz: 0.2 },
  { id: 'console', cx: 4.0, cz: 5.0, hx: 0.8, hz: 0.25 }, { id: 'plant2', cx: 5.0, cz: 9.2, hx: 0.25, hz: 0.25 },
];

// cosas que se encienden o apagan con E (el servidor guarda el estado)
export const INTERACTABLES = [
  { id: 'lamp',    x: 0,    z: -4,   r: 2.0, label: 'la lámpara de pie',     on: false },
  { id: 'fire',    x: 2.2,  z: -3.5, r: 2.4, label: 'la chimenea',           on: true  },
  { id: 'tree',    x: -3.2, z: -1.6, r: 2.2, label: 'las luces del árbol',   on: true  },
  { id: 'bedlamp', x: 8.6,  z: -1.8, r: 2.6, label: 'las lámparas del dormitorio', on: true },
  { id: 'tv',      x: -1.5, z: 5.9,  r: 2.6, label: 'la tele',               on: false },
  { id: 'desk',    x: -2.6, z: 8.2,  r: 2.0, label: 'la lámpara del escritorio', on: false },
];
export const COLLIDERS = [...OBSTACLES, ...WALLS.filter((w) => w.collide)];
