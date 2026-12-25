// Venice helpers: merged low-poly geometry (one draw call per island), Venetian houses, boats, Rialto, Salute.
import * as THREE from 'three';

// ---- merge many boxes / geometries into one vertex-coloured mesh ----
// item: {s:[w,h,d], p:[x,y,z] (bottom centre), c:hex, rx, ry, rz}  or  {geo, p, c, rx, ry, rz} (geo is centred as given)
export function mergeItems(items, opts = {}) {
  const pos = [], nor = [], col = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), one = new THREE.Vector3(1, 1, 1);
  for (const it of items) {
    let g = it.geo ? it.geo.clone() : new THREE.BoxGeometry(...it.s);
    if (!it.geo) g.translate(0, it.s[1] / 2, 0);
    if (g.index) g = g.toNonIndexed();
    e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(...it.p), q, it.scale ? new THREE.Vector3(...it.scale) : one);
    g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    c.set(it.c);
    for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) col.push(c.r, c.g, c.b);
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = opts.material || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = opts.cast ?? true; mesh.receiveShadow = true;
  return mesh;
}

export const WALLS = [0xd9a36a, 0xc8634a, 0xe8cfa6, 0xdc8f7c, 0xe2b65c, 0xb85a42, 0xefe2c8, 0xcf7f5c];
export const ROOF = 0xa9533b, WIN = 0x3a322c, STONE = 0xeeeae0, PAVE = 0xd9d2c4, ALGAE = 0x58664a;

// One Venetian row house. Frame: u along the facade, v outward (facade at v = +d/2), y up.
// face: 0:+z 1:+x 2:-z 3:-x ; (cx, cz) centre in island-local coords
export function house(items, rand, [cx, y0, cz], w, d, h, face, wallColor) {
  const map = (u, v) => [[u, v], [v, -u], [-u, -v], [-v, u]][face];
  const sz = (a, b) => (face % 2 ? [b, a] : [a, b]);   // swap sizes for x-facing houses
  const add = (s, [u, y, v], c) => { const [x, z] = map(u, v); const [sw, sd] = sz(s[0], s[2]); items.push({ s: [sw, s[1], sd], p: [cx + x, y0 + y, cz + z], c }); };
  add([w, h, d], [0, 0, 0], wallColor);
  add([w + 0.5, 0.7, d + 0.5], [0, h, 0], ROOF);
  // windows: rows per 3 m floor, columns every ~2.2 m
  const floors = Math.floor((h - 1.5) / 3), cols = Math.max(1, Math.floor(w / 2.3));
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const u = (k - (cols - 1) / 2) * (w / cols);
    if (f === 0) { if (k === Math.floor(cols / 2)) add([1.5, 2.4, 0.3], [u, 0, d / 2], 0x4a3a2e); continue; }
    add([0.9, 1.5, 0.25], [u, f * 3 + 0.9, d / 2], WIN);
    if (f === 1 && rand() < 0.25) add([w * 0.6, 0.15, 0.9], [0, f * 3 + 0.75, d / 2 + 0.4], 0xf4efe4);   // balcony
  }
  if (rand() < 0.6) {                                    // Venetian funnel chimney
    const u = (rand() - 0.5) * w * 0.6, v = (rand() - 0.5) * d * 0.5;
    add([0.6, 2.2, 0.6], [u, h + 0.6, v], 0xc9a58a);
    add([1.2, 0.9, 1.2], [u, h + 2.6, v], 0xb06a50);
  }
}

// Island: stone base + algae band + row houses around the edge. Returns item list (island-local coords).
export function islandItems(rand, W, D, { houses = true, skip = null, hMin = 8, hMax = 15 } = {}) {
  const it = [];
  it.push({ s: [W, 1.8, D], p: [0, -1.2, 0], c: PAVE });
  it.push({ s: [W + 0.3, 0.45, D + 0.3], p: [0, -0.15, 0], c: ALGAE });
  if (!houses) return it;
  const dep = 8, inset = 2, top = 0.6;
  const run = (len, f) => {               // fill one edge with houses
    let u = -len / 2;
    while (u < len / 2 - 4) {
      const w = Math.min(len / 2 - u, 5.5 + rand() * 3.5); const uc = u + w / 2; u += w;
      const h = hMin + rand() * (hMax - hMin), col = WALLS[Math.floor(rand() * WALLS.length)];
      let cx, cz;
      if (f === 0) { cx = uc; cz = D / 2 - inset - dep / 2; } else if (f === 2) { cx = -uc; cz = -D / 2 + inset + dep / 2; }
      else if (f === 1) { cx = W / 2 - inset - dep / 2; cz = -uc; } else { cx = -W / 2 + inset + dep / 2; cz = uc; }
      if (skip && skip(cx, cz)) continue;
      house(it, rand, [cx, top, cz], w - 0.15, dep, h, f, col);
    }
  };
  run(W - 2 * inset, 0); run(W - 2 * inset, 2);
  run(D - 2 * inset - 2 * dep, 1); run(D - 2 * inset - 2 * dep, 3);
  // little campo tree / well in the middle
  if (rand() < 0.6) it.push({ s: [1.4, 1.0, 1.4], p: [(rand() - 0.5) * 6, top, (rand() - 0.5) * 4], c: 0xe9e3d6 });
  return it;
}

// Small arched footbridge across a canal of width `span` along local x. 3 boxes: two ramps + top.
export function bridgeItems(it, [x, z], span, alongX, c = 0xe8e2d4) {
  const L = span + 4, h = 2.4, ramp = L * 0.36, ang = Math.atan2(h - 0.6, ramp);
  const parts = [
    { s: [ramp / Math.cos(ang), 0.5, 3], o: -L / 2 + ramp / 2, y: (0.6 + h) / 2 - 0.25, r: ang },
    { s: [L - 2 * ramp + 0.4, 0.5, 3], o: 0, y: h - 0.25, r: 0 },
    { s: [ramp / Math.cos(ang), 0.5, 3], o: L / 2 - ramp / 2, y: (0.6 + h) / 2 - 0.25, r: -ang },
  ];
  for (const p of parts) {
    if (alongX) it.push({ s: p.s, p: [x + p.o, p.y, z], c, rz: p.r });
    else it.push({ s: [p.s[2], p.s[1], p.s[0]], p: [x, p.y, z + p.o], c, rx: -p.r });
    // parapets
    for (const sd of [-1.4, 1.4]) {
      if (alongX) it.push({ s: [p.s[0], 0.9, 0.2], p: [x + p.o, p.y + 0.4, z + sd], c, rz: p.r });
      else it.push({ s: [0.2, 0.9, p.s[0]], p: [x + sd, p.y + 0.4, z + p.o], c, rx: -p.r });
    }
  }
}

// Gondola (black, long, raised ends) with a standing gondolier at the stern. Faces +x.
export function gondola(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 0.6, 1.4], 0x15161a, [0, -0.1, 0]);
  const prow = kit.box(g, [2.2, 0.35, 0.8], 0x15161a, [4.6, 0.35, 0]); prow.rotation.z = 0.45;
  const stern = kit.box(g, [1.8, 0.35, 0.8], 0x15161a, [-4.6, 0.3, 0]); stern.rotation.z = -0.4;
  kit.box(g, [0.25, 0.9, 0.5], 0xd8dde2, [5.4, 0.7, 0], { metalness: 0.6, roughness: 0.3 });   // ferro
  kit.box(g, [2.2, 0.5, 1.1], 0xa8323a, [0.3, 0.45, 0]);                                        // seat
  const man = kit.person(g, [-3.6, 0.5, 0], 1.0);
  kit.box(man, [0.5, 0.35, 0.5], 0xffffff, [0, 1.62, 0]);                                       // straw hat
  kit.box(man, [0.48, 0.42, 0.48], 0xd23a3a, [0, 0.62, 0]);                                     // striped shirt
  const oar = kit.rod(g, [-3.2, 1.3, 0.3], [-4.8, -0.8, 1.2], 0.06, 0x8a6a4a);
  g.userData = { man, oar };
  return g;
}

// Work barge / vaporetto. Faces +x.
export function barge(kit, parent, rand) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 1.0, 2.8], 0x5a4632, [0, -0.4, 0]);
  for (let k = 0; k < 4; k++) kit.box(g, [1.3, 1.0, 1.1], [0xc9a16a, 0x7f9fb8, 0xd4c9a8][k % 3], [-2.5 + k * 1.5, 0.6, (rand() - 0.5) * 0.8]);
  kit.person(g, [3.2, 0.6, 0], 1);
  return g;
}
export function vaporetto(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [16, 1.4, 4.2], 0xf2f0ea, [0, -0.5, 0]);
  kit.box(g, [16.2, 0.4, 4.4], 0x2f4f6a, [0, 0.4, 0]);
  kit.box(g, [10, 2.2, 3.8], 0xeeeeea, [-1, 0.9, 0]);
  kit.box(g, [10.1, 0.9, 3.9], 0x4c6a80, [-1, 1.8, 0], { roughness: 0.3 });
  kit.box(g, [2, 2.6, 2], 0xffffff, [5, 0.9, 0]);
  return g;
}

// Rialto: stone single arch across a canal running along x; bridge axis along z. Returns {group, items}
export function rialtoItems(span) {
  const it = [], n = 14, half = span / 2 + 3, W = 22;
  const yTop = u => 2.2 + 7 * (1 - u * u), yBot = u => 0.2 + 6 * (1 - u * u);
  for (let k = 0; k < n; k++) {
    const u0 = -1 + 2 * k / n, u1 = -1 + 2 * (k + 1) / n, um = (u0 + u1) / 2;
    const z = um * half, len = (u1 - u0) * half + 0.15;
    const t0 = yTop(um), b0 = Math.min(yBot(um), t0 - 1.2), ang = Math.atan2(yTop(u1) - yTop(u0), len);
    it.push({ s: [W, t0 - b0, len / Math.cos(ang)], p: [0, b0, z], c: STONE, rx: -ang });
    // shop rows on both sides
    for (const sx of [-7.5, 7.5]) {
      if (Math.abs(um) < 0.2) continue;
      it.push({ s: [5, 3.2, len], p: [sx, t0, z], c: 0xf4efe4, rx: -ang });
      it.push({ s: [5.6, 0.5, len + 0.2], p: [sx, t0 + 3.2, z], c: ROOF, rx: -ang });
      it.push({ s: [5.1, 1.6, 0.8], p: [sx, t0 + 0.4, z], c: 0x6b5a4a, rx: -ang });
    }
    for (const sx of [-10.8, 10.8]) it.push({ s: [0.4, 1.0, len], p: [sx, t0, z], c: STONE, rx: -ang });
  }
  // central portico
  const tm = yTop(0);
  it.push({ s: [20, 6, 5], p: [0, tm, 0], c: 0xf6f2e8 });
  it.push({ s: [6, 4.2, 5.2], p: [0, tm, 0], c: 0x7b6a58 });
  it.push({ s: [21, 0.8, 6], p: [0, tm + 6, 0], c: STONE });
  for (const sd of [-1, 1]) it.push({ s: [11.5, 0.6, 6.2], p: [sd * 5, tm + 6.6, 0], c: ROOF, rz: -sd * 0.42 });
  // abutments
  for (const sd of [-1, 1]) it.push({ s: [W + 4, 2.5, 5], p: [0, -1.2, sd * (half + 1)], c: STONE });
  return it;
}

// Salute-style domed landmark (no religious symbols): octagonal base, drum, big dome, lantern, small rear dome.
export function saluteItems() {
  const it = [], W = 0xf1ede4, Sh = 0xd9d3c6;
  const oct = (r, h) => new THREE.CylinderGeometry(r, r, h, 8);
  it.push({ geo: oct(15, 16), p: [0, 0.6 + 8, 0], c: W, ry: Math.PI / 8 });
  it.push({ geo: oct(15.6, 1.2), p: [0, 16.6, 0], c: Sh, ry: Math.PI / 8 });
  it.push({ geo: oct(11.5, 7), p: [0, 17.2 + 3.5, 0], c: W, ry: Math.PI / 8 });
  const dome = new THREE.SphereGeometry(11.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 1.15, 1);
  it.push({ geo: dome, p: [0, 24.2, 0], c: 0xe6e2da });
  it.push({ geo: new THREE.CylinderGeometry(2.4, 2.6, 4, 8), p: [0, 24.2 + 13.2 + 2, 0], c: W });
  it.push({ geo: new THREE.SphereGeometry(2.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), p: [0, 41.2, 0], c: 0xe6e2da });
  it.push({ geo: new THREE.SphereGeometry(0.6, 8, 6), p: [0, 44.2, 0], c: 0xd8c38a });
  // scroll buttresses around the drum
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; it.push({ s: [2, 5, 2.6], p: [Math.sin(a) * 12.5, 16.8, Math.cos(a) * 12.5], c: Sh, ry: a }); }
  // pediment front (towards -z) and steps
  it.push({ s: [10, 13, 2], p: [0, 0.6, -15], c: W });
  it.push({ s: [11, 0.8, 2.4], p: [0, 13.6, -15], c: Sh });
  for (let k = 0; k < 4; k++) it.push({ s: [18 - k * 2, 0.4, 2], p: [0, 0.2 + k * 0.4, -21 + k * 1.6], c: 0xe9e3d6 });
  // small rear dome
  it.push({ geo: oct(6, 12), p: [14, 6.6, 8], c: W, ry: Math.PI / 8 });
  const d2 = new THREE.SphereGeometry(5.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  it.push({ geo: d2, p: [14, 12.6, 8], c: 0xe6e2da });
  return it;
}

// reed cluster as one merged mesh
export function reedItems(rand, n = 14, h = 2.4) {
  const it = [];
  for (let k = 0; k < n; k++) {
    const hh = h * (0.6 + rand() * 0.6);
    it.push({ s: [0.12, hh, 0.12], p: [(rand() - 0.5) * 2.2, 0, (rand() - 0.5) * 2.2], c: rand() < 0.5 ? 0x8fa858 : 0xb3b46a, rx: (rand() - 0.5) * 0.3, rz: (rand() - 0.5) * 0.3 });
    if (rand() < 0.4) it.push({ s: [0.22, 0.6, 0.22], p: [(rand() - 0.5) * 2, hh, (rand() - 0.5) * 2], c: 0x7a5a3a });
  }
  return it;
}
