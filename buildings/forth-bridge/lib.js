// Forth Bridge helpers: the three double cantilevers, suspended spans, tall ships, steam train,
// the "living model" sitters, water chop, overlay guards. 1 unit = 1 m. Bridge runs along X, the estuary flows along Z.
import * as THREE from 'three';

export const RED = 0xb8352a, RUST = 0x6e4630, GRANITE = 0x9d978e;
export const TOWERS = [{ cx: -583, a: 22 }, { cx: 0, a: 40 }, { cx: 583, a: 22 }];   // Queensferry, Inchgarvie, Fife
export const ARM = 207, RAIL = 46, TOP = 110, BASE = 5, ZB = 18, ZT = 5, ZTIP = 5.5, TIPTOP = 58;
export const LY = 12;          // land height on both shores
export const SHORE = 870;      // |x| where land starts
export const APPROACH = 1150;  // approach viaduct ends
const lz = y => ZB + (ZT - ZB) * (y - BASE) / (TOP - BASE);

// Build the whole cantilever bridge. matAt(x) -> paint material for a member centred at x.
export function buildBridge(kit, parent, matAt) {
  const members = [], towers = [], tips = [], spans = [], arms = [];
  const R = (g, a, b, r) => { const m = kit.rod(g, a, b, r, 0, { material: matAt((a[0] + b[0]) / 2), shadow: true }); m.userData.r = r; members.push(m); return m; };
  const deckMat = kit.mat(0x5b3a33);
  TOWERS.forEach(({ cx, a }, ti) => {
    const g = new THREE.Group(); parent.add(g);
    // granite piers under the four legs
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 26, 14), kit.mat(GRANITE)); p.position.set(cx + sx * a, BASE - 13, sz * ZB); p.castShadow = p.receiveShadow = true; g.add(p);
    }
    // four big tube legs, leaning inward
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) R(g, [cx + sx * a, BASE, sz * ZB], [cx + sx * a, TOP, sz * ZT], 1.85);
    const ys = [BASE + 1, 30, RAIL - 6, 72, 92, TOP];
    ys.forEach((y, k) => {
      const z = lz(y);
      for (const sz of [-1, 1]) R(g, [cx - a, y, sz * z], [cx + a, y, sz * z], 0.8);
      if (y < RAIL - 7 || y > RAIL + 12) for (const sx of [-1, 1]) R(g, [cx + sx * a, y, -z], [cx + sx * a, y, z], 0.8);
      if (k === 0) return;
      const y0 = ys[k - 1], z0 = lz(y0);
      for (const sz of [-1, 1]) { R(g, [cx - a, y0, sz * z0], [cx + a, y, sz * z], 0.55); R(g, [cx + a, y0, sz * z0], [cx - a, y, sz * z], 0.55); }
      if (!(y0 < RAIL + 6 && y > RAIL - 8)) for (const sx of [-1, 1]) { R(g, [cx + sx * a, y0, -z0], [cx + sx * a, y, z], 0.55); R(g, [cx + sx * a, y0, z0], [cx + sx * a, y, -z], 0.55); }
    });
    const topBox = kit.box(g, [2 * a + 5, 4, 2 * ZT + 5], 0, [cx, TOP - 2, 0], { material: matAt(cx) }); members.push(topBox);
    kit.box(g, [2 * a, 3, 9], 0, [cx, RAIL - 3, 0], { material: deckMat });
    const tower = { g, cx, a, armG: [] };
    // the two cantilever arms
    for (const s of [-1, 1]) {
      const ag = new THREE.Group(); g.add(ag); tower.armG.push(ag); arms.push(ag);
      const x0 = cx + s * a, N = 8;
      const B = (u, sz) => [x0 + s * ARM * u, BASE + (RAIL - 2 - BASE) * (1 - (1 - u) ** 2), sz * (ZB + (ZTIP - ZB) * u)];
      const T = (u, sz) => [x0 + s * ARM * u, TOP + (TIPTOP - TOP) * u, sz * (ZT + (ZTIP - ZT) * u)];
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1) / N;
        for (const sz of [-1, 1]) {
          R(ag, B(u0, sz), B(u1, sz), 1.85 - 0.6 * u0);
          R(ag, T(u0, sz), T(u1, sz), 0.9);
          R(ag, B(u1, sz), T(u1, sz), 0.55);
          R(ag, B(u0, sz), T(u1, sz), 0.42); R(ag, T(u0, sz), B(u1, sz), 0.42);
        }
        R(ag, B(u1, -1), B(u1, 1), 0.5); R(ag, T(u1, -1), T(u1, 1), 0.5);
        R(ag, B(u0, -1), B(u1, 1), 0.38); R(ag, B(u0, 1), B(u1, -1), 0.38);
      }
      kit.box(ag, [ARM, 3, 9], 0, [x0 + s * ARM / 2, RAIL - 3, 0], { material: deckMat });
      tips.push({ x: x0 + s * ARM, s, ti });
    }
    towers.push(tower);
  });
  // suspended spans between the arm tips
  for (const [xa, xb] of [[-354, -247], [247, 354]]) {
    const g = new THREE.Group(); parent.add(g); spans.push(g);
    const L = xb - xa, N = 6;
    const Bs = (u, sz) => [xa + L * u, RAIL - 2, sz * ZTIP], Ts = (u, sz) => [xa + L * u, RAIL + 6 + 8 * Math.sin(Math.PI * u), sz * ZTIP];
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N;
      for (const sz of [-1, 1]) {
        R(g, Bs(u0, sz), Bs(u1, sz), 0.9); R(g, Ts(u0, sz), Ts(u1, sz), 0.8);
        R(g, Bs(u1, sz), Ts(u1, sz), 0.45);
        if (i < N / 2) R(g, Bs(u1, sz), Ts(u0, sz), 0.4); else R(g, Bs(u0, sz), Ts(u1, sz), 0.4);
      }
      R(g, Ts(u1, -1), Ts(u1, 1), 0.4);
    }
    for (const sz of [-1, 1]) R(g, Bs(0, sz), Ts(0, sz), 0.45);
    kit.box(g, [L, 3, 9], 0, [(xa + xb) / 2, RAIL - 3, 0], { material: deckMat });
  }
  // approach viaducts: granite piers + lattice girders
  const appr = new THREE.Group(); parent.add(appr);
  for (const s of [-1, 1]) {
    for (let x = 812 + 56; x <= APPROACH; x += 56) {
      const base = x > SHORE ? LY : -2;
      kit.box(appr, [7, RAIL - 3 - base, 11], GRANITE, [s * x, base, 0]);
    }
    const len = APPROACH - 812, xc = s * (812 + len / 2);
    kit.box(appr, [len, 3, 9], 0, [xc, RAIL - 3, 0], { material: deckMat });
    for (const sz of [-1, 1]) {
      const m = kit.box(appr, [len, 5, 0.6], 0, [xc, RAIL, sz * 4.4], { material: matAt(xc) }); members.push(m);
    }
  }
  // rails
  const rails = new THREE.Group(); parent.add(rails);
  for (const z of [-0.75, 0.75]) kit.box(rails, [2 * APPROACH, 0.18, 0.15], 0x3a3a3a, [0, RAIL, z]);
  kit.box(rails, [2 * APPROACH, 0.08, 2.6], 0x6b5a4a, [0, RAIL, 0]);
  return { members, towers, tips, spans, arms, appr, rails };
}

// Tall ship sailing along local +x, masts ~32 m
export function tallShip(kit, parent, hull = 0x2f3440) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [36, 5, 8], hull, [0, -2.5, 0]);
  kit.box(g, [36.2, 0.7, 8.2], 0xefe7d6, [0, 1.0, 0]);
  const bow = kit.box(g, [6, 5, 5.66], hull, [18, -2.5, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [6, 2.2, 7], 0x8a6a4a, [-13, 1.7, 0]);
  kit.rod(g, [20, 3, 0], [31, 8, 0], 0.25, 0x3b2a1e);
  const sm = kit.mat(0xf4efe2, { roughness: 0.95 }), masts = [], sails = [];
  [[-9, 27], [3, 32], [13, 28]].forEach(([x, h]) => {
    const m = new THREE.Group(); m.position.set(x, 2, 0); g.add(m); masts.push(m);
    kit.rod(m, [0, 0, 0], [0, h, 0], 0.35, 0x3b2a1e, { shadow: true });
    [[7, 10, 6], [14.5, 8.5, 5], [21, 6.5, 4]].forEach(([y, w, hh], k) => {
      if (y + hh / 2 > h) return;
      const s = kit.box(m, [0.3, hh, w], 0, [0.5, y - hh / 2, 0], { material: sm }); sails.push(s);
      kit.rod(m, [0.2, y + 0.3, -w / 2 - 0.5], [0.2, y + 0.3, w / 2 + 0.5], 0.12, 0x3b2a1e);
    });
    kit.box(m, [0.1, 1.2, 2.2], 0xd23a2e, [0, h, 1.1]);
  });
  for (const m of masts) { kit.rod(g, [m.position.x, 30, 0], [m.position.x + 12, 2, 0], 0.05, 0x333333); }
  const crew = [kit.person(g, [-12, 2.8, 1.5]), kit.person(g, [6, 1.4, -2]), kit.person(g, [14, 1.4, 1.8])];
  g.userData = { masts, sails, crew };
  return g;
}

// Steam train along local +x (front at x = 0, carriages trail toward -x)
export function steamTrain(kit, parent, n = 5) {
  const g = new THREE.Group(); parent.add(g);
  const loco = new THREE.Group(); g.add(loco);
  kit.box(loco, [12, 0.9, 2.6], 0x222222, [-6, 0.6, 0]);
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 8, 14), kit.mat(0x2d5a3a)); boiler.rotation.z = Math.PI / 2; boiler.position.set(-4, 2.6, 0); boiler.castShadow = true; loco.add(boiler);
  kit.box(loco, [3.4, 3.4, 2.8], 0x2d5a3a, [-10, 1.5, 0]); kit.box(loco, [3.8, 0.4, 3.0], 0x1a1a1a, [-10, 4.9, 0]);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.6, 10), kit.mat(0x1a1a1a)); chim.position.set(-1.2, 4.3, 0); loco.add(chim);
  for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.8, 12), kit.mat(0x8a1f1a)); w.rotation.x = Math.PI / 2; w.position.set(-2 - k * 2.4, 0.9, 0); loco.add(w); }
  kit.box(g, [6, 2.4, 2.7], 0x2d5a3a, [-15.5, 0.6, 0]);
  for (let k = 0; k < n; k++) {
    const x = -22 - k * 17.5;
    kit.box(g, [16.6, 3.4, 2.8], 0x7a2430, [x, 0.8, 0]);
    kit.box(g, [16.8, 0.35, 3.0], 0x2a2a2a, [x, 4.2, 0]);
    kit.box(g, [14, 0.8, 2.86], 0xe8d9a8, [x, 2.6, 0]);
  }
  const puffs = [];
  for (let k = 0; k < 12; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xf2f2f2, { roughness: 1 })); g.add(p); puffs.push(p); }
  g.userData.puff = t => puffs.forEach((p, k) => { const u = (t * 0.9 + k / puffs.length) % 1; p.position.set(-1.2 - u * 22, 5 + u * 7, Math.sin(k * 3 + t) * u * 2); p.scale.setScalar(0.6 + u * 2.6); });
  g.userData.length = 22 + n * 17.5;
  return g;
}

// A man in a top hat sitting on a chair, arms straight out to both sides, poles from the chair to his hands.
export function seatedMan(kit, parent, x, z, armMat, poleMat, armL = 1.7) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const dark = 0x1c1c22, wood = 0x8a6a4a;
  const chair = new THREE.Group(); g.add(chair);
  kit.box(chair, [0.56, 0.06, 0.5], wood, [0, 0.45, 0]);
  for (const [dx, dz] of [[0.24, 0.21], [-0.24, 0.21], [0.24, -0.21], [-0.24, -0.21]]) kit.box(chair, [0.06, 0.45, 0.06], 0x6a4a30, [dx, 0, dz]);
  kit.box(chair, [0.56, 0.62, 0.06], wood, [0, 0.5, -0.24]);
  const body = new THREE.Group(); g.add(body);
  kit.box(body, [0.44, 0.72, 0.28], dark, [0, 0.5, -0.04]);
  kit.box(body, [0.4, 0.16, 0.48], dark, [0, 0.5, 0.2]);
  kit.box(body, [0.34, 0.47, 0.15], dark, [0, 0.03, 0.42]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), kit.mat(0xe0b896)); head.position.set(0, 1.42, -0.03); body.add(head);
  kit.box(body, [0.2, 0.08, 0.06], 0x6b5040, [0, 1.33, 0.11]);      // moustache
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 12), kit.mat(0x0e0e0e)); hat.position.set(0, 1.66, -0.03); body.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 14), kit.mat(0x0e0e0e)); brim.position.set(0, 1.54, -0.03); body.add(brim);
  const arms = [], poles = [];
  for (const s of [-1, 1]) {
    arms.push(kit.rod(body, [s * 0.22, 1.13, -0.02], [s * armL, 1.13, 0.02], 0.07, 0, { material: armMat, shadow: true }));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), kit.mat(0xe0b896)); h.position.set(s * armL, 1.13, 0.02); body.add(h);
    poles.push(kit.rod(body, [s * 0.3, 0.1, 0.12], [s * armL, 1.1, 0.06], 0.055, 0, { material: poleMat, shadow: true }));
  }
  return { g, chair, body, arms, poles };
}

// Push an overlay sprite vertically out of the caption band (NDC y in [lo, hi]).
// Caption band = 42-58 % of frame height => NDC -0.16..0.16; keep a margin.
export function bandGuard(cam, s, lo = -0.22, hi = 0.22) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.02 * half, dyDn = bLo - top - 0.02 * half;
  const fitsUp = top + dyUp < 0.9 * half, fitsDn = bot + dyDn > -0.9 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}
// Place a sprite at a fixed screen spot: ndc (x, y), height = frac of frame height
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}

// rectangular animated chop patch (centre at parent origin)
export function chopRect(parent, color, w, d, sx = 40, sz = 60) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.5, flow = 3) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], z = base[i + 2] - t * flow;
      a[i + 1] = amp * (Math.sin(x * 0.21 + t * 2.1) * 0.45 + Math.sin(z * 0.16 + x * 0.05) * 0.6 + Math.sin((x - z) * 0.33 + t * 3.3) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}
