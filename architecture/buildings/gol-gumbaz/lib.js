// Gol Gumbaz helpers: dimensions, instanced boxes, arch / pendentive / tower geometry, Bijapur filler, rickshaws, counters.
import * as THREE from 'three';

// ---------- dimensions (metres). Hall centre at the origin, walls face +-x / +-z.
export const HI = 20.5;           // half of the interior square (about 41 m across)
export const HO = 23.5;           // half of the outer cube (walls about 3 m thick)
export const CH = 34;             // top of the cube = top of the pendentive platform = gallery floor = dome springing
export const SY = 17;             // springing line of the eight intersecting arches
export const RI = 18.5;           // dome inner radius
export const RO = 22;             // dome outer radius (about 44 m across)
export const RH = 15.2;           // platform opening (gallery inner edge)
export const TR = 4.6;            // corner tower radius
export const TS = 6.2;            // tower storey height
export const PL = 2.4;            // plinth height the whole monument stands on

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Semicircular arch ring in the XY plane, centred in depth (z from -depth/2 to depth/2). Springing at y=0.
export function archRingGeo(r0, r1, depth, seg = 20) {
  const s = new THREE.Shape();
  s.moveTo(r1, 0); s.absarc(0, 0, r1, 0, Math.PI, false); s.lineTo(-r0, 0); s.absarc(0, 0, r0, Math.PI, 0, true); s.lineTo(r1, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -depth / 2); return g;
}

// Square slab of half size `half` with a round hole of radius `r`, `h` thick, from y=0 up (plan view shape).
export function squareRingGeo(half, r, h, seg = 64) {
  const s = new THREE.Shape();
  s.moveTo(-half, -half); s.lineTo(half, -half); s.lineTo(half, half); s.lineTo(-half, half); s.lineTo(-half, -half);
  const hole = new THREE.Path(); hole.absarc(0, 0, r, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg });
  g.rotateX(-Math.PI / 2); return g;           // shape y -> world -z, extrusion -> world +y
}

// Flat corner patch between the circle of radius r and the square corner (sx, sz) of half size `half`
export function cornerGapGeo(sx, sz, half, r, n = 14) {
  const pos = [];
  // fan from the corner over the quarter arc
  const C = [sx * half, 0, sz * half];
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI / 2, a1 = ((k + 1) / n) * Math.PI / 2;
    const p0 = [sx * r * Math.cos(a0), 0, sz * r * Math.sin(a0)], p1 = [sx * r * Math.cos(a1), 0, sz * r * Math.sin(a1)];
    pos.push(...C, ...p0, ...p1);
  }
  // two edge strips from the arc ends to the wall midpoints are part of the square too
  pos.push(...C, sx * half, 0, 0, sx * r, 0, 0);
  pos.push(...C, 0, 0, sz * r, 0, 0, sz * half);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

// Hemispherical shell half (front: z>0 or back), outer radius ro, inner ri. Base at y=0.
export function domeShell(parent, ro, ri, matOut, matIn, matCut) {
  const g = new THREE.Group(); parent.add(g);
  const o = new THREE.Mesh(new THREE.SphereGeometry(ro, 56, 18, 0, Math.PI * 2, 0, Math.PI / 2), matOut); o.castShadow = o.receiveShadow = true; g.add(o);
  const i = new THREE.Mesh(new THREE.SphereGeometry(ri, 56, 18, 0, Math.PI * 2, 0, Math.PI / 2), matIn); i.receiveShadow = true; g.add(i);
  const base = new THREE.Mesh(new THREE.RingGeometry(ri, ro, 56), matCut); base.rotation.x = -Math.PI / 2; base.position.y = 0.02; g.add(base);
  return g;
}

// Octagonal corner tower of n storeys, origin at its base. Returns {g, storeys[], cap}
export function tower(parent, kit, mat, matBand, matCap, n = 7) {
  const g = new THREE.Group(); parent.add(g);
  const storeys = [];
  for (let k = 0; k < n; k++) {
    const s = new THREE.Group(); s.position.y = k * TS; g.add(s);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, TS - 0.6, 8), mat); body.position.y = (TS - 0.6) / 2; body.castShadow = body.receiveShadow = true; s.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.5, TR + 0.5, 0.6, 8), matBand); band.position.y = TS - 0.3; band.castShadow = true; s.add(band);
    // arched openings on each face (dark insets)
    for (let f = 0; f < 8; f++) {
      const a = (f + 0.5) * Math.PI / 4, rr = TR * Math.cos(Math.PI / 8) + 0.05;
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.2), kit.mat(0x4a4038)); w.position.set(rr * Math.sin(a), TS * 0.45, rr * Math.cos(a)); w.rotation.y = a; s.add(w);
    }
    storeys.push(s);
  }
  const cap = new THREE.Group(); cap.position.y = n * TS; g.add(cap);
  const dm = new THREE.Mesh(new THREE.SphereGeometry(TR * 0.85, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), matCap); dm.castShadow = true; cap.add(dm);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(TR * 0.95, TR * 0.95, 1.2, 8), matBand); ring.position.y = 0.3; cap.add(ring);
  const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.2, 6), kit.mat(0xc9a64a)); fin.position.y = TR * 0.85 + 1; cap.add(fin);
  return { g, storeys, cap };
}

// Bijapur filler: low flat-roofed houses in whitewash / ochre / sandstone with parapets and window bands
export function cityBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 16, seed = 1, skip = () => false, minH = 4, maxH = 13 }) {
  const r = rng(seed), A = [], Pp = [], Wn = [], Tk = [];
  const cols = [0xf3ede0, 0xe7c896, 0xdcae82, 0xf6f2e8, 0xc9d8c0, 0xe9b8a0, 0xd8cfc0, 0xb8d0e0];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.93) continue;
    const w = cell * (0.66 + r() * 0.22), d = cell * (0.66 + r() * 0.22), h = minH + r() * (maxH - minH);
    A.push({ p: [cx, h / 2, cz], s: [w, h, d], c: cols[Math.floor(r() * cols.length)] });
    Pp.push({ p: [cx, h + 0.4, cz], s: [w + 0.3, 0.8, d + 0.3] });
    for (let y = 1.8; y < h - 1; y += 3) {
      Wn.push({ p: [cx, y, cz], s: [w + 0.14, 1.1, d * 0.6] });
      Wn.push({ p: [cx, y, cz], s: [w * 0.6, 1.1, d + 0.14] });
    }
    if (r() < 0.35) Tk.push({ p: [cx + (r() - 0.5) * w * 0.4, h + 1.2, cz + (r() - 0.5) * d * 0.4], s: [1.6, 1.6, 1.6], c: [0x2b2b2b, 0x3f6fb0, 0xe8e2d0][Math.floor(r() * 3)] }); // water tanks
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xffffff, { unique: true }), A);
  instBoxes(g, kit.mat(0xe9e2d4, { unique: true }), Pp);
  instBoxes(g, kit.mat(0x4f5d6b, { unique: true }), Wn, false);
  instBoxes(g, kit.mat(0xffffff, { unique: true }), Tk);
  return g;
}

// auto-rickshaw (faces +x)
export function rickshaw(parent, kit, body = 0xf2c14e) {
  const g = new THREE.Group();
  kit.box(g, [2.6, 0.9, 1.4], body, [0, 0.35, 0]);
  kit.box(g, [2.4, 0.15, 1.45], 0x2f5d3a, [-0.1, 1.9, 0]);
  kit.box(g, [0.12, 0.8, 1.3], 0x2d3a46, [0.9, 1.15, 0]);
  for (const [x, z] of [[-0.9, 0.62], [-0.9, -0.62], [1.05, 0]]) kit.box(g, [0.12, 0.7, 0.12], 0x2f5d3a, [x, 1.2, z]);
  for (const [x, z] of [[-0.8, 0.72], [-0.8, -0.72], [1.1, 0]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); g.add(w);
  }
  kit.person(g, [0.4, 0.2, 0], 0.8);
  parent.add(g); return g;
}
// city bus (faces +x)
export function bus(parent, kit, color = 0xe86a5c) {
  const g = new THREE.Group();
  kit.box(g, [10, 2.6, 2.5], color, [0, 0.5, 0]);
  kit.box(g, [10.05, 0.9, 2.55], 0x2d3a46, [0, 1.8, 0]);
  kit.box(g, [10.1, 0.3, 2.6], 0xf6f2e8, [0, 3.0, 0]);
  for (const x of [-3.2, 3.2]) for (const z of [-1.2, 1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w);
  }
  parent.add(g); return g;
}

// thin "sound ripple" arc on the gallery: torus segment around the y axis
export function arcGeo(r, tube, len, seg = 20) { return new THREE.TorusGeometry(r, tube, 6, seg, len); }

// ---------- canvas textures (detail = motion): stone courses, coffered dome, floor tiles ----------
function canvasTex(draw, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// ashlar courses: rows of blocks with dark joints and light/dark blocks
export function blockTex(seed = 1, rows = 8, cols = 4) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex((g, w, h) => {
    g.fillStyle = '#4a4036'; g.fillRect(0, 0, w, h);
    const bh = h / rows;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * 0.5, bw = w / cols;
      for (let x = -1; x <= cols; x++) {
        const v = 175 + Math.floor(r() * 80);
        g.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
        g.fillRect((x + off) * bw + 3, y * bh + 3, bw - 6, bh - 6);
      }
    }
  });
}
// coffered dome interior: ribs + rings
export function cofferTex() {
  return canvasTex((g, w, h) => {
    g.fillStyle = '#efe6d4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8a7558'; g.fillRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#c9b48f'; g.fillRect(56, 56, w - 112, h - 112);
    g.fillStyle = '#5f4e3a'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 10, h);
  });
}
// floor tiles: two-tone diagonal checker with a border line
export function tileTex() {
  return canvasTex((g, w, h) => {
    g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9c8466'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2);
    g.strokeStyle = '#5f4e3a'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  });
}
// subtle exterior dome ribs
export function ribTex() {
  return canvasTex((g, w, h) => {
    g.fillStyle = '#f2eee6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, 10, h); g.fillRect(0, 0, w, 6);
  });
}
