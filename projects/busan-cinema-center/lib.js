// Busan Cinema Center helpers: the Big Roof (segmented so it can bend / tilt / glow), the Double Cone,
// the red-carpet ramp, an animated outdoor-screen texture, rain and mountains.
import * as THREE from 'three';

// ---- dimensions (metres) ----
export const ROOF = { CX: 45, x0: -40, x1: 123, Y: 32, TH: 3.5, N: 17, CANT: 85 };
ROOF.SEGW = (ROOF.x1 - ROOF.x0) / ROOF.N;

// Big Roof. Local x is measured from the cone (CX); the cantilever runs to local x = -85.
// Returns {pivot, group, segs, leds, setCamber(c), setLED(fn), setSteel(bool), topY(localX)}
export function bigRoof(kit, scene, P) {
  const { N, SEGW, TH, CX } = ROOF;
  const pivot = new THREE.Group(); pivot.position.set(75, ROOF.Y, 0); scene.add(pivot);   // seesaw pivot at the building edge
  const group = new THREE.Group(); group.position.set(CX - 75, 0, 0); pivot.add(group);
  const white = kit.mat(0xf1f0ec, { unique: true, roughness: 0.6 });
  const steel = kit.mat(0x8e959c, { unique: true, roughness: 0.5, metalness: 0.3 });
  const glass = kit.mat(0x2f3a46, { roughness: 0.3 });
  const ledGeo = new THREE.BoxGeometry(2.4, 0.25, 2.4);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const trussMat = kit.mat(0xb04a2a, { roughness: 0.5 });
  const segs = [], ledList = [];
  for (let i = 0; i < N; i++) {
    const lx = ROOF.x0 - CX + SEGW * (i + 0.5);
    const k = i / (N - 1), w = 44 + 16 * k, zo = Math.sin(i * 1.3) * 2.2;
    const g = new THREE.Group(); group.add(g);
    const body = kit.box(g, [SEGW + 0.05, TH, w], 0, [0, 0, zo], { material: white, center: true });
    kit.box(g, [SEGW + 0.1, 0.3, w - 2], 0, [0, -TH / 2 - 0.1, zo], { material: glass, center: true });
    kit.box(g, [SEGW + 0.1, 0.9, 0.6], 0xd6d4ce, [0, TH / 2, zo + w / 2], { center: true });      // edge fascia
    kit.box(g, [SEGW + 0.1, 0.9, 0.6], 0xd6d4ce, [0, TH / 2, zo - w / 2], { center: true });
    // LED grid on the underside
    const rows = Math.floor((w - 4) / 5.2), cols = 2;
    const im = new THREE.InstancedMesh(ledGeo, ledMat, rows * cols);
    const d = new THREE.Object3D(); let n = 0;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      d.position.set((c - 0.5) * SEGW / 2, -TH / 2 - 0.3, zo + (r - (rows - 1) / 2) * 5.2); d.updateMatrix(); im.setMatrixAt(n, d.matrix);
      ledList.push({ im, n, x: lx + (c - 0.5) * SEGW / 2, z: zo + (r - (rows - 1) / 2) * 5.2 }); n++;
    }
    im.setColorAt(0, new THREE.Color(0)); g.add(im);
    // construction truss (diagonals on top)
    const truss = new THREE.Group(); g.add(truss);
    for (const zz of [-w / 2 + 3, 0, w / 2 - 3]) {
      kit.rod(truss, [-SEGW / 2, TH / 2, zo + zz], [SEGW / 2, TH / 2 + 2.5, zo + zz], 0.3, 0, { material: trussMat });
      kit.rod(truss, [-SEGW / 2, TH / 2 + 2.5, zo + zz], [SEGW / 2, TH / 2 + 2.5, zo + zz], 0.3, 0, { material: trussMat });
    }
    truss.visible = false;
    segs.push({ g, lx, body, im, truss, w, zo });
  }
  const off = (x, c) => (x < 0 ? c * (x / ROOF.CANT) ** 2 : 0);
  const slope = (x, c) => (x < 0 ? 2 * c * x / ROOF.CANT ** 2 : 0);
  let camber = 0;
  const setCamber = c => { camber = c; segs.forEach(s => { s.g.position.set(s.lx, off(s.lx, c), 0); s.g.rotation.z = Math.atan(slope(s.lx, c)); }); };
  setCamber(0);
  const col = new THREE.Color();
  const setLED = fn => { for (const L of ledList) { fn(L.x, L.z, col); L.im.setColorAt(L.n, col); } segs.forEach(s => (s.im.instanceColor.needsUpdate = true)); };
  const setSteel = on => segs.forEach(s => { s.body.material = on ? steel : white; s.truss.visible = on; });
  const topY = lx => pivot.position.y + TH / 2 + off(lx, camber);
  return { pivot, group, segs, setCamber, setLED, setSteel, topY, off };
}

// Double Cone: an hourglass steel lattice; returns {group, radiusAt(y)}
const CONE_PTS = [[13, 0], [9, 6], [5.2, 14], [6, 18], [10, 25], [15, 30.4]];
export function coneRadius(y) {
  for (let i = 1; i < CONE_PTS.length; i++) if (y <= CONE_PTS[i][1]) {
    const [r0, y0] = CONE_PTS[i - 1], [r1, y1] = CONE_PTS[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0);
  }
  return CONE_PTS[CONE_PTS.length - 1][0];
}
export function doubleCone(kit, scene, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const geo = new THREE.LatheGeometry(CONE_PTS.map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const shell = new THREE.Mesh(geo, kit.mat(0x9fb7c9, { roughness: 0.25, metalness: 0.2 })); shell.castShadow = shell.receiveShadow = true; g.add(shell);
  const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x4a545e, wireframe: true })); wire.scale.setScalar(1.01); g.add(wire);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 30, 10), kit.mat(0xd9d4cb)); core.position.y = 15; g.add(core);
  return g;
}

// Spiral red-carpet ramp around the cone. Returns {group, parts:[{m,u}], at(u)->Vector3}
export function ramp(kit, scene, [cx, cz]) {
  const g = new THREE.Group(); scene.add(g); const parts = [], M = 64;
  const at = u => { const a = 0.4 + u * 2.4 * Math.PI, y = 0.3 + u * 20, r = coneRadius(y) + 3.4; return { p: new THREE.Vector3(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r), a, r }; };
  for (let i = 0; i < M; i++) {
    const u = (i + 0.5) / M, { p, a, r } = at(u), len = r * (2.4 * Math.PI / M) * 1.2;
    const s = new THREE.Group(); s.position.copy(p); s.rotation.y = a; g.add(s);
    kit.box(s, [len, 0.4, 3.6], 0x9e1028, [0, -0.4, 0]);
    kit.box(s, [len, 0.12, 2.6], 0xc8102e, [0, 0, 0]);
    kit.box(s, [len, 1.0, 0.15], 0xe9e5dc, [0, 0, 1.8]);
    parts.push({ m: s, u });
  }
  return { group: g, parts, at: u => at(u).p };
}

// Animated "movie" on the outdoor screen (a little car driving at sunset)
export function movieTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (t, mode = 0) => {
    if (mode === 1) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('BIFF', 128, 78); tex.needsUpdate = true; return; }
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#3a2a6a'); gr.addColorStop(0.6, '#ff8a4a'); gr.addColorStop(1, '#ffd27a');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(180, 70 + Math.sin(t * 0.7) * 6, 22, 0, 7); g.fill();
    g.fillStyle = '#2a1f3a'; for (let i = 0; i < 9; i++) { const x = ((i * 40 - t * 60) % 300 + 300) % 300 - 30; g.fillRect(x, 60 - (i % 3) * 14, 26, 70); }
    g.fillStyle = '#1b1426'; g.fillRect(0, 100, 256, 28);
    const cx = ((t * 70) % 320) - 40; g.fillStyle = '#e8402f'; g.fillRect(cx, 88, 40, 12); g.fillRect(cx + 8, 80, 22, 10);
    g.fillStyle = '#111'; g.beginPath(); g.arc(cx + 9, 101, 5, 0, 7); g.arc(cx + 31, 101, 5, 0, 7); g.fill();
    tex.needsUpdate = true;
  };
  draw(0); return { tex, draw };
}

// Rain: instanced streaks in a box; update(t) animates them
export function rain(scene, [x0, z0, x1, z1], n = 900, seed = 1) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), new THREE.MeshBasicMaterial({ color: 0xa9bccc, transparent: true, opacity: 0.85 }), n);
  scene.add(im); im.frustumCulled = false;
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const drops = []; for (let i = 0; i < n; i++) drops.push([x0 + r() * (x1 - x0), r() * 60, z0 + r() * (z1 - z0), 26 + r() * 10]);
  const d = new THREE.Object3D();
  const update = t => { drops.forEach(([x, y, z, v], i) => { d.position.set(x, ((y - t * v) % 60 + 60) % 60, z); d.rotation.z = 0.12; d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; };
  return { im, update };
}

export function mountain(kit, scene, [x, z], r, h, color = 0x7f9c7a) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), kit.mat(color, { roughness: 1 }));
  m.position.set(x, h / 2 - 2, z); m.rotation.y = x * 0.01; scene.add(m); return m;
}

// Follow-camera shots (pattern copied from copenhill/lib.js): shot.fn(t, u) -> {pos, look}; punch FOV still applies.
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
