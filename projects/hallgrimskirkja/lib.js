// Hallgrímskirkja helpers: follow shots + live label (copied from burj-khalifa / centre-pompidou lib.js),
// hex prisms, instanced boxes, Reykjavík houses, the stepped basalt-column church and the Leif Erikson statue.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).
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

// text sprite whose text can change (counters)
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

export function hexPrism(r, h) { const g = new THREE.CylinderGeometry(r, r, h, 6, 1); g.translate(0, h / 2, 0); return g; }

export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// gable roof prism (ridge along x), base at y=0
export function gableGeo(w, d, h) {
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
}

// Small Reykjavík house: painted corrugated walls, coloured roof. Faces +z by default.
const WALLS = [0xf4f1ea, 0xf2d06b, 0x7fb3d5, 0xe8836a, 0xd9e4ec, 0x9cc8a6, 0xf6e3c9];
const ROOFS = [0xc8453b, 0x3d6f8f, 0x4b4f55, 0x2f7a5a, 0xb54a3a];
export function house(kit, parent, [x, y, z], rotY, r) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const w = 7 + r() * 5, d = 6 + r() * 3, h = 4 + Math.floor(r() * 3) * 2.6;
  kit.box(g, [w, h, d], WALLS[Math.floor(r() * WALLS.length)], [0, 0, 0]);
  const roof = new THREE.Mesh(gableGeo(w + 0.6, d + 0.8, 2.4 + r()), kit.mat(ROOFS[Math.floor(r() * ROOFS.length)]));
  roof.position.y = h; roof.castShadow = roof.receiveShadow = true; g.add(roof);
  for (let i = 0; i < Math.floor(w / 2.6); i++) for (let f = 0; f < Math.floor(h / 2.6); f++)
    kit.box(g, [1.0, 1.2, 0.2], 0x4a6378, [-w / 2 + 1.8 + i * 2.6, 0.9 + f * 2.6, d / 2 + 0.02]);
  return g;
}

// Bronze statue on a ship-prow plinth (faces +z)
export function statue(kit, parent, [x, y, z]) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const stone = 0x8f8a82, bronze = 0x4e6a5c;
  kit.box(g, [9, 1, 9], 0x9d978e, [0, 0, 0]);
  const prow = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.2, 9, 4, 1), kit.mat(stone));
  prow.rotation.x = Math.PI / 2; prow.rotation.y = Math.PI / 4; prow.scale.set(1, 1, 0.9); prow.position.set(0, 3.6, 1.5); prow.castShadow = true; g.add(prow);
  kit.box(g, [4.6, 5.2, 5], stone, [0, 1, -1.2]);
  const fig = new THREE.Group(); fig.position.y = 6.2; g.add(fig);
  kit.box(fig, [1.3, 2.4, 0.9], bronze, [0, 2.0, 0]);                  // torso
  const cloak = kit.box(fig, [1.8, 3.6, 0.5], bronze, [0, 0.8, -0.5]);
  kit.box(fig, [0.5, 2.0, 0.6], bronze, [-0.35, 0, 0.1]); kit.box(fig, [0.5, 2.0, 0.6], bronze, [0.35, 0, 0.1]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), kit.mat(bronze)); head.position.y = 4.9; head.castShadow = true; fig.add(head);
  const helm = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.7, 8), kit.mat(bronze)); helm.position.y = 5.45; fig.add(helm);
  const axe = kit.box(fig, [0.18, 4.6, 0.18], bronze, [1.05, 0.6, 0.3]);
  kit.box(fig, [0.7, 0.18, 0.18], bronze, [1.05, 5.0, 0.3]);             // cross-hilt
  cloak.castShadow = axe.castShadow = true;
  return g;
}

// Hallgrímskirkja massing. Origin = centre of the tower's front face at ground level, facade faces +z.
// Returns {group, cols:[{mesh, x, h, side, k}], tower, nave, belfry, skin:[...], fresh:[...], top}
export function church(kit, parent, matConcrete, matTower = matConcrete) {
  const G = new THREE.Group(); parent.add(G);
  const cols = [];
  const TOWER_W = 10, TOP = 74.5;
  // central tower shaft (stepped back near the top)
  const tower = new THREE.Group(); G.add(tower);
  const shaft = kit.box(tower, [TOWER_W, 52, 9], 0, [0, 0, -4.5], { material: matTower });
  kit.box(tower, [8.4, 9, 7.6], 0, [0, 52, -4.5], { material: matTower });
  kit.box(tower, [6.4, 5, 5.8], 0, [0, 61, -4.5], { material: matTower });
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.3, 8.5, 4), matTower); spire.rotation.y = Math.PI / 4; spire.position.set(0, 70.25, -4.5); spire.castShadow = true; tower.add(spire);
  const cross = kit.box(tower, [0.3, 2.2, 0.3], 0xd9d2c4, [0, 72.3, -4.5]);
  // belfry louvres + clock faces
  for (const s of [1, -1]) {
    kit.box(tower, [0.3, 7, 4.6], 0x3c434a, [s * 4.25, 53, -4.5]);
  }
  kit.box(tower, [5.6, 7, 0.3], 0x3c434a, [0, 53, -0.62]);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), kit.mat(0xf6f1e4)); clock.position.set(0, 47.5, 0.05); tower.add(clock);
  const hand = kit.box(tower, [0.18, 1.4, 0.1], 0x222222, [0, 47.5, 0.12], { center: true });
  // front tall column strips on the tower face (the "organ pipes")
  for (let i = -2; i <= 2; i++) {
    const h = 44 - Math.abs(i) * 3;
    const m = kit.box(G, [1.6, h, 1.4], 0, [i * 2.0, 0, 0.3], { material: matConcrete });
    cols.push({ mesh: m, x: i * 2.0, h, side: 0, k: Math.abs(i) * 0.05 });
  }
  // stepped wings of columns descending outward on both sides
  const steps = [];
  for (let n = 0; n < 11; n++) steps.push({ x: TOWER_W / 2 + 1.1 + n * 2.3, h: 40 - n * 3.0 });
  for (const side of [1, -1]) steps.forEach((s, n) => {
    const m = kit.box(G, [2.2, s.h, 6], 0, [side * s.x, 0, -2.6], { material: matConcrete });
    cols.push({ mesh: m, x: side * s.x, h: s.h, side, k: 0.12 + n * 0.07 });
  });
  // entrance (dark door + canopy)
  const door = kit.box(G, [3.4, 5.4, 0.3], 0x3a2f2a, [0, 0, 1.1]);
  kit.box(G, [5, 0.5, 2.2], 0xd9d2c4, [0, 6, 1.2]);
  // nave: long hall behind the tower, pitched roof, lancet windows, apse
  const nave = new THREE.Group(); nave.position.z = -9; G.add(nave);
  const NL = 60, NW = 26, NH = 20;
  kit.box(nave, [NW, NH, NL], 0, [0, 0, -NL / 2], { material: matConcrete });
  const roof = new THREE.Mesh(gableGeo(NL, NW + 1, 9), kit.mat(0x5b6168)); roof.rotation.y = Math.PI / 2; roof.position.set(0, NH, -NL / 2); roof.castShadow = true; nave.add(roof);
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) kit.box(nave, [0.3, 11, 2.2], 0x6f8ea5, [s * (NW / 2 + 0.05), 4, -6 - i * 6]);
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(NW / 2, NW / 2, NH - 2, 12, 1, false, 0, Math.PI), matConcrete);
  apse.rotation.y = Math.PI / 2; apse.position.set(0, (NH - 2) / 2, -NL); apse.castShadow = apse.receiveShadow = true; nave.add(apse);
  shaft.castShadow = true;
  return { group: G, cols, tower, nave, NL, NW, NH, TOP, clockHand: hand, door, cross };
}
