// Parametric Mongolian ger: lattice wall (khana, 5 panels), door frame, roof poles (uni), crown ring (toono)
// with two posts, tension band, felt + canvas covers, extra winter felt, summer roll-up, crown flap, stove.
// Door faces +z. Angle a: position = (r sin a, y, r cos a) (same convention as THREE.CylinderGeometry theta).
import * as THREE from 'three';
import { latticeSegs, setRod, rodMesh } from './lib.js';

export const GER = { R: 3.0, HW: 1.6, HC: 3.1, RC: 0.55, DA: 0.17 };

export function makeGer(kit, parent, { lathColor = 0xc9622b, poleColor = 0xd9772e, interior = true } = {}) {
  const { R, HW, HC, RC, DA } = GER;
  const g = new THREE.Group(); parent.add(g);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });

  // ---- lattice wall: one continuous lattice, clipped to the arc between the door posts ----
  const U = (2 * Math.PI - 2 * DA) * R, L = HW / Math.cos(Math.PI / 4), K = 4;
  const w = L * Math.sin(Math.PI / 4), NPAN = 5;
  const s = U / (NPAN * 9);
  const lats = [];
  for (let i = -Math.ceil(w / s); i < NPAN * 9 + 1; i++) for (const d of [1, -1]) {
    let u0 = d > 0 ? i * s : i * s + w, u1 = d > 0 ? i * s + w : i * s, v0 = 0, v1 = HW;
    // clip to [0, U]
    const clip = (uA, vA, uB, vB) => {
      const f = x => (x - uA) / (uB - uA);
      let a = 0, b = 1;
      if (uB > uA) { a = Math.max(a, f(0)); b = Math.min(b, f(U)); } else { a = Math.max(a, f(U)); b = Math.min(b, f(0)); }
      if (b <= a + 0.02) return null;
      return [uA + (uB - uA) * a, vA + (vB - vA) * a, uA + (uB - uA) * b, vA + (vB - vA) * b];
    };
    const c = clip(u0, v0, u1, v1); if (!c) continue;
    const mid = (c[0] + c[2]) / 2;
    lats.push({ seg: c, pan: Math.min(NPAN - 1, Math.max(0, Math.floor(mid / (U / NPAN)))) });
  }
  const lathMat = M(lathColor, { roughness: 0.7 });
  const lathM = rodMesh(g, lats.length, lathMat);
  // crossing pins (little dark knots) are implied by colour; keep laths only for speed

  // ---- door frame ----
  const door = new THREE.Group(); door.position.set(0, 0, R * Math.cos(DA)); g.add(door);
  const dw = 2 * R * Math.sin(DA), dh = HW - 0.05;
  const doorMat = M(0xe0862f), doorDark = M(0x1f4f8a);
  kit.box(door, [0.12, dh, 0.16], 0, [-dw / 2, 0, 0], { material: doorMat });
  kit.box(door, [0.12, dh, 0.16], 0, [dw / 2, 0, 0], { material: doorMat });
  kit.box(door, [dw + 0.24, 0.14, 0.18], 0, [0, dh, 0], { material: doorMat });
  kit.box(door, [dw + 0.2, 0.1, 0.2], 0, [0, 0, 0], { material: doorMat });
  const leaf = kit.box(door, [dw - 0.1, dh - 0.12, 0.06], 0, [0, 0.08, 0.04], { material: doorMat });
  for (const y of [0.45, 1.05]) kit.box(door, [dw * 0.6, 0.32, 0.03], 0, [0, y, 0.08], { material: doorDark });
  door.userData.leaf = leaf;

  // ---- crown ring + posts ----
  const crown = new THREE.Group(); g.add(crown);
  const crownMat = M(0xe39a35, { roughness: 0.6 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RC, 0.075, 8, 28), crownMat); ring.rotation.x = Math.PI / 2; ring.castShadow = true; crown.add(ring);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(RC * 0.42, 0.04, 6, 20), crownMat); inner.rotation.x = Math.PI / 2; inner.position.y = 0.12; crown.add(inner);
  for (let k = 0; k < 4; k++) { const b = kit.box(crown, [RC * 2, 0.06, 0.06], 0, [0, 0.06, 0], { material: crownMat }); b.rotation.y = k * Math.PI / 4; b.position.y = 0.06 + 0.03 * Math.sin(k); }
  const posts = [];
  for (const sx of [-1, 1]) { const p = kit.box(g, [0.1, 1, 0.1], 0, [sx * 0.3, 0, -0.42], { material: crownMat }); posts.push(p); }

  // ---- roof poles ----
  const NP = 64, poleMat = M(poleColor, { roughness: 0.7 });
  const poleM = rodMesh(g, NP, poleMat);

  // ---- tension band ----
  const NB = 72, bandMat = M(0x7a2416, { emissive: 0xff5a2a, emissiveIntensity: 0 });
  const bandM = rodMesh(g, NB, bandMat, false);

  // ---- covers: felt + canvas, wall (pivot at the top so it can roll up) and roof, in segments ----
  const NS = 28;
  const feltMat = M(0xcfc3ad, { roughness: 1 }); feltMat.side = THREE.DoubleSide;
  const canvasMat = M(0xf5f3ee, { roughness: 0.9 }); canvasMat.side = THREE.DoubleSide;
  const covers = { felt: { wall: [], roof: [] }, canvas: { wall: [], roof: [] } };
  const wallPivot = { felt: new THREE.Group(), canvas: new THREE.Group() };
  for (const [kind, mt, dr] of [['felt', feltMat, 0.07], ['canvas', canvasMat, 0.11]]) {
    const piv = wallPivot[kind]; piv.position.y = HW; g.add(piv);
    const span = 2 * Math.PI - 2 * DA - 0.04;
    for (let k = 0; k < NS; k++) {
      const a0 = DA + 0.02 + k * span / NS;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(R + dr, R + dr, HW, 3, 1, true, a0, span / NS + 0.004), mt);
      m.position.y = -HW / 2; m.castShadow = true; m.receiveShadow = true; piv.add(m); covers[kind].wall.push(m);
    }
    for (let k = 0; k < NS; k++) {
      const a0 = k * 2 * Math.PI / NS, rh = HC - HW + 0.14;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(RC + 0.05 + dr * 0.3, R + 0.16 + dr, rh, 3, 1, true, a0, 2 * Math.PI / NS + 0.004), mt);
      m.position.y = HW - 0.06 + rh / 2 + dr * 0.25; m.castShadow = true; m.receiveShadow = true; g.add(m); covers[kind].roof.push(m);
    }
  }
  // canvas decoration: rope belts + a blue band at the eave
  const deco = new THREE.Group(); g.add(deco);
  const ropeMat = M(0x5a3a22);
  for (const y of [0.45, 1.15]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R + 0.14, 0.025, 5, 48), ropeMat); t.rotation.x = Math.PI / 2; t.position.y = y; deco.add(t); }
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.29, 0.22, 48, 1, true), M(0x2f6fb0)); eave.position.y = HW + 0.04; deco.add(eave);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2; kit.rod(deco, [Math.sin(a) * (RC + 0.12), HC + 0.12, Math.cos(a) * (RC + 0.12)], [Math.sin(a) * (R + 0.3), HW + 0.02, Math.cos(a) * (R + 0.3)], 0.02, 0, { material: ropeMat }); }
  // extra winter felt (two thicker rings on the walls + one roof layer)
  const extra = [];
  for (const [dr, c] of [[0.17, 0xbfb29a], [0.23, 0xb3a68d]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R + dr, R + dr, HW * 0.98, 40, 1, true, DA + 0.02, 2 * Math.PI - 2 * DA - 0.04), M(c, { roughness: 1 }));
    m.material.side = THREE.DoubleSide; m.position.y = HW * 0.49; m.castShadow = true; g.add(m); extra.push(m);
  }
  // rolled-up skirt (visible when rolled)
  const roll = new THREE.Mesh(new THREE.TorusGeometry(R + 0.13, 0.09, 6, 48), canvasMat); roll.rotation.x = Math.PI / 2; g.add(roll);
  // crown flap (urkh): hinged on its back edge
  const flapPiv = new THREE.Group(); flapPiv.position.set(0, HC + 0.12, -0.8); g.add(flapPiv);
  const flap = kit.box(flapPiv, [1.6, 0.04, 1.6], 0, [0, 0, 0.8], { material: canvasMat, center: true });

  // ---- interior: stove + pipe, rug, beds, chests ----
  const inside = new THREE.Group(); g.add(inside);
  const stove = new THREE.Group(); inside.add(stove);
  kit.box(stove, [0.6, 0.5, 0.55], 0x2b2b2e, [0, 0, 0]);
  const fireWin = kit.box(stove, [0.3, 0.18, 0.04], 0, [0, 0.12, 0.28], { material: new THREE.MeshBasicMaterial({ color: 0xff8a2a }) });
  kit.box(stove, [0.22, 0.16, 0.22], 0x6b6f75, [0.12, 0.5, 0.05]);
  const pipe = kit.rod(inside, [-0.12, 0.5, -0.05], [-0.12, HC + 0.75, -0.05], 0.06, 0x3a3a3e);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(R - 0.05, 40), M(0xa8322a)); rug.rotation.x = -Math.PI / 2; rug.position.y = 0.07; rug.receiveShadow = true; inside.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(R * 0.55, R * 0.62, 40), M(0xf2b632)); rug2.rotation.x = -Math.PI / 2; rug2.position.y = 0.08; inside.add(rug2);
  const chestMat = M(0xd9772e), chestDeco = M(0x2f6fb0);
  for (const [a, wdt] of [[Math.PI, 1.2], [Math.PI * 0.82, 0.9], [Math.PI * 1.18, 0.9]]) {
    const c = new THREE.Group(); c.position.set(Math.sin(a) * (R - 0.45), 0, Math.cos(a) * (R - 0.45)); c.rotation.y = a; inside.add(c);
    kit.box(c, [wdt, 0.7, 0.45], 0, [0, 0, 0], { material: chestMat }); kit.box(c, [wdt * 0.7, 0.25, 0.02], 0, [0, 0.3, -0.235], { material: chestDeco });
  }
  for (const a of [Math.PI * 0.45, Math.PI * 1.55]) {
    const b = new THREE.Group(); b.position.set(Math.sin(a) * (R - 0.55), 0, Math.cos(a) * (R - 0.55)); b.rotation.y = a + Math.PI / 2; inside.add(b);
    kit.box(b, [1.8, 0.45, 0.8], 0, [0, 0, 0], { material: chestMat }); kit.box(b, [1.7, 0.12, 0.72], 0xe8dcc0, [0, 0.45, 0]);
  }
  // warm glow on the rug in front of the stove (no point light: keeps the light count fixed)
  const fireLight = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  fireLight.rotation.x = -Math.PI / 2; fireLight.position.set(0, 0.095, 0.6); inside.add(fireLight);

  // ---- state -> geometry ----
  const st = { rise: [1, 1, 1, 1, 1], door: 1, crown: 1, posts: 1, poles: 1, band: 1, bandGlow: 0, bulge: 0, wob: 0,
    felt: 1, canvas: 1, canvasDrop: 0, extra: 0, roll: 0, flap: 0, interior: interior, fire: 0, deco: 1, scaleY: 1 };
  const topR = () => R + st.bulge * 0.55;
  const wallPoint = (u, v, pan) => {
    const a = DA + u / R, r = st.rise[pan];
    const phi = (1 - r) * Math.PI / 2;
    const rad = R + (r > 0.99 ? st.bulge * 0.55 * Math.pow(v / HW, 2) : 0) + st.wob * Math.sin(a * 5) * 0.04 * (v / HW);
    const bx = Math.sin(a), bz = Math.cos(a);
    return [bx * (rad + v * Math.sin(phi)), v * Math.cos(phi), bz * (rad + v * Math.sin(phi))];
  };
  function apply() {
    // lattice
    lats.forEach((l, i) => {
      const r = st.rise[l.pan];
      if (r <= 0.001) { setRod(lathM, i, [0, -5, 0], [0, -5.01, 0], 0.001); return; }
      const [u0, v0, u1, v1] = l.seg;
      setRod(lathM, i, wallPoint(u0, v0, l.pan), wallPoint(u1, v1, l.pan), 0.05);
    });
    lathM.instanceMatrix.needsUpdate = true;
    // door
    kit.popScale(door, st.door);
    // crown height + posts
    const cy = HC * st.crown;
    crown.visible = st.crown > 0.001 || st.posts > 0.001; crown.position.y = Math.max(0.3, cy);
    posts.forEach(p => { p.visible = st.posts > 0.001; p.scale.y = Math.max(0.01, crown.position.y); });
    // poles
    const tr = topR();
    for (let j = 0; j < NP; j++) {
      const a = j / NP * Math.PI * 2 + 0.05, kk = Math.min(1, Math.max(0, st.poles * NP * 1.0 - j * 0.85));
      const top = [Math.sin(a) * RC, crown.position.y, Math.cos(a) * RC];
      const bot = [Math.sin(a) * (tr + 0.08), HW + 0.04, Math.cos(a) * (tr + 0.08)];
      if (kk <= 0.001) { setRod(poleM, j, [0, -5, 0], [0, -5.01, 0], 0.001); continue; }
      const b = top.map((v, q) => v + (bot[q] - v) * kk);
      setRod(poleM, j, top, b, 0.055);
    }
    poleM.instanceMatrix.needsUpdate = true;
    // band
    for (let j = 0; j < NB; j++) {
      const a0 = j / NB * Math.PI * 2 + DA, a1 = (j + 1.05) / NB * Math.PI * 2 + DA, on = st.band * NB > j;
      const rr = tr + 0.035, y = HW - 0.07;
      if (!on) { setRod(bandM, j, [0, -5, 0], [0, -5.01, 0], 0.001); continue; }
      setRod(bandM, j, [Math.sin(a0) * rr, y, Math.cos(a0) * rr], [Math.sin(a1) * rr, y, Math.cos(a1) * rr], 0.07);
    }
    bandM.instanceMatrix.needsUpdate = true;
    bandMat.emissiveIntensity = st.bandGlow;
    // covers
    const nF = Math.round(st.felt * NS);
    covers.felt.wall.forEach((m, k) => (m.visible = k < nF));
    covers.felt.roof.forEach((m, k) => (m.visible = k < nF));
    const nC = Math.round(st.canvas * NS);
    covers.canvas.wall.forEach((m, k) => (m.visible = k < nC));
    covers.canvas.roof.forEach((m, k) => (m.visible = k < nC));
    const drop = st.canvasDrop * 3.5;
    covers.canvas.roof.forEach(m => (m.position.y = HW - 0.06 + (HC - HW + 0.14) / 2 + 0.11 * 0.25 + drop));
    wallPivot.canvas.position.y = HW + drop;
    deco.visible = st.deco > 0.5 && st.canvas > 0.99; deco.position.y = drop;
    const ry = 1 - 0.62 * st.roll;
    wallPivot.felt.scale.y = ry; wallPivot.canvas.scale.y = ry;
    roll.visible = st.roll > 0.02 && st.canvas > 0.99; roll.position.y = HW - HW * ry;
    extra.forEach((m, k) => { const e = Math.min(1, Math.max(0, st.extra * 2 - k)); m.visible = e > 0.01; m.scale.set(1, Math.max(0.01, e), 1); m.position.y = HW * 0.49 * e + (1 - e) * HW; });
    flapPiv.visible = st.canvas > 0.99; flapPiv.rotation.x = -st.flap * 2.2; flapPiv.position.y = HC + 0.12 + drop;
    inside.visible = st.interior;
    fireLight.material.opacity = Math.min(0.3, st.fire * 0.3); fireLight.visible = st.fire > 0.01;
    g.scale.y = st.scaleY;
  }
  apply();
  return { group: g, st, apply, crown, door, flapPiv, pipe, stove, fireWin, fireLight, inside, wallPoint, NP };
}

// a straight free-standing lattice panel that opens like a scissor gate (u along local +x, anchored at x=0)
export function makeKhana(kit, parent, { n = 10, L = GER.HW / Math.cos(Math.PI / 4), k = 4, color = 0xc9622b } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const m = rodMesh(g, n * 2, kit.mat(color, { unique: true, roughness: 0.7 }));
  const set = theta => {
    const r = latticeSegs(theta, n, L, k);
    r.segs.forEach(([u0, v0, u1, v1], i) => setRod(m, i, [u0, v0, 0], [u1, v1, 0], 0.05));
    m.instanceMatrix.needsUpdate = true; return r;
  };
  return { group: g, set, n, L, k };
}
