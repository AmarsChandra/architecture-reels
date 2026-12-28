// Trift Bridge helpers: analytic gorge terrain, glacier, dynamic (swinging/twisting) suspension bridge, helicopter, hikers.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

// ---------- terrain (1 unit = 1 m). Gorge runs along z; lake surface y = 0; rim at y = 100 near the bridges ----------
export const n2 = (x, z) => Math.sin(x * 0.37 + z * 0.21) * 0.5 + Math.sin(x * 0.13 - z * 0.29 + 1.3) * 0.35 + Math.sin(x * 0.71 + z * 0.53 + 2.1) * 0.15;
const K = 0.0055, BOT = 30;
export const hw = y => BOT + K * y * y;                       // gorge half-width at height y (near the bridges)
export const wallY = ax => Math.sqrt(Math.max(0, ax - BOT) / K);
const widen = z => 1 + 0.16 * Math.sin(z / 60 + 1) * Math.min(1, Math.max(0, (Math.abs(z - 20) - 45) / 40));
export function H(x, z) {
  const s = widen(z);
  const ax = Math.abs(x) / s;
  let y;
  if (ax < BOT) y = -8;
  else if (ax < 85) {
    const w = wallY(ax);
    y = w + 2.2 * n2(x * 0.35, z * 0.35) * Math.min(1, (ax - BOT) / 6) * Math.min(1, (85 - ax) / 6);
  } else {
    const d = ax - 85;
    y = 100 + d * 0.1 + 1.6 * n2(x * 0.08, z * 0.08) * Math.min(1, d / 8) + Math.min(170, Math.max(0, d - 95) * 0.6) * (0.75 + 0.25 * n2(x * 0.02, z * 0.02)) + Math.max(0, d - 300) * 0.35 * Math.max(0, 0.4 + n2(x * 0.007, z * 0.007));
  }
  y += Math.min(220, Math.max(0, -z - 330) * 0.9);                          // head wall upstream
  return y;
}

function terrainMesh(x0, x1, z0, z1, step, hf) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hf(p.getX(i), p.getZ(i)));
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  const P = ng.attributes.position, N = ng.attributes.normal, col = new Float32Array(P.count * 3), c = new THREE.Color();
  const grassA = new THREE.Color(0x7fa65a), grassB = new THREE.Color(0x6d9650), grassC = new THREE.Color(0x93ad62);
  const rockA = new THREE.Color(0x8b8a86), rockB = new THREE.Color(0x76757a), rockC = new THREE.Color(0x9a948a), snow = new THREE.Color(0xf3f6f9), bed = new THREE.Color(0x5d625f);
  for (let i = 0; i < P.count; i += 3) {
    const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
    const ny = N.getY(i), rr = Math.abs((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1);
    if (y > 175 + 20 * Math.sin(x * 0.02 + z * 0.03)) c.copy(snow);
    else if (y < -2) c.copy(bed);
    else if (ny < 0.8) c.copy(rr < 0.33 ? rockA : rr < 0.66 ? rockB : rockC);
    else c.copy(rr < 0.33 ? grassA : rr < 0.66 ? grassB : grassC);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; return m;
}
export function terrain(parent) {
  const near = terrainMesh(-230, 230, -360, 360, 2.5, H);
  const far = terrainMesh(-1100, 1100, -1100, 1100, 22, (x, z) => (Math.abs(x) < 240 && Math.abs(z) < 370 ? H(x, z) - 12 : H(x, z)));
  far.castShadow = false;
  parent.add(near, far);
  return { near, far };
}

// ---------- glacier: ice surface filling the gorge, slides upstream with .position.z ----------
export const iceY = z => 60 + Math.max(0, -z) * 0.07;
export function glacier(parent) {
  const x0 = -80, x1 = 80, z0 = -560, z1 = 130, step = 2.5;
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, (x1 - x0) / step, (z1 - z0) / step); g.rotateX(-Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const front = Math.min(1, Math.max(0, (z1 - z) / 22));
    const crev = Math.abs(Math.sin(z * 0.45 + Math.sin(x * 0.08) * 2)) < 0.18 ? -1.6 : 0;
    p.setY(i, -8 + (iceY(z) + 8) * Math.pow(front, 0.6) + crev * front + 0.8 * n2(x * 0.3, z * 0.3));
  }
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  const P = ng.attributes.position, N = ng.attributes.normal, col = new Float32Array(P.count * 3), c = new THREE.Color();
  const iceA = new THREE.Color(0xeef6fb), iceB = new THREE.Color(0xd6e8f2), iceC = new THREE.Color(0x9fc9dd);
  for (let i = 0; i < P.count; i += 3) {
    const ny = N.getY(i), x = P.getX(i), z = P.getZ(i), rr = Math.abs((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1);
    c.copy(ny < 0.7 ? iceC : rr < 0.5 ? iceA : iceB);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5 }));
  m.receiveShadow = true;
  const grp = new THREE.Group(); grp.add(m); parent.add(grp);
  return grp;
}

// ---------- dynamic suspension footbridge (instanced) ----------
// u in [0,1] along the span. State per frame: grow (cables), deck (planks), sag, swing (lateral pendulum angle at mid-span), twist (deck roll at mid-span), wind (wind-cable grow)
const segGeo = new THREE.CylinderGeometry(1, 1, 1, 6); segGeo.translate(0, 0.5, 0);
const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _o = new THREE.Vector3();
export function suspBridge(parent, { L, Y0, Z0, sag, N = 70, width = 1.4, railH = 1.25, cableMat, deckMat, postMat, windCables = false }) {
  const g = new THREE.Group(); parent.add(g);
  const st = { grow: 1, deck: 1, sag, swing: 0, twist: 0, wind: windCables ? 1 : 0, retract: 0 };
  const X = u => -L + 2 * L * u;
  const nC = 4 * N, nP = 2 * (N + 1), nW = windCables ? 2 * N : 0, nH = windCables ? 2 * Math.floor(N / 3) : 0;
  const cab = new THREE.InstancedMesh(segGeo, cableMat, nC + nP + nW + nH); cab.castShadow = true; cab.frustumCulled = false; g.add(cab);
  const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.14, 1), deckMat, N); deck.castShadow = true; deck.receiveShadow = true; deck.frustumCulled = false; g.add(deck);
  const cA = new THREE.Color(0xa77b4f), cB = new THREE.Color(0x8e6640);
  for (let i = 0; i < N; i++) deck.setColorAt(i, i % 2 ? cA : cB);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  // frame at u: centre point + roll angle
  const frame = u => {
    const s = Math.sin(Math.PI * u);
    const a = st.swing * s, tw = st.twist * s;
    const dy = -st.sag * 4 * u * (1 - u);
    // pendulum about the anchor line (y = Y0, z = Z0)
    const c = new THREE.Vector3(X(u), Y0 + dy * Math.cos(a), Z0 - dy * Math.sin(a));
    return { c, roll: a + tw };
  };
  const local = (fr, oy, oz, out) => { out.set(0, oy, oz).applyAxisAngle(new THREE.Vector3(1, 0, 0), fr.roll).add(fr.c); return out; };
  const seg = (idx, A, B, r) => {
    const len = A.distanceTo(B); if (len < 1e-4) { cab.setMatrixAt(idx, zero); return; }
    _q.setFromUnitVectors(UP, _o.copy(B).sub(A).normalize()); _s.set(r, len, r); _m.compose(A, _q, _s); cab.setMatrixAt(idx, _m);
  };
  const OFF = [[0, -width / 2], [0, width / 2], [railH, -width / 2 - 0.05], [railH, width / 2 + 0.05]];
  const point = (u, k) => local(frame(u), OFF[k][0], OFF[k][1], new THREE.Vector3());
  const windPt = (u, sd) => { const fr = frame(u); const s = Math.sin(Math.PI * u); return new THREE.Vector3(X(u), fr.c.y - 2.5 - 3.5 * s, Z0 + sd * (4 + 13 * s)); };
  function update() {
    const lo = st.retract, hi = st.grow;          // visible window along the span for cables
    let idx = 0;
    for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N;
      if (u1 <= lo || u0 >= hi) { cab.setMatrixAt(idx++, zero); continue; }
      const a = Math.max(u0, lo), b = Math.min(u1, hi);
      seg(idx++, point(a, k), point(b, k), k < 2 ? 0.13 : 0.1);
    }
    for (let i = 0; i <= N; i++) for (const sd of [0, 1]) {
      const u = i / N;
      if (u > Math.min(hi, st.deck) + 1e-6 || u < lo) { cab.setMatrixAt(idx++, zero); continue; }
      seg(idx++, point(u, sd), point(u, sd + 2), 0.045);
    }
    for (const sd of [-1, 1]) for (let i = 0; i < nW / 2; i++) {
      const u0 = i / N, u1 = (i + 1) / N;
      if (u0 >= st.wind || u0 < lo) { cab.setMatrixAt(idx++, zero); continue; }
      seg(idx++, windPt(u0, sd), windPt(Math.min(u1, Math.max(u0 + 1e-3, st.wind)), sd), 0.07);
    }
    for (const sd of [-1, 1]) for (let j = 0; j < nH / 2; j++) {
      const u = (j * 3 + 1.5) / N;
      if (u >= st.wind - 0.02 || u < lo) { cab.setMatrixAt(idx++, zero); continue; }
      seg(idx++, windPt(u, sd), point(u, sd > 0 ? 1 : 0), 0.035);
    }
    cab.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N;
      if (u > Math.min(hi, st.deck) || u < lo) { deck.setMatrixAt(i, zero); continue; }
      const fr = frame(u), f0 = frame(i / N).c, f1 = frame((i + 1) / N).c;
      _e.set(fr.roll, 0, Math.atan2(f1.y - f0.y, f1.x - f0.x), 'XZY');
      _q.setFromEuler(_e); _s.set(f0.distanceTo(f1) * 0.9, 1, width); _m.compose(fr.c, _q, _s); deck.setMatrixAt(i, _m);
    }
    deck.instanceMatrix.needsUpdate = true;
  }
  update();
  return { group: g, st, update, frame, point, X, L, Y0, Z0, deckAt: (u, dy = 0.07) => local(frame(u), dy, 0, new THREE.Vector3()), railAt: (u, side) => point(u, side > 0 ? 3 : 2) };
}

// ---------- helicopter ----------
export function helicopter(kit, parent, color = 0xf2c230) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), kit.mat(color)); body.scale.set(1.7, 1.0, 1.0); body.castShadow = true; g.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8), kit.mat(0x2f4756, { roughness: 0.25 })); glass.position.set(1.5, 0.35, 0); glass.scale.set(1, 0.75, 0.95); g.add(glass);
  kit.box(g, [5.5, 0.45, 0.45], color, [-4.8, 0.3, 0], { center: true });
  kit.box(g, [1.0, 1.6, 0.18], color, [-7.4, 1.0, 0], { center: true });
  for (const s of [-1, 1]) {
    kit.box(g, [4.2, 0.12, 0.14], 0x333333, [0.2, -1.75, s * 1.1], { center: true });
    for (const dx of [-1, 1.3]) kit.box(g, [0.1, 0.8, 0.1], 0x333333, [dx, -1.3, s * 1.0], { center: true });
  }
  kit.box(g, [0.4, 0.5, 0.4], 0x444444, [0, 1.7, 0], { center: true });
  const rotor = new THREE.Group(); rotor.position.y = 2.0; g.add(rotor);
  for (let i = 0; i < 2; i++) { const b = kit.box(rotor, [11, 0.06, 0.38], 0x2b2b2b, [0, 0, 0], { center: true }); b.rotation.y = i * Math.PI / 2; }
  const tailR = new THREE.Group(); tailR.position.set(-7.4, 1.2, 0.2); g.add(tailR);
  kit.box(tailR, [0.12, 2.0, 0.05], 0x2b2b2b, [0, 0, 0], { center: true });
  g.userData.spin = t => { rotor.rotation.y = t * 31; tailR.rotation.z = t * 40; };
  return g;
}

// ---------- hiker: mannequin + backpack + hat ----------
export function hiker(kit, parent, [x, y, z], color, s = 1.25) {
  const g = kit.person(parent, [x, y, z], s);
  kit.box(g, [0.32, 0.55, 0.42], color, [-0.27, 0.75, 0]);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.14, 10), kit.mat(0x5a3d2b)); hat.position.y = 1.72; hat.castShadow = true; g.add(hat);
  return g;
}
export function worker(kit, parent, [x, y, z], s = 1.25) {
  const g = kit.person(parent, [x, y, z], s);
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.6, 8), kit.mat(0xff7a1a)); vest.position.y = 0.9; g.add(vest);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf6d23a)); helm.position.y = 1.58; g.add(helm);
  return g;
}

// ---------- stone mountain hut ----------
export function hut(kit, parent, [x, y, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [14, 7, 9], 0x9c968c, [0, -1, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.6, 15, 3, 1), kit.mat(0x5a4a42)); roof.rotation.z = Math.PI / 2; roof.rotation.y = 0; roof.scale.set(1, 1, 1.3); roof.position.y = 7.7; roof.castShadow = true; g.add(roof);
  for (let i = -2; i <= 2; i++) for (const r of [1.8, 4.3]) {
    kit.box(g, [1.2, 1.3, 0.12], 0x2e3a44, [i * 2.6, r, 4.56]);
    for (const s of [-1, 1]) kit.box(g, [0.45, 1.3, 0.14], 0xb8462e, [i * 2.6 + s * 0.85, r, 4.58]);
  }
  kit.box(g, [1.4, 2.4, 0.14], 0x4a3324, [0, -1, -4.56]);
  kit.box(g, [1.0, 2.2, 1.0], 0x7d776e, [4.5, 8.5, 0]);
  return g;
}

// ---------- conifer ----------
export const coneGeo = (() => { const a = new THREE.ConeGeometry(1.6, 3.6, 6); a.translate(0, 3.6, 0); return a; })();
