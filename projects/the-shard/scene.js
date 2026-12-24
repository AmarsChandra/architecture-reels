// The Shard — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, renderer, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  renderer.localClippingEnabled = true;

  // ---------------- dimensions ----------------
  const H = 310, R0 = 34, NFAC = 8, FH = H / 95, HOLE = 45;
  const rHF = rng(31);
  const fac = [];
  for (let k = 0; k < NFAC; k++) fac.push({ phi: k * Math.PI / 4, Hf: 296 + rHF() * 22, rT: 4 + rHF() * 4, wT: 3 + rHF() * 3 });

  // ---------------- world: London Bridge ----------------
  const GRD = 0xd5d2c8;
  kit.plane(scene, [3000, 1445], GRD, [0, 0, HOLE + 722.5]);
  kit.plane(scene, [3000, 120 - HOLE], GRD, [0, 0, -(HOLE + 120) / 2]);
  kit.plane(scene, [1455, 2 * HOLE], GRD, [-HOLE - 727.5, 0, 0]);
  kit.plane(scene, [1455, 2 * HOLE], GRD, [HOLE + 727.5, 0, 0]);
  kit.plane(scene, [3000, 1500], GRD, [0, 0, -370 - 750]);
  kit.water(scene, [3000, 250], [0, -0.5, -245]);
  const quads = [], CUT = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const q = new THREE.Group(); scene.add(q);
    kit.box(q, [HOLE, 30, HOLE], 0x8a6e52, [sx * HOLE / 2, -30, sz * HOLE / 2]);
    kit.box(q, [HOLE, 0.2, HOLE], 0xbfbab0, [sx * HOLE / 2, -0.1, sz * HOLE / 2]);
    quads.push(q); if (sx > 0 && sz > 0) CUT.push(q);
  }
  kit.city(scene, [-700, -1000, 700, -380], { seed: 41, minH: 10, maxH: 40, cell: 30, fill: 0.75 });
  kit.city(scene, [-700, -110, -90, 40], { seed: 42, minH: 10, maxH: 45, cell: 30, fill: 0.7 });
  kit.city(scene, [90, -110, 700, 40], { seed: 43, minH: 10, maxH: 45, cell: 30, fill: 0.7 });
  kit.city(scene, [-700, 130, 700, 700], { seed: 44, minH: 8, maxH: 35, cell: 30, fill: 0.7 });
  // church spires + a dome across the river
  const spires = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); g.position.set(-320 + n * 80, 0, -400 - (n % 3) * 30); scene.add(g);
    kit.box(g, [10, 22, 10], 0xe8e2d4, [0, 0, 0]);
    const c = new THREE.Mesh(new THREE.ConeGeometry(5, 26, 8), kit.mat(0x9aa4a8)); c.position.y = 35; c.castShadow = true; g.add(c);
    spires.push(g);
  }
  { const g = new THREE.Group(); g.position.set(-150, 0, -520); scene.add(g); kit.box(g, [60, 30, 40], 0xe8e2d4, [0, 0, 0]); const d = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xb8c0c2)); d.position.y = 38; g.add(d); kit.box(g, [24, 8, 24], 0xe8e2d4, [0, 30, 0]); }
  const sadBub = kit.bubble(scene, 'Who stole our sun?', [-10, 150, -440], 6); sadBub.visible = false; sadBub.traverse(o => { if (o.material) o.material.depthTest = false; }); sadBub.renderOrder = 12;
  // railway + station
  const TZ = [55, 63, 71, 79, 87];
  TZ.forEach(z => { kit.box(scene, [2000, 0.25, 4], 0x6b625a, [0, 0, z]); for (const d of [-0.75, 0.75]) kit.box(scene, [2000, 0.2, 0.15], 0xb0b4b8, [0, 0.25, z + d]); });
  for (const z of [59, 75]) kit.box(scene, [180, 1, 4], 0xcfc9bd, [0, 0, z]);
  for (let x = -80; x <= 80; x += 40) { kit.box(scene, [38, 0.6, 40], 0xe9ecef, [x, 10, 71]); for (const z of [59, 75]) kit.rod(scene, [x, 1, z], [x, 10, z], 0.3, 0x8a9096); }
  const trains = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let c = 0; c < 6; c++) { kit.box(g, [19, 3.6, 2.8], [0xf2f2ee, 0x2b6cb0, 0xf2f2ee, 0xd9473c][n], [c * 20, 0.5, 0]); kit.box(g, [17, 1, 2.9], 0x223344, [c * 20, 2.3, 0]); }
    trains.push({ g, z: TZ[[0, 2, 3, 4][n]], x0: n * 230, v: (n % 2 ? -1 : 1) * [26, 20, 30, 18][n] });
  }
  const riders = kit.crowd(scene, 26, [-70, 58, 70, 60], 1, 3).concat(kit.crowd(scene, 26, [-70, 74, 70, 76], 1, 4));
  const client = kit.person(scene, [0, 1, 59], 1.1);
  const cBub = kit.bubble(scene, 'Build it up there!', [0, 3.6, 59], 1.3); cBub.visible = false;
  // tall ship on the Thames
  const ship = new THREE.Group(); scene.add(ship);
  kit.box(ship, [40, 5, 9], 0x6b4a2e, [0, 0, 0]);
  for (const x of [-12, 0, 12]) { kit.rod(ship, [x, 5, 0], [x, 38, 0], 0.5, 0x5a3e26); for (let s = 0; s < 3; s++) kit.box(ship, [1, 7, 12 - s * 2], 0xf6f1e4, [x + 0.8, 10 + s * 9, 0]); }
  ship.visible = false;

  // ---------------- the tower ----------------
  const fcv = document.createElement('canvas'); fcv.width = 64; fcv.height = 1024;
  { const g = fcv.getContext('2d'); g.fillStyle = '#9db6ca'; g.fillRect(0, 0, 64, 1024); for (let i = 0; i < 95; i++) { const y = i * 1024 / 95; g.fillStyle = (i % 2) ? '#b7cddd' : '#8ea9bf'; g.fillRect(0, y + 3, 64, 1024 / 95 - 3); g.fillStyle = '#f2f6f9'; g.fillRect(0, y, 64, 3); } g.fillStyle = 'rgba(40,60,80,0.55)'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 2, 1024); }
  const ftex = new THREE.CanvasTexture(fcv); ftex.colorSpace = THREE.SRGBColorSpace; ftex.wrapS = THREE.RepeatWrapping; ftex.repeat.x = 6;
  const facMat = new THREE.MeshStandardMaterial({ map: ftex, color: 0xdfe9f1, metalness: 0.45, roughness: 0.18, side: THREE.DoubleSide, emissive: 0xff6a20, emissiveIntensity: 0 });
  const facets = new THREE.Group(); scene.add(facets);
  const NV = 12;
  fac.forEach(f => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NV + 1) * 2 * 3), 3));
    const uv = [], idx = [];
    for (let j = 0; j <= NV; j++) { uv.push(0, j / NV, 1, j / NV); }
    for (let j = 0; j < NV; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, facMat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; facets.add(m); f.m = m;
  });
  const SIDE = 2 * R0 * Math.tan(Math.PI / 8);
  // m: 0 box -> 1 spire, sp: 0 closed -> 1 split shards
  let lastKey = '';
  const setFacets = (m, sp) => {
    const key = m.toFixed(3) + sp.toFixed(3); if (key === lastKey) return; lastKey = key;
    fac.forEach(f => {
      const Hk = lerp(H, f.Hf, sp), n = [Math.cos(f.phi), Math.sin(f.phi)], tg = [-Math.sin(f.phi), Math.cos(f.phi)];
      const wf = lerp(1.0, 0.9, sp), off = lerp(0, 1.4, sp), p = f.m.geometry.attributes.position;
      for (let j = 0; j <= NV; j++) {
        const u = j / NV, y = Hk * u;
        const r = lerp(R0, lerp(R0, f.rT, u), m) + off, w = lerp(SIDE, lerp(SIDE, f.wT, u), m) * wf / 2;
        p.setXYZ(j * 2, n[0] * r + tg[0] * w, y, n[1] * r + tg[1] * w);
        p.setXYZ(j * 2 + 1, n[0] * r - tg[0] * w, y, n[1] * r - tg[1] * w);
      }
      p.needsUpdate = true; f.m.geometry.computeVertexNormals(); f.m.geometry.computeBoundingSphere();
    });
  };
  setFacets(0, 0);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(R0 / Math.cos(Math.PI / 8), R0 / Math.cos(Math.PI / 8), 0.8, 8, 1, false, Math.PI / 8), kit.mat(0xb9c3ca)); roof.position.y = H; scene.add(roof);
  // inner core volume (seen through the fractures)
  const CH = 240, rAt = y => lerp(R0, 6, y / H);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(rAt(CH) / Math.cos(Math.PI / 8) - 1, (R0 - 1) / Math.cos(Math.PI / 8), CH, 8, 1, false, Math.PI / 8), kit.mat(0x34495a, { emissive: 0xffd38a, emissiveIntensity: 0 }));
  inner.position.y = CH / 2; scene.add(inner); inner.visible = false;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(rAt(244) / Math.cos(Math.PI / 8), rAt(244) / Math.cos(Math.PI / 8), 0.6, 8, 1, false, Math.PI / 8), kit.mat(0xe7e3da)); deck.position.y = 244; scene.add(deck); deck.visible = false;
  const deckPeople = [];
  for (let n = 0; n < 10; n++) { const a = n * Math.PI * 2 / 10; deckPeople.push(kit.person(scene, [Math.cos(a) * 7, 244.3, Math.sin(a) * 7], 1.6)); }
  deckPeople.forEach(p => (p.visible = false));
  // winter gardens in the corner gaps
  const gardens = [];
  for (let k = 0; k < NFAC; k++) for (const y of [120, 160, 200]) {
    const a = (k + 0.5) * Math.PI / 4, r = rAt(y) * 0.98;
    const t = kit.box(scene, [5, 5, 5], 0x4f9a45, [Math.cos(a) * r, y, Math.sin(a) * r]); gardens.push(t); t.visible = false;
  }
  const arrows = [];
  for (let n = 0; n < 12; n++) { const c = new THREE.Mesh(new THREE.ConeGeometry(3.5, 10, 10), kit.mat(0x7fd3ff, { emissive: 0x3fb0ff, emissiveIntensity: 0.6 })); scene.add(c); arrows.push(c); c.visible = false; }

  // facade detail (S10): double skin + blinds, floating in front of the east facet
  const det = new THREE.Group(); det.position.set(R0 + 26, 150, 0); det.rotation.y = Math.PI / 2; scene.add(det);
  const gmat = kit.mat(0xbfe2f5, { unique: true, transparent: true, opacity: 0.3, roughness: 0.05 });
  for (const z of [-2, 2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(22, 16, 0.25), gmat); m.position.z = z; det.add(m); }
  kit.box(det, [22.6, 0.8, 5], 0xeef0f2, [0, -8.4, 0]); kit.box(det, [22.6, 0.8, 5], 0xeef0f2, [0, 8, 0]);
  const slats = [];
  for (let s = 0; s < 14; s++) { const m = kit.box(det, [21.4, 0.12, 1.1], 0xf4f4f2, [0, 7.4 - s * 1.1, 0], { center: true }); slats.push(m); }
  const rays = [];
  for (let n = 0; n < 6; n++) { const r = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.35, 0xffe066, { unique: true, emissive: 0xffc400, emissiveIntensity: 0.8 }); rays.push(r); r.visible = false; }
  det.visible = false;

  // construction flashback (S12-S13)
  const build = new THREE.Group(); scene.add(build); build.visible = false;
  const conc = kit.box(build, [16, 1, 16], 0xb3aea5, [0, 0, 0]);
  const slabs = [];
  for (let f = 0; f < 23; f++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rAt(f * FH) / Math.cos(Math.PI / 8), rAt(f * FH) / Math.cos(Math.PI / 8), 0.5, 8, 1, false, Math.PI / 8), kit.mat(0xd6d2ca)); m.position.y = f * FH + 0.25; m.castShadow = true; build.add(m); slabs.push(m); }
  const plunge = [];
  for (const x of [-12, -4, 4, 12]) for (const z of [-12, -4, 4, 12]) plunge.push(kit.rod(build, [x, 0, z], [x, -28, z], 0.6, 0x7c858c));
  const dirt = kit.box(build, [2 * HOLE - 0.5, 1, 2 * HOLE - 0.5], 0x8a6e52, [0, -30, 0]);
  const digger = new THREE.Group(); build.add(digger);
  kit.box(digger, [4, 2.2, 2.6], 0xf2b632, [0, 0, 0]); kit.box(digger, [2, 1.6, 2], 0x333333, [-0.6, 2.2, 0]);
  const arm = kit.rod(digger, [1.5, 2, 0], [5, 4, 0], 0.3, 0xf2b632);
  const pages = [], rPg = rng(12);
  for (let n = 0; n < 18; n++) { const g = new THREE.Group(); kit.box(g, [3, 3.4, 0.1], 0xffffff, [0, 0, 0], { center: true }); kit.box(g, [3, 0.8, 0.12], 0xe0483c, [0, 1.3, 0], { center: true }); scene.add(g); pages.push({ g, x: -20 + rPg() * 40, z: -10 + rPg() * 30, ph: rPg() * 6, v: 8 + rPg() * 6 }); g.visible = false; }
  const lbl23 = kit.label(scene, '23 STOREYS', [0, 23 * FH + 14, 20], 10); lbl23.visible = false;
  const lblDig = kit.label(scene, 'DIG DOWN', [22, -10, 44], 6, { color: '#ffd84a' }); lblDig.visible = false;
  const lblUp = kit.label(scene, 'BUILD UP', [22, 40, 44], 6, { color: '#ffd84a' }); lblUp.visible = false;

  // crane + spire steel (S14-S15)
  const crane = new THREE.Group(); crane.position.set(0, CH, 0); scene.add(crane); crane.visible = false;
  kit.box(crane, [2.4, 100, 2.4], 0xf2b632, [0, 0, 0]);
  const jib = new THREE.Group(); jib.position.y = 100; crane.add(jib);
  kit.box(jib, [70, 2, 2], 0xf2b632, [20, 0, 0], { center: true }); kit.box(jib, [8, 4, 4], 0x777777, [-14, 0, 0], { center: true });
  const cable = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.15, 0x333333, { unique: true }); cable.visible = false;
  const load = kit.box(scene, [8, 3, 3], 0x9aa3ab, [0, 0, 0], { center: true }); load.visible = false;
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), H + 30);
  const lbl100 = kit.label(scene, '100 LIFTS', [-30, 300, 20], 10, { color: '#ffd84a' }); lbl100.visible = false;
  const steel = [];
  for (let k = 0; k < NFAC; k++) { const a = (k + 0.5) * Math.PI / 4; steel.push(kit.rod(scene, [Math.cos(a) * rAt(CH) * 0.9, CH, Math.sin(a) * rAt(CH) * 0.9], [Math.cos(a) * 5, 306, Math.sin(a) * 5], 0.4, 0x8d969d)); }
  steel.forEach(s => (s.visible = false));

  // labels
  const lbl95 = kit.label(scene, '95 STOREYS', [0, H + 24, 0], 30); lbl95.visible = false;
  const critic = kit.person(scene, [30, 0, 38], 1.15);
  const critBub = kit.bubble(scene, 'A shard of glass!', [30, 2.8, 38], 2.2); critBub.visible = false;
  const lblShard = kit.label(scene, 'THE SHARD', [0, H + 34, 0], 34, { color: '#ffd84a' }); lblShard.visible = false;
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(26, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe066, fog: false })); sunBall.position.set(260, 380, -200); scene.add(sunBall); sunBall.visible = false;
  const lbl11k = kit.label(scene, '11,000 PANES', [0, H + 36, 0], 22); lbl11k.visible = false;
  const lblHot = kit.label(scene, 'HOT!', [0, 150, 50], 20, { color: '#ff4a2e', stroke: '#ffffff' }); lblHot.visible = false;
  const heat = [], rH = rng(8);
  for (let n = 0; n < 30; n++) { const m = kit.box(scene, [0.8, 14, 0.8], 0xff8a3c, [0, 0, 0], { unique: true, transparent: true, opacity: 0.7 }); m.castShadow = false; heat.push({ m, a: rH() * 6.28, y0: rH() * 260, ph: rH() * 6 }); m.visible = false; }
  const lblSkin = kit.label(scene, 'DOUBLE SKIN', [R0 + 26, 164, 0], 4); lblSkin.visible = false;
  const lblBlind = kit.label(scene, 'BLINDS', [R0 + 26, 136, 0], 4, { color: '#ffd84a' }); lblBlind.visible = false;
  const lblAir = kit.label(scene, 'FRESH AIR', [0, 228, 40], 12); lblAir.visible = false;
  const lblWG = kit.label(scene, 'WINTER GARDENS', [0, 96, 50], 11, { color: '#9be37a' }); lblWG.visible = false;
  const lbl244 = kit.label(scene, '244 m', [26, 262, 10], 9); lbl244.visible = false;
  const dim310 = kit.rod(scene, [R0 + 14, 0, 14], [R0 + 14, H, 14], 0.9, 0xffffff); dim310.visible = false;
  const lbl310 = kit.label(scene, '310 m', [R0 + 36, H * 0.6, 14], 26); lbl310.visible = false;
  const title = kit.label(scene, 'THE SHARD', [0, H + 78, 0], 30); title.visible = false;
  const sub = kit.label(scene, 'London · 2012', [0, H + 34, 0], 15); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 3); whoa.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // tip of facet k (final split state)
  const tip = k => { const f = fac[k]; return new THREE.Vector3(Math.cos(f.phi) * (f.rT + 1.4), f.Hf, Math.sin(f.phi) * (f.rT + 1.4)); };
  const GK = 1, gTip = tip(GK);
  const tG0 = T0(16) + 0.1, tLand = tG0 + 1.3, tDrop = tLand + 1.4;
  const gusPos = t => {
    if (t < tLand) { const k = prog(t, tG0, 1.3, ease.out); return new THREE.Vector3(lerp(gTip.x + 40, gTip.x, k), lerp(gTip.y + 30, gTip.y + 0.3, k), lerp(gTip.z + 30, gTip.z, k)); }
    if (t < tDrop) return new THREE.Vector3(gTip.x, gTip.y + 0.3, gTip.z);
    const k = prog(t, tDrop, 1.2, ease.in); return new THREE.Vector3(lerp(gTip.x, 0, Math.min(1, k * 3)), lerp(gTip.y + 0.3, gTip.y - 40, k), lerp(gTip.z, 0, Math.min(1, k * 3)));
  };
  const FK = 3, fTip = tip(FK);
  const sky = [new THREE.Color(0xdfe9f1), new THREE.Color(0xf2b9c6), new THREE.Color(0x9fb0c2), new THREE.Color(0xf5d08a), new THREE.Color(0xbfe0f5)];
  const tmpC = new THREE.Color();

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    trains.forEach(tr => { const x = -600 + (((tr.x0 + tr.v * t) % 1200) + 1200) % 1200; tr.g.position.set(x, 0, tr.z); });
    riders.forEach((p, n) => (p.position.y = 1 + Math.abs(Math.sin(t * 6 + n)) * 0.08));
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));

    // build S1, taper S5, split S6
    const bk = prog(t, T0(1) + 0.2, D(1) * 0.75, ease.inOut);
    const m = prog(t, T0(5) + 0.3, D(5) * 0.65, ease.inOut), sp = prog(t, T0(6) + 0.3, D(6) * 0.6, ease.inOut);
    setFacets(m, sp);
    const flash = t >= T0(12) && t < T0(14);
    facets.visible = t >= T0(1) && !flash;
    facets.scale.y = t < T0(2) ? Math.max(0.01, bk) : 1;
    { const wd = lerp(1.7, 1, m); facets.scale.x = facets.scale.z = wd; roof.scale.set(wd, 1, wd); }
    roof.visible = facets.visible && m < 0.03; roof.position.y = H * facets.scale.y;
    inner.visible = sp > 0.05 && !flash;
    show(lbl95, t, at(/^95|ninety/, T0(1)) ?? T0(1) + 2, T0(2));

    // S3 shadow + sad faces
    show(sadBub, t, T0(3) + 1.2, T0(4) - 0.6);
    // S4 shimmer
    facMat.emissive.setHex(0xffffff);
    let fE = t >= T0(4) && t < T0(5) ? 0.04 + 0.04 * Math.sin((t - T0(4)) * 14) : 0;
    // S5 ship
    ship.visible = t >= T0(5) && t < T0(7);
    ship.position.set(-260 + (t - T0(5)) * 30, 0, -235);
    // S7 critic
    critic.rotation.y = Math.sin(t * 7) * 0.3;
    show(critBub, t, T0(7) + 0.3, T0(8));
    show(lblShard, t, at(/^stuck/, T0(7)) ?? T0(7) + 2.6, T0(8));
    // S8 heat
    sunBall.visible = t >= T0(8) && t < T0(11);
    const hot = t >= T0(8) && t < T0(10) ? prog(t, T0(8) + 0.8, 1.5) : 0;
    if (hot > 0) { facMat.emissive.setHex(0xff6a20); fE = 0.45 * hot; }
    heat.forEach(h => { h.m.visible = t >= T0(8) + 0.6 && t < T0(9) + 0.6; const y = (h.y0 + t * 30) % 280, r = rAt(y) + 4; h.m.position.set(Math.cos(h.a) * r + Math.sin(t * 4 + h.ph), y, Math.sin(h.a) * r); });
    show(lbl11k, t, at(/^11|eleven/, T0(8)) ?? T0(8) + 1, T0(9));
    show(lblHot, t, T0(8) + 2.2, T0(9));

    // S10 double skin
    det.visible = t >= T0(10) && t < T0(11);
    const bl = prog(t, T0(10) + 1.0, 1.6, ease.out);
    slats.forEach((s, n) => { s.visible = n / slats.length < bl; s.rotation.x = 0.3 + 0.9 * prog(t, T0(10) + 2.6, 0.8); });
    rays.forEach((r, n) => {
      const ta = T0(10) + 0.4 + n * 0.12, k = prog(t, ta, 0.4); r.visible = det.visible && t >= ta;
      if (r.visible) { const B = new THREE.Vector3(R0 + 26 + 3, 156 - n * 2.4, -6 + n * 2.4), A = B.clone().add(new THREE.Vector3(40, 50, -30)), dv = B.clone().sub(A); r.position.copy(A); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().normalize()); r.scale.y = dv.length() * k; }
    });
    show(lblSkin, t, T0(10) + 0.5, T0(11));
    show(lblBlind, t, at(/^blinds/, T0(10)) ?? T0(10) + 1.4, T0(11));

    // S11 fresh air + gardens
    const wg = t >= T0(11) && t < T0(12);
    gardens.forEach((g, n) => { g.visible = t >= T0(11) + 0.4 + (n % 6) * 0.15 && !flash && t < T0(15); });
    arrows.forEach((c, n) => {
      const k = n % 4, y = [130, 165, 200, 150][Math.floor(n / 4) % 4], a = (k * 2 + 0.5) * Math.PI / 4 + (n > 7 ? Math.PI / 4 : 0);
      const u = ((t - T0(11)) * 0.8 + n * 0.13) % 1, r = rAt(y) + 14 - 18 * u;
      c.visible = wg && t > T0(11) + 0.3; c.position.set(Math.cos(a) * r, y, Math.sin(a) * r); c.rotation.set(0, 0, 0); c.lookAt(0, y, 0); c.rotateX(Math.PI / 2);
    });
    show(lblAir, t, T0(11) + 0.6, T0(12));
    show(lblWG, t, at(/^winter/, T0(11)) ?? T0(11) + 2.5, T0(12));

    // S12-S13 flashback: pit, digger, then top-down core
    build.visible = flash;
    CUT.forEach(q => (q.visible = !flash));
    quads.forEach(q => { if (!CUT.includes(q)) q.visible = !(t >= T0(12) && t < T0(13)) ; });
    if (flash) {
      const s12 = t < T0(13);
      const dig = s12 ? 0.1 + 0.05 * Math.sin(t * 3) : prog(t, T0(13) + 0.3, D(13) * 0.8, ease.inOut);
      const depth = lerp(1, 26, dig);
      dirt.scale.y = Math.max(0.01, 30 - depth); dirt.position.y = -30;
      digger.position.set(s12 ? 6 : 10, -depth, s12 ? 8 : 18); arm.rotation.z = Math.sin(t * 4) * 0.4;
      const up = s12 ? 0 : prog(t, T0(13) + 0.3, D(13) * 0.8, ease.inOut);
      slabs.forEach((sl, f) => (sl.visible = f / 23 < up));
      conc.scale.y = Math.max(0.01, up * 23 * FH + 4); conc.visible = up > 0;
      plunge.forEach(p => (p.visible = !s12));
    }
    pages.forEach(p => { p.g.visible = t >= T0(12) + 0.4 && t < T0(13); if (p.g.visible) { const k = t - T0(12); p.g.position.set(p.x + k * p.v, -12 + k * 9 + Math.sin(t * 3 + p.ph) * 2, p.z); p.g.rotation.set(t * 2 + p.ph, t * 3, 0); } });
    show(lbl23, t, at(/^23|twenty/, T0(13)) ?? T0(13) + 3, T0(14));
    show(lblDig, t, T0(13) + 0.6, T0(14));
    show(lblUp, t, T0(13) + 1.2, T0(14));

    // S14-S15 crane + spire (clip the glass above the growing tip)
    const cr = t >= T0(14) && t < T0(16);
    crane.visible = cr;
    const lifts = 5, lk = cr && t >= T0(15) ? Math.min(lifts, (t - T0(15) - 0.2) / (D(15) * 0.85 / lifts)) : 0;
    const spH = !cr ? H + 30 : CH + 10 + (H + 20 - CH - 10) * Math.max(0, lk) / lifts;
    clip.constant = spH;
    const clipOn = cr;
    if ((facMat.clippingPlanes !== null) !== clipOn) { facMat.clippingPlanes = clipOn ? [clip] : null; facMat.needsUpdate = true; }
    steel.forEach((s, n) => { s.visible = cr || (t >= T0(16) && t < T0(17)); });
    if (cr) {
      const c = Math.max(0, lk) % 1, ang = t >= T0(15) ? lerp(0, -Math.PI * 0.9, Math.min(1, c * 1.6)) : 0;
      jib.rotation.y = ang;
      const hookX = Math.cos(-ang) * 36, hookZ = Math.sin(-ang) * 36;
      const ly = t >= T0(15) ? lerp(CH - 30, CH + 70, Math.min(1, c * 2.2)) : CH + 80;
      load.visible = true; load.position.set(lerp(36, hookX, 1), ly, hookZ);
      cable.visible = true; cable.position.set(hookX, ly + 1.5, hookZ); cable.scale.y = CH + 100 - ly - 1.5;
    } else { load.visible = false; cable.visible = false; }
    show(lbl100, t, at(/^100|hundred/, T0(15)) ?? T0(15) + 3, T0(16));

    // S16 Gus
    let gOn = false;
    if (t >= tG0 && t < T0(17)) {
      gOn = true; const p = gusPos(Math.min(t, tDrop + 1.2)); gus.position.copy(p);
      if (t < tLand) { gus.rotation.set(0, -2.2, 0); gus.userData.flap(t, true); }
      else if (t < tDrop) { gus.rotation.set(0, -2.2 + Math.sin(t * 6) * 0.2, Math.sin(t * 9) * 0.15 * prog(t, tLand + 0.4, 0.6)); gus.userData.flap(t, t > tDrop - 0.5); }
      else { gus.rotation.set(0.6, -2.2, 1.0); gus.userData.flap(t, true); }
    } else if (t >= T0(20) - 0.2) {
      gOn = true; gus.position.set(fTip.x, fTip.y + 0.3, fTip.z); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false);
    }
    gus.visible = gOn;
    whoa.position.set(gTip.x, gTip.y + 4, gTip.z); show(whoa, t, tDrop - 0.3, T0(17));
    next.position.set(fTip.x, fTip.y + 3.4, fTip.z); show(next, t, T0(20) + 0.3, 1e9);

    // S17 deck (x-ray)
    const xr = t >= T0(17) && t < T0(18) ? prog(t, T0(17), 0.5) : 0;
    setT(facMat, xr > 0.01); facMat.opacity = 1 - 0.7 * xr; facMat.depthWrite = xr < 0.5;
    deck.visible = xr > 0.01; deckPeople.forEach((p, n) => { p.visible = deck.visible; p.rotation.y = t + n; });
    show(lbl244, t, at(/^244|forty/, T0(17)) ?? T0(17) + 3, T0(18));

    // S18 sky colours
    if (t >= T0(18) && t < T0(19) + 0.5) {
      const u = ((t - T0(18)) * 1.1) % sky.length, i0 = Math.floor(u);
      tmpC.copy(sky[i0]).lerp(sky[(i0 + 1) % sky.length], u - i0); facMat.color.copy(tmpC);
      facMat.emissive.copy(tmpC); fE = 0.25;
    } else facMat.color.setHex(0xdfe9f1);
    facMat.emissiveIntensity = fE;
    kit.growRod(dim310, t >= T0(18) && t < T0(19) ? prog(t, T0(18) + 0.3, 1.5) : 0);
    show(lbl310, t, at(/^310|hundred/, T0(18)) ?? T0(18) + 1, T0(19));
    inner.material.emissiveIntensity = t >= T0(19) ? 0.3 : 0;
    show(title, t, T0(19) + 0.6, T0(20));
    show(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-320, -9, k); return { pos: [x, lerp(6, 3.6, k), lerp(67, 65, k)], look: [x + lerp(60, 9, k), lerp(4, 2.8, k), lerp(67, 59, k)] }; })
    .follow(T0(1), (t, u) => { const h = H * prog(t, T0(1) + 0.2, D(1) * 0.75, ease.inOut), a = 0.0 + 1.8 * u, r = lerp(150, 250, u); return { pos: [Math.sin(a) * r, h * 0.5 + 15, Math.cos(a) * r], look: [0, h * 0.7, 0] }; })
    .add({ t0: T0(2), orbit: { center: [0, H, 0], radius: 120, radius2: 100, height: -40, height2: -12, a0: 0.2, a1: 1.6, lookY: -10 }, push: 0 })
    .add({ t0: T0(3), from: { pos: [-80, 110, -600], look: [0, 140, 0] }, to: { pos: [50, 140, -540], look: [0, 160, 0] }, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [190, 200, 220], look: [0, 230, 0] }, to: { pos: [150, 240, 180], look: [0, 250, 0] }, push: 0 })
    .follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-220, -60, k), lerp(22, 48, k), lerp(-205, -185, k)], look: [lerp(-60, 0, k), 150, 0] }; })
    .follow(T0(6), (t, u) => { const h = lerp(120, 290, ease.inOut(u)), a = 0.2 + 2.0 * u, r = rAt(h) + 32; return { pos: [Math.cos(a) * r, h + 6, Math.sin(a) * r], look: [0, h + 10, 0] }; })
    .add({ t0: T0(7), orbit: { center: [30, 0, 38], radius: 12, radius2: 8, height: 2.4, height2: 1.8, a0: 0.4, a1: 1.6, lookY: 4 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 170, radius2: 140, height: 40, height2: 100, a0: 1.8, a1: 0.0, lookY: 190 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [R0 + 22, 130, 50], look: [R0 - 8, 140, 0] }, to: { pos: [R0 + 18, 165, -40], look: [R0 - 8, 160, 0] }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [R0 + 26, 150, 0], radius: 34, radius2: 24, height: 6, height2: 2, a0: 0.4, a1: 1.5, lookY: 0 }, push: 0 })
    .follow(T0(11), (t, u) => { const a = 0.3 + 2.0 * u, h = 165; return { pos: [Math.cos(a) * 62, h + 20 - 20 * u, Math.sin(a) * 62], look: [0, h - 10, 0] }; })
    .add({ t0: T0(12), orbit: { center: [0, -20, 0], radius: 70, radius2: 50, height: 60, height2: 35, a0: 0.2, a1: 2.0, lookY: 0 }, push: 0 })
    .follow(T0(13), (t, u) => { const a = 0.2 + 1.5 * u; return { pos: [Math.sin(a) * 105, 25 + 20 * u, Math.cos(a) * 130], look: [0, 15 + 15 * u, 0] }; })
    .follow(T0(14), (t, u) => { const k = ease.inOut(u), h = lerp(30, 280, k); const a = 0.6 + 1.6 * k, r = rAt(h) + 16; return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [0, h + 25, 0] }; })
    .add({ t0: T0(15), orbit: { center: [0, 270, 0], radius: 70, radius2: 55, height: 15, height2: 35, a0: 0.0, a1: 2.0, lookY: 20 }, push: 0 })
    .follow(T0(16), (t, u) => { const p = gusPos(Math.min(t, tDrop + 1.2)), k = prog(t, tDrop, 0.8); return { pos: [gTip.x + 16 - 10 * k, gTip.y + 8 + 10 * k, gTip.z + 18 - 10 * k], look: [lerp(p.x, 0, k * 0.5), p.y, lerp(p.z, 0, k * 0.5)] }; })
    .add({ t0: T0(17), orbit: { center: [0, 244, 0], radius: 45, radius2: 32, height: 20, height2: 9, a0: 0.0, a1: 2.4, lookY: -2 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 200, radius2: 150, height: 70, height2: 150, a0: -0.6, a1: 1.4, lookY: 180 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 200, radius2: 170, height: 45, height2: 65, a0: 2.0, a1: -0.6, lookY: 235 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(20), orbit: { center: [fTip.x, fTip.y + 0.3, fTip.z], radius: 7.5, radius2: 5, height: 3.4, height2: 2.2, a0: 0.1, a1: 3.2, lookY: 1.2 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(9), T0(14), at(/^95|ninety/, T0(1)), at(/^stuck/, T0(7)), at(/^11|eleven/, T0(8)), at(/^23|twenty/, T0(13)), at(/^100|hundred/, T0(15)), tDrop, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let n = 0; n < 8; n++) sfx.push({ t: T0(1) + 0.3 + n * D(1) * 0.09, type: 'thud' });
  [0.6, T0(3) + 1.2, T0(7) + 0.3, T0(8) + 2.2, T0(10) + 0.5, T0(11) + 0.6, T0(13) + 1.2, tDrop - 0.3, T0(19) + 0.6, T0(20) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 5; n++) sfx.push({ t: T0(15) + 0.2 + (n + 1) * D(15) * 0.85 / 5, type: 'thud' });
  sfx.push({ t: at(/^stuck/, T0(7)) ?? T0(7) + 2.6, type: 'ding' }, { t: T0(9) + 0.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
