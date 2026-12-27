// Kuwait Towers helpers: follow-camera shots, instanced palms, the towers, enamel-disc skins, small props.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
// (copied from morpheus-hotel/lib.js)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// instanced palms [x, z, h, rot]  (copied from bahrain-world-trade-center/lib.js)
export function palms(parent, kit, list) {
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const leafGeo = new THREE.BoxGeometry(4.2, 0.14, 1.1); leafGeo.translate(2.1, 0, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, kit.mat(0x9a7b58), list.length);
  const leaves = new THREE.InstancedMesh(leafGeo, kit.mat(0x5f9e47), list.length * 7);
  const o = new THREE.Object3D(), m = new THREE.Matrix4(), r = new THREE.Matrix4();
  list.forEach(([x, z, h, rot], i) => {
    o.position.set(x, 0, z); o.rotation.set(0, 0, 0); o.scale.set(1, h, 1); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    for (let j = 0; j < 7; j++) {
      m.makeTranslation(x, h, z); r.makeRotationY(rot + j / 7 * Math.PI * 2); m.multiply(r); r.makeRotationZ(-0.35 - (j % 2) * 0.25); m.multiply(r);
      leaves.setMatrixAt(i * 7 + j, m);
    }
  });
  for (const q of [trunks, leaves]) { q.castShadow = true; q.receiveShadow = true; parent.add(q); }
  return { trunks, leaves };
}

// tapered needle, base at y=0 (grow with scale.y)
export function needle(parent, kit, h, rBot, rTop, color, opts = {}) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, 20); geo.translate(0, h / 2, 0);
  const m = new THREE.Mesh(geo, opts.material || kit.mat(color, opts)); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}

// Lindström's "mushroom" water tower (~h tall). Group origin at ground.
export function mushroom(parent, kit, h = 40) {
  const g = new THREE.Group();
  needle(g, kit, h - 8, 2.4, 2.0, 0xf1ede4);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(11, 2.2, 8, 24), kit.mat(0xf4f1ea)); cap.position.y = h - 8 + 4; cap.castShadow = true; g.add(cap);
  for (const [y, r] of [[h - 5.2, 7.6], [h - 2.2, 10.2]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.15, r - 0.3, 0.9, 24), kit.mat(0x3f7fc0)); b.position.y = y; g.add(b); }
  const sp = new THREE.Mesh(new THREE.ConeGeometry(1.2, 9, 12), kit.mat(0xe9e5dc)); sp.position.y = h + 4.5; g.add(sp);
  parent.add(g); return g;
}

// Enamel discs on a sphere: golden-angle (Fibonacci) points -> visible spirals. Returns InstancedMesh; reveal with .count.
// skip(yLocal) -> true to leave a band free (windows)
export function discSkin(parent, R, n, shades, skip = () => false, rad = null) {
  const pts = [], ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * ga;
    const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (skip(p.y * R)) continue;
    pts.push({ p, i });
  }
  const sp = Math.sqrt(4 * Math.PI * R * R / n), dr = rad ?? sp * 0.46;
  const geo = new THREE.CylinderGeometry(dr, dr, 0.18, 10);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.25 }), pts.length);
  const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  pts.forEach(({ p, i }, k) => {
    o.position.copy(p).multiplyScalar(R + 0.06); o.quaternion.setFromUnitVectors(up, p); o.scale.set(1, 1, 1); o.updateMatrix();
    m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.set(shades[i % shades.length]));
  });
  m.count = 0; m.userData.total = pts.length; m.castShadow = false; m.receiveShadow = true; parent.add(m); return m;
}

// tanker truck (~10 m along x)
export function tanker(parent, kit, color = 0xf4f1ea) {
  const g = new THREE.Group();
  kit.box(g, [2.6, 2.6, 2.4], 0xe86a5c, [3.8, 0.5, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [5.12, 1.9, 0]);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 7, 14), kit.mat(color)); tank.rotation.z = Math.PI / 2; tank.position.set(-1.2, 2.0, 0); tank.castShadow = true; g.add(tank);
  kit.box(g, [7.4, 0.25, 2.2], 0x3a3f47, [-1.2, 0.6, 0]);
  for (const x of [4, 0.5, -3.5]) for (const z of [1.1, -1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w); }
  parent.add(g); return g;
}

// dhow: hull + lateen sail (~14 m)
export function dhow(parent, kit) {
  const g = new THREE.Group();
  kit.box(g, [13, 1.8, 3.6], 0x9a6b42, [0, -0.8, 0]);
  kit.box(g, [4, 0.4, 3.0], 0x7d5534, [-5, 1.0, 0]);
  kit.box(g, [0.3, 10, 0.3], 0x6b4a2e, [1, 1, 0]);
  const s = new THREE.Shape(); s.moveTo(-6, 2.5); s.lineTo(6, 11.5); s.lineTo(2.5, 2.5); s.lineTo(-6, 2.5);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: 0xf6efe0, side: THREE.DoubleSide, roughness: 0.9 }));
  sail.castShadow = true; g.add(sail);
  parent.add(g); return g;
}

// a blue tiled-dome texture (mosque)
export function tileTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#1f6fa8'; g.fillRect(0, 0, 256, 128);
  const cols = ['#2fa3c9', '#e9e4d6', '#155a8a', '#3cc0b5'];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { g.fillStyle = cols[(x + y * 3) % 4]; g.beginPath(); g.arc(x * 16 + 8 + (y % 2) * 8, y * 16 + 8, 5.5, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// night sky gradient
export function nightTex() {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#0d1838'); gr.addColorStop(0.6, '#2a4274'); gr.addColorStop(1, '#46598a'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// a light beam cone from a (apex) to b, radius rb at b
export function beam(parent, a, b, rb, color = 0xfff1b8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const geo = new THREE.CylinderGeometry(0.4, rb, 1, 20, 1, true); geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.userData.len = len; m.scale.y = len; parent.add(m); return m;
}
