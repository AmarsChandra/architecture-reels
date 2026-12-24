// Lotte World Tower helpers: tower profile + morphing skin, instancing, follow shots, live labels,
// a jet, a mixer truck, lathe props and a hanok palace hall.
import * as THREE from 'three';

// ---------- dimensions (1 unit ≈ 2 m vertically for the tower, ~1 m for street props) ----------
export const TB = 250;                 // top of floor 123 (roof of the body)
export const TL = 282;                 // top of the lantern (555 m)
export const FL = TB / 123;            // one floor
export const W0 = 18;                  // half width at the base (≈ 72 m square)
export const WT = 9.2;                 // half width at the roof
export const fy = f => f * FL;         // floor number -> y

// final half-width and superellipse exponent along the height (u = y / TB)
export function wFinal(u) {
  u = Math.min(1, Math.max(0, u));
  if (u < 0.28) return W0;
  const k = (u - 0.28) / 0.72;
  return W0 - (W0 - WT) * Math.pow(k, 1.45);
}
export const nFinal = u => 4.2 - 1.7 * Math.min(1, Math.max(0, u));
const NBOX = 16;
// point on the skin at angle a (radians), height y, morph f (0 = box to TL, 1 = tapered tower to TB)
export function skinXZ(a, y, f, out = 0) {
  const w = (1 - f) * W0 + f * wFinal(y / TB) + out, n = (1 - f) * NBOX + f * nFinal(y / TB);
  const c = Math.cos(a), s = Math.sin(a);
  return [w * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), w * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)];
}

// facade texture: pale ceramic-tinted glass with floor spandrels and mullions
export function glassTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 64, 64); gr.addColorStop(0, '#d5e4ec'); gr.addColorStop(1, '#a9c3d3');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#eef2f2'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 3);
  g.fillStyle = '#8aa3b3'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 2, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// morphing skin: returns mesh with userData.set(f)
export function towerSkin(material, NY = 70, NA = 96) {
  const nv = (NY + 1) * (NA + 1) + 1;
  const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
  for (let r = 0; r < NY; r++) for (let c = 0; c < NA; c++) {
    const a = r * (NA + 1) + c, b = a + NA + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const top = nv - 1, r0 = NY * (NA + 1);
  for (let c = 0; c < NA; c++) idx.push(r0 + c, top, r0 + c + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = true; mesh.receiveShadow = true;
  let last = -1;
  mesh.userData.set = f => {
    if (Math.abs(f - last) < 1e-4) return; last = f;
    const H = (1 - f) * TL + f * TB;
    for (let r = 0; r <= NY; r++) {
      const y = H * r / NY;
      for (let c = 0; c <= NA; c++) {
        const a = -Math.PI + 2 * Math.PI * c / NA, [x, z] = skinXZ(a, y, f), i = r * (NA + 1) + c;
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        uv[i * 2] = c / NA * 24; uv[i * 2 + 1] = y / (FL * 4);
      }
    }
    pos[top * 3] = 0; pos[top * 3 + 1] = H; pos[top * 3 + 2] = 0; uv[top * 2] = 0; uv[top * 2 + 1] = 0;
    geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
    geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  };
  mesh.userData.set(0);
  return mesh;
}

// closed plan shape of the final tower at height y (for slabs), inset by d
export function planShape(y, d = 0, n = 96) {
  const sh = new THREE.Shape();
  for (let j = 0; j <= n; j++) { const [x, z] = skinXZ(-Math.PI + 2 * Math.PI * j / n, y, 1, -d); j ? sh.lineTo(x, -z) : sh.moveTo(x, -z); }
  return sh;
}

// band shell (program colour) of the final tower between y0 and y1, pushed out by `out`
export function bandShell(material, y0, y1, out = 0.35, NA = 96, NY = 8) {
  const pos = [], idx = [];
  for (let r = 0; r <= NY; r++) {
    const y = y0 + (y1 - y0) * r / NY;
    for (let c = 0; c <= NA; c++) { const [x, z] = skinXZ(-Math.PI + 2 * Math.PI * c / NA, y, 1, out); pos.push(x, y, z); }
  }
  for (let r = 0; r < NY; r++) for (let c = 0; c < NA; c++) { const a = r * (NA + 1) + c, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

// glowing seam on the -z face: a ribbon from the ground to the roof (use setDrawRange to grow it)
export function seamRibbon(material, half = 0.9, NY = 80) {
  const pos = [];
  const P = (y, da) => { const [x, z] = skinXZ(-Math.PI / 2 + da, y, 1, 0.25); return [x, y, z]; };
  const dA = y => half / wFinal(y / TB);
  for (let r = 0; r < NY; r++) {
    const ya = TB * r / NY, yb = TB * (r + 1) / NY;
    const a0 = P(ya, -dA(ya)), a1 = P(ya, dA(ya)), b0 = P(yb, -dA(yb)), b1 = P(yb, dA(yb));
    pos.push(...a0, ...a1, ...b0, ...b0, ...a1, ...b1);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material); m.userData.count = NY * 6; return m;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}  (copied from louvre-pyramid/lib.js)
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// follow shots: fn(t,u) -> {pos, look}  (copied from louvre-pyramid/lib.js)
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

// text sprite whose text can change (counters)  (copied from louvre-pyramid/lib.js)
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// low-poly fighter/transport jet, nose along local -z, ~length 16
export function jet(kit, parent, color = 0x9aa3ab) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 14, 10), m); body.rotation.x = Math.PI / 2; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.5, 10), m); nose.rotation.x = -Math.PI / 2; nose.position.z = -8.7; g.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(14, 0.25, 4), m); wing.position.set(0, -0.2, 0.5); wing.castShadow = true; g.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.2, 2), m); tail.position.set(0, 0.2, 6.2); g.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.2, 2.4), m); fin.position.set(0, 1.8, 6.1); g.add(fin);
  const cock = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), kit.mat(0x2d3a46, { roughness: 0.2 })); cock.scale.set(1, 0.8, 2.2); cock.position.set(0, 0.8, -4.5); g.add(cock);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3, 8), kit.mat(0xffa040, { emissive: 0xff7a20, emissiveIntensity: 1.2 })); flame.rotation.x = -Math.PI / 2; flame.position.z = 8.6; g.add(flame);
  g.userData.flame = flame;
  return g;
}

// concrete mixer truck, long axis along local x; returns group with userData.drum
export function mixer(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7.6, 0.8, 2.4], 0x3a3f47, [0, 0.5, 0]);
  kit.box(g, [2.2, 2.2, 2.4], color, [3.0, 1.0, 0]);
  kit.box(g, [0.1, 0.9, 2.0], 0x2d3a46, [4.12, 2.0, 0]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 4.2, 10), kit.mat(0xe9e5dc)); drum.rotation.z = Math.PI / 2 - 0.18; drum.position.set(-1.0, 2.5, 0); drum.castShadow = true; g.add(drum);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.14, 6, 14), kit.mat(color)); stripe.rotation.y = Math.PI / 2; drum.add(stripe); stripe.rotation.set(Math.PI / 2, 0, 0);
  for (const [dx, dz] of [[2.6, 1.15], [-2.4, 1.15], [2.6, -1.15], [-2.4, -1.15], [-1.0, 1.15], [-1.0, -1.15]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w);
  }
  g.userData.drum = drum;
  return g;
}

// lathe prop from [[r, y], ...]
export function lathe(material, pts, seg = 24) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), material);
  m.castShadow = true; return m;
}

// hanok palace hall (Gyeongbokgung-style) on a stone platform, centred at x,z, ~scale s
export function palace(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  kit.box(g, [70, 4, 40], 0xd9d2c3, [0, 0, 0]);
  kit.box(g, [56, 12, 26], 0xe9e2d4, [0, 4, 0]);
  for (let i = -3; i <= 3; i++) for (const zz of [-13.5, 13.5]) kit.box(g, [1.6, 12, 1.6], 0xb03a2e, [i * 8, 4, zz]);
  const roofGeo = new THREE.BoxGeometry(1, 1, 1); roofGeo.translate(0, 0.5, 0);
  const p = roofGeo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setX(i, p.getX(i) * 0.7); p.setZ(i, p.getZ(i) * 0.12); }
  roofGeo.computeVertexNormals();
  const roof = new THREE.Mesh(roofGeo, kit.mat(0x4a5560)); roof.scale.set(72, 12, 40); roof.position.y = 16; roof.castShadow = true; g.add(roof);
  const roof2 = new THREE.Mesh(roofGeo, kit.mat(0x4a5560)); roof2.scale.set(56, 8, 26); roof2.position.y = 30; g.add(roof2);
  kit.box(g, [48, 3, 22], 0xe9e2d4, [0, 27, 0]);
  return g;
}
