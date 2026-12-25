// Halley VI helpers: follow shots, HUD labels, caption-band guard, textures, blowing snow,
// station modules on hydraulic legs + skis, bulldozer, penguin, flat crack decals.
import * as THREE from 'three';

export const clamp01 = x => Math.min(1, Math.max(0, x));

// ---------- follow shots: fn(t,u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = clamp01((t - s.t0) / (t1 - s.t0));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

export function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// text sprite whose text can change (counters)
export function liveLabel(scene, worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.6)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  scene.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// keep a world-anchored sprite (bubble) out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.22, hi = 0.22) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.9 * half, fitsDn = bot + dyDn > -0.9 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}

// ---------- snow surface texture (sastrugi streaks + speckle) and a drifting-snow streak layer
export function snowTexture(rng, repeat) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(17);
    for (let n = 0; n < 420; n++) { g.fillStyle = r() < 0.6 ? 'rgba(110,140,175,0.22)' : 'rgba(80,105,140,0.3)'; const s = 2 + r() * 10; g.beginPath(); g.ellipse(r() * w, r() * h, s * 2.2, s * 0.4, 0.15 + (r() - 0.5) * 0.3, 0, 7); g.fill(); }
    for (let n = 0; n < 160; n++) { g.strokeStyle = r() < 0.5 ? 'rgba(95,125,165,0.35)' : 'rgba(255,255,255,0.9)'; g.lineWidth = 1 + r() * 2.5; const x = r() * w, y = r() * h, l = 30 + r() * 90; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (r() - 0.5) * 12, x + l, y + (r() - 0.5) * 8); g.stroke(); }
  }, repeat);
}
export function driftTexture(rng) {
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = rng(5);
    for (let n = 0; n < 220; n++) { g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`; g.lineWidth = 0.8 + r() * 2.2; const x = r() * w, y = r() * h, l = 20 + r() * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 4); g.stroke(); }
  }, [14, 14]);
}

// falling / blowing snow around a point (Points); call .update(t, camPos, wind)
export function snowfall(scene, n = 2400, R = 40, size = 0.3, map = null) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  let r = 9; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { seed[i * 4] = rnd(); seed[i * 4 + 1] = rnd(); seed[i * 4 + 2] = rnd(); seed[i * 4 + 3] = 0.6 + rnd() * 0.8; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size, map, alphaTest: map ? 0.05 : 0, transparent: true, opacity: 0.95, depthWrite: false }));
  m.frustumCulled = false; scene.add(m);
  const W = 2 * R, wrap = (v, c) => c - R + ((((v - (c - R)) % W) + W) % W);
  m.userData.update = (t, c, wind = 8, fall = 3) => {
    for (let i = 0; i < n; i++) {
      const sp = seed[i * 4 + 3];
      pos[i * 3] = wrap(seed[i * 4] * W + t * wind * sp + Math.sin(t * 1.3 + i) * 0.6, c.x);
      pos[i * 3 + 1] = wrap(seed[i * 4 + 1] * W - t * fall * sp, c.y);
      pos[i * 3 + 2] = wrap(seed[i * 4 + 2] * W + t * wind * 0.35 * sp + Math.cos(t * 1.1 + i) * 0.6, c.z);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return m;
}

// jagged flat crack decal along +x, length 1 (scale.x = length, scale.z = width)
export function crackMesh(rng, color = 0x123049, seed = 3, segs = 26) {
  const r = rng(seed), top = [], bot = [];
  for (let k = 0; k <= segs; k++) { const x = k / segs, c = (r() - 0.5) * 0.9, w = 0.25 + r() * 0.75 * Math.sin(Math.PI * x + 0.2); top.push([x, c + w]); bot.push([x, c - w]); }
  const shape = new THREE.Shape(); shape.moveTo(top[0][0], top[0][1]);
  top.forEach(p => shape.lineTo(p[0], p[1])); bot.reverse().forEach(p => shape.lineTo(p[0], p[1]));
  const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true; return m;
}

// ---------- Halley VI module: body on 4 hydraulic legs with skis. Returns {g, body, legs[], skis[], setLeg(k, ext)}
// local origin at ground level (ski bottom). body bottom at y = legH.
export function stationModule(kit, parent, { L = 10, D = 8, H = 4.4, color = 0x2f6fb3, legH = 4, red = false } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const bodyG = new THREE.Group(); bodyG.position.y = legH; g.add(bodyG);
  const bodyMat = kit.mat(color, { unique: true, roughness: 0.55 });
  const body = kit.box(bodyG, [L, H, D], 0, [0, 0, 0], { material: bodyMat });
  // tapered underside + roof cap
  kit.box(bodyG, [L - 1.2, 0.5, D - 1.2], 0x3a4048, [0, -0.5, 0]);
  kit.box(bodyG, [L + 0.2, 0.35, D + 0.2], red ? 0xb8322a : 0x245a96, [0, H, 0]);
  // window band (lit at night)
  const winMat = kit.mat(0x9fc6e2, { unique: true, roughness: 0.25, emissive: 0xffc76a, emissiveIntensity: 0 });
  const rows = red ? [H * 0.28, H * 0.68] : [H * 0.5];
  for (const y of rows) for (let x = -L / 2 + 1.2; x <= L / 2 - 1.1; x += 1.6) for (const s of [1, -1]) kit.box(bodyG, [0.9, 0.8, 0.1], 0, [x, y - 0.4, s * (D / 2 + 0.03)], { material: winMat });
  // stripe
  kit.box(bodyG, [L + 0.05, 0.18, D + 0.05], 0xffffff, [0, H * 0.06, 0]);
  const legs = [], skis = [];
  const legMat = kit.mat(0xd9dde2, { roughness: 0.4, metalness: 0.4 }), ramMat = kit.mat(0x9aa3ad, { roughness: 0.3, metalness: 0.6 });
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const lg = new THREE.Group(); lg.position.set(sx * (L / 2 - 1.2), 0, sz * (D / 2 - 0.6)); g.add(lg);
    // ski (with upturned tips), pivot at ground
    const ski = new THREE.Group(); lg.add(ski);
    kit.box(ski, [3.6, 0.35, 1.3], 0xe3a21a, [0, 0, 0]);
    const tipA = kit.box(ski, [0.9, 0.3, 1.3], 0xe3a21a, [2.1, 0.25, 0]); tipA.rotation.z = 0.55;
    const tipB = kit.box(ski, [0.9, 0.3, 1.3], 0xe3a21a, [-2.1, 0.25, 0]); tipB.rotation.z = -0.55;
    // outer sleeve (fixed to body) + inner ram (from ski)
    const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 10), ramMat); ram.castShadow = true; lg.add(ram);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1, 10), legMat); sleeve.castShadow = true; lg.add(sleeve);
    const brace = kit.box(lg, [0.25, 0.25, 1.8], 0x8a929b, [0, 0, 0], { center: true }); brace.rotation.x = 0.0;
    legs.push({ lg, ski, ram, sleeve, brace }); skis.push(ski);
  }
  // set leg k so that body bottom is at bodyY (local) and ski sits at skiY (local)
  const pose = (bodyY, skiY = [0, 0, 0, 0]) => {
    bodyG.position.y = bodyY;
    legs.forEach((l, k) => {
      const sy = skiY[k]; l.ski.position.y = sy;
      const top = bodyY - 0.4, sleeveLen = 1.8, bot = sy + 0.35;
      l.sleeve.scale.y = sleeveLen; l.sleeve.position.y = top - sleeveLen / 2;
      const ramLen = Math.max(0.1, top - sleeveLen * 0.5 - bot); l.ram.scale.y = ramLen; l.ram.position.y = bot + ramLen / 2;
      l.brace.position.y = top - 0.3;
    });
  };
  pose(legH);
  return { g, bodyG, body, bodyMat, winMat, legs, skis, pose, L, D, H };
}

// bulldozer / tracked tractor, nose toward +x. Returns group with .tracks for animation
export function bulldozer(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  const trackMat = kit.mat(0x2b2e33, { unique: true });
  for (const s of [1, -1]) {
    kit.box(g, [6.2, 1.5, 1.2], 0, [0, 0, s * 1.7], { material: trackMat });
    for (let k = 0; k < 7; k++) kit.box(g, [0.25, 1.56, 1.25], 0x15171a, [-2.8 + k * 0.93, 0, s * 1.7]);
  }
  kit.box(g, [5, 1.6, 2.4], color, [0, 1.2, 0]);
  kit.box(g, [2.4, 2.0, 2.3], color, [-1.0, 2.8, 0]);
  kit.box(g, [2.45, 1.1, 2.35], 0x33475a, [-1.0, 3.3, 0]);
  kit.box(g, [0.5, 2.4, 4.6], 0x4a4f55, [3.6, 0.1, 0]);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 8), kit.mat(0x222222)); pipe.position.set(1.3, 3.4, 0.6); g.add(pipe);
  const beacon = kit.box(g, [0.4, 0.3, 0.4], 0xff7a2a, [-1, 4.8, 0], { unique: true, emissive: 0xff5a00, emissiveIntensity: 0.8 });
  g.userData.beacon = beacon;
  return g;
}

// emperor penguin (~1.2 m), faces +x
export function penguin(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), kit.mat(0x1c2026)); body.scale.set(0.9, 1.5, 0.85); body.position.y = 0.62; body.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), kit.mat(0xf4f1e6)); belly.scale.set(0.7, 1.35, 0.78); belly.position.set(0.13, 0.58, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), kit.mat(0x1c2026)); head.position.set(0.05, 1.32, 0); head.castShadow = true;
  const patch = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(0xf5b52e)); patch.position.set(0.1, 1.24, 0.2);
  const patch2 = patch.clone(); patch2.position.z = -0.2;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 8), kit.mat(0x2a2a2a)); beak.rotation.z = -Math.PI / 2 - 0.2; beak.position.set(0.36, 1.28, 0);
  const flippers = [];
  for (const sd of [1, -1]) { const p = new THREE.Group(); p.position.set(0, 0.95, sd * 0.36); const f = kit.box(p, [0.18, 0.7, 0.07], 0x1c2026, [0, -0.7, 0]); p.userData.sd = sd; flippers.push(p); g.add(p); }
  g.add(body, belly, head, patch, patch2, beak);
  g.scale.setScalar(s); g.userData.flippers = flippers; g.userData.head = head;
  return g;
}
