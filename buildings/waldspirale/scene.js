// Waldspirale (Darmstadt) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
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
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };

  // ---------------- dimensions ----------------
  const NS = 60, DEP = 13, FL = 3, ZR = 72;       // segments, building depth, floor height, road z
  const ARM = 40, RU = 30;                        // U arms length, semicircle radius
  const LU = ARM * 2 + Math.PI * RU;              // centreline length
  const uPath = s => {                            // point + tangent angle on the U centreline (s in 0..1)
    const d = s * LU;
    if (d < ARM) return { x: -RU, z: ARM - d, a: Math.PI / 2 };                      // arm A heading -z
    if (d < ARM + Math.PI * RU) { const th = Math.PI - (d - ARM) / RU; return { x: RU * Math.cos(th), z: -RU * Math.sin(th), a: Math.PI / 2 - (d - ARM) / RU }; }
    const e = d - ARM - Math.PI * RU; return { x: RU, z: e, a: -Math.PI / 2 };
  };

  // ---------------- world: Darmstadt ----------------
  const rG = rng(99);
  const ground = kit.plane(scene, [3000, 3000], 0xcfcabf, [0, 0, 0]);
  ground.material = new THREE.MeshStandardMaterial({ roughness: 0.95, map: (() => { const t = cvTex(64, 64, g => { g.fillStyle = '#cfcabf'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#bab4a8'; g.fillRect(0, 0, 64, 3); g.fillRect(0, 0, 3, 64); }); t.repeat.set(300, 300); return t; })() });
  const lawn = kit.plane(scene, [140, 120], 0x8fbf63, [0, 0.03, 0]);
  lawn.material = new THREE.MeshStandardMaterial({ roughness: 0.95, map: (() => { const t = cvTex(128, 128, g => { g.fillStyle = '#8fbf63'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7cad52'; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 16); for (let n = 0; n < 260; n++) { g.fillStyle = rG() < 0.5 ? '#a6cf7a' : '#6a9a45'; g.fillRect(rG() * 128, rG() * 128, 2, 2); } }); t.repeat.set(12, 10); return t; })() });
  kit.box(scene, [3000, 0.1, 10], 0x5d6168, [0, 0, ZR]);
  for (let x = -1000; x < 1000; x += 10) kit.box(scene, [4, 0.12, 0.3], 0xffffff, [x, 0, ZR]);
  kit.box(scene, [3000, 0.15, 4], 0xe4ded2, [0, 0, ZR - 7]);
  const cars = [];
  for (let n = 0; n < 16; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 67, v: d * (10 + (n % 3) * 3), z: ZR + d * 2.4 }); }
  kit.city(scene, [-900, ZR + 14, 900, 900], { seed: 31, minH: 10, maxH: 26, cell: 26, fill: 0.75 });
  kit.city(scene, [-900, -900, 900, -110], { seed: 32, minH: 10, maxH: 28, cell: 26, fill: 0.75 });
  kit.city(scene, [-900, -110, -110, ZR - 12], { seed: 33, minH: 10, maxH: 24, cell: 26, fill: 0.7 });
  kit.city(scene, [110, -110, 900, ZR - 12], { seed: 34, minH: 10, maxH: 24, cell: 26, fill: 0.7 });
  for (let n = 0; n < 24; n++) { const x = -100 + rG() * 200; kit.tree(scene, [x, 0, ZR - 11 + rG() * 2], 2 + rG()); }
  const peds = kit.crowd(scene, 36, [-90, ZR - 9, 90, ZR - 5], 0, 17);
  // playground in the courtyard
  const play = new THREE.Group(); scene.add(play);
  kit.box(play, [3, 2.4, 3], 0xe6392f, [-6, 0, 18]); kit.box(play, [0.3, 3, 6], 0xf2c230, [4, 0, 16]); kit.rod(play, [2, 0, 22], [6, 2.6, 22], 0.2, 0x2f6fe6); kit.box(play, [5, 0.4, 5], 0xd9c39a, [0, 0, 24]);
  const kids = kit.crowd(scene, 10, [-14, 8, 6, 24], 0, 3); kids.forEach(k => k.scale.setScalar(0.7));
  const client = kit.person(scene, [-20, 0, ZR - 8], 1.1);
  const cBub = kit.bubble(scene, 'Flats, please!', [-20, 2.5, ZR - 8], 1.3); cBub.visible = false;

  // ---------------- facade textures: identical grid vs every window different ----------------
  const PINK = '#e9c9c0';
  const gridTex = () => cvTex(64, 384, g => { g.fillStyle = PINK; g.fillRect(0, 0, 64, 384); for (let f = 0; f < 12; f++) { g.fillStyle = '#3a4a5c'; g.fillRect(14, f * 32 + 8, 36, 18); g.fillStyle = '#ffffff'; g.fillRect(31, f * 32 + 8, 2, 18); } });
  const wildTex = seed => { const r = rng(seed); return cvTex(64, 384, g => {
    g.fillStyle = PINK; g.fillRect(0, 0, 64, 384);
    const bands = ['#d98c7a', '#8fb3d9', '#e0c35a', '#9ccf8a', '#c79ad9'];
    for (let f = 0; f < 12; f++) {
      if (r() < 0.25) { g.fillStyle = bands[Math.floor(r() * 5)]; g.beginPath(); g.moveTo(0, f * 32 + 30); for (let x = 0; x <= 64; x += 8) g.lineTo(x, f * 32 + 29 + Math.sin(x * 0.2 + f) * 2.5); g.lineTo(64, f * 32 + 32); g.lineTo(0, f * 32 + 32); g.fill(); }
      const n = 1 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        const w = 10 + r() * 18, h = 10 + r() * 14, x = 4 + (k * 30) + r() * (26 - w * 0.5), y = f * 32 + 4 + r() * (24 - h * 0.6);
        g.fillStyle = ['#ffffff', '#f2c230', '#2f6fe6', '#3cb35a', '#e6392f'][Math.floor(r() * 5)];
        const shape = Math.floor(r() * 4);
        g.beginPath();
        if (shape === 0) g.rect(x - 2, y - 2, w + 4, h + 4); else if (shape === 1) g.ellipse(x + w / 2, y + h / 2, w / 2 + 2, h / 2 + 2, 0, 0, Math.PI * 2); else if (shape === 2) { g.rect(x - 2, y + h / 2, w + 4, h / 2 + 2); g.ellipse(x + w / 2, y + h / 2, w / 2 + 2, h / 2 + 2, 0, Math.PI, 0); } else g.roundRect(x - 2, y - 2, w + 4, h + 4, 6);
        g.fill();
        g.fillStyle = '#34465a'; g.beginPath();
        if (shape === 0) g.rect(x, y, w, h); else if (shape === 1) g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); else if (shape === 2) { g.rect(x, y + h / 2, w, h / 2); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, Math.PI, 0); } else g.roundRect(x, y, w, h, 5);
        g.fill();
      }
    }
  }); };

  // ---------------- the building: NS segments placed per frame ----------------
  const bld = new THREE.Group(); scene.add(bld);
  const segs = [];
  for (let i = 0; i < NS; i++) {
    const gT = gridTex(), wT = wildTex(1000 + i * 7);
    const mat = new THREE.MeshStandardMaterial({ map: gT, roughness: 0.8 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, DEP), mat); m.castShadow = m.receiveShadow = true; bld.add(m);
    const green = kit.box(bld, [1, 0.6, DEP + 0.2], 0x6fa64a, [0, 0, 0], { unique: true, center: true }); green.visible = false;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, DEP + 0.3), kit.mat(0x9a9590)); bld.add(top);
    segs.push({ m, mat, gT, wT, green, top, s: (i + 0.5) / NS, wild: false });
  }
  const segAt = (s, kU, kR) => {
    const p0 = { x: lerp(-45, 45, s), z: 8, a: 0 }, pu = uPath(s);
    let da = pu.a - p0.a; while (da > Math.PI) da -= Math.PI * 2;
    const x = lerp(p0.x, pu.x, kU), z = lerp(p0.z, pu.z, kU), a = p0.a + da * kU;
    const h = lerp(24, lerp(2 * FL, 12 * FL, s), kR);
    return { x, z, a, h };
  };
  // roof trees, window trees, domes
  const roofTrees = [], rR = rng(55);
  for (let n = 0; n < 46; n++) { const s = rR(); const g = kit.tree(scene, [0, 0, 0], 1.4 + rR() * 1.4); g.visible = false; roofTrees.push({ g, s, off: (rR() - 0.5) * (DEP - 3), k: s }); }
  roofTrees.sort((a, b) => a.s - b.s);
  for (let n = roofTrees.length - 1; n >= 0; n--) if ([0.97, 0.82].some(d => Math.abs(roofTrees[n].s - d) < 0.035)) { scene.remove(roofTrees[n].g); roofTrees.splice(n, 1); }
  const winTrees = [];
  for (let n = 0; n < 12; n++) { const s = 0.08 + n / 12 * 0.84; const g = kit.tree(scene, [0, 0, 0], 1.1); g.visible = false; winTrees.push({ g, s, y: 5 + (n * 7) % 14 }); }
  const domeGeo = new THREE.LatheGeometry([[0, 0], [2.2, 0.2], [3.2, 1.6], [3.0, 3.4], [1.8, 5.0], [0.6, 6.2], [0.15, 7.4], [0, 8.2]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const goldMat = kit.mat(0xe8b93a, { metalness: 0.75, roughness: 0.25, emissive: 0xa06a00, emissiveIntensity: 0.25 });
  const domes = [0.97, 0.82].map(s => { const g = new THREE.Group(); scene.add(g); const d = new THREE.Mesh(domeGeo, goldMat); d.castShadow = true; g.add(d); kit.box(g, [1.2, 1.4, 1.2], 0xe9c9c0, [0, -1.2, 0]); const sp = kit.rod(g, [0, 8, 0], [0, 11, 0], 0.12, 0xe8b93a); g.visible = false; return { g, s }; });
  // props
  const redLines = [];
  for (const z of [8 + DEP / 2 + 0.2, 8 - DEP / 2 - 0.2]) { const m = kit.rod(scene, [-45, 24.3, z], [45, 24.3, z], 0.35, 0xff2a1a); redLines.push(m); }
  for (const x of [-45, 45]) { const m = kit.rod(scene, [x, 0, 8 + DEP / 2 + 0.2], [x, 24.3, 8 + DEP / 2 + 0.2], 0.35, 0xff2a1a); redLines.push(m); }
  redLines.forEach(m => (m.visible = false));
  const lblNo = kit.label(scene, 'NO STRAIGHT LINES!', [0, 34, 10], 5, { color: '#ff4a2e', stroke: '#ffffff' }); lblNo.visible = false;
  const ruler = kit.box(scene, [6, 0.6, 0.15], 0xf2d24a, [0, 0, 0], { center: true }); ruler.visible = false;
  const lbl2 = kit.label(scene, '2 FLOORS', [-17, 13, ARM + 4], 5), lbl12 = kit.label(scene, '12 FLOORS', [17, 46, ARM], 6, { color: '#ffd84a' });
  lbl2.visible = lbl12.visible = false;
  const board = new THREE.Group(); scene.add(board); board.visible = false;
  kit.box(board, [0.8, 0.12, 0.3], 0xe6392f, [0, 0.25, 0]); for (const dx of [-0.28, 0.28]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 8), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.1, 0); board.add(w); }
  board.scale.setScalar(3);
  const lblSlide = kit.label(scene, 'WHEEE!', [0, 0, 0], 2.4, { color: '#ffffff' }); lblSlide.visible = false;
  const lblWin = kit.label(scene, '1,000+ WINDOWS', [0, 44, 10], 1.7, { color: '#ffd84a' }); lblWin.visible = false;
  const lblSame = kit.label(scene, 'NO TWO ALIKE', [0, 38.5, 10], 1.15); lblSame.visible = false;
  // handles board in the courtyard
  const HB = new THREE.Vector3(14, 0, 30);
  const handles = new THREE.Group(); handles.position.copy(HB); scene.add(handles); handles.visible = false;
  kit.box(handles, [7, 3, 0.3], 0xe9c9c0, [0, 0, 0]);
  const HC = [0xd4a23a, 0x8a8f96, 0x2f6fe6, 0xe6392f, 0x3cb35a, 0xb07a4a];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); g.position.set(-2.75 + n * 1.1, 1.6, 0.25); handles.add(g); const c = HC[n];
    if (n === 0) kit.box(g, [0.6, 0.12, 0.12], c, [0.2, 0, 0.1], { center: true });
    else if (n === 1) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16), kit.mat(c)); r.position.z = 0.1; g.add(r); }
    else if (n === 2) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), kit.mat(c)); b.position.z = 0.15; g.add(b); }
    else if (n === 3) kit.box(g, [0.12, 0.6, 0.12], c, [0, -0.15, 0.1], { center: true });
    else if (n === 4) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 16, Math.PI), kit.mat(c)); r.position.z = 0.1; g.add(r); }
    else { const k = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 8), kit.mat(c)); k.rotation.x = Math.PI / 2; k.position.z = 0.25; g.add(k); }
    const plate = kit.box(g, [0.3, 0.5, 0.05], 0xdddddd, [0, -0.25, 0]);
  }
  const lblHand = kit.label(scene, 'EVERY HANDLE DIFFERENT', [HB.x, 4.6, HB.z], 0.8, { color: '#ffd84a' }); lblHand.visible = false;
  const lbl105 = kit.label(scene, '105 APARTMENTS', [0, 66, 0], 28, { color: '#ffd84a' }); lbl105.visible = false;
  const title = kit.label(scene, 'WALDSPIRALE', [0, 64, 0], 15); title.visible = false;
  const sub = kit.label(scene, 'Darmstadt · 2000', [0, 55, 0], 6.5); sub.visible = false;

  // Gus: hops along the courtyard facade (S15), sits on a dome (S18)
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const nope = kit.bubble(scene, 'Nope... nope...', [0, 0, 0], 1.0); nope.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const _v = new THREE.Vector3(), _u = new THREE.Vector3();
  const hud = (o, d, up) => { _v.set(0, 0, -1).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion); o.position.copy(camera.position).addScaledVector(_v, d).addScaledVector(_u, up); };
  // ---------------- timeline ----------------
  const ledge = (s, y) => { const p = uPath(s), inward = { x: Math.sin(p.a), z: Math.cos(p.a) }; return new THREE.Vector3(p.x + inward.x * (DEP / 2 + 0.6), y, p.z + inward.z * (DEP / 2 + 0.6)); };
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); });
    peds.forEach((p, n) => { p.position.x = -90 + (((n * 5 + t * (n % 2 ? 1.3 : -1.1)) % 180) + 180) % 180; p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.1; });
    kids.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.25; });
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));
    ruler.visible = t > 2.4 && t < T0(1); if (ruler.visible) { const k = prog(t, 2.4, 0.6); ruler.position.set(-20, 3.4, ZR - 8); ruler.rotation.z = k > 0.5 ? 0.6 : 0; ruler.scale.x = k > 0.5 ? 0.5 : 1; }

    // S1 rise, S5 bend into U, S6 ramp the roof
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.1, D(1) * 0.7, ease.out);
    const kU = prog(t, T0(5) + 0.2, D(5) * 0.8, ease.inOut), kR = prog(t, T0(6) + 0.3, D(6) * 0.7, ease.inOut);
    play.visible = kids[0].visible = kU > 0.6; kids.forEach(k => (k.visible = kU > 0.6));
    const ds = lerp(90 / NS, LU / NS, kU) + 0.15;
    const greenK = prog(t, T0(9) + 0.3, D(9) * 0.7, ease.linear);
    const wildK = prog(t, T0(12) + 0.2, D(12) * 0.7, ease.linear);
    segs.forEach((g, i) => {
      const q = segAt(g.s, kU, kR), h = Math.max(0.05, q.h * rise);
      g.m.position.set(q.x, h / 2, q.z); g.m.rotation.y = q.a; g.m.scale.set(ds, h, 1);
      g.top.position.set(q.x, h + 0.25, q.z); g.top.rotation.y = q.a; g.top.scale.set(ds, 1, 1); g.top.visible = rise > 0.02;
      g.m.visible = rise > 0.001;
      const tex = g.mat.map; tex.repeat.set(1, h / (12 * FL)); tex.offset.set(0, 0);
      const wantWild = g.s < wildK;
      if (wantWild !== g.wild) { g.wild = wantWild; g.mat.map = wantWild ? g.wT : g.gT; g.mat.needsUpdate = true; }
      g.green.visible = g.s < greenK; if (g.green.visible) { g.green.position.set(q.x, h + 0.55, q.z); g.green.rotation.y = q.a; g.green.scale.set(ds, 1, 1); }
    });
    redLines.forEach(m => (m.visible = t >= T0(3) + 0.4 && t < T0(4) + 0.4));
    show(lblNo, t, T0(3) + 1.6, T0(5));
    show(lbl2, t, at(/^two|^2/, T0(6)) ?? T0(6) + 1.5, T0(7));
    show(lbl12, t, at(/^12|twelve/, T0(6)) ?? T0(6) + 3, T0(7));
    // S7 skateboard down the grey roof
    board.visible = t >= T0(7) + 0.6 && t < T0(8) + 0.4;
    if (board.visible) { const k = prog(t, T0(7) + 0.6, D(7) * 0.9, ease.in), s = lerp(0.95, 0.05, k), q = segAt(s, 1, 1); board.position.set(q.x, q.h + 0.6, q.z); board.rotation.set(0, q.a + Math.PI, Math.atan2(30, LU) * 1.0); }
    show(lblSlide, t, T0(7) + 1.4, T0(8)); if (lblSlide.visible) lblSlide.position.set(board.position.x, board.position.y + 4, board.position.z);
    // S9 roof forest, S10 window trees
    roofTrees.forEach(r => { const on = r.s < greenK; r.g.visible = on; if (on) { const q = segAt(r.s, 1, 1); const nx = Math.cos(q.a + Math.PI / 2), nz = -Math.sin(q.a + Math.PI / 2); r.g.position.set(q.x + nx * r.off, q.h + 0.8, q.z + nz * r.off); const k = prog(t, T0(9) + 0.3 + r.s * D(9) * 0.7, 0.5, ease.back); r.g.scale.setScalar(Math.max(0.01, k) * (1.4 + r.k)); r.g.rotation.z = Math.sin(t * 1.5 + r.s * 20) * 0.04; } });
    winTrees.forEach((w, n) => { const ta = T0(10) + 0.5 + n * 0.18; w.g.visible = t >= ta; if (w.g.visible) { const p = uPath(w.s), out = { x: -Math.sin(p.a), z: -Math.cos(p.a) }; w.g.position.set(p.x + out.x * (DEP / 2 + 0.4), w.y, p.z + out.z * (DEP / 2 + 0.4)); w.g.rotation.set(out.z * 0.9, 0, -out.x * 0.9); w.g.scale.setScalar(Math.max(0.01, prog(t, ta, 0.5, ease.back)) * 1.1); } });
    // S12 windows
    show(lblWin, t, at(/^thousand/, T0(12)) ?? T0(12) + 1, T0(13));
    show(lblSame, t, at(/^same/, T0(12)) ?? T0(12) + 2.4, T0(13));
    if (lblWin.visible) hud(lblWin, 15, 4.6); if (lblSame.visible) hud(lblSame, 15, 3.1);
    show(handles, t, T0(13) + 0.1, T0(14));
    show(lblHand, t, T0(13) + 0.8, T0(14));
    // S14 domes
    domes.forEach((d, n) => { const ta = (at(/^domes|^onion/, T0(14)) ?? T0(14) + 2.5) + n * 0.4; d.g.visible = t >= ta; if (d.g.visible) { const q = segAt(d.s, 1, 1); d.g.position.set(q.x, q.h + 1.5, q.z); d.g.scale.setScalar(Math.max(0.01, prog(t, ta, 0.6, ease.back))); d.g.rotation.y = t * 0.3; } });

    // S15 Gus hops along the courtyard windows; S18 on a dome
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const u = (t - T0(15)) / D(15), hop = Math.floor(u * 8), f = u * 8 - hop;
      const s0 = 0.38 + hop * 0.03, s1 = s0 + 0.03, p0 = ledge(s0, 8), p1 = ledge(s1, 8);
      gus.position.copy(p0).lerp(p1, ease.inOut(f)); gus.position.y += Math.sin(f * Math.PI) * 1.2;
      gus.scale.setScalar(1.5); gus.lookAt(p1.x, gus.position.y, p1.z); gus.rotateY(-Math.PI / 2); gus.userData.flap(t, f > 0.2 && f < 0.8);
    } else if (t >= T0(18) - 0.2) { gOn = true; gus.scale.setScalar(0.9); const q = segAt(0.82, 1, 1); gus.position.set(q.x, q.h + 1.5 + 8.25, q.z); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    nope.position.set(gus.position.x, gus.position.y + 1.5, gus.position.z); show(nope, t, T0(15) + 1.0, T0(16));
    next.position.set(gus.position.x, gus.position.y + 1.6, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);

    show(lbl105, t, at(/^105|hundred/, T0(16)) ?? T0(16) + 2, T0(17));
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const GL = (() => { const p = ledge(0.5, 8); return p; })();
  const DT = (() => { const q = segAt(0.82, 1, 1); return new THREE.Vector3(q.x, q.h + 1.5 + 8.25, q.z); })();
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-180, -26, k); return { pos: [x, lerp(4, 2.8, k), ZR - 4], look: [x + lerp(30, 8, k), lerp(3, 2.6, k), ZR - 9] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 8], radius: 80, radius2: 60, height: 6, height2: 18, a0: -0.8, a1: 0.5, lookY: 12 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [20, 5, 40], look: [0, 12, 8] }, to: { pos: [12, 8, 30], look: [0, 12, 8] }, push: 0.1, drift: 0.5 })
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-60, 50, k), 16, 56], look: [lerp(-30, 30, k), 14, 8] }; })
    .add({ t0: T0(4), from: { pos: [-50, 30, 70], look: [0, 12, 8] }, to: { pos: [-40, 26, 60], look: [0, 12, 8] }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 5], radius: 110, radius2: 90, height: 60, height2: 80, a0: 0.8, a1: -0.3, lookY: 5 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 18], radius: 120, radius2: 104, height: 26, height2: 40, a0: -0.7, a1: 0.35, lookY: 22 }, push: 0 })
    .follow(T0(7), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(70, 40, k), lerp(50, 30, k), lerp(-40, 70, k)], look: [lerp(20, -20, k), lerp(28, 10, k), lerp(-10, 20, k)] }; })
    .add({ t0: T0(8), from: { pos: [0, 90, 90], look: [0, 18, 0] }, to: { pos: [0, 80, 70], look: [0, 18, 0] }, push: 0 })
    .follow(T0(9), (t, u) => { const a = -0.8 + 2.0 * u; return { pos: [Math.sin(a) * 90, lerp(60, 50, u), Math.cos(a) * 90], look: [0, 18, 0] }; })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 72, radius2: 56, height: 8, height2: 14, a0: -2.2, a1: -1.2, lookY: 12 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [60, 40, 90], look: [0, 15, 0] }, to: { pos: [20, 12, 40], look: [0, 14, 0] }, push: 0 })
    .follow(T0(12), (t, u) => { const k = ease.inOut(u), s = lerp(0.15, 0.85, k), p = ledge(s, 0), q = uPath(s); return { pos: [p.x * 0.35, lerp(6, 14, k), p.z * 0.35 + 12], look: [p.x, lerp(10, 18, k), p.z] }; })
    .follow(T0(13), (t, u) => { const k = ease.inOut(u); return { pos: [HB.x + lerp(-3, 2, k), 2.2, HB.z + lerp(8.5, 7, k)], look: [HB.x + lerp(-0.8, 0.6, k), 1.9, HB.z] }; })
    .add({ t0: T0(14), orbit: { center: [30, 36, 22], radius: 52, radius2: 40, height: 10, height2: 6, a0: 1.3, a1: 0.1, lookY: 2 }, push: 0 })
    .follow(T0(15), (t, u) => { const s = 0.38 + u * 0.24, p = ledge(s, 8), c = new THREE.Vector3(0, 8, 10); const d = c.clone().sub(p).normalize(); return { pos: [p.x + d.x * 15, 10, p.z + d.z * 15], look: [p.x, 8.2, p.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 130, radius2: 100, height: 40, height2: 70, a0: -0.6, a1: 0.6, lookY: 15 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 120, radius2: 100, height: 14, height2: 30, a0: 0.7, a1: -0.4, lookY: 30 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [DT.x, DT.y, DT.z], radius: 4.5, radius2: 3.4, height: 1.6, height2: 1.1, a0: 0.2, a1: 2.8, lookY: 0.7 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), T0(11), at(/^12|twelve/, T0(6)), at(/^thousand/, T0(12)), T0(16) + 0.4, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 1.6, T0(7) + 1.4, T0(13) + 0.8, T0(15) + 1.0, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 2; n++) sfx.push({ t: (at(/^domes|^onion/, T0(14)) ?? T0(14) + 2.5) + n * 0.4, type: 'ding' });
  sfx.push({ t: T0(8) + 0.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
