// Maunsell Sea Forts helpers: animated sea patch, spray, follow shots + post hooks, HUD labels,
// caption-band guard, movable rods, and builders for the navy fort, army tower, tugs, barges and ships.
import * as THREE from 'three';

// ---------- materials (flat shaded, cached)
const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

// ---------- animated low-poly sea patch (follows a centre point; heights from world coords)
export const waveH = (x, z, t) => Math.sin(0.16 * x + 2.6 * t) * 0.5 + Math.sin(0.21 * z - 0.09 * x + 3.1 * t) * 0.42 + Math.sin(0.31 * (x + z) + 4.0 * t) * 0.3 + Math.sin(0.47 * x - 0.35 * z + 5.2 * t) * 0.16;
export function seaPatch(parent, size = 400, seg = 100, color = 0x3f86ad) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const nonIdx = geo.toNonIndexed();
  const pos = nonIdx.attributes.position, n = pos.count;
  const col = new Float32Array(n * 3); nonIdx.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const base = Float32Array.from(pos.array);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.45, metalness: 0.05, flatShading: true });
  const mesh = new THREE.Mesh(nonIdx, m); mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  const cDeep = new THREE.Color(color), cFoam = new THREE.Color(0xf2f8fb), cMid = new THREE.Color(color).lerp(new THREE.Color(0x9fd3e6), 0.35);
  const cell = size / seg;
  mesh.userData.update = (t, cx, cz, level, amp, extra = null) => {
    const ox = Math.round(cx / cell) * cell, oz = Math.round(cz / cell) * cell;
    mesh.position.set(ox, 0, oz);
    const a = pos.array;
    for (let i = 0; i < n; i++) {
      const x = base[i * 3] + ox, z = base[i * 3 + 2] + oz;
      let h = waveH(x, z, t) * amp;
      if (extra) h += extra(x, z, t);
      a[i * 3 + 1] = level + h;
      const hn = h / Math.max(amp, 0.01), f = Math.min(1, Math.max(0, (hn - 0.75) * 1.8));
      let A = cDeep, B = cMid, k = Math.min(1, Math.max(0, hn * 0.8 + 0.3));
      if (f > 0) { A = cMid; B = cFoam; k = f; }
      col[i * 3] = A.r + (B.r - A.r) * k; col[i * 3 + 1] = A.g + (B.g - A.g) * k; col[i * 3 + 2] = A.b + (B.b - A.b) * k;
    }
    pos.needsUpdate = true; nonIdx.attributes.color.needsUpdate = true; nonIdx.computeVertexNormals();
  };
  return mesh;
}

// ---------- spray: deterministic particle bursts drawn with one InstancedMesh
export function spray(kit, parent, rngF, max = 900) {
  const geo = new THREE.IcosahedronGeometry(0.35, 0);
  const mat = kit.mat(0xffffff, { unique: true, roughness: 0.6 }); mat.flatShading = true;
  const im = new THREE.InstancedMesh(geo, mat, max); im.castShadow = false; im.count = 0; im.frustumCulled = false; parent.add(im);
  const bursts = [], d = new THREE.Object3D();
  im.userData.add = b => { const r = rngF(bursts.length * 31 + 7); b.parts = []; for (let i = 0; i < b.n; i++) b.parts.push({ dx: r() - 0.5, dy: r(), dz: r() - 0.5, s: 0.4 + r() * 0.9, dl: r() * (b.stagger ?? 0.25), sp: 0.6 + r() * 0.6 }); bursts.push(b); };
  im.userData.update = t => {
    let k = 0;
    for (const b of bursts) {
      const life = b.life ?? 1.6;
      for (const q of b.parts) {
        const dt = t - b.t0 - q.dl; if (dt < 0 || dt > life || k >= max) continue;
        const sp = b.speed * q.sp, sd = b.spread ?? 0.6;
        const vx = b.dir[0] * sp + q.dx * sd * sp, vy = b.dir[1] * sp + q.dy * sd * sp * 0.6, vz = b.dir[2] * sp + q.dz * sd * sp;
        const y = b.p[1] + vy * dt - 4.9 * dt * dt; if (y < (b.floor ?? -3)) continue;
        d.position.set(b.p[0] + vx * dt, y, b.p[2] + vz * dt);
        const s = (b.size ?? 1) * q.s * (1 - 0.6 * dt / life); d.scale.setScalar(Math.max(0.05, s)); d.rotation.set(dt * 3 + q.dx, dt * 2, 0); d.updateMatrix();
        im.setMatrixAt(k++, d.matrix);
      }
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.visible = k > 0;
  };
  return im;
}

// ---------- follow shots + post hooks (run after the camera is placed)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- HUD overlay at a fixed screen spot (NDC sx, sy), height = frac of frame height
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// keep a world-anchored sprite (bubble) out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}

// ---------- rods with movable ends (tow lines, walkway rails)
const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6); rodGeo.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function movRod(parent, material, radius) {
  const m = new THREE.Mesh(rodGeo, material); m.castShadow = true; m.userData.r = radius; parent.add(m); return m;
}
export function setRod(m, a, b, k = 1) {
  _a.set(...a); _b.set(...b); const d = _b.clone().sub(_a), len = d.length() * k;
  m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r); m.visible = len > 0.01;
}

// ---------- NAVY FORT (origin = pontoon bottom centre; long axis = z)
export const NAVY = { PL: 51, PW: 21, PH: 4.3, TR: 3.65, TH: 18, TZ: 13 };
export function navyFort(kit, parent, mats) {
  const { PL, PW, PH, TR, TH, TZ } = NAVY;
  const g = new THREE.Group(); parent.add(g);
  const pontoon = kit.box(g, [PW, PH, PL], 0, [0, 0, 0], { material: mats.pontoon });
  // pontoon edge ribs
  for (let z = -PL / 2 + 3; z <= PL / 2 - 3; z += 6) for (const s of [-1, 1]) kit.box(g, [0.5, PH * 0.9, 0.7], 0, [s * (PW / 2 + 0.2), 0.2, z], { material: mats.pontoonDark });
  const towers = [];
  for (const s of [-1, 1]) {
    const tg = new THREE.Group(); tg.position.set(0, PH, s * TZ); g.add(tg);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR * 1.04, TH, 14), mats.tower); cyl.position.y = TH / 2; cyl.castShadow = cyl.receiveShadow = true; tg.add(cyl);
    for (let y = 3; y < TH - 1; y += 3.2) for (let a = 0; a < 4; a++) { const w = kit.box(tg, [0.9, 0.8, 0.2], 0, [Math.cos(a * Math.PI / 2 + 0.4) * TR, y, Math.sin(a * Math.PI / 2 + 0.4) * TR], { material: mats.window }); w.lookAt(0, y, 0); }
    towers.push(tg);
  }
  // steel deck + superstructure
  const deck = new THREE.Group(); deck.position.y = PH + TH; g.add(deck);
  kit.box(deck, [17, 1.1, 42], 0, [0, 0, 0], { material: mats.steelDark });
  for (const s of [-1, 1]) kit.box(deck, [0.25, 1.1, 42], 0, [s * 8.5, 1.1, 0], { material: mats.steel });
  kit.box(deck, [11, 4.2, 26], 0, [0, 1.1, 0], { material: mats.steel });
  kit.box(deck, [11.1, 0.9, 26.1], 0, [0, 2.6, 0], { material: mats.window });
  kit.box(deck, [7, 2.6, 8], 0, [0, 5.3, -4], { material: mats.steel });
  kit.box(deck, [7.1, 0.7, 8.1], 0, [0, 6.3, -4], { material: mats.window });
  for (const z of [-17, 17]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 1.2, 12), mats.steelDark); r.position.set(0, 1.7, z); r.castShadow = true; deck.add(r); }
  kit.rod(deck, [0, 7.9, -4], [0, 16, -4], 0.18, 0, { material: mats.steelDark, shadow: true });
  kit.box(deck, [3.2, 0.3, 0.3], 0, [0, 14.5, -4], { material: mats.steelDark });
  g.userData = { pontoon, towers, deck };
  return g;
}

// ---------- ARMY TOWER (origin = sea level centre). kind: 'gun' | 'control' | 'light'
export const ARMY = { LEG: 3.8, LR: 0.8, HB: 15, HH: 7, HW: 12, WALK: 18.6 };
export function armyTower(kit, parent, mats, kind = 'gun') {
  const { LEG, LR, HB, HH, HW } = ARMY;
  const g = new THREE.Group(); parent.add(g);
  const legs = [], braces = [];
  for (const [x, z] of [[-LEG, -LEG], [LEG, -LEG], [LEG, LEG], [-LEG, LEG]]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(LR, LR * 1.15, HB + 16, 8), mats.leg); l.position.set(x, (HB - 16) / 2, z); l.castShadow = l.receiveShadow = true; g.add(l); legs.push(l);
  }
  // X bracing on each face, two bays
  const faces = [[[-LEG, -LEG], [LEG, -LEG]], [[LEG, -LEG], [LEG, LEG]], [[LEG, LEG], [-LEG, LEG]], [[-LEG, LEG], [-LEG, -LEG]]];
  for (const [[x0, z0], [x1, z1]] of faces) for (const [y0, y1] of [[-1, 6.5], [6.5, 14]]) {
    braces.push(kit.rod(g, [x0, y0, z0], [x1, y1, z1], 0.22, 0, { material: mats.brace }));
    braces.push(kit.rod(g, [x1, y0, z1], [x0, y1, z0], 0.22, 0, { material: mats.brace }));
  }
  const house = new THREE.Group(); house.position.y = HB; g.add(house);
  kit.box(house, [HW + 1, 0.8, HW + 1], 0, [0, 0, 0], { material: mats.steelDark });
  const body = kit.box(house, [HW, HH, HW], 0, [0, 0.8, 0], { material: mats.house });
  for (const y of [2.4, 5.6]) kit.box(house, [HW + 0.1, 0.9, HW + 0.1], 0, [0, y, 0], { material: mats.window });
  kit.box(house, [HW + 0.6, 0.6, HW + 0.6], 0, [0, HH + 0.8, 0], { material: mats.steelDark });
  for (const s of [-1, 1]) { kit.box(house, [HW + 0.6, 1.0, 0.2], 0, [0, HH + 1.4, s * (HW / 2 + 0.2)], { material: mats.steel }); kit.box(house, [0.2, 1.0, HW + 0.6], 0, [s * (HW / 2 + 0.2), HH + 1.4, 0], { material: mats.steel }); }
  const top = new THREE.Group(); top.position.y = HH + 1.4; house.add(top);
  if (kind === 'gun') {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 1.6, 12), mats.steelDark); r.position.y = 0.8; r.castShadow = true; top.add(r);
    const d = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.house); d.position.y = 1.6; d.castShadow = true; top.add(d);
  } else if (kind === 'control') {
    kit.box(top, [6, 3, 6], 0, [0, 0, 0], { material: mats.house });
    kit.box(top, [6.1, 0.8, 6.1], 0, [0, 1.6, 0], { material: mats.window });
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.rod(top, [x * 1.2, 3, z * 1.2], [x * 0.3, 11, z * 0.3], 0.12, 0, { material: mats.steelDark });
    kit.box(top, [4, 0.4, 0.4], 0, [0, 10.5, 0], { material: mats.steelDark });
  } else {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 2.6, 12), mats.steelDark); c.position.y = 1.3; c.castShadow = true; top.add(c);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.3, 12), mats.lamp); lens.rotation.z = Math.PI / 2; lens.position.set(2.05, 1.4, 0); top.add(lens);
  }
  g.userData = { legs, braces, house, body, top };
  return g;
}

// ---------- tug (local forward = +x)
export function tug(kit, parent, hullC = 0x2d3a46) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [12, 2.4, 4.4], 0, [0, -1.2, 0], { material: fm(kit, hullC) });
  const bow = kit.box(g, [3, 2, 3.4], 0, [6.6, -0.9, 0], { material: fm(kit, hullC) }); bow.rotation.y = Math.PI / 4;
  kit.box(g, [12.2, 0.4, 4.6], 0, [0, 1.0, 0], { material: fm(kit, 0xe9e2d4) });
  kit.box(g, [4.6, 2.6, 3.4], 0, [1.2, 1.2, 0], { material: fm(kit, 0xf4f1ea) });
  kit.box(g, [4.7, 0.6, 3.5], 0, [1.2, 2.8, 0], { material: fm(kit, 0x3f5e78) });
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 2.8, 10), fm(kit, 0xe8402f)); f.position.set(-1.6, 3.6, 0); f.castShadow = true; g.add(f);
  kit.box(g, [1.6, 0.6, 1.6], 0, [-1.6, 5.0, 0], { material: fm(kit, 0x222222) });
  return g;
}
// ---------- flat barge (local forward = +x)
export function barge(kit, parent, len = 30, w = 6) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [len, 2.6, w], 0, [0, -1.6, 0], { material: fm(kit, 0x5b4a3c) });
  kit.box(g, [len + 0.2, 0.3, w + 0.2], 0, [0, 1.0, 0], { material: fm(kit, 0x2e2e2e) });
  for (const x of [-len / 2 + 3, len / 2 - 3]) { kit.box(g, [1.4, 7, 1.4], 0, [x, 1.0, 0], { material: fm(kit, 0xf2b632) }); kit.box(g, [1.6, 0.8, w * 0.9], 0, [x, 7.4, 0], { material: fm(kit, 0xf2b632) }); }
  return g;
}
// ---------- cargo ship (local forward = +x)
export function cargoShip(kit, parent, hullC = 0x3a3f47) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [60, 6, 11], 0, [0, -3, 0], { material: fm(kit, hullC) });
  const bow = kit.box(g, [8, 5.5, 8], 0, [31, -2.6, 0], { material: fm(kit, hullC) }); bow.rotation.y = Math.PI / 4;
  kit.box(g, [60.2, 0.6, 11.2], 0, [0, 2.6, 0], { material: fm(kit, 0xe86a5c) });
  kit.box(g, [10, 7, 10], 0, [-22, 3, 0], { material: fm(kit, 0xf4f1ea) });
  kit.box(g, [10.1, 1, 10.1], 0, [-22, 7.6, 0], { material: fm(kit, 0x3f5e78) });
  const f = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 5, 10), fm(kit, 0xf2b632)); f.position.set(-25, 12, 0); f.castShadow = true; g.add(f);
  const cols = [0x4f8fd6, 0xe86a5c, 0x6cc3a0, 0xf2c14e];
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) kit.box(g, [6, 2.4, 9.5], 0, [-10 + i * 6.6, 3.2 + k * 2.5, 0], { material: fm(kit, cols[(i + k) % 4]) });
  return g;
}
// ---------- small work boat (local forward = +x)
export function workBoat(kit, parent, n = 3) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 1.6, 3.4], 0, [0, -0.8, 0], { material: fm(kit, 0xf4f1ea) });
  kit.box(g, [9.2, 0.3, 3.5], 0, [0, 0.7, 0], { material: fm(kit, 0x4f8fd6) });
  kit.box(g, [2.6, 2.2, 2.6], 0, [-2.4, 0.8, 0], { material: fm(kit, 0xe86a5c) });
  const crew = []; for (let k = 0; k < n; k++) crew.push(kit.person(g, [0.6 + k * 1.3, 0.8, (k % 2 ? 0.7 : -0.7)], 0.95));
  g.userData.crew = crew;
  return g;
}
