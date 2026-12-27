// Statue of Liberty helpers: statue figure (panelised copper skin), Eiffel pylon, harbour props.
import * as THREE from 'three';

// Shots with a custom camera function: dir.follow(t0, (t,u) => ({pos, look}))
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

// Label whose text can change every frame (counters)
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

// Instanced unit cylinders used as rods between two points
const _up = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
export function instRods(parent, material, n, radius = 0.1, cast = false) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 6); geo.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n)); m.castShadow = cast; m.receiveShadow = false;
  m.userData.r = radius; m.frustumCulled = false; parent.add(m);
  m.userData.set = (i, a, b, r = radius) => {
    _a.set(...a); _b.set(...b); const d = _b.clone().sub(_a), len = Math.max(1e-4, d.length());
    _q.setFromUnitVectors(_up, d.normalize()); _s.set(r, len, r); _m.compose(_a, _q, _s); m.setMatrixAt(i, _m);
  };
  m.userData.hide = i => { _m.makeScale(0, 0, 0); m.setMatrixAt(i, _m); };
  return m;
}

// ---------- the statue ----------
// Local frame: y = 0 at the top of the pedestal, figure faces +z, her right arm (torch) is on -x.
export const PROFILE = [[0, 5.6], [1.5, 5.5], [6, 5.0], [12, 4.35], [17, 3.85], [21, 4.1], [24.5, 4.3], [27, 3.7], [28.5, 2.6], [29.5, 1.35]];
export const RINGS = 15, SECTORS = 20, SKIN_TOP = 29.5;
export function radiusAt(y) {
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const [y0, r0] = PROFILE[i], [y1, r1] = PROFILE[i + 1];
    if (y <= y1) return r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0));
  }
  return PROFILE[PROFILE.length - 1][1];
}
// robe surface point (with drapery folds)
export function skinPt(y, a) {
  const fold = 1 + 0.07 * Math.sin(7 * a + y * 0.12) * Math.max(0, 1 - y / 24);
  const r = radiusAt(y) * fold;
  return new THREE.Vector3(Math.sin(a) * r * 1.05, y, Math.cos(a) * r * 0.82);
}

// returns {group, panels:[{mesh, home, normal, y, ring, sector}], parts:[...same], torchTip, flame, mats:[all copper materials]}
export function liberty(kit, parent, { copper = 0xc8753f, stone = null } = {}) {
  const G = new THREE.Group(); parent.add(G);
  const mats = [];
  const mk = () => { const m = stone ? kit.mat(stone, { roughness: 0.95 }) : new THREE.MeshStandardMaterial({ color: copper, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }); if (!stone) mats.push(m); return m; };
  const panels = [], parts = [];
  if (stone) {
    const pts = PROFILE.map(([y, r]) => new THREE.Vector2(r, y)); pts.unshift(new THREE.Vector2(0.01, 0)); pts.push(new THREE.Vector2(0.01, SKIN_TOP));
    const lathe = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), mk()); lathe.scale.set(1.05, 1, 0.82); lathe.castShadow = lathe.receiveShadow = true; G.add(lathe);
  } else {
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < SECTORS; j++) {
      const y0 = SKIN_TOP * i / RINGS, y1 = SKIN_TOP * (i + 1) / RINGS, a0 = 2 * Math.PI * j / SECTORS, a1 = 2 * Math.PI * (j + 1) / SECTORS;
      const p = [skinPt(y0, a0), skinPt(y0, a1), skinPt(y1, a1), skinPt(y1, a0)];
      const c = p.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(0.25);
      const geo = new THREE.BufferGeometry();
      const v = [p[0], p[1], p[2], p[0], p[2], p[3]].flatMap(q => [q.x - c.x, q.y - c.y, q.z - c.z]);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mk()); m.position.copy(c); m.castShadow = true; m.receiveShadow = true; G.add(m);
      const n = new THREE.Vector3(c.x, 0, c.z).normalize();
      panels.push({ mesh: m, home: c.clone(), normal: n, y: c.y, ring: i, sector: j });
    }
  }
  const part = (obj, home, normal) => { obj.position.copy(home); G.add(obj); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); parts.push({ mesh: obj, home: home.clone(), normal: normal.clone().normalize(), y: home.y }); return obj; };
  const cm = mk();
  // neck + head
  const head = new THREE.Group();
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 2.2, 10), cm); neck.position.y = -1.6; head.add(neck);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(2.05, 14, 10), cm); skull.scale.set(0.92, 1.12, 0.98); skull.position.y = 0.6; head.add(skull);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 4), cm); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.5, 1.95); head.add(nose);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 8), cm); hair.position.set(0, 0.2, -0.9); hair.scale.set(1.05, 1.0, 0.9); head.add(hair);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 1.0, 14), cm); band.position.y = 2.0; head.add(band);
  for (let k = 0; k < 7; k++) {
    const a = (-0.62 + k * (1.24 / 6)) * Math.PI;       // fan of rays across the front
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.6, 4), cm);
    const dir = new THREE.Vector3(Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8).normalize();
    ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    ray.position.set(Math.sin(a) * 2.0, 2.3, Math.cos(a) * 2.0).addScaledVector(dir, 1.7); head.add(ray);
  }
  part(head, new THREE.Vector3(0, 31.3, 0.2), new THREE.Vector3(0, 1, 0.3));
  // raised right arm (torch) on -x
  const arm = new THREE.Group();
  const sh = new THREE.Vector3(-3.0, 27.0, 0.2), dirA = new THREE.Vector3(-0.24, 1, 0.07).normalize(), L = 12.8;
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.15, L, 9), cm); armMesh.position.copy(dirA.clone().multiplyScalar(L / 2));
  armMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirA); arm.add(armMesh);
  const sleeve = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.5, 8), cm); sleeve.position.copy(dirA.clone().multiplyScalar(2.6)); sleeve.quaternion.copy(armMesh.quaternion); sleeve.rotateX(Math.PI); arm.add(sleeve);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), cm); hand.position.copy(dirA.clone().multiplyScalar(L)); arm.add(hand);
  const handleTop = dirA.clone().multiplyScalar(L + 2.4);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 2.6, 8), cm); handle.position.copy(dirA.clone().multiplyScalar(L + 1.2)); handle.quaternion.copy(armMesh.quaternion); arm.add(handle);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.7, 1.3, 10), cm); cup.position.copy(handleTop).add(new THREE.Vector3(0, 0.5, 0)); arm.add(cup);
  const balcony = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.12, 4, 16), cm); balcony.rotation.x = Math.PI / 2; balcony.position.copy(handleTop).add(new THREE.Vector3(0, 0.6, 0)); arm.add(balcony);
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffc94a, emissive: 0xffa21a, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.0, 3.0, 7), flameMat); flame.position.copy(handleTop).add(new THREE.Vector3(0, 2.6, 0)); arm.add(flame);
  part(arm, sh, new THREE.Vector3(-1, 0.6, 0));
  arm.userData.flame = flame;
  // left arm holding the tablet on +x
  const larm = new THREE.Group();
  const up = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 6, 8), cm); up.position.set(0.6, -3, 0.3); up.rotation.z = 0.2; larm.add(up);
  const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 4.6, 8), cm); fore.position.set(1.0, -5.4, 2.3); fore.rotation.x = 1.25; larm.add(fore);
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7.2, 4.1), cm); tablet.position.set(2.1, -6.2, 1.6); tablet.rotation.set(-0.25, 0.35, 0.12); larm.add(tablet);
  part(larm, new THREE.Vector3(3.3, 27.0, 0.2), new THREE.Vector3(1, 0.3, 0.2));
  // world-space-ish local helpers
  const torchTip = sh.clone().add(handleTop).add(new THREE.Vector3(0, 0.6, 0));
  return { group: G, panels, parts, mats, torchTip, flame, flameMat, head, arm, larm };
}

// 11-point star fort (Fort Wood) as an extruded shape lying on the ground
export function starFort(parent, material, rOut = 46, rIn = 31, h = 7) {
  const s = new THREE.Shape();
  for (let k = 0; k < 22; k++) { const a = Math.PI * k / 11, r = k % 2 ? rIn : rOut; const x = Math.sin(a) * r, z = Math.cos(a) * r; k ? s.lineTo(x, z) : s.moveTo(x, z); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, h, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Granite pedestal on the fort. Returns the group; top at y = 47.
export function pedestal(kit, parent, color = 0xcfc3ad) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [32, 6, 32], 0xc4b8a2, [0, 7, 0]);                     // terrace on the fort
  kit.box(g, [26, 8, 26], color, [0, 13, 0]);
  kit.box(g, [21, 19, 21], color, [0, 21, 0]);                      // shaft
  for (const s of [-1, 1]) for (const ax of ['x', 'z']) {           // pilasters + loggias
    const p = ax === 'x' ? [s * 10.6, 24, 0] : [0, 24, s * 10.6];
    kit.box(g, ax === 'x' ? [0.6, 8, 9] : [9, 8, 0.6], 0x8f8576, p);
  }
  kit.box(g, [23.5, 2.2, 23.5], 0xd9cfbb, [0, 40, 0]);              // cornice
  kit.box(g, [19, 4.8, 19], color, [0, 42.2, 0]);                   // attic
  for (let k = 0; k < 10; k++) for (const s of [-1, 1]) {           // attic discs
    kit.box(g, [1.2, 1.2, 0.3], 0x9b9080, [-8.1 + k * 1.8, 44, s * 9.55]);
  }
  return g;
}

// 1880s naval transport with masts and funnel. Faces +x.
export function oldShip(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [70, 6, 13], 0x2c3138, [0, -3.5, 0]);
  kit.box(g, [72, 0.6, 13.4], 0xf4f1ea, [0, 2.2, 0]);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 6.5, 6, 3), kit.mat(0x2c3138)); bow.rotation.z = -Math.PI / 2; bow.scale.z = 1.0; bow.position.set(38, -0.5, 0); g.add(bow);
  kit.box(g, [70, 0.4, 12.6], 0x9b7a55, [0, 2.6, 0]);                // deck
  kit.box(g, [8, 5, 7], 0xf4f1ea, [-22, 3, 0]);                    // deckhouse
  kit.box(g, [3, 9, 3], 0x2c3138, [-8, 3, 0]);                     // funnel
  kit.box(g, [3.2, 1.2, 3.2], 0xe8402f, [-8, 10, 0]);
  const sails = [];
  for (const x of [-30, 12, 28]) {
    kit.box(g, [0.7, 30, 0.7], 0x6b4a32, [x, 3, 0]);
    for (const [y, w] of [[13, 12], [21, 10], [28, 7]]) {
      kit.box(g, [0.4, 0.4, w + 1], 0x6b4a32, [x, y + 4, 0]);
      const s = kit.box(g, [0.2, 6.5, w], 0xf4f1ea, [x + 0.3, y - 2.5, 0]); sails.push(s);
    }
  }
  return { group: g, sails };
}

export function ferry(kit, parent, color = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [26, 3, 8], color, [0, -1.2, 0]);
  kit.box(g, [22, 2.6, 7.4], 0xf4f1ea, [-1, 1.8, 0]);
  kit.box(g, [22.2, 0.9, 7.6], 0x3b5d7a, [-1, 2.6, 0]);
  kit.box(g, [14, 2.2, 6.4], 0xf4f1ea, [-2, 4.4, 0]);
  kit.box(g, [14.2, 0.8, 6.6], 0x3b5d7a, [-2, 5.2, 0]);
  kit.box(g, [3, 2, 3], 0x2a6fb0, [6, 6.6, 0]);
  const wake = kit.box(g, [24, 0.06, 6], 0xeaf6fb, [-24, -0.6, 0]); wake.castShadow = false;
  return g;
}
export function sailboat(kit, parent, color = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 1.4, 2.6], color, [0, -0.6, 0]);
  kit.box(g, [0.25, 10, 0.25], 0x555b61, [0.5, 0.6, 0]);
  const sail = new THREE.Mesh(new THREE.ConeGeometry(3, 9, 3), kit.mat(0xf8f6f0)); sail.scale.z = 0.1; sail.position.set(-1, 5.4, 0); sail.castShadow = true; g.add(sail);
  return g;
}
