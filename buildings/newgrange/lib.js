// Newgrange helpers. withFollow / inst / stoneGeo / boulderGeo / sledge / haulTeam / liveLabel are copied
// from stonehenge/lib.js (which copied them from copenhill and louvre-pyramid). withHud and beam are new.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// Screen-anchored overlays (titles, counters, bubbles). Each item: {s: sprite, x, y (NDC of the sprite's
// anchor), h (height in NDC units, full frame = 2), k (pop 0..1)}. Placed after the camera moves each frame,
// so they never drift into the caption band.
export function withHud(dir) {
  const items = [];
  const base = dir.apply.bind(dir);
  const r = new THREE.Vector3(), u = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    const i = base(t), cam = dir.cam;
    cam.updateMatrixWorld();
    r.setFromMatrixColumn(cam.matrixWorld, 0); u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(f);
    const d = 5, hh = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    for (const it of items) {
      const s = it.s;
      if (!it.on || it.k <= 0.001) { s.visible = false; continue; }
      s.visible = true;
      const aspect = s.userData.aspect;
      const H = it.h * hh * it.k;               // world height
      s.scale.set(H * aspect, H, 1);
      s.position.copy(cam.position).addScaledVector(f, d).addScaledVector(r, it.x * hh).addScaledVector(u, it.y * hh);
      if (s.parent && s.parent.isScene !== true) s.parent.worldToLocal(s.position);
    }
    return i;
  };
  dir.hud = (s, x, y, h) => {
    s.userData.aspect = s.scale.x / s.scale.y; s.material.depthTest = false; s.renderOrder = 10;
    const it = { s, x, y, h, k: 0, on: false }; items.push(it); s.visible = false; return it;
  };
  return dir;
}

// instanced boxes/meshes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function inst(parent, material, list, geo, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Rough dressed stone: box w x h x d with its base at y=0, jittered vertices and a slight taper.
export function stoneGeo(w, h, d, r, rough = 0.12, taper = 0.88) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 3, 2); g.translate(0, h / 2, 0);
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, [(r() - 0.5) * rough * w, (r() - 0.5) * rough * 0.6 * h * 0.15, (r() - 0.5) * rough * d]);
    const [jx, jy, jz] = seen.get(k), y = p.getY(i), tp = 1 - (1 - taper) * (y / h);
    p.setXYZ(i, p.getX(i) * tp + jx, y + (y > 0.01 ? jy : 0), p.getZ(i) * tp + jz);
  }
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
}

// Boulder (lumpy icosahedron), base near y=0
export function boulderGeo(s, r) {
  const g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, 0.75 + r() * 0.45);
    const f = seen.get(k); p.setXYZ(i, p.getX(i) * f * 1.1, p.getY(i) * f * 0.8, p.getZ(i) * f);
  }
  g.translate(0, s * 0.6, 0); g.computeVertexNormals(); return g;
}

// Wooden sledge: two runners + cross bars, length along local z. Top at y = 0.55
export function sledge(kit, parent, len = 7, w = 2.6, color = 0x8a6440) {
  const g = new THREE.Group(); parent.add(g);
  for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) kit.box(g, [0.4, 0.35, len], color, [x, 0, 0]);
  for (let z = -len / 2 + 0.5; z <= len / 2 - 0.4; z += 1.1) kit.box(g, [w, 0.2, 0.35], 0x9c7448, [0, 0.35, z]);
  return g;
}

// Haul team: two ropes of n people walking toward local +z. Returns {group, people, ropes, update(t, moving)}
export function haulTeam(kit, parent, n = 10, spacing = 1.25, gap = 1.6, start = 2.5) {
  const g = new THREE.Group(); parent.add(g);
  const people = [], ropes = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const p = kit.person(g, [side * gap + (i % 2 ? 0.35 : -0.35) * side, 0, start + i * spacing], 1);
      p.userData.i = i; p.userData.side = side; people.push(p);
    }
    ropes.push(kit.rod(g, [side * 0.8, 0.9, 0], [side * gap, 1.1, start + (n - 1) * spacing + 0.4], 0.06, 0xc9a56a));
  }
  const update = (t, moving = true) => people.forEach((p, k) => {
    const ph = t * 7 + k * 1.3;
    p.position.y = moving ? Math.abs(Math.sin(ph)) * 0.12 : 0;
    p.rotation.x = moving ? 0.32 + Math.sin(ph) * 0.05 : 0.05;
  });
  return { group: g, people, ropes, update };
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

// A sheet of sunlight: a box sheared along a sloping ray, running along -z.
// set(z0, z1, yTop, yBot, slope, hw): top/bottom edges start at yTop/yBot at z0 and drop by slope per metre.
export function beam(parent, material) {
  const pos = new Float32Array(8 * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex([0, 1, 2, 2, 1, 3, 4, 6, 5, 5, 6, 7, 0, 4, 1, 1, 4, 5, 2, 3, 6, 6, 3, 7, 0, 2, 4, 4, 2, 6, 1, 5, 3, 3, 5, 7]);
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.renderOrder = 6; parent.add(m);
  m.userData.set = (z0, z1, yTop, yBot, slope, hw) => {
    const d = z0 - z1, P = [];
    for (const [z, dy] of [[z0, 0], [z1, slope * d]])
      for (const x of [-hw, hw]) for (const y of [yTop - dy, yBot - dy]) P.push([x, y, z]);
    // order: z0: (-hw,top) (-hw,bot) (hw,top) (hw,bot) ; z1 same
    P.forEach((p, i) => pos.set(p, i * 3)); g.attributes.position.needsUpdate = true; g.computeBoundingSphere();
  };
  return m;
}
