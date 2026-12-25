// Green School Bali helpers: follow-camera shots, bamboo culms with node bands, thatch, spiral roof ribbon,
// palms, scooters, Balinese village houses.
import * as THREE from 'three';

// Shots with fn(t, u) -> {pos, look} (punch FOV still applies). Same idea as other projects' follow shots.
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

// Bamboo skin: tan with dark node rings, repeats every NODE metres along the culm.
export const NODE = 0.45;
export function bambooTexture(base = '#d8b46a', dark = '#7d6232') {
  const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, base); gr.addColorStop(1, '#c9a35a');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 64);
  g.fillStyle = dark; g.fillRect(0, 0, 16, 6);
  g.fillStyle = '#ecd59a'; g.fillRect(0, 6, 16, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function thatchTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b89a5c'; g.fillRect(0, 0, 128, 128);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 420; n++) {
    const x = r() * 128, y = r() * 128, l = 10 + r() * 26;
    g.strokeStyle = ['#a1834a', '#cdb172', '#8f733e', '#d9c184'][n % 4]; g.lineWidth = 1 + r() * 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y + l); g.stroke();
  }
  for (let y = 0; y < 128; y += 32) { g.fillStyle = 'rgba(70,50,20,0.35)'; g.fillRect(0, y + 28, 128, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// Culm geometry: base at origin, along +y, UV v scaled so node rings repeat every NODE metres.
export function culmGeo(len, r, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r * 1.05, len, seg, 1); g.translate(0, len / 2, 0);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / NODE);
  return g;
}
// Culm between two points
export function culm(parent, a, b, r, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = new THREE.Mesh(culmGeo(len, r), material); m.castShadow = true; m.receiveShadow = true;
  m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.userData.len = len; parent.add(m); return m;
}

// Spiral ("nautilus") roof: a thatch band wound up a cone. Outer eave edge follows a conical helix.
export function spiralRoofGeo({ R0 = 14, y0 = 9, H = 22, turns = 2.4, N = 220 } = {}) {
  const pos = [], uv = [], idx = [];
  const rad = s => R0 * Math.pow(1 - s, 0.85) + 0.35;
  const hgt = s => y0 + (H - y0) * Math.pow(s, 0.9);
  const pitch = (H - y0) / turns;
  for (let i = 0; i <= N; i++) {
    const s = i / N, a = s * turns * Math.PI * 2;
    const r = rad(s), y = hgt(s);
    const ri = Math.max(0.15, r * 0.5), yi = Math.min(H + 0.6, y + pitch * 1.0);
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.push(r * ca, y, r * sa, ri * ca, yi, ri * sa);
    const u = s * turns * 6; uv.push(u, 0, u, 1.6);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData = { N, rad, hgt, turns };
  return g;
}
// Dark trim tube along the spiral's outer eave edge (makes the spiral read)
export function spiralEdgeGeo(roofGeo, TS = 260) {
  const { rad, hgt, turns } = roofGeo.userData, pts = [];
  for (let i = 0; i <= 120; i++) { const s = i / 120, a = s * turns * Math.PI * 2; pts.push(new THREE.Vector3(rad(s) * Math.cos(a), hgt(s), rad(s) * Math.sin(a))); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), TS, 0.28, 6, false); g.userData.TS = TS; return g;
}

// Coconut palm
export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const lean = 0.12 + (seed % 5) * 0.03, dir = seed * 1.7;
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 9, 6), kit.mat(0x8a6f50)); tr.position.y = 4.5; tr.castShadow = true;
  const top = new THREE.Group(); top.position.set(Math.cos(dir) * 9 * lean, 9, Math.sin(dir) * 9 * lean);
  tr.position.x = top.position.x / 2; tr.position.z = top.position.z / 2; tr.rotation.z = -lean * Math.cos(dir); tr.rotation.x = lean * Math.sin(dir);
  g.add(tr, top);
  for (let k = 0; k < 7; k++) {
    const f = new THREE.Group(); f.rotation.y = k * Math.PI * 2 / 7; top.add(f);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.9), kit.mat(0x5f9a45)); leaf.position.x = 2; leaf.rotation.z = -0.45; leaf.castShadow = true; f.add(leaf);
  }
  g.userData.top = top; return g;
}

// Motor scooter with rider (faces +x)
export function scooter(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.6, 0.45, 0.4], color, [0, 0.35, 0]);
  kit.box(g, [0.15, 0.9, 0.15], 0x333333, [0.7, 0.5, 0]);
  kit.box(g, [0.1, 0.08, 0.7], 0x333333, [0.7, 1.35, 0]);
  for (const x of [0.65, -0.6]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 10), kit.mat(0x1d1d1d)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, 0); g.add(w); }
  kit.person(g, [-0.15, 0.55, 0], 0.95);
  parent.add(g); return g;
}

// Balinese house: plaster/brick walls + steep dark roof
export function baliHouse(kit, parent, [x, z], rot = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s); parent.add(g);
  kit.box(g, [7, 3, 5], [0xe9dcc4, 0xc9744a, 0xeadfcf][Math.abs(Math.round(x + z)) % 3], [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.6, 4), kit.mat(0x5b3b2a)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.9); roof.position.y = 4.8; roof.castShadow = true; g.add(roof);
  return g;
}
