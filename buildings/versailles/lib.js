// Versailles helpers: instancing, palace facade, fountains (jets + spray), figures, waterwheels, follow shots, live labels.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- palace (garden front faces +z) ----------
// blocks: {x0,x1,z0,z1,h}
export function buildPalace(parent, kit, blocks) {
  const L = { body: [], rust: [], win: [], frame: [], arch: [], corn: [], bal: [], urn: [], roof: [], pil: [] };
  for (const b of blocks) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, H = b.h;
    L.body.push({ p: [cx, H / 2, cz], s: [w, H, d] });
    L.rust.push({ p: [cx, 3.6, cz], s: [w + 0.4, 7.2, d + 0.4] });
    L.corn.push({ p: [cx, 7.4, cz], s: [w + 0.8, 0.5, d + 0.8] });
    L.corn.push({ p: [cx, H - 4.6, cz], s: [w + 1.0, 0.7, d + 1.0] });
    L.corn.push({ p: [cx, H + 0.1, cz], s: [w + 0.6, 0.3, d + 0.6] });
    // balustrade on the flat roof edge + urns
    for (const [ax, az, len, alongX] of [[cx, b.z1, w, true], [cx, b.z0, w, true], [b.x0, cz, d, false], [b.x1, cz, d, false]]) {
      L.bal.push({ p: [ax, H + 0.9, az], s: alongX ? [len, 1.5, 0.5] : [0.5, 1.5, len] });
      for (let u = -len / 2 + 2; u <= len / 2 - 2; u += 8) L.urn.push({ p: alongX ? [ax + u, H + 2.3, az] : [ax, H + 2.3, az + u], s: [0.8, 1.4, 0.8] });
    }
    L.roof.push({ p: [cx, H + 0.6, cz], s: [w - 3, 1.6, d - 3] });
    // windows on all four faces
    for (const [face, len] of [['z1', w], ['z0', w], ['x0', d], ['x1', d]]) {
      const n = Math.floor(len / 5.2);
      for (let k = 0; k < n; k++) {
        const u = -len / 2 + (k + 0.5) * (len / n);
        const P = (y, off) => face === 'z1' ? [cx + u, y, b.z1 + off] : face === 'z0' ? [cx + u, y, b.z0 - off] : face === 'x0' ? [b.x0 - off, y, cz + u] : [b.x1 + off, y, cz + u];
        const S = (sw, sh) => (face[0] === 'z' ? [sw, sh, 0.3] : [0.3, sh, sw]);
        L.arch.push({ p: P(3.6, 0.25), s: S(2.4, 4.6) });           // ground floor arches (rusticated)
        L.frame.push({ p: P(11.4, 0.15), s: S(2.9, 6.6) });
        L.win.push({ p: P(11.4, 0.25), s: S(2.2, 5.8) });            // tall main-floor windows
        if (H > 19) { L.frame.push({ p: P(H - 2.4, 0.15), s: S(2.4, 2.6) }); L.win.push({ p: P(H - 2.4, 0.25), s: S(1.8, 2.0) }); }
        if (k < n - 1) { const up = u + len / n / 2; L.pil.push({ p: face === 'z1' ? [cx + up, (7.6 + H - 4.8) / 2, b.z1 + 0.3] : face === 'z0' ? [cx + up, (7.6 + H - 4.8) / 2, b.z0 - 0.3] : face === 'x0' ? [b.x0 - 0.3, (7.6 + H - 4.8) / 2, cz + up] : [b.x1 + 0.3, (7.6 + H - 4.8) / 2, cz + up], s: face[0] === 'z' ? [0.7, H - 12.4, 0.5] : [0.5, H - 12.4, 0.7] }); }
      }
    }
  }
  const g = new THREE.Group(); parent.add(g);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const mats = { stone: M(0xecdcbc), rust: M(0xdcc9a4), win: M(0x3b4f66, { roughness: 0.25 }), frame: M(0xfaf3e2), roof: M(0x6d7784), gold: M(0xd9b04c, { metalness: 0.4, roughness: 0.4 }) };
  instBoxes(g, mats.stone, L.body);
  instBoxes(g, mats.rust, L.rust);
  instBoxes(g, mats.frame, L.corn);
  instBoxes(g, mats.frame, L.bal);
  instBoxes(g, mats.frame, L.urn, true, new THREE.CylinderGeometry(0.5, 0.35, 1, 8));
  instBoxes(g, mats.roof, L.roof);
  instBoxes(g, mats.frame, L.pil);
  instBoxes(g, mats.frame, L.frame, false);
  instBoxes(g, mats.win, L.win, false);
  instBoxes(g, mats.win, L.arch, false);
  return { group: g, mats };
}

// ---------- water jets ----------
const jetGeo = new THREE.CylinderGeometry(0.22, 0.42, 1, 8); jetGeo.translate(0, 0.5, 0);
const capGeo = new THREE.IcosahedronGeometry(1, 0);
export const jetMat = new THREE.MeshStandardMaterial({ color: 0xeef9ff, emissive: 0x9fd6ee, emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.85 });
export function makeJet(parent, [x, y, z], h = 6, r = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const col = new THREE.Mesh(jetGeo, jetMat); col.scale.set(r, h, r); g.add(col);
  const cap = new THREE.Mesh(capGeo, jetMat); cap.scale.setScalar(0.5 * r); g.add(cap);
  const j = { g, col, cap, h, r, level: 0, ph: (x * 0.37 + z * 0.73) % 6.28 };
  return j;
}
export function setJet(j, L, t) {
  j.level = L;
  const on = L > 0.02; j.g.visible = on; if (!on) return;
  const hh = j.h * L * (1 + 0.05 * Math.sin(t * 13 + j.ph));
  j.col.scale.set(j.r * (0.6 + 0.4 * L), Math.max(0.01, hh), j.r * (0.6 + 0.4 * L));
  j.cap.position.y = hh; j.cap.scale.setScalar(j.r * (0.45 + 0.2 * Math.sin(t * 17 + j.ph)) * (0.5 + 0.5 * L));
  j.cap.rotation.set(t * 3 + j.ph, t * 2, 0);
}
// falling spray droplets for a list of jets (one instanced mesh)
export function makeSpray(parent, jets, per = 6) {
  const n = jets.length * per;
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), jetMat, Math.max(1, n)); m.castShadow = false; parent.add(m);
  const d = new THREE.Object3D();
  return t => {
    let i = 0;
    for (const j of jets) {
      const wp = j.g.position, base = j.g.parent === parent ? wp : j.g.getWorldPosition(new THREE.Vector3());
      for (let k = 0; k < per; k++) {
        if (!j.g.visible || j.level < 0.05 || !j.g.parent.visible) { d.position.set(0, -999, 0); d.scale.setScalar(0.001); }
        else {
          const u = ((t * 0.9 + k / per + j.ph) % 1), a = k * 2.4 + j.ph, top = j.h * j.level, rr = j.r * (0.6 + 1.6 * u) * Math.max(1, j.h / 8);
          d.position.set(base.x + Math.cos(a) * rr, base.y + top * (1 - u * u) + 0.3, base.z + Math.sin(a) * rr);
          d.scale.setScalar(j.r * 0.28 * (1 - u * 0.5));
        }
        d.updateMatrix(); m.setMatrixAt(i++, d.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  };
}

// round basin: stone rim + water disc
export function basin(parent, kit, [x, y, z], R, { sx = 1, rim = 0xeadfc6 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.set(sx, 1, 1); parent.add(g);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.9, 40), kit.mat(rim)); s.position.y = 0.45; s.castShadow = s.receiveShadow = true; g.add(s);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.7, R - 0.7, 0.1, 40), kit.mat(0x6fb3d2, { roughness: 0.25, metalness: 0.1 })); w.position.y = 0.88; w.receiveShadow = true; g.add(w);
  return g;
}

// ---------- figures ----------
const figGeo = { coat: new THREE.CylinderGeometry(0.22, 0.42, 1.15, 8), head: new THREE.SphereGeometry(0.19, 10, 8), wig: new THREE.SphereGeometry(0.27, 10, 8), hat: new THREE.CylinderGeometry(0.34, 0.34, 0.08, 10), leg: new THREE.BoxGeometry(0.12, 0.45, 0.12) };
export function figure(parent, kit, [x, y, z], { coat = 0x8a4b6c, wig = 0x5a3d26, scale = 1, hat = false, gold = false } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); parent.add(g);
  const sh = m => { m.castShadow = true; return m; };
  const c = sh(new THREE.Mesh(figGeo.coat, kit.mat(coat))); c.position.y = 1.0; g.add(c);
  const legs = [];
  for (const s of [-1, 1]) { const l = sh(new THREE.Mesh(figGeo.leg, kit.mat(0xf2efe6))); l.position.set(0, 0.22, s * 0.1); g.add(l); legs.push(l); }
  const h = sh(new THREE.Mesh(figGeo.head, kit.mat(0xf0c8a0))); h.position.y = 1.72; g.add(h);
  const w = sh(new THREE.Mesh(figGeo.wig, kit.mat(wig))); w.position.set(-0.06, 1.66, 0); w.scale.set(1, 1.25, 1.15); g.add(w);
  if (hat) { const ht = sh(new THREE.Mesh(figGeo.hat, kit.mat(0x1c1c22))); ht.position.y = 1.97; g.add(ht); }
  if (gold) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.86), kit.mat(0xe2b947, { metalness: 0.4, roughness: 0.4 })); b.position.y = 0.95; g.add(b);
    const cape = sh(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.8), kit.mat(0x2b3f93))); cape.position.set(-0.3, 1.05, 0); cape.rotation.z = -0.12; g.add(cape); }
  g.userData.walk = (t, on = true) => { legs.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * 9 + i * Math.PI) * 0.5 : 0)); c.rotation.z = on ? Math.sin(t * 9) * 0.04 : 0; };
  return g;
}

// ---------- waterwheel (axis along z, rotates about z) ----------
const wheelParts = { rim: null };
export function waterwheel(parent, kit, [x, y, z], R = 5.8, W = 2.6) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const rot = new THREE.Group(); g.add(rot);
  const wood = kit.mat(0x8a6240), dark = kit.mat(0x5e4430), iron = kit.mat(0x3e4247, { metalness: 0.5, roughness: 0.5 });
  wheelParts.rim = wheelParts.rim || new THREE.TorusGeometry(R, 0.22, 6, 28);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(wheelParts.rim, wood); r.position.z = s * W / 2; r.castShadow = true; rot.add(r); }
  for (let k = 0; k < 8; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(2 * R, 0.25, 0.25), dark); sp.rotation.z = k * Math.PI / 8; for (const s of [-1, 1]) { const c = sp.clone(); c.position.z = s * W / 2; rot.add(c); } }
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, W + 0.2), wood); p.position.set(Math.cos(a) * (R + 0.2), Math.sin(a) * (R + 0.2), 0); p.rotation.z = a; p.castShadow = true; rot.add(p); }
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, W + 3, 10), iron); ax.rotation.x = Math.PI / 2; rot.add(ax);
  return { g, rot };
}

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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

// ---------- text sprite whose text can change (counters) ----------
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
