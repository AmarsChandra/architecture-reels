// Deterministic animation helpers. Everything is a pure function of time t (seconds).
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = {
  linear: k => k,
  inOut: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: k => 1 - Math.pow(1 - k, 3),
  in: k => k * k * k,
  // overshoot "pop" used for things appearing
  back: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  smooth: k => k * k * (3 - 2 * k),
  // never comes to a full stop: keeps ~35% speed at the ends so cuts land on motion (no dead frames)
  cruise: k => 0.35 * k + 0.65 * (k * k * (3 - 2 * k)),
};

// progress 0..1 of [t0, t0+dur]
export const prog = (t, t0, dur, e = ease.inOut) => e(clamp((t - t0) / Math.max(dur, 1e-6)));

// seeded RNG (mulberry32)
export function rng(seed = 1) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const V = (a) => (a instanceof THREE.Vector3 ? a : new THREE.Vector3(...a));

/**
 * Camera director. Shots are hard cuts (like the reference format); inside a shot the
 * camera eases between `from` and `to` (position + look target).
 * shot = {t0, from:{pos:[x,y,z], look:[x,y,z]}, to:{...}, ease?, fov?}
 * Orbit shots: {t0, orbit:{center, radius, height, a0, a1, lookY}}
 */
export class Director {
  /** opts.push: fraction the camera dollies toward its target over each shot (adds parallax everywhere)
   *  opts.drift: radians the camera orbits around its target over each shot */
  constructor(camera, opts = {}) { this.cam = camera; this.shots = []; this.punches = []; this.push = opts.push ?? 0.14; this.drift = opts.drift ?? 0.16; }
  add(shot) { this.shots.push(shot); this.shots.sort((a, b) => a.t0 - b.t0); return this; }
  /** quick zoom "punch" on emphasis words: [{t, amount}] */
  punch(list) { this.punches.push(...list); return this; }
  apply(t) {
    let i = 0;
    for (let k = 0; k < this.shots.length; k++) if (this.shots[k].t0 <= t) i = k;
    const s = this.shots[i];
    const t1 = this.shots[i + 1] ? this.shots[i + 1].t0 : s.t0 + 6;
    const u = clamp((t - s.t0) / (t1 - s.t0));
    const k = (s.ease || ease.cruise)(u);
    let pos, look;
    if (s.orbit) {
      const o = s.orbit, a = lerp(o.a0, o.a1, k);
      const r = lerp(o.radius, o.radius2 ?? o.radius, k), h = lerp(o.height, o.height2 ?? o.height, k);
      const c = V(o.center);
      pos = new THREE.Vector3(c.x + Math.sin(a) * r, c.y + h, c.z + Math.cos(a) * r);
      look = new THREE.Vector3(c.x, c.y + (o.lookY ?? 0), c.z);
    } else {
      pos = V(s.from.pos).clone().lerp(V(s.to.pos), k);
      look = V(s.from.look).clone().lerp(V(s.to.look), k);
    }
    // built-in motion: orbit drift around the target + push-in toward it (linear, so it never stops)
    const drift = (s.drift ?? this.drift) * (u - 0.5), push = (s.push ?? this.push) * u;
    const rel = pos.clone().sub(look);
    rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), drift).multiplyScalar(1 - push);
    pos = look.clone().add(rel);
    this.cam.position.copy(pos);
    this.cam.lookAt(look);
    let fov = s.fov ?? 50;
    for (const p of this.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
    if (this.cam.fov !== fov) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    return i;
  }
  cutTimes() { return this.shots.map(s => s.t0); }
}
