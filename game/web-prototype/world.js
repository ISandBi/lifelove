// Lógica autoritativa del mundo, sin red: se puede probar sola.
export const TICK_HZ = 20;
export const MAX_SPEED = 3; // unidades por segundo
export const BOUNDS = { minX: -5, maxX: 5, minZ: -4, maxZ: 4 }; // el apartamento

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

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
    if (!p || Math.hypot(p.x - 0, p.z - (-4)) > 2) return false; // lámpara en (0,-4)
    this.lamp = !this.lamp;
    return true;
  }

  step(dt) {
    for (const p of this.players.values()) {
      p.x = clamp(p.x + p.dx * MAX_SPEED * dt, BOUNDS.minX, BOUNDS.maxX);
      p.z = clamp(p.z + p.dz * MAX_SPEED * dt, BOUNDS.minZ, BOUNDS.maxZ);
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
