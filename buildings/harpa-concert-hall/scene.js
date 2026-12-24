// Harpa, Reykjavik — Henning Larsen Architects + Olafur Eliasson, 2011 — scene + shot list.
// Scale: 1 unit ≈ 1 m. The harbour (sea) is −Z, the city is +Z. Main hall block A rises out of the low wing B.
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
  const r0 = rng(31);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp01 = x => Math.max(0, Math.min(1, x));

  // sentence indices
  const iHarb = 0, iBox = 1, iProb = 2, iCrash = 3, iSkel = 4, iTrick = 5, iRe = 6, iFun = 7, iGlass = 8, iQuasi = 9,
    iDull = 10, iCol = 11, iNight = 12, iLed = 13, iRed = 14, iAward = 15, iFin = 16, iLant = 17, iGus = 18, iOut = N - 1;

  // ---------------- land, harbour, mountains, city ----------------
  kit.plane(scene, [1800, 900], 0x9aa0a2, [0, 0, 410]);
  kit.water(scene, [1800, 900], [0, -0.5, -490]);
  kit.box(scene, [1800, 1.2, 3], 0x6a6e72, [0, -0.4, -40]);
  kit.box(scene, [180, 0.3, 50], 0xcfcac0, [0, 0, 62]);
  kit.box(scene, [1800, 0.2, 14], 0x4a4d52, [0, 0.05, 105]);
  for (let k = 0; k < 60; k++) kit.box(scene, [4, 0.05, 0.4], 0xf2f2f2, [-900 + k * 30, 0.2, 105]);
  kit.city(scene, [-700, 170, 700, 520], { seed: 5, minH: 6, maxH: 24, cell: 26, fill: 0.6 });
  kit.city(scene, [-700, -20, -200, 160], { seed: 8, minH: 6, maxH: 20, cell: 26, fill: 0.55 });
  kit.city(scene, [200, -20, 700, 160], { seed: 14, minH: 6, maxH: 20, cell: 26, fill: 0.55 });
  const snowM = kit.mat(0xf4f6f8), rockM = kit.mat(0x6e7c8a);
  for (let k = 0; k < 9; k++) {
    const x = -640 + k * 160 + r0() * 40, h = 90 + r0() * 70, w = 170 + r0() * 60;
    const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 7), rockM); m.position.set(x, h / 2 - 2, -470 - r0() * 60); m.scale.z = 0.5; scene.add(m);
    const c = new THREE.Mesh(new THREE.ConeGeometry(w * 0.32, h * 0.32, 7), snowM); c.position.set(x, h - h * 0.16 - 1, m.position.z); c.scale.z = 0.5; scene.add(c);
  }
  const boats = [0xc8302a, 0xf2f2f2, 0x3a6ab0].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [14, 3, 5], c, [0, -0.5, 0]); kit.box(g, [5, 3, 4], 0xf2f2f2, [-2, 2.5, 0]); g.userData.k = k; return g; });
  const cars = [0xc8302a, 0x3a6ab0, 0xf2f2f2, 0x222222, 0xf2b632].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, Math.PI / 2); g.userData.k = k; return g; });

  // ---------------- night / cloud sky dome ----------------
  const domeM = new THREE.MeshBasicMaterial({ color: 0x0a1430, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), domeM); dome.renderOrder = -1; scene.add(dome);
  const auroraM = new THREE.MeshBasicMaterial({ color: 0x30ff80, transparent: true, opacity: 0, side: THREE.DoubleSide, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const auroras = [0, 1, 2].map(k => { const g = new THREE.PlaneGeometry(700, 90, 60, 1); const m = new THREE.Mesh(g, auroraM); m.position.set(-80 + k * 90, 220 + k * 30, -420 + k * 40); m.rotation.x = 0.25; m.userData.base = g.attributes.position.array.slice(); m.userData.k = k; scene.add(m); return m; });

  // ---------------- the building ----------------
  const bodyM = new THREE.MeshStandardMaterial({ color: 0x2a343c, roughness: 0.35, metalness: 0.4, transparent: true, opacity: 1 });
  const body = new THREE.Group(); scene.add(body);
  const PB = [[-56, 38], [54, 31], [50, -36], [-52, -33]], HB = [22, 19, 19, 22];
  const PA = [[-33, 22], [31, 17], [29, -31], [-31, -28]], HA = [44, 36, 30, 41];
  const prism = (pts, hs, y0) => { const pos = [], n = pts.length, P = (i, y) => [pts[i][0], y, pts[i][1]]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; pos.push(...P(i, y0), ...P(j, y0), ...P(j, hs[j]), ...P(i, y0), ...P(j, hs[j]), ...P(i, hs[i])); } for (let i = 1; i < n - 1; i++) pos.push(...P(0, hs[0]), ...P(i, hs[i]), ...P(i + 1, hs[i + 1])); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
  bodyM.side = THREE.DoubleSide;
  body.add(new THREE.Mesh(prism(PB, HB, 0), bodyM)); body.add(new THREE.Mesh(prism(PA, HA, 0), bodyM));
  // Eldborg, the red main hall, hidden inside block A
  const hall = new THREE.Group(); scene.add(hall); hall.visible = false;
  const redM = kit.mat(0xc0281e, { roughness: 0.7 });
  kit.box(hall, [36, 30, 32], 0xc0281e, [0, 2, -6]).material = redM;
  kit.box(hall, [20, 2, 8], 0x3a2a20, [0, 4, -18]);
  // quasi-brick facade: hex cells on every face but the north
  const cells = [];
  const R = 1.8, CW = R * Math.sqrt(3), RH = 1.5 * R;
  const faceEdge = (pts, hs, k, y0) => {
    const n0 = pts.length, q = (k + 1) % n0; const cx = pts.reduce((s, p) => s + p[0], 0) / n0, cz = pts.reduce((s, p) => s + p[1], 0) / n0;
    const a3 = V(pts[k][0], y0, pts[k][1]), b3 = V(pts[q][0], y0, pts[q][1]); const u = b3.clone().sub(a3); const uLen = u.length(); u.normalize();
    const n = V(u.z, 0, -u.x); if (n.x * ((a3.x + b3.x) / 2 - cx) + n.z * ((a3.z + b3.z) / 2 - cz) < 0) n.negate();
    const nu = Math.floor(uLen / CW), nv = Math.ceil((Math.max(hs[k], hs[q]) - y0) / RH);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu + (j % 2 ? 0 : 1); i++) {
      const a = (i + (j % 2 ? 0.5 : 0)) * CW + (uLen - nu * CW) / 2, b = R + j * RH;
      if (a < R * 0.5 || a > uLen - R * 0.5) continue;
      if (y0 + b + R * 0.8 > lerp(hs[k], hs[q], a / uLen)) continue;
      const p = a3.clone().add(u.clone().multiplyScalar(a)).add(V(0, b, 0)).add(n.clone().multiplyScalar(0.4));
      const M = new THREE.Matrix4().makeBasis(u, n, u.clone().cross(n)).setPosition(p);
      cells.push({ p, n, M, fy: p.y / 45, tone: r0(), ph: r0() * 6.28 });
    }
  };
  for (let k = 0; k < 4; k++) if (k !== 2) faceEdge(PB, HB, k, 0.3);
  for (let k = 0; k < 4; k++) if (k !== 2) faceEdge(PA, HA, k, 22.3);
  const hexGeo = new THREE.CylinderGeometry(R * 0.93, R * 0.93, 0.5, 6);
  const dayM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.55 });
  const nightM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const xrayM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false });
  const skin = new THREE.InstancedMesh(hexGeo, dayM, cells.length); scene.add(skin);
  const frameM = new THREE.InstancedMesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.3, 6), kit.mat(0x6a7078), cells.length); scene.add(frameM);
  const mS = new THREE.Matrix4(), mT = new THREE.Matrix4(), col = new THREE.Color(), col2 = new THREE.Color();
  cells.forEach((c, k) => { mT.copy(c.M).multiply(mS.makeTranslation(0, -0.2, 0)); frameM.setMatrixAt(k, mT); });
  const dayTones = [0x9cc0cc, 0xc4d8dc, 0x7a9aa8, 0xd8e2bc, 0xb4d0c4].map(h => new THREE.Color(h));
  // steel skeleton of the stalled building
  const skelM = kit.mat(0x8a929a, { roughness: 0.6 });
  const skel = new THREE.Group(); scene.add(skel); skel.visible = false;
  const seg = (a, b, th = 0.8) => { const len = a.distanceTo(b); const m = new THREE.Mesh(new THREE.BoxGeometry(th, th, len), skelM); m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); skel.add(m); return m; };
  const frameP = (pts, hs, y0, step, levels) => {
    const n0 = pts.length;
    for (let k = 0; k < n0; k++) {
      const q = (k + 1) % n0, A3 = V(pts[k][0], 0, pts[k][1]), B3 = V(pts[q][0], 0, pts[q][1]); const ns = Math.ceil(A3.distanceTo(B3) / step);
      const at = (f, l) => { const h = lerp(hs[k], hs[q], f); return A3.clone().lerp(B3, f).setY(lerp(y0, h, l)); };
      for (let s = 0; s < ns; s++) { seg(at(s / ns, 0), at(s / ns, 1)); seg(at(s / ns, 0), at((s + 1) / ns, 0.5), 0.5); }
      for (let l = 1; l <= levels; l++) seg(at(0, l / levels), at(1, l / levels));
    }
  };
  frameP(PB, HB, 0, 12.5, 2);
  frameP(PA, HA, 22, 10, 2);
  for (let k = 1; k < 7; k++) { const f = k / 7; const a = V(lerp(PA[0][0], PA[1][0], f), lerp(HA[0], HA[1], f), lerp(PA[0][1], PA[1][1], f)), b = V(lerp(PA[3][0], PA[2][0], f), lerp(HA[3], HA[2], f), lerp(PA[3][1], PA[2][1], f)); seg(a, b, 0.6); }
  // tower crane
  const crane = new THREE.Group(); crane.position.set(62, 0, -10); scene.add(crane); crane.visible = false;
  const craneM = kit.mat(0xf2c230);
  kit.box(crane, [2.6, 72, 2.6], 0xf2c230, [0, 0, 0]).material = craneM;
  const jib = new THREE.Group(); jib.position.y = 72; crane.add(jib);
  kit.box(jib, [62, 2.2, 2.2], 0xf2c230, [-22, 0, 0], { center: true }).material = craneM;
  kit.box(jib, [8, 4, 4], 0x5a5e66, [12, 0, 0], { center: true });
  const hookLine = kit.box(jib, [0.25, 24, 0.25], 0x333333, [-40, -12, 0], { center: true });
  const hookLoad = kit.box(jib, [8, 1.2, 1.2], 0x8a929a, [-40, -24, 0], { center: true });
  // crash chart
  const crashPts = [V(-40, 0, 0), V(-25, 10, 0), V(-12, 6, 0), V(0, 14, 0), V(10, -6, 0), V(22, -20, 0), V(34, -34, 0)];
  const chartGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crashPts, false, 'catmullrom', 0.05), 80, 1.3, 6, false);
  const chart = new THREE.Mesh(chartGeo, new THREE.MeshBasicMaterial({ color: 0xff3a2a, fog: false })); chart.position.set(0, 66, 40); chart.scale.setScalar(1.25); scene.add(chart); chart.visible = false;
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(4, 8, 12), new THREE.MeshBasicMaterial({ color: 0xff3a2a, fog: false })); arrowHead.position.set(42.5, 23.5, 40); arrowHead.rotation.z = Math.PI * 0.75; scene.add(arrowHead); arrowHead.visible = false;
  // workers
  const workers = new THREE.Group(); scene.add(workers); workers.visible = false;
  for (let k = 0; k < 10; k++) kit.person(workers, [-40 + k * 9, 21, 30 - (k % 3) * 8], 1.3);
  // quasi-brick demo + basalt columns
  const demo = new THREE.Group(); demo.position.set(-16, 11, 64); scene.add(demo); demo.visible = false;
  const dodeca = new THREE.Mesh(new THREE.DodecahedronGeometry(6, 0), new THREE.MeshStandardMaterial({ color: 0xa8d0dc, roughness: 0.1, metalness: 0.5, flatShading: true, transparent: true, opacity: 0.85 })); demo.add(dodeca);
  const dEdges = new THREE.LineSegments(new THREE.EdgesGeometry(dodeca.geometry), new THREE.LineBasicMaterial({ color: 0x2a343c })); demo.add(dEdges);
  kit.rod(demo, [0, -11, 0], [0, -5.5, 0], 0.4, 0x6a7078);
  const basalt = new THREE.Group(); basalt.position.set(16, 0, 64); scene.add(basalt); basalt.visible = false;
  const basaltM = kit.mat(0x5a5c62, { roughness: 0.9 });
  for (let k = 0; k < 19; k++) { const ring = k === 0 ? 0 : k < 7 ? 1 : 2, idx = k === 0 ? 0 : k < 7 ? k - 1 : k - 7; const a = idx / (ring === 1 ? 6 : 12) * Math.PI * 2; const rr = ring * 3.2; const h = 6 + 10 * r0() + (2 - ring) * 4; const m = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, h, 6), basaltM); m.position.set(Math.cos(a) * rr, h / 2, Math.sin(a) * rr); m.userData.h = h; basalt.add(m); }
  // trophy
  const trophy = new THREE.Group(); trophy.position.set(0, 0, 70); scene.add(trophy); trophy.visible = false;
  const goldM = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.6, roughness: 0.25, emissive: 0x4a3000 });
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4, 2.5, 16), kit.mat(0x2a2a2a)); b.position.y = 1.25; trophy.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 6, 12), goldM); s.position.y = 5.5; trophy.add(s); const cup = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 1.4, 6, 20, 1, true), goldM); cup.material.side = THREE.DoubleSide; cup.position.y = 11.5; trophy.add(cup); for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.4, 8, 16), goldM); h.position.set(sx * 4.4, 11.5, 0); trophy.add(h); } }
  // concrete box (the normal move)
  const boxM = new THREE.MeshStandardMaterial({ color: 0x9a9890, roughness: 0.95 });
  const cbox = kit.box(scene, [102, 30, 72], 0x9a9890, [0, 0, 0]); cbox.material = boxM; cbox.visible = false;
  for (const x of [-30, 0, 30]) kit.box(cbox, [8, 6, 0.6], 0x5a6068, [x, -12, 36.2], { center: true });
  for (let k = 0; k <= 12; k++) { kit.box(cbox, [0.35, 30.2, 72.6], 0x6a6860, [-51 + k * 8.5, 0, 0], { center: true }); }
  for (let k = 0; k <= 8; k++) kit.box(cbox, [102.6, 30.2, 0.35], 0x6a6860, [0, 0, -36 + k * 9], { center: true });
  for (const y of [-5, 5]) kit.box(cbox, [102.6, 0.35, 72.6], 0x6a6860, [0, y, 0], { center: true });

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblCity = L('REYKJAVIK', [0, 74, 0], 16, { color: '#ffffff' });
  const lblDark = L('SHORT GREY DAYS', [0, 60, 0], 8, { color: '#bcd4ff' });
  const lblBox = L('CONCRETE BOX', [0, 62, 0], 15, { color: '#ffffff' });
  const lbl2008 = L('2008', [0, 96, 40], 18, { color: '#ff3a2a', stroke: '#ffffff' });
  const lblCrash = L('BANKS COLLAPSE', [0, 62, 30], 10, { color: '#ffffff' });
  const lblMonu = L('CRASH MONUMENT', [0, 62, 0], 12, { color: '#ff8a4a', stroke: '#ffffff' });
  const lbl2009 = L('2009', [10, 92, 0], 18, { color: '#ffd84a' });
  const lblBack = L('BACK ON', [10, 86, 0], 14, { color: '#ffffff' });
  const lblGlass = L('GLASS BRICKS', [0, 66, 0], 14, { color: '#9ce8ff' });
  const lblOlaf = L('OLAFUR ELIASSON', [0, 66, 0], 11, { color: '#ffffff' });
  const lbl12 = L('12 SIDES', [-16, 24, 64], 5, { color: '#ffd84a' });
  const lblBas = L('BASALT', [16, 26, 64], 5, { color: '#ffffff' });
  const lblDull = L('BORING?', [0, 64, 0], 15, { color: '#c0c4c8' });
  const lblSky = L('SKY + SEA', [0, 64, 0], 15, { color: '#9ce8ff' });
  const lblNightL = L('LONG NIGHTS', [0, 66, 0], 14, { color: '#bcd4ff' });
  const lblLed = L('LED LIGHTS', [0, 66, 0], 14, { color: '#6affb0' });
  const lblRed = L('ELDBORG', [0, 62, 0], 13, { color: '#ff4a3a', stroke: '#ffffff' });
  const lblFire = L('"FIRE CASTLE"', [0, 52, 0], 7, { color: '#ffffff' });
  const lbl2011 = L('OPENS 2011', [0, 34, 70], 6.5, { color: '#ffd84a' });
  const lblPrize = L("EUROPE'S TOP PRIZE", [0, 32, 70], 5, { color: '#ffffff' });
  const lblLant = L('CITY LANTERN', [0, 70, 0], 15, { color: '#ffd84a' });
  const lblGus = L('12 GUSES', [6, 22, 40], 5, { color: '#ffd84a' });
  const title = L('HARPA', [0, 86, 0], 22, { color: '#ffffff' });
  const sub = L('HENNING LARSEN · REYKJAVIK · 2011', [0, 70, 0], 7.5, { color: '#ffd84a' });
  const gus = kit.pigeon(scene, 2.6); gus.visible = false;
  const ghosts = []; for (let k = 0; k < 12; k++) { const g = kit.pigeon(scene, 2.2); const gx = -18 + (k % 6) * 7.5; g.position.set(gx, 3 + Math.floor(k / 6) * 8, 38 - 7 * (gx + 56) / 110 + 1.0); g.rotation.y = Math.PI * (k % 2 ? 1.15 : 0.85); g.visible = false; g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; } }); ghosts.push(g); }
  const gBub = kit.bubble(scene, 'Handsome!', [0, 0, 0], 2.2); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  let lastT = 0;
  on(t => {
    const jump = Math.abs(t - lastT) > 0.2; lastT = t;
    const teaser = t < T0(iBox) - 0.15;
    // night amount and golden dusk
    let night = 0;
    if (t >= T0(iNight) && t < T0(iAward)) night = prog(t, T0(iNight) + 0.2, 1.2);
    if (t >= T0(iFin) && t < T0(iGus)) night = prog(t, T0(iFin), 1.0) * 0.92;
    if (t >= T0(iOut)) night = prog(t, T0(iOut) + 0.2, 1.2) * 0.75;
    const cloudy = t >= T0(iDull) && t < T0(iCol) + 0.6 ? prog(t, T0(iDull), 0.6) * (1 - prog(t, T0(iCol), 0.6)) : 0;
    setGolden(t >= T0(iFin) && t < T0(iGus) ? 0.6 : (t >= T0(iOut) ? prog(t, T0(iOut), 1.2) : 0));
    domeM.color.setRGB(lerp(0.04, 0.55, cloudy / Math.max(1e-3, cloudy + night)), lerp(0.08, 0.57, cloudy / Math.max(1e-3, cloudy + night)), lerp(0.19, 0.6, cloudy / Math.max(1e-3, cloudy + night)));
    domeM.opacity = Math.max(night * 0.9, cloudy * 0.7); dome.visible = domeM.opacity > 0.01; dome.position.copy(camera.position);
    const aur = t >= T0(iLed) && t < T0(iAward) ? prog(t, T0(iLed) + 0.3, 1.0) : (t >= T0(iLant) && t < T0(iGus) ? prog(t, T0(iLant), 1.0) : 0);
    auroraM.opacity = 0.22 * aur; auroras.forEach(m => { m.visible = aur > 0.01; if (!m.visible) return; const p = m.geometry.attributes.position, b = m.userData.base; for (let k = 0; k < p.count; k++) { const x = b[k * 3]; p.setY(k, b[k * 3 + 1] + Math.sin(x * 0.012 + t * 1.3 + m.userData.k) * 24); p.setZ(k, Math.cos(x * 0.008 + t * 0.9) * 40); } p.needsUpdate = true; });
    // phases of construction
    const built = teaser || t >= T0(iFun);
    vis(cbox, t, T0(iBox) - 0.15, T0(iCrash)); if (cbox.visible) pop(cbox, t, T0(iBox) - 0.15, 0.6);
    vis(skel, t, T0(iCrash), T0(iQuasi));
    const rust = t >= T0(iSkel) && t < T0(iRe) ? prog(t, T0(iSkel) + 0.2, 1.4) : (t >= T0(iRe) ? 1 - prog(t, T0(iRe), 1.2) : 0);
    skelM.color.setRGB(lerp(0.54, 0.55, rust), lerp(0.57, 0.27, rust), lerp(0.6, 0.15, rust));
    vis(crane, t, T0(iCrash), T0(iQuasi));
    craneM.color.setRGB(lerp(0.95, 0.6, rust), lerp(0.76, 0.35, rust), lerp(0.19, 0.15, rust));
    const spin = t >= T0(iRe) ? (t - T0(iRe)) * 0.5 : 0; jib.rotation.y = -0.6 + spin;
    hookLine.scale.y = 1; hookLoad.position.y = -24 + (t >= T0(iRe) ? Math.sin((t - T0(iRe)) * 1.5) * 6 : 0); hookLine.position.y = -12 + (hookLoad.position.y + 24) / 2; hookLine.scale.y = Math.max(0.1, (24 - (hookLoad.position.y + 24)) / 24);
    vis(body, t, 0, T0(iBox) - 0.15); if (built) body.visible = true;
    if (t >= T0(iCrash) && t < T0(iFun)) body.visible = false;
    if (t >= T0(iBox) - 0.15 && t < T0(iCrash)) body.visible = false;
    vis(workers, t, T0(iRe) + 0.3, T0(iGlass));
    // crash chart
    show(chart, t, T0(iCrash) + 0.1, T0(iSkel)); if (chart.visible) { const k = prog(t, T0(iCrash) + 0.2, D(iCrash) * 0.6); chartGeo.setDrawRange(0, Math.floor(k * 80) * 36); arrowHead.visible = k > 0.97; } else arrowHead.visible = false;
    // skin: build-up order by height, colour modes
    const fill = teaser ? 1 : (t >= T0(iFun) ? prog(t, T0(iFun) + 0.1, D(iFun) + D(iGlass) * 0.6) : 0);
    const xray = t >= T0(iRed) && t < T0(iAward) ? prog(t, T0(iRed) + 0.2, 0.8) : 0;
    vis(hall, t, T0(iRed), T0(iAward));
    bodyM.opacity = 1 - xray * 0.85; bodyM.depthWrite = xray < 0.5;
    skin.material = xray > 0.3 ? xrayM : (night > 0.25 ? nightM : dayM);
    skin.visible = fill > 0.001 && built; frameM.visible = skin.visible && xray < 0.3;
    const colourT = t >= T0(iCol) && t < T0(iNight);
    const dull = t >= T0(iDull) && t < T0(iCol) ? prog(t, T0(iDull) + 0.2, 0.7) : 0;
    const ledWave = (t >= T0(iLed) && t < T0(iRed)) || (t >= T0(iFin) && t < T0(iGus)) || t >= T0(iOut);
    cells.forEach((c, k) => {
      const appear = clamp01(fill * 1.25 * 1.15 - c.fy * 1.15 + (c.p.x + 50) / 400);
      const sc = Math.max(0.001, ease.back ? Math.min(1, appear) : appear);
      mT.copy(c.M).multiply(mS.makeScale(sc, 1, sc)); skin.setMatrixAt(k, mT); mT.multiply(mS.makeTranslation(0, -0.2, 0)); frameM.setMatrixAt(k, mT);
      if (skin.material === dayM) {
        col.copy(dayTones[Math.floor(c.tone * dayTones.length)]);
        if (colourT) { const h = (0.45 + 0.15 * Math.sin(c.p.x * 0.05 + c.p.y * 0.08 + c.p.z * 0.03 - (t - T0(iCol)) * 3 + c.ph * 0.3)) % 1; col2.setHSL(h, 0.55, 0.62); col.lerp(col2, prog(t, T0(iCol), 0.6)); }
        if (dull > 0) col.lerp(col2.setRGB(0.48, 0.5, 0.52), dull);
      } else if (skin.material === nightM) {
        const base = 0.12 * night;
        if (ledWave) { const w = Math.sin(c.p.x * 0.09 - c.p.y * 0.05 + c.p.z * 0.07 - t * 3.2 + c.ph * 0.15); const k2 = clamp01(w * 0.5 + 0.5); const hue = 0.38 + 0.4 * (0.5 + 0.5 * Math.sin(c.p.x * 0.02 + t * 0.6)); col.setHSL(hue % 1, 0.85, 0.08 + 0.55 * k2 * k2); }
        else col.setRGB(base + 0.06 * c.tone, base + 0.1 * c.tone, base * 1.5 + 0.12 * c.tone);
      } else col.setRGB(0.7, 0.85, 0.95);
      skin.setColorAt(k, col);
    });
    skin.instanceMatrix.needsUpdate = true; frameM.instanceMatrix.needsUpdate = true; if (skin.instanceColor) skin.instanceColor.needsUpdate = true;
    // props
    boats.forEach(b => { const k = b.userData.k; b.position.set(((t * 5 + k * 140) % 500) - 250, 0, -90 - k * 30); });
    cars.forEach(c => { const k = c.userData.k; const x = ((t * 14 + k * 80) % 500) - 250; c.position.set(k % 2 ? x : -x, 0.2, k % 2 ? 101.5 : 108.5); c.rotation.y = k % 2 ? 0 : Math.PI; });
    show(demo, t, T0(iQuasi) - 0.1, T0(iDull)); if (demo.visible) { demo.rotation.y = t * 1.1; demo.rotation.x = Math.sin(t * 0.8) * 0.4; }
    vis(basalt, t, T0(iQuasi) - 0.1, T0(iDull)); if (basalt.visible) basalt.children.forEach((m, k) => { const g = prog(t, T0(iQuasi) + 0.2 + k * 0.05, 0.5, ease.out); m.scale.y = Math.max(0.01, g); m.position.y = m.userData.h * g / 2; });
    show(trophy, t, T0(iAward) + D(iAward) * 0.45, T0(iFin)); if (trophy.visible) trophy.rotation.y = t * 0.8;
    // labels
    show(lblCity, t, T0(iHarb) + 0.3, T0(iBox)); show(lblDark, t, T0(iHarb) + D(iHarb) * 0.55, T0(iBox));
    show(lblBox, t, T0(iBox) + 0.4, T0(iCrash));
    show(lbl2008, t, T0(iCrash) + 0.2, T0(iSkel)); show(lblCrash, t, T0(iCrash) + D(iCrash) * 0.4, T0(iSkel));
    show(lblMonu, t, T0(iSkel) + 0.3, T0(iTrick) + 0.4);
    show(lbl2009, t, T0(iRe) + 0.3, T0(iRe) + D(iRe) * 0.5); show(lblBack, t, T0(iRe) + D(iRe) * 0.5, T0(iFun));
    show(lblGlass, t, T0(iGlass) + 0.3, T0(iGlass) + D(iGlass) * 0.45); show(lblOlaf, t, T0(iGlass) + D(iGlass) * 0.45, T0(iQuasi));
    show(lbl12, t, T0(iQuasi) + 0.3, T0(iDull)); show(lblBas, t, T0(iQuasi) + D(iQuasi) * 0.55, T0(iDull));
    show(lblDull, t, T0(iDull) + 0.3, T0(iCol)); show(lblSky, t, T0(iCol) + 0.4, T0(iNight));
    show(lblNightL, t, T0(iNight) + 0.3, T0(iLed)); show(lblLed, t, T0(iLed) + 0.4, T0(iRed));
    show(lblRed, t, T0(iRed) + 0.5, T0(iAward)); show(lblFire, t, T0(iRed) + D(iRed) * 0.5, T0(iAward));
    show(lbl2011, t, T0(iAward) + 0.3, T0(iAward) + D(iAward) * 0.55); show(lblPrize, t, T0(iAward) + D(iAward) * 0.55, T0(iFin));
    show(lblLant, t, T0(iLant) + 0.4, T0(iGus));
    // Gus and his reflections
    const gOn = t >= T0(iGus) && t < T0(iOut) || t >= T0(iOut) + D(iOut) * 0.5;
    gus.visible = gOn;
    if (gOn) { const k = prog(t, T0(iGus), 0.8, ease.out); gus.position.set(lerp(30, 4, k), lerp(20, 0.3, k), lerp(60, 44, k)); gus.rotation.y = Math.PI + Math.sin(t * 2.2) * 0.35; gus.userData.flap(t, k < 1); if (t >= T0(iOut)) { gus.position.set(0, 40.1, 19.2); gus.rotation.y = Math.sin(t * 2) * 0.5; } }
    ghosts.forEach((g, k) => { vis(g, t, T0(iGus) + 0.6 + k * 0.08, T0(iOut)); if (g.visible) { pop(g, t, T0(iGus) + 0.6 + k * 0.08); g.userData.flap && g.userData.flap(t + k, false); } });
    show(lblGus, t, T0(iGus) + D(iGus) * 0.5, T0(iOut));
    gBub.position.copy(gus.position).add(V(0, 4.5, 0)); show(gBub, t, T0(iGus) + 1.0, T0(iGus) + D(iGus) * 0.5);
    next.position.copy(gus.position).add(V(0, 4.5, 0)); show(next, t, T0(iOut) + D(iOut) * 0.55, 1e9);
    show(title, t, T0(iOut) + 0.3, 1e9); show(sub, t, T0(iOut) + 0.8, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); const a = lerp(-1.7, -0.45, k), r = lerp(210, 105, k); return { pos: [Math.sin(a) * r, lerp(130, 26, k), Math.cos(a) * r], look: [0, lerp(30, 22, k), 0] }; });
  orb(T0(iBox), [0, 0, 0], 125, 95, 25, 55, -1.4, 0.6, 18);
  dir.follow(T0(iProb), (t, u) => ({ pos: [lerp(70, 12, u), lerp(55, 28, u), lerp(125, 62, u)], look: [0, 18, 0] }));
  orb(T0(iCrash), [0, 0, 10], 135, 110, 35, 50, 1.2, -0.6, 40);
  orb(T0(iSkel), [0, 0, 0], 125, 100, 8, 22, -0.6, 0.5, 24);
  dir.follow(T0(iTrick), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-120, 70, k), lerp(20, 80, k), lerp(95, 115, k)], look: [0, 25, 0] }; });
  orb(T0(iRe), [30, 0, 0], 125, 100, 50, 25, 1.4, -0.2, 40);
  orb(T0(iFun), [0, 0, 0], 110, 90, 15, 35, -1.0, 0.5, 20);
  dir.follow(T0(iGlass), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-95, 95, k), lerp(14, 28, k), lerp(85, 75, k)], look: [lerp(-40, 40, k), 20, 20] }; });
  orb(T0(iQuasi), [0, 8, 64], 52, 42, 6, 12, -0.6, 0.6, 12);
  orb(T0(iDull), [0, 0, 0], 120, 100, 40, 18, 1.4, 0.1, 20);
  dir.follow(T0(iCol), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(70, -50, k), lerp(8, 32, k), lerp(72, 88, k)], look: [lerp(25, -15, k), lerp(12, 28, k), 20] }; });
  orb(T0(iNight), [0, 0, 0], 175, 150, 60, 30, -1.0, -0.2, 26);
  orb(T0(iLed), [0, 0, 0], 145, 120, 15, 40, 0.2, 1.1, 32);
  orb(T0(iRed), [0, 0, -5], 100, 75, 45, 30, -0.9, 0.9, 16);
  orb(T0(iAward), [0, 0, 62], 62, 50, 10, 20, 0.7, -0.6, 14);
  dir.follow(T0(iFin), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-170, -40, k), lerp(8, 70, k), lerp(140, 120, k)], look: [0, 22, 0] }; });
  orb(T0(iLant), [0, 0, 0], 190, 160, 30, 50, -0.8, 0.8, 30);
  dir.follow(T0(iGus), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-24, 30, k), lerp(7, 13, k), lerp(64, 58, k)], look: [lerp(-6, 12, k), 8, 36] }; });
  orb(T0(iOut), [0, 0, 0], 165, 130, 15, 45, 1.2, -0.4, 40, { ease: ease.inOut, drift: 0 });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(iHarb) + 0.3, T0(iBox) + 0.4, T0(iCrash) + 0.2, T0(iSkel) + 0.3, T0(iRe) + 0.3, T0(iGlass) + 0.3, T0(iQuasi) + 0.3, T0(iDull) + 0.3, T0(iCol) + 0.4, T0(iLed) + 0.4, T0(iRed) + 0.5, T0(iAward) + 0.3, T0(iLant) + 0.4, T0(iGus) + D(iGus) * 0.5, T0(iOut) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(iProb) + 0.1, type: 'thud' }); sfx.push({ t: T0(iCrash) + D(iCrash) * 0.5, type: 'thud' }); sfx.push({ t: T0(iTrick) + 0.2, type: 'ding' }); sfx.push({ t: T0(iAward) + D(iAward) * 0.45, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
