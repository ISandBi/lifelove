// Lógica autoritativa del mundo, sin red: se puede probar sola.
import { BOUNDS, LAMP, OBSTACLES, PLAYER_RADIUS } from './client/layout.js';
export { BOUNDS };
export const TICK_HZ = 20;
export const MAX_SPEED = 3; // unidades por segundo

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const blocked = (x, z) => OBSTACLES.some((o) =>
  Math.abs(x - o.cx) < o.hx + PLAYER_RADIUS && Math.abs(z - o.cz) < o.hz + PLAYER_RADIUS);

export class World {
  constructor() {
    this.players = new Map(); // slot -> {x, z, dx, dz}
    this.lamp = false;
    this.tick = 0;
  }
  join(slot) {
    this.players.set(slot, { x: slot === 1 ? -2 : 2, z: 0, dx: 0, dz: 0 });
  }
  leave(slot) { this.players.delete(slot); }

  // El cliente SOLO pide moverse; la velocidad se limita aquí.
  setInput(slot, dx, dz) {
    const p = this.players.get(slot);
    if (!p || !Number.isFinite(dx) || !Number.isFinite(dz)) return;
    const len = Math.hypot(dx, dz);
    const k = len > 1 ? 1 / len : 1;
    p.dx = dx * k;
    p.dz = dz * k;
  }

  // El cliente pide usar la lámpara; el servidor comprueba la distancia.
  useLamp(slot) {
    const p = this.players.get(slot);
    if (!p || Math.hypot(p.x - LAMP.x, p.z - LAMP.z) > 2) return false;
    this.lamp = !this.lamp;
    return true;
  }

  step(dt) {
    for (const p of this.players.values()) {
      // se mueve por ejes separados para deslizar junto a los muebles
      const nx = clamp(p.x + p.dx * MAX_SPEED * dt, BOUNDS.minX, BOUNDS.maxX);
      if (!blocked(nx, p.z)) p.x = nx;
      const nz = clamp(p.z + p.dz * MAX_SPEED * dt, BOUNDS.minZ, BOUNDS.maxZ);
      if (!blocked(p.x, nz)) p.z = nz;
    }
    this.tick++;
  }

  snapshot() {
    return {
      tick: this.tick,
      lamp: this.lamp,
      players: Object.fromEntries([...this.players].map(([s, p]) => [s, { x: +p.x.toFixed(3), z: +p.z.toFixed(3) }])),
    };
  }
}
