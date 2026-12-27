// Mapungubwe helpers. withFollow / screenPlace / toScreen / flow / skyTex / truck copied from eastgate-centre/lib.js.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y, v.z]; }

// Particle streams along polylines (instanced spheres). paths: array of Vector3 arrays.
export function flow(parent, paths, { per = 6, r = 0.3, color = 0x66b8ff, speed = 0.4 } = {}) {
  const lens = paths.map(p => { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + p[i].distanceTo(p[i - 1])); return c; });
  const n = paths.length * per;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false });
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), mat, n);
  m.frustumCulled = false; parent.add(m);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const at = (pi, d) => { const p = paths[pi], c = lens[pi]; let i = 1; while (i < c.length - 1 && c[i] < d) i++; const k = (d - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]); return P.copy(p[i - 1]).lerp(p[i], Math.min(1, Math.max(0, k))); };
  m.userData.set = (t, k = 1, stretch = 1) => {
    m.visible = k > 0.01;
    if (!m.visible) return;
    let j = 0;
    paths.forEach((p, pi) => {
      const L = lens[pi][lens[pi].length - 1];
      for (let q = 0; q < per; q++, j++) {
        const u = ((t * speed + q / per + pi * 0.137) % 1 + 1) % 1;
        if (u > k * stretch) { M.makeScale(1e-4, 1e-4, 1e-4); m.setMatrixAt(j, M); continue; }
        at(pi, u * L);
        const s = Math.sin(Math.min(1, u * 8) * Math.PI / 2) * (u > 0.9 ? (1 - u) * 10 : 1);
        S.setScalar(Math.max(1e-3, s)); M.compose(P, Q, S); m.setMatrixAt(j, M);
      }
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

export function skyTex(top, hor) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Delivery truck facing local +x.
export function truck(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 2.6, 2.4], color, [3.4, 0.6, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [4.72, 1.9, 0]);
  kit.box(g, [6.4, 0.5, 2.5], 0x555b61, [-1.2, 0.6, 0]);
  const wheels = [];
  for (const [dx, dz] of [[3.4, 1.15], [3.4, -1.15], [-2.6, 1.15], [-2.6, -1.15], [-0.6, 1.15], [-0.6, -1.15]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); w.castShadow = true; g.add(w); wheels.push(w);
  }
  return { g, wheels };
}

// Baobab: fat tapered trunk with stubby branches and small leaf clumps.
export function baobab(kit, parent, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const bark = kit.mat(0x9c8670), leaf = kit.mat(0x7f9a4a);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 6, 9), bark); tr.position.y = 3; tr.castShadow = tr.receiveShadow = true; g.add(tr);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05, tip = [Math.cos(a) * 2.4, 8 + (k % 2) * 0.8, Math.sin(a) * 2.4];
    kit.rod(g, [Math.cos(a) * 0.4, 5.6, Math.sin(a) * 0.4], tip, 0.28, 0, { material: bark, shadow: true });
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), leaf); c.position.set(...tip); c.castShadow = true; g.add(c);
  }
  return g;
}

// Low-poly elephant facing local +x. Returns {g, legs, trunk}
export function elephant(kit, parent, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s); parent.add(g);
  const m = kit.mat(0x8a8580);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), m); body.scale.set(1.9, 1.3, 1.2); body.position.y = 2.6; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), m); head.position.set(1.9, 3.0, 0); head.castShadow = true; g.add(head);
  for (const sd of [1, -1]) { const e = kit.box(g, [0.15, 1.4, 1.2], 0x7d7873, [1.6, 2.5, 0.85 * sd]); e.rotation.y = 0.3 * sd; }
  const trunk = new THREE.Group(); trunk.position.set(2.6, 2.8, 0); g.add(trunk);
  kit.rod(trunk, [0, 0, 0], [0.4, -2.2, 0], 0.22, 0, { material: m, shadow: true });
  const legs = [];
  for (const [dx, dz] of [[1.1, 0.6], [1.1, -0.6], [-1.1, 0.6], [-1.1, -0.6]]) {
    const p = new THREE.Group(); p.position.set(dx, 2.0, dz); g.add(p);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.3, 2.0, 8), m); l.position.y = -1.0; l.castShadow = true; p.add(l);
    legs.push(p);
  }
  for (const sd of [1, -1]) kit.rod(g, [2.4, 2.6, 0.4 * sd], [3.1, 2.3, 0.6 * sd], 0.07, 0xf3ecd8);
  return { g, legs, trunk };
}

// A tile-vaulted shell: half-ellipsoid (semi-axes a along x, h up, b along z) at (cx, cz).
// Three tile layers (InstancedMesh, built base-up via .count) plus stone cladding.
export function vault(kit, parent, { cx = 0, cz = 0, a = 9, b = 7, h = 5.5, door = 0, seed = 1, rotY = 0 }) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY; parent.add(g);
  const pts = [];
  const avg = (a + b) / 2, tw = 0.62, th = 0.34;
  let phi = 0.02;
  while (phi < 1.5) {
    const ringR = Math.cos(phi) * avg, n = Math.max(6, Math.floor(2 * Math.PI * ringR / (tw + 0.04)));
    for (let k = 0; k < n; k++) {
      const th0 = (k + (pts.length % 2) * 0.5) / n * Math.PI * 2;
      const x = a * Math.cos(phi) * Math.cos(th0), z = b * Math.cos(phi) * Math.sin(th0), y = h * Math.sin(phi);
      if (door && z > 0 && Math.abs(x) < door && y < door * 1.45) continue;
      pts.push({ p: new THREE.Vector3(x, y, z), n: new THREE.Vector3(x / (a * a), y / (h * h), z / (b * b)).normalize(), t: new THREE.Vector3(-Math.sin(th0) * a, 0, Math.cos(th0) * b).normalize(), phi, th0 });
    }
    const dl = Math.hypot(a * Math.sin(phi) * 0.5 + b * Math.sin(phi) * 0.5, h * Math.cos(phi));
    phi += (th + 0.03) / Math.max(dl, 0.5);
  }
  const N = pts.length;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sx = new THREE.Vector3(), basis = new THREE.Matrix4(), P = new THREE.Vector3();
  const r = (s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(seed * 7919 + 13);
  const tileGeo = new THREE.BoxGeometry(tw, 0.07, th);
  const layers = [];
  const tones = [[0xb9784c, 0xc48a5c, 0xa86b44], [0xc08458, 0xb07048, 0xcc9466], [0xc99a6c, 0xb98454, 0xd4a678]];
  for (let L = 0; L < 3; L++) {
    const mat = kit.mat(0xffffff, { unique: true });
    const m = new THREE.InstancedMesh(tileGeo, mat, N); m.castShadow = true; m.receiveShadow = true;
    const C = new THREE.Color();
    pts.forEach((q, i) => {
      const bt = new THREE.Vector3().crossVectors(q.t, q.n).normalize();
      basis.makeBasis(q.t, q.n, bt); Q.setFromRotationMatrix(basis);
      Q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), L === 1 ? Math.PI / 4 : 0));
      P.copy(q.p).addScaledVector(q.n, 0.08 * L);
      M.compose(P, Q, Sx.set(1, 1, 1)); m.setMatrixAt(i, M);
      m.setColorAt(i, C.set(tones[L][(r() * 3) | 0]));
    });
    m.count = 0; g.add(m); layers.push(m);
  }
  // stone cladding
  const stoneGeo = new THREE.DodecahedronGeometry(0.62, 0);
  const sMat = kit.mat(0xffffff, { unique: true }); sMat.flatShading = true;
  const sp = pts.filter((q, i) => i % 3 === 0);
  const order = sp.map((q, i) => ({ i, k: q.phi + r() * 0.25 })).sort((x, y) => x.k - y.k).map(o => sp[o.i]);
  const stones = new THREE.InstancedMesh(stoneGeo, sMat, order.length); stones.castShadow = true; stones.receiveShadow = true;
  const SC = [0x9b6a4a, 0xa87a55, 0x8a5c40, 0xb48a64, 0x7f5a43, 0xa06a48];
  const C2 = new THREE.Color();
  order.forEach((q, i) => {
    const bt = new THREE.Vector3().crossVectors(q.t, q.n).normalize();
    basis.makeBasis(q.t, q.n, bt); Q.setFromRotationMatrix(basis).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0)));
    P.copy(q.p).addScaledVector(q.n, 0.3);
    M.compose(P, Q, Sx.set(0.95 + r() * 0.5, 0.45, 0.95 + r() * 0.5)); stones.setMatrixAt(i, M);
    stones.setColorAt(i, C2.set(SC[(r() * SC.length) | 0]));
  });
  stones.count = 0; g.add(stones);
  const mats = [...layers.map(l => l.material), sMat];
  return {
    g, pts, N, layers, stones, mats,
    build(k, L = 0) { layers[L].count = Math.round(Math.min(1, Math.max(0, k)) * N); layers[L].visible = layers[L].count > 0; },
    clad(k) { stones.count = Math.round(Math.min(1, Math.max(0, k)) * order.length); stones.visible = stones.count > 0; },
    surf(phi, th0, off = 0) { const p = new THREE.Vector3(a * Math.cos(phi) * Math.cos(th0), h * Math.sin(phi), b * Math.cos(phi) * Math.sin(th0)); const n = new THREE.Vector3(p.x / (a * a), p.y / (h * h), p.z / (b * b)).normalize(); return p.addScaledVector(n, off).applyMatrix4(g.matrixWorld); },
  };
}

// Big thermometer prop: returns {g, setLevel(k 0..1)}
export function thermometer(kit, parent, x, z, H = 9) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.box(g, [1.8, 0.4, 1.8], 0x5a6068, [0, 0, 0]);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, H, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1 }));
  glass.position.y = 1.6 + H / 2; g.add(glass);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 12), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 })); bulb.position.y = 1.4; g.add(bulb);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1, 12), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 })); col.geometry.translate(0, 0.5, 0); col.position.y = 1.6; g.add(col);
  for (let k = 1; k < 9; k++) kit.box(g, [0.5, 0.08, 0.1], 0x222222, [0.62, 1.6 + k * H / 9, 0]);
  return { g, setLevel(k) { col.scale.y = Math.max(0.01, k * H * 0.97); } };
}
