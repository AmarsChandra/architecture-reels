// Inntel Hotel Zaandam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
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
  const r0 = rng(21);

  // ---------------- ground, canal, streets ----------------
  const cobble = cvTex(128, 128, g => { g.fillStyle = '#b9b0a4'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < 128; x += 8) { g.fillStyle = ['#a89e92', '#c6bdb1', '#9d9488'][(x * 7 + y * 3) % 3]; g.fillRect(x + 1, y + 1, 6, 6); } });
  cobble.repeat.set(160, 160);
  const ground = kit.plane(scene, [1300, 1300], 0xb9b0a4, [0, 0, 0]); ground.material = new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.95 });
  const waterTex = cvTex(128, 128, g => { g.fillStyle = '#4e7f8f'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; for (let n = 0; n < 30; n++) { const x = r0() * 128, y = r0() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y); g.stroke(); } });
  waterTex.repeat.set(40, 4);
  const canal = kit.plane(scene, [1300, 26], 0x4e7f8f, [0, 0.08, 70]); canal.material = new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.1 });
  on(t => { waterTex.offset.x = t * 0.02; });
  for (const z of [56, 84]) kit.box(scene, [1300, 0.6, 1], 0x8a8278, [0, 0, z]);

  // ---------------- house kit ----------------
  const GREENS = ['#1f5a3a', '#2c6e46', '#3c8452', '#4f9a62'];
  const facadeTex = {};
  const getTex = col => facadeTex[col] || (facadeTex[col] = cvTex(128, 128, g => {
    g.fillStyle = col; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2; for (let y = 4; y < 128; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
    g.fillStyle = '#ffffff'; for (const x of [18, 76]) { g.fillRect(x, 26, 34, 42); g.fillStyle = '#26323a'; g.fillRect(x + 4, 30, 12, 16); g.fillRect(x + 18, 30, 12, 16); g.fillRect(x + 4, 50, 12, 14); g.fillRect(x + 18, 50, 12, 14); g.fillStyle = '#ffffff'; }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 5); g.fillRect(0, 0, 5, 128); g.fillRect(123, 0, 5, 128);
  }));
  const gableGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.5); s.lineTo(-0.5, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; })();
  const roofMat = kit.mat(0x2e3236), trimMat = kit.mat(0xffffff);
  function house(parent, { w = 6, h = 6, d = 7, col = GREENS[1], roof = true } = {}) {
    const g = new THREE.Group(); parent.add(g);
    const tex = getTex(col);
    const side = kit.mat(new THREE.Color(col).getHex());
    const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, front, front]); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    if (roof) {
      const gb = new THREE.Mesh(gableGeo, side); gb.scale.set(w, w * 0.9, d); gb.position.y = h; gb.castShadow = true; g.add(gb);
      const sl = Math.hypot(w / 2, w * 0.45) + 0.3;
      for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(sl, 0.3, d + 0.4), roofMat); r.position.set(sx * w / 4, h + w * 0.225 + 0.15, 0); r.rotation.z = -sx * Math.atan2(w * 0.45, w / 2); r.castShadow = true; g.add(r); }
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.3), trimMat); tr.position.set(0, h + w * 0.45, d / 2 + 0.1); g.add(tr);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.2), kit.mat(0xffffff)); door.position.set(w * 0.33, 1.05, d / 2 + 0.05); g.add(door);
    g.userData = { w, h, d };
    return g;
  }

  // ---------------- the old town ----------------
  const town = [];
  const row = (z0, ry, x0, x1, seed) => { const r = rng(seed); for (let x = x0; x < x1;) { const w = 5 + r() * 3; if (Math.abs(x + w / 2) > 46 || Math.abs(z0) > 50) { const hh = house(scene, { w, h: 5 + r() * 3, d: 8, col: GREENS[Math.floor(r() * 4)] }); hh.position.set(x + w / 2, 0, z0); hh.rotation.y = ry; town.push(hh); } x += w + 0.6 + r() * 1.5; } };
  row(48, 0, -260, 260, 1); row(92, Math.PI, -260, 260, 2); row(-40, 0, -260, 260, 3); row(-80, Math.PI, -260, 260, 4); row(130, 0, -260, 260, 5); row(-130, Math.PI, -260, 260, 6);
  const trees = []; for (let n = 0; n < 40; n++) { const x = -250 + n * 12.8; trees.push(kit.tree(scene, [x, 0, 54], 2.2)); }
  // bikes on the quay (foreground parallax)
  for (let n = 0; n < 50; n++) { const x = -200 + n * 8 + r0() * 3; const g = new THREE.Group(); g.position.set(x, 0, 52.5); g.rotation.y = 0.3; scene.add(g); for (const dx of [-0.55, 0.55]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 6, 16), kit.mat(0x222222)); wh.position.set(dx, 0.38, 0); g.add(wh); } kit.box(g, [1.1, 0.06, 0.06], [0xd23c3c, 0x2a5fb0, 0x222222, 0xe8c040][n % 4], [0, 0.6, 0]); }
  kit.city(scene, [-700, -700, 700, -170], { seed: 41, minH: 8, maxH: 22, cell: 26, fill: 0.55 });

  const client = kit.person(scene, [6, 0, 30], 1.1);
  const cBub = kit.bubble(scene, 'A big hotel, please!', [6, 2.6, 30], 1.3); cBub.visible = false;

  // ---------------- S1-S3: the glass box ----------------
  const glassBox = kit.box(scene, [36, 40, 18], 0x9fc6dc, [0, 0, 0], { transparent: true, opacity: 0.7, metalness: 0.4, roughness: 0.1 });
  glassBox.visible = false;
  const boxGrid = new THREE.Group(); glassBox.add(boxGrid);
  for (let y = 4; y < 40; y += 4) kit.box(boxGrid, [36.2, 0.25, 18.2], 0x5d7684, [0, y, 0]);
  const lblSquash = kit.label(scene, 'SQUASHED!', [0, 46, 10], 7, { color: '#ff4a2e', stroke: '#ffffff' }); lblSquash.visible = false;
  const near = town.filter(h => Math.abs(h.position.x) < 70 && (h.position.z === 48 || h.position.z === -40));

  // ---------------- the stacked hotel ----------------
  const hotel = new THREE.Group(); scene.add(hotel);
  const core = kit.box(hotel, [30, 40, 12], 0x9a9a96, [0, 0, 0]); core.visible = false;
  { const ctex = cvTex(64, 64, g => { g.fillStyle = '#9a9a96'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7c7c78'; g.fillRect(0, 60, 64, 4); g.fillRect(30, 0, 2, 64); }); ctex.repeat.set(8, 10); core.material = new THREE.MeshStandardMaterial({ map: ctex, roughness: 0.9 }); }
  const H = []; // stacked houses
  const hr = rng(77);
  const LAYER = 4.2;
  let blue = null;
  for (let L = 0; L < 10 && H.length < 70; L++) {
    // front (+z) and back (-z): 3 houses each; sides (+x / -x): 1 each  -> ~8 per layer
    const slots = [];
    let x = -16 + hr() * 2;
    while (x < 15) { const w = 6.8 + hr() * 3; slots.push({ x: x + w / 2, z: 6.4 + hr() * 1.6, ry: 0, w }); x += w + 0.2; }
    x = -16 + hr() * 2;
    while (x < 15) { const w = 6.8 + hr() * 3; slots.push({ x: x + w / 2, z: -6.4 - hr() * 1.6, ry: Math.PI, w }); x += w + 0.2; }
    for (const sx of [-1, 1]) slots.push({ x: sx * (15.5 + hr() * 1.4), z: (hr() - 0.5) * 3, ry: sx * Math.PI / 2, w: 6 + hr() * 3 });
    for (const sl of slots) {
      if (H.length >= 70) break;
      const isBlue = false;
      const col = isBlue ? '#3a6fc4' : GREENS[Math.floor(hr() * 4)];
      const hh = house(hotel, { w: sl.w, h: 3.6, d: 6, col });
      const home = new THREE.Vector3(sl.x, L * LAYER + (L === 0 ? 0 : 0.2), sl.z);
      hh.position.copy(home); hh.rotation.y = sl.ry;
      const out = new THREE.Vector3(Math.sin(sl.ry), 0, Math.cos(sl.ry));
      H.push({ g: hh, home, out, L, isBlue, n: H.length, seed: hr() });
      if (isBlue) blue = H[H.length - 1];
    }
  }
  { const tops = H.filter(h => h.out.z > 0.5); const maxL = Math.max(...tops.map(h => h.L)); const cand = tops.filter(h => h.L === maxL); blue = cand[Math.floor(cand.length / 2)];
    const nb = house(hotel, { w: blue.g.userData.w, h: 3.6, d: 6, col: '#3a6fc4' }); nb.position.copy(blue.g.position); nb.rotation.y = blue.g.rotation.y; hotel.remove(blue.g); blue.g = nb; blue.isBlue = true; }
  const seed = H[0]; // the first house: "you take one little local house"
  const lbl70 = kit.label(scene, '70 HOUSES', [0, 50, 10], 9, { color: '#ffd84a' }); lbl70.visible = false;
  const swatches = new THREE.Group(); scene.add(swatches); swatches.position.set(0, 44, 10); swatches.visible = false;
  GREENS.forEach((c, i) => { const m = kit.box(swatches, [3, 3, 0.4], new THREE.Color(c).getHex(), [(i - 1.5) * 3.6, 0, 0], { center: true }); m.renderOrder = 11; });
  const lbl4 = kit.label(scene, '4 SHADES OF GREEN', [0, 40.5, 10], 4.2); lbl4.visible = false;
  const dim = new THREE.Group(); scene.add(dim); dim.visible = false;
  kit.rod(dim, [-22, 0, 9], [-22, 40, 9], 0.35, 0xffd84a); kit.rod(dim, [-24, 40, 9], [-20, 40, 9], 0.35, 0xffd84a); kit.rod(dim, [-24, 0, 9], [-20, 0, 9], 0.35, 0xffd84a);
  const lbl40 = kit.label(scene, '40 m', [-28, 22, 9], 6, { color: '#ffd84a' }); lbl40.visible = false;
  const lblWobble = kit.label(scene, 'WOBBLE...', [0, 50, 10], 6, { color: '#ff4a2e', stroke: '#ffffff' }); lblWobble.visible = false;
  const lblCore = kit.label(scene, 'CONCRETE CORE', [0, 48, 10], 6.5); lblCore.visible = false;
  const lblSkin = kit.label(scene, 'HOUSES = SKIN', [0, 42, 10], 5, { color: '#ffd84a' }); lblSkin.visible = false;
  // Monet's easel
  const EP = new THREE.Vector3(14, 0, 34);
  const easel = new THREE.Group(); easel.position.copy(EP); easel.rotation.y = Math.PI + 0.35; easel.scale.setScalar(1.4); scene.add(easel); easel.visible = false;
  for (const sx of [-0.6, 0.6]) { const l = kit.box(easel, [0.12, 3.2, 0.12], 0x7a5a3a, [sx, 0, 0]); l.rotation.z = -sx * 0.18; }
  kit.box(easel, [0.12, 3, 0.12], 0x7a5a3a, [0, 0, 0.6]).rotation.x = -0.3;
  const canvas = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshStandardMaterial({ map: cvTex(160, 120, g => { g.fillStyle = '#c9dbe6'; g.fillRect(0, 0, 160, 120); g.fillStyle = '#6f9a7a'; g.fillRect(0, 80, 160, 40); g.fillStyle = '#3a6fc4'; g.fillRect(55, 45, 50, 40); g.beginPath(); g.moveTo(50, 45); g.lineTo(80, 22); g.lineTo(110, 45); g.fill(); g.fillStyle = '#5b8f6a'; for (let n = 0; n < 40; n++) g.fillRect((n * 37) % 160, 70 + (n * 13) % 20, 6, 4); g.strokeStyle = '#8a6a3a'; g.lineWidth = 8; g.strokeRect(0, 0, 160, 120); }) }));
  canvas.position.set(0, 2.4, -0.25); canvas.rotation.set(0.12, Math.PI, 0); easel.add(canvas);
  const painter = kit.person(scene, [EP.x + 1.6, 0, EP.z + 2.2], 1.0); painter.visible = false;
  const lblMonet = kit.label(scene, 'MONET · 1871', [EP.x, 6.6, EP.z], 2.6, { color: '#9ac4ff' }); lblMonet.visible = false;
  const lblBlue = kit.label(scene, 'THE BLUE ONE', [0, 0, 0], 4.5, { color: '#9ac4ff' }); lblBlue.visible = false;
  const crowd = kit.crowd(scene, 50, [-30, 18, 30, 40], 0, 33); crowd.forEach(p => (p.visible = false));
  const lbl2010 = kit.label(scene, 'OPENED 2010', [0, 50, 10], 8, { color: '#ffd84a' }); lbl2010.visible = false;
  const lbl160 = kit.label(scene, '160 ROOMS', [0, 44, 10], 6); lbl160.visible = false;
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const knock = kit.bubble(scene, 'Knock knock!', [0, 0, 0], 1.2); knock.visible = false;
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, 52, 10);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.5, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [1.2, 3.6, 0.15], 0xe8742c, [-0.9, 2.8, -0.2]); kit.box(medal, [1.2, 3.6, 0.15], 0x2c6e46, [0.9, 2.8, -0.2]); }
  const lblPile = kit.label(scene, 'A WHOLE TOWN IN ONE PILE', [0, 65, 10], 6.5, { color: '#ffd84a' }); lblPile.visible = false;
  const title = kit.label(scene, 'INNTEL HOTEL', [0, 58, 10], 11); title.visible = false;
  const sub = kit.label(scene, 'Zaandam · 2010', [0, 51, 10], 5.5); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const ROOF = new THREE.Vector3(blue.home.x, blue.home.y + 3.6 + blue.g.userData.w * 0.45 + 0.4, blue.home.z);
  const tStack0 = T0(6) + 0.2, tStackDur = D(6) * 0.85;
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    show(cBub, t, 0.6, T0(1)); client.rotation.y = Math.sin(t * 3) * 0.3;
    // glass box rises, looms, squashes neighbours
    glassBox.visible = t >= T0(1) + 0.3 && t < T0(5);
    if (glassBox.visible) glassBox.scale.set(1, Math.max(0.01, prog(t, T0(1) + 0.3, 1.4, ease.out)), 1);
    const sq = t >= T0(3) && t < T0(5) ? prog(t, T0(3) + 0.8, 0.5, ease.out) : 0;
    near.forEach((h, n) => { h.scale.y = 1 - sq * 0.45; h.scale.x = 1 + sq * 0.12; });
    show(lblSquash, t, T0(3) + 1.3, T0(5));
    // hotel houses
    const wob = t >= T0(8) && t < T0(9) + 0.4 ? Math.sin((t - T0(8)) * 9) * 0.05 * Math.min(1, (t - T0(8)) * 2) : 0;
    const peel = t >= T0(10) ? prog(t, T0(10) + 0.3, 0.9, ease.out) * (1 - prog(t, T0(11) - 0.7, 0.6, ease.inOut)) : 0;
    core.visible = t >= T0(10) - 0.1 && t < T0(11);
    H.forEach(h => {
      let p = h.home.clone(), vis2 = true, sc = 1;
      if (t < T0(5)) vis2 = false;
      else if (t < tStack0) {
        // copies pop out of the first house in a row on the square
        if (h === seed) { p.set(0, 0, 18); sc = Math.max(0.01, prog(t, T0(5) + 0.2, 0.5, ease.back)); }
        else { const ta = T0(5) + 1.2 + (h.n / H.length) * (D(5) * 0.6); vis2 = t >= ta; const col = h.n % 14, rw = Math.floor(h.n / 14); p.set(-36 + col * 5.6, 0, 18 - rw * 7 + 4); sc = Math.max(0.01, prog(t, ta, 0.35, ease.back)); }
        h.g.rotation.y = 0;
      } else {
        const ta = tStack0 + (h.n / H.length) * tStackDur;
        const k = prog(t, ta, 0.55, ease.inOut);
        const col = h.n % 14, rw = Math.floor(h.n / 14);
        const from = h === seed ? new THREE.Vector3(0, 0, 18) : new THREE.Vector3(-36 + col * 5.6, 0, 18 - rw * 7 + 4);
        p = from.clone().lerp(h.home, k); p.y += Math.sin(k * Math.PI) * 14;
        h.g.rotation.y = k < 1 ? lerp(0, ry(h), k) : ry(h);
        p.addScaledVector(h.out, peel * (6 + h.seed * 4));
        // wobble: sway around the base
        p.x += wob * p.y; h.g.rotation.z = -wob * 0.6;
      }
      h.g.visible = vis2; h.g.position.copy(p); h.g.scale.setScalar(sc);
    });
    show(lbl70, t, at(/^seventy|^70/i, T0(7)) ?? T0(7) + 0.2, T0(8)); show(swatches, t, at(/^four|^4/i, T0(7)) ?? T0(7) + 1, T0(8)); show(lbl4, t, (at(/^four|^4/i, T0(7)) ?? T0(7) + 1) + 0.2, T0(8));
    vis(dim, t, (at(/^forty|^40/i, T0(8)) ?? T0(8) + 2) - 0.1, T0(9) + 0.4); show(lbl40, t, at(/^forty|^40/i, T0(8)) ?? T0(8) + 2, T0(9) + 0.4); show(lblWobble, t, T0(8) + 0.8, T0(9) + 0.4);
    show(lblCore, t, T0(10) + 0.9, T0(11)); show(lblSkin, t, T0(10) + 2.2, T0(11));
    // blue house glow
    if (blue && t >= T0(12)) { const b = Math.max(0, Math.sin((t - T0(12)) * 6)) * (t < T0(14) ? 1 : 0); blue.g.scale.setScalar(1 + b * 0.08); }
    lblBlue.position.set(blue.home.x, blue.home.y + 9, blue.home.z + 2); show(lblBlue, t, T0(12) + 0.5, T0(13));
    show(easel, t, T0(13) + 0.2, T0(14)); vis(painter, t, T0(13) + 0.2, T0(14)); show(lblMonet, t, at(/^1871/, T0(13)) ?? T0(13) + 2, T0(14));
    if (painter.visible) painter.rotation.y = Math.PI + 0.3 + Math.sin(t * 5) * 0.15;
    crowd.forEach((p, n) => { p.visible = t >= T0(14) && t < T0(16); if (p.visible) p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.12; });
    show(lbl2010, t, at(/^2010/, T0(14)) ?? T0(14) + 1, T0(15)); show(lbl160, t, at(/^160/, T0(14)) ?? T0(14) + 2, T0(15));
    // Gus knocks door to door
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const doors = [H[2], H[11], H[20], H[27], H[36]].filter(Boolean); const u = (t - T0(15)) / D(15) * doors.length; const i = Math.min(doors.length - 1, Math.floor(u)), f = u - i;
      const dpos = h => new THREE.Vector3(h.home.x + h.g.userData.w * 0.33 * Math.cos(ry(h)), h.home.y + 1.1, h.home.z).addScaledVector(h.out, h.g.userData.d / 2 + 0.6);
      const a = dpos(doors[i]), b = dpos(doors[Math.min(doors.length - 1, i + 1)]);
      const k = ease.inOut(Math.max(0, (f - 0.55) / 0.45));
      gus.position.copy(a).lerp(b, k); gus.position.y += Math.sin(k * Math.PI) * 2.5;
      gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, k > 0 && k < 1);
      if (f < 0.55) gus.rotation.z = Math.sin(t * 30) * 0.15;
    } else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(ROOF); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    knock.position.set(gus.position.x, gus.position.y + 1.8, gus.position.z); show(knock, t, T0(15) + 0.4, T0(16));
    next.position.set(gus.position.x, gus.position.y + 1.9, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    show(medal, t, T0(16) + 0.6, T0(17)); if (medal.visible) medal.scale.multiplyScalar(1.6); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lblPile, t, T0(16) + 1.6, T0(17));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
  });
  function ry(h) { return Math.atan2(h.out.x, h.out.z); }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u); return { pos: [lerp(70, 12, k), lerp(70, 3, k), lerp(175, 38, k)], look: [lerp(20, 6, k), lerp(0, 1.8, k), lerp(60, 30, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 85, radius2: 70, height: 6, height2: 20, a0: 0.9, a1: -0.3, lookY: 22 }, push: 0 })
    .follow(T0(2), (t, u) => ({ pos: [lerp(30, 24, u), 3, lerp(44, 40, u)], look: [0, 30, 0] }))
    .follow(T0(3), (t, u) => { const x = lerp(-80, 60, u); return { pos: [x, 4, 34], look: [x * 0.4, 12, 0] }; })
    .follow(T0(4), (t, u) => { const k = ease.out(u); return { pos: [lerp(70, 40, k), lerp(30, 20, k), lerp(90, 70, k)], look: [0, 4, 15] }; })
    .follow(T0(5), (t, u) => { const x = lerp(-40, 30, u); return { pos: [x, 12, 40], look: [x * 0.6, 0, 14] }; })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 95, radius2: 80, height: 12, height2: 30, a0: -0.9, a1: 0.7, lookY: 18 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 80, radius2: 70, height: 26, height2: 34, a0: 0.8, a1: -0.4, lookY: 30 }, push: 0 })
    .follow(T0(8), (t, u) => { const a = -0.6 + 1.0 * u; return { pos: [Math.sin(a) * 75, 8 + Math.sin(t * 9) * 0.3, Math.cos(a) * 75], look: [0, 24, 0] }; })
    .follow(T0(9), (t, u) => ({ pos: [lerp(50, 44, u), 20, lerp(60, 54, u)], look: [0, 20, 0] }))
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 90, radius2: 72, height: 30, height2: 22, a0: 0.5, a1: -0.7, lookY: 22 }, push: 0 })
    .follow(T0(11), (t, u) => { const k = ease.out(u); return { pos: [lerp(-60, -30, k), lerp(50, 44, k), lerp(60, 34, k)], look: [0, 34, 6] }; })
    .follow(T0(12), (t, u) => { const b = blue.home, a = -0.6 + 1.2 * u; return { pos: [b.x + Math.sin(a) * 22, b.y + 6, b.z + Math.cos(a) * 22], look: [b.x, b.y + 3, b.z] }; })
    .follow(T0(13), (t, u) => { const a = 0.9 - 1.4 * u; return { pos: [EP.x + Math.sin(a) * 9, 3.2, EP.z + Math.cos(a) * 9], look: [EP.x, 2.6, EP.z] }; })
    .follow(T0(14), (t, u) => { const x = lerp(-45, 45, u); return { pos: [x, 3, 40], look: [x * 0.3, 16, 0] }; })
    .follow(T0(15), (t, u) => { const p = gus.position; return { pos: [p.x + 2, p.y + 1.6, p.z + 9], look: [p.x, p.y + 0.4, p.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 78, radius2: 66, height: 20, height2: 30, a0: -0.8, a1: 0.5, lookY: 40 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 80, radius2: 72, height: 22, height2: 28, a0: 0.6, a1: -0.4, lookY: 42 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [ROOF.x, ROOF.y, ROOF.z], radius: 7.5, radius2: 6.5, height: 4.6, height2: 4.0, a0: 0.4, a1: 2.6, lookY: 0.6 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(9), T0(11), at(/^seventy|^70/i, T0(7)), at(/^2010/, T0(14)), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 1.3, T0(5) + 0.2, T0(10) + 0.9, T0(12) + 0.5, T0(15) + 0.4, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 0.2, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
