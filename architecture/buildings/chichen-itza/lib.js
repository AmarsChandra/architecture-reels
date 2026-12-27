// Chichen Itza helpers: instanced parts, the stepped pyramid builder (terraces, four stairways, balustrades,
// serpent heads, temple), follow shots, screen-pinned labels and an updatable text sprite.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// box spanning A -> B (width w, height h), local +z along A->B
export function slab(parent, A, B, w, h, material) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len), material);
  m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

export function tri(parent, pts, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); parent.add(m); return m;
}

export function heartGeo(s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.9 * s); h.bezierCurveTo(-1.2 * s, -0.1 * s, -1.0 * s, 0.9 * s, 0, 0.45 * s); h.bezierCurveTo(1.0 * s, 0.9 * s, 1.2 * s, -0.1 * s, 0, -0.9 * s);
  const g = new THREE.ExtrudeGeometry(h, { depth: 0.25 * s, bevelEnabled: false }); g.center(); return g;
}

/**
 * Stepped pyramid centred at the origin.
 * opts: half0 (base half-size), halfTop (top platform half-size), H (platform height), n terraces,
 *       stairs: array of side angles (0 = +z = north), steps per stair, stairW, temple (bool), mats
 */
export function buildPyramid(kit, opts) {
  const { half0, halfTop, H, n = 9, sides = [0, Math.PI / 2, Math.PI, -Math.PI / 2], steps = 91, stairW = 8.8, temple = true, color = 0xdccfb2 } = opts;
  const g = new THREE.Group();
  const mk = (c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); m.flatShading = true; return m; };
  const mats = { stone: mk(color), panel: mk(0xa8936d), corn: mk(0xece2c9), stair: mk(0xffffff), bal: mk(0xcfc0a0), dark: mk(0x3d3428), red: mk(0xb0553a) };
  const th = H / n, run = H * 0.917, footD = halfTop + run;
  const terraces = [];
  for (let i = 0; i < n; i++) {
    const hb = THREE.MathUtils.lerp(half0, halfTop, i / (n - 1)), ht = hb - 0.55;
    const tg = new THREE.Group(); tg.position.y = i * th; g.add(tg);
    const geo = new THREE.CylinderGeometry(ht * Math.SQRT2, hb * Math.SQRT2, th * 0.82, 4, 1); geo.rotateY(Math.PI / 4); geo.translate(0, th * 0.41, 0);
    const body = new THREE.Mesh(geo, mats.stone); body.castShadow = body.receiveShadow = true; tg.add(body);
    const corn = new THREE.Mesh(new THREE.BoxGeometry(ht * 2 + 0.3, th * 0.18, ht * 2 + 0.3), mats.corn); corn.position.y = th * 0.91; corn.castShadow = corn.receiveShadow = true; tg.add(corn);
    const pl = [];
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const hasStair = sides.some(s => Math.abs(Math.atan2(Math.sin(s - a), Math.cos(s - a))) < 0.01);
      const nx = Math.sin(a), nz = Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a);
      for (let u = -hb + 2.2; u <= hb - 2.2; u += 3.4) {
        if (hasStair && Math.abs(u) < stairW / 2 + 2) continue;
        const d = hb - 0.18;
        pl.push({ p: [nx * d + tx * u, th * 0.38, nz * d + tz * u], s: [1.7, th * 0.5, 0.5], r: a });
      }
    }
    instBoxes(tg, mats.panel, pl);
    terraces.push(tg);
  }
  // stairways: one instanced mesh per side, instances ordered bottom -> top (set .count to grow)
  const stairs = [], bal = [], heads = [];
  const stepGeo = new THREE.BoxGeometry(1, 1, 1); stepGeo.translate(0, 0.5, 0);
  for (const a of sides) {
    const nx = Math.sin(a), nz = Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a);
    const list = [];
    for (let j = 0; j < steps; j++) {
      const yTop = (j + 1) * H / steps, d = footD - (j + 0.5) * run / steps;
      list.push({ p: [nx * d, 0, nz * d], s: [stairW + 2, yTop, run / steps + 0.02], r: a });
    }
    const m = new THREE.InstancedMesh(stepGeo, mats.stair, steps); const o = new THREE.Object3D();
    list.forEach((q, i) => { o.position.set(...q.p); o.rotation.set(0, q.r, 0); o.scale.set(...q.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    for (let j = 0; j < steps; j++) m.setColorAt(j, new THREE.Color(j % 2 ? 0xe2d6ba : 0xb3a483));
    m.castShadow = m.receiveShadow = true; g.add(m); stairs.push(m);
    const bg = new THREE.Group(); g.add(bg); bal.push(bg);
    for (const s of [-1, 1]) {
      const off = s * (stairW / 2 + 0.5);
      slab(bg, [nx * (halfTop - 0.3) + tx * off, H + 0.9, nz * (halfTop - 0.3) + tz * off], [nx * (footD + 0.6) + tx * off, 0.9 - 0.6 * H / run, nz * (footD + 0.6) + tz * off], 1.0, 1.5, mats.bal);
    }
    if (a === 0) {   // serpent heads at the foot of the north stair
      for (const s of [-1, 1]) {
        const hg = new THREE.Group(); hg.position.set(s * (stairW / 2 + 0.5), 0, footD + 0.9); g.add(hg); heads.push(hg);
        kit.box(hg, [1.7, 1.5, 2.6], 0, [0, 0, 0.3], { material: mats.bal });
        kit.box(hg, [1.8, 0.35, 2.7], 0, [0, 0.55, 0.4], { material: mats.dark });              // open mouth
        kit.box(hg, [1.9, 0.5, 1.4], 0, [0, 1.5, -0.3], { material: mats.bal });                // brow
        for (const e of [-1, 1]) kit.box(hg, [0.3, 0.3, 0.3], 0, [e * 0.6, 1.35, 1.2], { material: mats.red });
        const tongue = kit.box(hg, [0.5, 0.12, 1.0], 0, [0, 0.5, 1.9], { material: mats.red });
        hg.userData.tongue = tongue;
      }
    }
  }
  // temple on top
  const tem = new THREE.Group(); tem.position.y = H; g.add(tem);
  if (temple) {
    const tw = halfTop * 1.3;
    kit.box(tem, [tw, 5.0, tw], 0, [0, 0, 0], { material: mats.stone });
    kit.box(tem, [tw + 0.8, 0.5, tw + 0.8], 0, [0, 5.0, 0], { material: mats.corn });
    kit.box(tem, [tw - 1.2, 0.6, tw - 1.2], 0, [0, 5.5, 0], { material: mats.panel });
    for (let k = -2; k <= 2; k++) kit.box(tem, [0.9, 0.9, 0.9], 0, [k * 2.2, 6.1, tw / 2 - 1], { material: mats.corn });   // roof crest blocks
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const nx = Math.sin(a), nz = Math.cos(a);
      const door = kit.box(tem, [a === 0 ? 5.2 : 2.2, 2.9, 0.3], 0, [nx * (tw / 2 + 0.05), 0.2, nz * (tw / 2 + 0.05)], { material: mats.dark }); door.rotation.y = a;
      const band = kit.box(tem, [tw - 0.4, 0.8, 0.25], 0, [nx * (tw / 2 + 0.1), 3.6, nz * (tw / 2 + 0.1)], { material: mats.panel }); band.rotation.y = a;
    }
    for (const s of [-1, 1]) kit.box(tem, [0.9, 2.9, 0.9], 0, [s * 1.3, 0.2, tw / 2 + 0.3], { material: mats.bal });   // serpent columns
  }
  return { group: g, terraces, stairs, bal, heads, temple: tem, mats, th, run, footD, H, half0, halfTop, stairW, steps };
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
