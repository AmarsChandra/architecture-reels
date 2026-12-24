// Metropol Parasol (Las Setas), Plaza de la Encarnación, Seville — J. Mayer H. with Arup, 2011 — scene + shot list.
// Scale: 1 unit ≈ 1 m. The waffle canopy is built from timber slices cut between a computed top and bottom surface.
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const N = S.length;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const r0 = rng(61);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- the old town and the plaza ----------------
  const PX = 46, PZ = 30; // half size of the ruins pit
  const pave = 0xd8ccb4;
  // plaza ground with a hole for the ruins pit
  kit.box(scene, [600, 0.4, 600 / 2 - PZ], pave, [0, -0.4, -(PZ + (300 - PZ) / 2)]);
  kit.box(scene, [600, 0.4, 600 / 2 - PZ], pave, [0, -0.4, PZ + (300 - PZ) / 2]);
  kit.box(scene, [300 - PX, 0.4, 2 * PZ], pave, [-(PX + (300 - PX) / 2), -0.4, 0]);
  kit.box(scene, [300 - PX, 0.4, 2 * PZ], pave, [PX + (300 - PX) / 2, -0.4, 0]);
  const lidM = new THREE.MeshStandardMaterial({ color: pave, roughness: 0.95, transparent: true, opacity: 1 });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(2 * PX, 0.4, 2 * PZ), lidM); lid.position.set(0, -0.2, 0); lid.receiveShadow = true; scene.add(lid);
  // pit walls + floor
  const pit = new THREE.Group(); scene.add(pit);
  kit.box(pit, [2 * PX, 0.4, 2 * PZ], 0xb89a74, [0, -8.4, 0]);
  for (const [w, d, x, z] of [[2 * PX, 0.6, 0, -PZ], [2 * PX, 0.6, 0, PZ], [0.6, 2 * PZ, -PX, 0], [0.6, 2 * PZ, PX, 0]]) kit.box(pit, [w, 8.2, d], 0x9a8a74, [x, -8.2, z]);
  // the ruins: low walls, mosaic floors, columns, wells
  const ruins = new THREE.Group(); pit.add(ruins);
  const mosaicTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const cols = ['#c8502a', '#e8d8b0', '#3a5a8a', '#d8a040']; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = cols[(x + y * 3 + (x * y) % 3) % 4]; g.fillRect(x * 8, y * 8, 8, 8); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.NearestFilter; return tx; })();
  for (const [x, z, w, d] of [[-30, -14, 18, 14], [-6, -16, 16, 12], [18, -12, 20, 16], [-26, 12, 16, 16], [2, 12, 18, 14], [28, 14, 14, 12]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 2, d - 2), new THREE.MeshStandardMaterial({ map: mosaicTex, roughness: 0.8 })); m.rotation.x = -Math.PI / 2; m.position.set(x, -7.9, z); ruins.add(m);
    for (const [ww, dd, xx, zz] of [[w, 0.8, x, z - d / 2], [w, 0.8, x, z + d / 2], [0.8, d, x - w / 2, z], [0.8, d * 0.6, x + w / 2, z - d * 0.2]]) kit.box(ruins, [ww, 1.4 + r0() * 1.6, dd], 0xc8b494, [xx, -8.2, zz]);
  }
  for (let k = 0; k < 8; k++) kit.box(ruins, [1, 4, 1], 0xe8e0d0, [-40 + k * 11.5, -8.2, 0]);
  for (const [x, z] of [[-12, 0], [12, 24]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.4, 14, 1, true), kit.mat(0xa89070)); w.position.set(x, -7.5, z); ruins.add(w); }
  // old town blocks around the plaza
  const townCols = [0xf2ecdc, 0xf0d8a8, 0xe8c890, 0xf6f2ea, 0xe0b888];
  const town = (x0, z0, x1, z1) => { for (let x = x0; x < x1; x += 16) for (let z = z0; z < z1; z += 16) { if (r0() < 0.12) continue; const h = 9 + r0() * 9; kit.box(scene, [14, h, 14], townCols[Math.floor(r0() * 5)], [x + 8, 0, z + 8]); const rf = new THREE.Mesh(new THREE.ConeGeometry(10.5, 3.2, 4), kit.mat(0xb8603a)); rf.rotation.y = Math.PI / 4; rf.position.set(x + 8, h + 1.6, z + 8); scene.add(rf); } };
  town(-300, -300, 300, -70); town(-300, 70, 300, 300); town(-300, -70, -110, 70); town(110, -70, 300, 70);
  // a church tower in the distance (the cathedral's Giralda vibe, generic)
  kit.box(scene, [14, 80, 14], 0xe8c890, [-160, 0, -210]); kit.box(scene, [10, 14, 10], 0xf2ecdc, [-160, 80, -210]);

  // ---------------- S1 the plain market + garage ----------------
  const plain = new THREE.Group(); scene.add(plain); plain.visible = false;
  kit.box(plain, [60, 9, 34], 0xb8bcc0, [0, 0, 0]);
  for (let k = 0; k < 8; k++) kit.box(plain, [4.4, 3.2, 0.3], 0x3a4a5a, [-26 + k * 7.4, 3.5, 17.1]);
  const ramp = kit.box(plain, [10, 0.4, 26], 0x55585e, [-64, -2.2, 0]); ramp.rotation.x = 0; ramp.rotation.z = 0.18;
  const lblP = kit.label(plain, 'P', [-64, 9, 0], 9, { color: '#ffffff', stroke: '#2a5aa8' });

  // ---------------- the waffle canopy ----------------
  const CAPS = [[-56, -6, 22], [-30, 12, 22], [-4, -10, 22], [20, 10, 22], [44, -8, 22], [64, 10, 16]];
  const dists = (x, z) => CAPS.map(([cx, cz, r]) => [Math.hypot(x - cx, (z - cz) * 1.15), r]);
  const inside = (x, z) => dists(x, z).some(([d, r]) => d < r);
  const topY = (x, z) => { let b = 0; for (const [d, r] of dists(x, z)) b = Math.max(b, Math.max(0, 1 - (d / r) ** 2)); return 23 + 7 * b + 1.2 * Math.sin(x * 0.09) * Math.cos(z * 0.11); };
  const botY = (x, z) => { let f = 0, trunk = false; for (const [d, r] of dists(x, z)) { f = Math.max(f, Math.exp(-((d / (r * 0.4)) ** 2))); if (d < 3.6) trunk = true; } return trunk ? 0 : 21.5 - 15 * f; };
  const woodM = new THREE.MeshStandardMaterial({ color: 0xf0e6cc, roughness: 0.7 });
  const trunkM = new THREE.MeshStandardMaterial({ color: 0xf0e6cc, roughness: 0.7 });
  const canopy = new THREE.Group(); scene.add(canopy); canopy.visible = false;
  const slices = [];
  const mkSlice = (axis, c) => {
    const step = 1.25, lo = axis === 'x' ? -42 : -82, hi = -lo;
    let seg = [];
    const flush = () => {
      if (seg.length > 2) {
        const sh = new THREE.Shape(); seg.forEach(([u, top], k) => (k ? sh.lineTo(u, top) : sh.moveTo(u, top))); for (let k = seg.length - 1; k >= 0; k--) sh.lineTo(seg[k][0], seg[k][2]);
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false });
        const trunkish = seg.some(s => s[2] === 0);
        const m = new THREE.Mesh(geo, trunkish ? trunkM : woodM); m.castShadow = true; m.receiveShadow = true;
        if (axis === 'x') { geo.rotateY(-Math.PI / 2); m.position.x = c; } else m.position.z = c;
        canopy.add(m); slices.push({ m, key: axis === 'x' ? c : (seg[0][0] + seg[seg.length - 1][0]) / 2 });
      }
      seg = [];
    };
    for (let u = lo; u <= hi; u += step) { const x = axis === 'x' ? c : u, z = axis === 'x' ? u : c; if (inside(x, z)) seg.push([u, topY(x, z), botY(x, z)]); else flush(); }
    flush();
  };
  for (let x = -80; x <= 82; x += 3.2) mkSlice('x', x);
  for (let z = -40; z <= 40; z += 3.2) mkSlice('z', z);
  // rooftop walkway
  const walkPts = []; for (let k = 0; k <= 80; k++) { const u = k / 80; const x = lerp(-70, 74, u), z = 10 * Math.sin(u * Math.PI * 3.2) - 2; walkPts.push(V(x, topY(x, z) + 1.2, z)); }
  const walkCurve = new THREE.CatmullRomCurve3(walkPts);
  const walk = new THREE.Mesh(new THREE.TubeGeometry(walkCurve, 200, 1.1, 6, false), kit.mat(0x8a8e94)); walk.scale.y = 1; canopy.add(walk);
  const walkers = []; for (let k = 0; k < 10; k++) { const p = kit.person(scene, [0, 0, 0], 1.6); p.visible = false; walkers.push(p); }
  // market podium + shady plaza level
  const podium = new THREE.Group(); scene.add(podium); podium.visible = false;
  const podM = new THREE.MeshStandardMaterial({ color: 0xc8b89a, roughness: 0.8 });
  kit.box(podium, [64, 6, 40], 0, [0, 0, 0], { material: podM });
  for (let k = 0; k < 9; k++) kit.box(podium, [5, 3.6, 0.3], 0x3a4a5a, [-28 + k * 7, 1, 20.1]);
  const stalls = new THREE.Group(); podium.add(stalls); for (let k = 0; k < 10; k++) { const c = [0xd84a2a, 0xf2c040, 0x5aa04a][k % 3]; kit.box(stalls, [4, 1.2, 3], c, [-24 + (k % 5) * 12, 0.4, k < 5 ? -8 : 8]); }
  // inspiration props
  const ficus = new THREE.Group(); scene.add(ficus); ficus.position.set(-80, 0, 46); ficus.visible = false;
  kit.rod(ficus, [0, 0, 0], [0, 14, 0], 3, 0x7a5a3a); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const s = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12), kit.mat(0x4a8a3a)); s.position.set(Math.cos(a) * 9, 18 + (k % 2) * 3, Math.sin(a) * 9); s.scale.y = 0.6; ficus.add(s); }
  const vault = new THREE.Group(); scene.add(vault); vault.position.set(80, 0, 46); vault.visible = false;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; const arc = new THREE.Mesh(new THREE.TorusGeometry(14, 0.9, 6, 24, Math.PI), kit.mat(0xe8e0d0)); arc.rotation.y = a; arc.position.y = 8; vault.add(arc); }
  for (const [x, z] of [[14, 0], [-14, 0], [0, 14], [0, -14], [10, 10], [-10, -10], [10, -10], [-10, 10]]) kit.box(vault, [1.4, 8, 1.4], 0xe8e0d0, [x, 0, z]);
  // little mushrooms Gus finds
  const shrooms = new THREE.Group(); scene.add(shrooms); shrooms.visible = false;
  const shroom = (p, s) => { const g = new THREE.Group(); g.position.copy(p); g.scale.setScalar(s); shrooms.add(g); kit.box(g, [0.5, 1.2, 0.5], 0xf6f0e0, [0, 0, 0]); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xd8302a)); cap.position.y = 1.1; g.add(cap); return g; };
  const GZ = -10, GX = -4; const PERCH = V(GX + 6, topY(GX + 6, GZ) + 0.1, GZ);
  shroom(V(GX + 8, topY(GX + 8, GZ - 1) + 0.1, GZ - 1), 1.3);

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblEmpty = L('SEVILLE', [0, 46, 0], 18, { color: '#ffffff' });
  const lblPlain = L('GARAGE + MARKET', [0, 30, 0], 12, { color: '#ffffff' });
  const lblRoman = L('ROMAN + MOORISH RUINS!', [0, 18, 0], 9, { color: '#ffd84a', stroke: '#6a3a1a' });
  const lbl6 = L('6 PARASOLS', [0, 50, 0], 18, { color: '#ffd84a' });
  const lblSetas = L('"LAS SETAS"', [0, 50, 0], 18, { color: '#ffffff', stroke: '#b8302a' });
  const lblCrush = L("DON'T CRUSH THE RUINS", [0, 44, 0], 9, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblWaffle = L('WAFFLE', [0, 44, 0], 14, { color: '#ffd84a' });
  const lblMuseum = L('MUSEUM', [0, -1, 34], 7, { color: '#ffd84a' });
  const lblMarket = L('MARKET', [0, 9, 26], 7, { color: '#ffffff' });
  const lblPlaza = L('SHADY PLAZA', [0, 24, 26], 7, { color: '#7ad0ff' });
  const lblVault = L('CATHEDRAL VAULTS', [0, 30, 46], 8, { color: '#ffffff' });
  const lblFicus = L('FICUS TREES', [0, 42, 46], 8, { color: '#7ae07a', stroke: '#1a3a1a' });
  const lbl28 = L('28 M UP', [30, 48, 10], 12, { color: '#ffd84a' });
  const lblTimber = L('GIANT TIMBER', [0, 62, 0], 18, { color: '#ffd84a' });
  const lbl2011 = L('FINISHED 2011', [0, 46, 0], 11, { color: '#ffffff' });
  const title = L('METROPOL PARASOL', [0, 62, 0], 18);
  const sub = L('J. MAYER H. · SEVILLE · 2011', [0, 50, 0], 8, { color: '#ffd84a' });
  const arrows = new THREE.Group(); scene.add(arrows); arrows.visible = false;
  for (const [x, z] of [[-40, 0], [-15, 2], [10, 0], [34, 0]]) { const a = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6, 12), kit.mat(0xff4a2e)); a.rotation.x = Math.PI; a.position.set(x, 34, z); arrows.add(a); kit.rod(arrows, [x, 37, z], [x, 44, z], 0.8, 0xff4a2e); }
  const dim = new THREE.Group(); scene.add(dim); dim.visible = false; kit.rod(dim, [30, 0, 22], [30, 28, 22], 0.4, 0xffd84a);
  const crowdG = new THREE.Group(); scene.add(crowdG); crowdG.visible = false; kit.crowd(crowdG, 40, [-60, 26, 60, 50], 0, 4);
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const gBub = kit.bubble(scene, 'Found one!', [0, 0, 0], 2); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  const iG = N - 4, iF = N - 3, iT = N - 2, iN = N - 1;
  const xs = slices.map(s => s.m.position.x || s.key);
  on(t => {
    setGolden(prog(t, T0(iF) - 0.3, 1.8));
    const teaser = t < T0(1) - 0.15;
    // S1 plain hall; S3 dig reveals the ruins
    plain.visible = !teaser && t < T0(3) + 0.6; if (plain.visible) pop(plain, t, T0(1), 0.6);
    const dig = teaser ? 0 : prog(t, T0(3) + 0.2, 0.8);
    lidM.opacity = 1 - dig; lid.visible = dig < 0.99; lidM.depthWrite = dig < 0.05;
    show(lblEmpty, t, T0(0) + 0.4, T0(1)); show(lblPlain, t, T0(1) + 0.4, T0(2) + 0.6); show(lblRoman, t, T0(3) + 0.9, T0(5));
    // S5 the canopy grows slice by slice from west to east
    canopy.visible = teaser || t >= T0(5) + 0.3;
    const grow = teaser ? 1 : prog(t, T0(5) + 0.3, D(5) * 0.8);
    slices.forEach((s, k) => { const x = xs[k]; const u = Math.max(0, Math.min(1, grow * 1.25 * 170 / 20 - (x + 85) / 20)); s.m.scale.y = Math.max(0.001, ease.out(u)); s.m.visible = u > 0.001; });
    walk.visible = grow > 0.98;
    show(lbl6, t, T0(5) + D(5) * 0.6, T0(6)); show(lblSetas, t, T0(6) + 0.3, T0(7));
    // S7 weight vs ruins; S8 trunks glow
    show(arrows, t, T0(7) + 0.3, T0(8)); arrows.position.y = -Math.abs(Math.sin(t * 4)) * 3; show(lblCrush, t, T0(7) + 0.5, T0(8));
    const tg = t >= T0(8) && t < T0(9) ? 1 : 0; trunkM.color.set(tg ? 0xffd84a : 0xf0e6cc); trunkM.emissive.set(tg ? 0x332200 : 0x000000);
    show(lblWaffle, t, T0(8) + D(8) * 0.5, T0(9));
    // S10 stack: museum / market / plaza
    podium.visible = !teaser && t >= T0(10) + 0.2 || t >= T0(11); if (podium.visible && t < T0(11)) pop(podium, t, T0(10) + 0.2, 0.6);
    if (teaser) podium.visible = true;
    show(lblMuseum, t, T0(10) + 0.4, T0(11)); show(lblMarket, t, T0(10) + D(10) * 0.4, T0(11)); show(lblPlaza, t, T0(10) + D(10) * 0.65, T0(11));
    // S11 inspirations
    show(ficus, t, T0(11) + D(11) * 0.45, T0(12)); show(vault, t, T0(11) + 0.2, T0(12));
    show(lblVault, t, T0(11) + 0.4, T0(12)); show(lblFicus, t, T0(11) + D(11) * 0.5, T0(12));
    // S12 walkway people
    walkers.forEach((w, k) => { w.visible = t >= T0(12) || teaser; if (!w.visible) return; const u = ((t * 0.025) + k / walkers.length) % 1; const p = walkCurve.getPointAt(u); w.position.set(p.x, p.y + 1.0, p.z); });
    show(lbl28, t, T0(12) + D(12) * 0.4, T0(13)); show(dim, t, T0(12) + D(12) * 0.35, T0(13));
    vis(crowdG, t, T0(10), 1e9); if (teaser) crowdG.visible = true;
    // Gus
    show(shrooms, t, T0(iG), T0(iF));
    let gOn = false;
    if (t >= T0(iG) && t < T0(iF)) { gOn = true; const k = prog(t, T0(iG), D(iG) * 0.4, ease.out); gus.position.copy(PERCH).add(V(-(1 - k) * 14, (1 - k) * 8, (1 - k) * 10)); gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(iN) - 0.2) { gOn = true; gus.position.copy(PERCH); gus.rotation.set(0, Math.sin(t * 2) * 0.5, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 2.6, gus.position.z); show(gBub, t, T0(iG) + D(iG) * 0.5, T0(iF));
    next.position.set(gus.position.x, gus.position.y + 2.6, gus.position.z); show(next, t, T0(iN) + 0.3, 1e9);
    show(lblTimber, t, T0(iF) + D(iF) * 0.4, T0(iT)); show(lbl2011, t, T0(iF) + D(iF) * 0.2, T0(iT));
    show(title, t, T0(iT) + 0.3, T0(iN)); show(sub, t, T0(iT) + 0.8, T0(iN));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); return { pos: [lerp(-200, -40, k), lerp(90, 34, k), lerp(160, 90, k)], look: [lerp(-40, 0, k), lerp(10, 18, k), 0] }; });
  orb(T0(1), [0, 0, 0], 100, 75, 30, 55, 1.3, -0.9, 6);
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(-95, -42, u), lerp(3, 6, u), lerp(52, 26, u)], look: [0, 6, 0] }));
  orb(T0(3), [0, -6, 0], 80, 58, 52, 30, -1.1, 1.1, -8);
  orb(T0(4), [0, 0, 0], 110, 90, 62, 40, 0.9, -0.8, 10);
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-150, 60, k), lerp(50, 60, k), lerp(110, 120, k)], look: [lerp(-50, 20, k), 18, 0] }; });
  orb(T0(6), [0, 0, 0], 120, 95, 34, 48, -1.0, 1.1, 20);
  orb(T0(7), [0, 0, 0], 105, 80, 52, 34, 1.1, -0.9, 10);
  dir.follow(T0(8), (t, u) => { const a = -1.0 + 2.6 * u; return { pos: [-4 + Math.sin(a) * 24, lerp(4, 8, u), -10 + Math.cos(a) * 24], look: [-4, 22, -10] }; });
  orb(T0(9), [0, 0, 0], 95, 80, 38, 30, -0.5, 0.5, 14);
  orb(T0(10), [0, 0, 0], 100, 85, 38, 28, 0.6, -0.6, 2);
  orb(T0(11), [0, 0, 20], 170, 140, 50, 40, -0.5, 0.5, 20);
  dir.follow(T0(12), (t, u) => { const p = walkCurve.getPointAt(0.15 + 0.5 * u), q = walkCurve.getPointAt(Math.min(1, 0.22 + 0.5 * u)); return { pos: [p.x - 6, p.y + 7, p.z + 14], look: [q.x, q.y + 1, q.z] }; });
  dir.follow(T0(iG), (t, u) => { const a = 0.6 - 1.4 * u, r = lerp(18, 8, u); return { pos: [PERCH.x + Math.sin(a) * r, PERCH.y + lerp(7, 2.4, u), PERCH.z + Math.cos(a) * r], look: [PERCH.x, PERCH.y + 0.8, PERCH.z] }; });
  orb(T0(iF), [0, 0, 0], 160, 130, 34, 55, 1.2, -0.3, 18);
  orb(T0(iT), [0, 0, 0], 150, 140, 40, 46, -0.4, 0.3, 22, { ease: ease.inOut, drift: 0 });
  dir.follow(T0(iN), (t, u) => { const a = 0.6 - 2.6 * u; return { pos: [PERCH.x + Math.sin(a) * 7, PERCH.y + 2.4, PERCH.z + Math.cos(a) * 7], look: [PERCH.x, PERCH.y + 0.9, PERCH.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.4, T0(1) + 0.4, T0(3) + 0.9, T0(5) + D(5) * 0.6, T0(6) + 0.3, T0(7) + 0.5, T0(8) + D(8) * 0.5, T0(10) + 0.4, T0(11) + 0.4, T0(12) + D(12) * 0.4, T0(iG) + D(iG) * 0.5, T0(iT) + 0.3, T0(iN) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.2, type: 'thud' }); sfx.push({ t: T0(5) + 0.4, type: 'ding' }); sfx.push({ t: T0(iF) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
