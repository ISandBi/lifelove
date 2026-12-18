// Distribución del apartamento. La usan el servidor (colisiones) y el cliente (dibujo).
export const BOUNDS = { minX: -5, maxX: 5, minZ: -4, maxZ: 4 };
export const LAMP = { x: 0, z: -4 };
export const PLAYER_RADIUS = 0.3;
// cx, cz = centro; hx, hz = mitad del tamaño
export const OBSTACLES = [
  { id: 'sofa',     cx: 2.5,  cz: 3,    hx: 1.5, hz: 0.6 },
  { id: 'coffee',   cx: 2.5,  cz: 1.3,  hx: 0.8, hz: 0.4 },
  { id: 'dining',   cx: -3,   cz: 2,    hx: 0.9, hz: 0.5 },
  { id: 'tree',     cx: -3.8, cz: -2.8, hx: 0.7, hz: 0.7 },
  { id: 'counter',  cx: 4.4,  cz: -2.5, hx: 0.6, hz: 1.5 },
  { id: 'plant',    cx: -4.5, cz: 3.3,  hx: 0.3, hz: 0.3 },
];
