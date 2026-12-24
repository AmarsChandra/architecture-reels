// Nakagin Capsule Tower, Ginza, Tokyo — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- Ginza ----------------
  kit.plane(scene, [3000, 3000], 0x9a9fa4, [0, -0.02, 0]);
  kit.plane(scene, [44, 44], 0xd9c9a8, [0, -0.01, 0]);
  kit.plane(scene, [400, 10], 0x55595e, [0, 0.0, 30]); kit.plane(scene, [10, 400], 0x55595e, [-30, 0.0, 0]);
  for (let x = -190; x < 190; x += 6) kit.box(scene, [3, 0.03, 0.4], 0xf2efe6, [x, 0.01, 30]);
  for (let z = -190; z < 190; z += 6) kit.box(scene, [0.4, 0.03, 3], 0xf2efe6, [-30, 0.01, z]);
  // paving grid on the plaza
  for (let k = -20; k <= 20; k += 4) { kit.box(scene, [44, 0.02, 0.15], 0xa9a396, [0, 0.0, k]); kit.box(scene, [0.15, 0.02, 44], 0xa9a396, [k, 0.0, 0]); }
  kit.city(scene, [-260, -260, 260, -64], { seed: 31, minH: 14, maxH: 70, cell: 22, fill: 0.75 });
  kit.city(scene, [64, -64, 260, 260], { seed: 32, minH: 12, maxH: 60, cell: 22, fill: 0.7 });
  kit.city(scene, [-260, 64, 64, 260], { seed: 33, minH: 12, maxH: 55, cell: 22, fill: 0.7 });
  kit.city(scene, [-260, -64, -64, 64], { seed: 34, minH: 12, maxH: 50, cell: 22, fill: 0.7 });
  // elevated expressway behind
  for (let x = -200; x <= 200; x += 16) kit.box(scene, [1.6, 9, 1.6], 0x8b8f93, [x, 0, -34]);
  kit.box(scene, [420, 1.2, 9], 0x7d8186, [0, 9, -34]); kit.box(scene, [420, 1.4, 0.4], 0xb5b9bd, [0, 10.2, -29.6]);
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], [0xe8455a, 0x3f8fc4, 0xf2c33a, 0xf2efe6, 0x333333][n % 5], n % 2 ? Math.PI / 2 : -Math.PI / 2); c.userData.n = n; cars.push(c); }
  const hwCars = []; for (let n = 0; n < 8; n++) { const c = kit.car(scene, [0, 10.2, 0], [0xf2efe6, 0x3f8fc4, 0xe8455a, 0x777777][n % 4], n % 2 ? Math.PI / 2 : -Math.PI / 2); c.userData.n = n; hwCars.push(c); }
  const walkers = []; for (let n = 0; n < 10; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.userData.n = n; walkers.push(p); }
  // lamp post for Gus
  kit.box(scene, [0.3, 5, 0.3], 0x333333, [9, 0, 24]); kit.box(scene, [1.6, 0.3, 0.5], 0x333333, [8.5, 5, 24]);

  // ---------------- plain block (S1-S4) ----------------
  const blockTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c8c4bb'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#3a4656'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 32 + 6, j * 32 + 8, 20, 16); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 8); return t; })();
  const block = new THREE.Mesh(new THREE.BoxGeometry(16, 34, 10), new THREE.MeshStandardMaterial({ map: blockTex })); block.geometry.translate(0, 17, 0); block.castShadow = true; block.visible = false; scene.add(block);
  const blockLbl = L('SHOEBOXES', [0, 38, 6], 2.6, { color: '#ffffff' });
  const growTrees = []; for (const [x, z] of [[-13, 12], [13, 12], [-15, -6], [15, -8], [-10, 16], [11, 17]]) { const tr = kit.tree(scene, [x, 0, z], 2.2); tr.visible = false; growTrees.push(tr); }
  const growLbl = L('GROW & CHANGE', [0, 40, 6], 2.4, { color: '#7fe08a' });

  // ---------------- the tower ----------------
  const coreA = new THREE.Group(), coreB = new THREE.Group(); coreA.position.set(-3.6, 0, 0); coreB.position.set(3.6, 0, 0.6); scene.add(coreA, coreB);
  kit.box(coreA, [5, 40, 5], 0x9c9a92, [0, 0, 0]); kit.box(coreB, [5, 33, 5], 0x9c9a92, [0, 0, 0]);
  for (const [g, h] of [[coreA, 40], [coreB, 33]]) { kit.box(g, [5.4, 1.6, 5.4], 0x8a8881, [0, h, 0]); for (let y = 2; y < h - 2; y += 2.6) kit.box(g, [0.7, 1.4, 5.1], 0x3a4048, [0, y, 0]); }
  const bridges = []; for (const y of [3, 11, 19, 27]) bridges.push(kit.box(scene, [2.4, 1.2, 3], 0x8a8881, [0, y, 0.3]));
  coreA.visible = coreB.visible = false; bridges.forEach(b => b.visible = false);
  const coreLbl = L('LIFTS · PIPES · STAIRS', [0, 45, 3], 2.2, { color: '#ffd23a' });
  // capsule factory
  const winMat = new THREE.MeshStandardMaterial({ color: 0x24303c, roughness: 0.2, metalness: 0.4 });
  const ringMat = kit.mat(0xb9bcbf);
  function capsule(parent, mat) {
    const g = new THREE.Group(); parent.add(g);
    const body = kit.box(g, [2.4, 2.3, 4], 0, [0, -1.15, 2], { material: mat }); body.castShadow = true;
    kit.box(g, [2.5, 0.12, 4.05], 0xa5a8ab, [0, 1.12, 2]); kit.box(g, [2.5, 0.12, 4.05], 0xa5a8ab, [0, -1.18, 2]);
    for (let k = 1; k < 4; k++) kit.box(g, [2.45, 2.32, 0.06], 0xb5b8bb, [0, -1.16, k]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 8, 24), ringMat); ring.position.z = 4.04; g.add(ring);
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), winMat); w.position.z = 4.03; g.add(w);
    return g;
  }
  const pods = [];
  const faceSets = [[coreA, 40, 13, [V3(-1, 0, 0), V3(0, 0, 1), V3(0, 0, -1)]], [coreB, 33, 11, [V3(1, 0, 0), V3(0, 0, 1), V3(0, 0, -1)]]];
  for (let f = 0; f < 13; f++) for (const [core, h, nf, faces] of faceSets) { if (f >= nf) continue; for (const n of faces) for (const off of [-1.3, 1.3]) {
    if (pods.length >= 140) continue; const tng = V3(n.z, 0, -n.x); const y = 4 + f * 2.6;
    const home = core.position.clone().add(n.clone().multiplyScalar(2.5)).add(tng.clone().multiplyScalar(off)); home.y = y + 1.15;
    const mat = new THREE.MeshStandardMaterial({ color: 0xdfe1df, roughness: 0.6 });
    const p = capsule(scene, mat); p.userData = { home, ry: Math.atan2(n.x, n.z) + (rnd() - 0.5) * 0.16, n, mat, f, coreH: h, order: 0 }; p.visible = false; pods.push(p); } }
  pods.sort((a, b) => a.userData.home.y - b.userData.home.y || a.userData.ry - b.userData.ry); pods.forEach((p, i) => p.userData.order = i);
  const count = L('140 CAPSULES', [0, 47, 4], 2.8, { color: '#ffd23a' });
  // demo capsule built from parts (S5)
  const demo = new THREE.Group(); demo.position.set(0, 1.4, 14); demo.rotation.y = 0.6; scene.add(demo); demo.visible = false;
  const demoParts = []; { const m = kit.mat(0xdfe1df);
    for (const [s, p] of [[[2.4, 0.15, 4], [0, -1.15, 2]], [[2.4, 0.15, 4], [0, 1.15, 2]], [[0.15, 2.3, 4], [-1.2, 0, 2]], [[0.15, 2.3, 4], [1.2, 0, 2]], [[2.4, 2.3, 0.15], [0, 0, 0]], [[2.4, 2.3, 0.15], [0, 0, 4]]]) { const b = kit.box(demo, s, 0xdfe1df, p, { center: true }); b.userData.home = b.position.clone(); demoParts.push(b); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 8, 24), ringMat); ring.position.z = 4.1; demo.add(ring); const w = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), winMat); w.position.z = 4.09; demo.add(w); demoParts.push(ring, w); ring.userData.home = ring.position.clone(); w.userData.home = w.position.clone(); }
  const factLbl = L('MADE IN A FACTORY', [0, 6.2, 15], 1.5, { color: '#ffffff' }), winLbl = L('ROUND WINDOW', [0, 4.6, 18], 1.3, { color: '#6fd3ff' });

  // ---------------- interior (S7) ----------------
  const IC = V3(700, 0, 0); const room = new THREE.Group(); room.position.copy(IC); scene.add(room);
  { const wm = kit.mat(0xeeeeea), fm = kit.mat(0x8a8f96);
    kit.box(room, [7.2, 0.3, 12], 0x8a8f96, [0, -0.3, 0]); kit.box(room, [7.2, 0.3, 12], 0xeeeeea, [0, 6.9, 0]); kit.box(room, [0.3, 7.2, 12], 0xeeeeea, [-3.6, -0.3, 0]);
    // end wall with big round window
    const ew = new THREE.Group(); ew.position.set(0, 3.3, -6); room.add(ew); const sh = new THREE.Shape(); sh.moveTo(-3.6, -3.6); sh.lineTo(3.6, -3.6); sh.lineTo(3.6, 3.6); sh.lineTo(-3.6, 3.6); sh.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, 2.1, 0, Math.PI * 2, true); sh.holes.push(hole);
    ew.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), wm)); const glass = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40), new THREE.MeshBasicMaterial({ color: 0xbfe3ff })); glass.position.z = 0.1; ew.add(glass); const rg = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.22, 8, 40), ringMat); rg.position.z = 0.32; ew.add(rg);
    // city seen through the window
    for (let k = 0; k < 6; k++) kit.box(ew, [0.6, 1 + (k % 3) * 0.8, 0.05], 0x8fa3b8, [-1.5 + k * 0.6, -1.6, 0.12]); }
  const items = [];
  const mk = (build, lbl, lp) => { const g = new THREE.Group(); room.add(g); build(g); g.visible = false; const l = L(lbl, [IC.x + lp[0], lp[1], IC.z + lp[2]], 1.1, { color: '#ffd23a' }); items.push([g, l]); };
  mk(g => { kit.box(g, [3.0, 0.9, 5.4], 0x6b6f75, [1.9, 0, -2.2]); kit.box(g, [2.9, 0.35, 5.2], 0xf5f3ee, [1.9, 0.9, -2.2]); kit.box(g, [2.6, 0.2, 1.0], 0xffffff, [1.9, 1.25, -4.2]); }, 'BED', [1.9, 2.4, -2]);
  mk(g => { kit.box(g, [1.2, 0.15, 3.2], 0x8a6a4a, [-2.8, 2.2, 0.8]); kit.box(g, [1.1, 1.8, 0.15], 0x6b6f75, [-2.8, 0.4, -0.7]); }, 'DESK', [-2.4, 3.4, 1.6]);
  mk(g => { kit.box(g, [0.5, 1.2, 1.6], 0x2b2f35, [-3.2, 3.6, -1.6]); kit.box(g, [0.06, 1.0, 1.4], 0x6fd3ff, [-2.93, 3.7, -1.6]); for (const z of [-0.2, 0.3]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), kit.mat(0x222222)); r.rotation.z = Math.PI / 2; r.position.set(-2.9, 3.0, z + 0.8); g.add(r); } }, 'TV', [-2.2, 5.0, -1.6]);
  mk(g => { const b = kit.box(g, [2.6, 4.6, 3.0], 0xf2efe6, [-2.1, 0, 4.2]); kit.box(g, [0.06, 2.2, 1.1], 0xc9d6de, [-0.78, 0.3, 4.0]); const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), kit.mat(0x9fd0ff)); tub.position.set(-0.75, 1.4, 4.8); tub.rotation.z = Math.PI / 2; g.add(tub); }, 'BATHROOM', [-1.6, 5.6, 4.2]);

  // ---------------- crane, swap (S8-S10) ----------------
  const crane = kit.crane(scene, [22, -10], 55, 34); crane.group.visible = false;
  const stuckI = pods.findIndex(p => p.userData.f === 5 && p.userData.n.z > 0.5 && p.parent === scene && p.userData.home.x < 0);
  const stuck = pods[stuckI >= 0 ? stuckI : 40];
  const above = pods.filter(p => p !== stuck && Math.abs(p.userData.home.x - stuck.userData.home.x) < 0.5 && p.userData.n.z === stuck.userData.n.z && p.userData.home.y > stuck.userData.home.y);
  const swapLbl = L('SWAP?', [0, 0, 0], 1.8, { color: '#7fe08a' }), stuckLbl = L('STUCK!', [0, 0, 0], 1.8, { color: '#ff7a59' });
  const xLbl = L('✕', [0, 0, 0], 5, { color: '#ff4a3a' }), neverLbl = L('NEVER REPLACED', [0, 0, 0], 2.0, { color: '#ff7a59' });
  const y1972 = L('1972', [0, 46, 4], 4.0), metaLbl = L('METABOLISM', [0, 3.5, 16], 2.2, { color: '#7fe08a' });
  const y2022 = L('2022', [0, 46, 4], 4.0), musLbl = L('SAVED FOR MUSEUMS', [0, 3.5, 16], 1.8, { color: '#ffd23a' });
  const saved = pods.filter((p, i) => i % 10 === 3);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9);
  const gusPod = pods.find(p => p.userData.f === 2 && p.userData.n.z > 0.5 && p.userData.home.x > 0) || pods[20];
  const fitB = B('Perfect fit!', [0, 0, 0], 1.1), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('NAKAGIN CAPSULE TOWER', [0, 0, 0], 2.6), sub = L('Ginza, Tokyo · 1972', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const podWin = p => p.localToWorld(V3(0, 0, 4.1));

  on(t => {
    // traffic and walkers
    cars.forEach(c => { const n = c.userData.n, dirn = n % 2 ? 1 : -1; c.position.set(((n * 47 + t * 14 * dirn) % 400 + 400) % 400 - 200, 0, 28 + (n % 2) * 3.6); c.rotation.y = dirn > 0 ? Math.PI / 2 : -Math.PI / 2; });
    hwCars.forEach(c => { const n = c.userData.n, dirn = n % 2 ? 1 : -1; c.position.set(((n * 61 + t * 20 * dirn) % 400 + 400) % 400 - 200, 9.6, -34 + (n % 2 ? 2 : -2)); });
    walkers.forEach(p => { const n = p.userData.n, dirn = n % 2 ? 1 : -1; p.position.set(((n * 23 + t * 2.2 * dirn) % 80 + 80) % 80 - 40, Math.abs(Math.sin(t * 7 + n)) * 0.08, 24.5 + (n % 3) * 0.9); p.rotation.y = dirn > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // plain block
    block.visible = t >= T0(1) + 0.4 && t < T0(4) + 1.4; if (block.visible) { const k = t < T0(4) ? prog(t, T0(1) + 0.4, 0.7, ease.back) : 1 - prog(t, T0(4) + 0.2, 1.0, ease.inOut); block.scale.set(1, Math.max(0.01, k), 1); }
    show(blockLbl, t, T0(1) + 1.6, T0(3));
    growTrees.forEach((tr, n) => { tr.visible = t >= T0(3) + 0.8 + n * 0.25 && t < T0(5); if (tr.visible) { const k = prog(t, T0(3) + 0.8 + n * 0.25, 1.4, ease.out); tr.scale.setScalar(0.2 + k * (1 + Math.sin(t * 2 + n) * 0.06)); } });
    show(growLbl, t, T0(3) + 1.6, T0(4));
    // cores rise
    const cv = t >= T0(4) + 0.8; coreA.visible = coreB.visible = cv; bridges.forEach(b => b.visible = cv);
    let ck = cv ? prog(t, T0(4) + 0.8, 1.8, ease.out) : 0;
    const dem = t >= T0(14) && t < T0(15) ? prog(t, T0(14) + 3.0, 2.0, ease.inOut) : 0; ck *= 1 - dem;
    coreA.scale.y = coreB.scale.y = Math.max(0.01, ck); bridges.forEach((b, i) => b.visible = cv && ck > (i + 1) * 0.22);
    show(coreLbl, t, T0(4) + 2.0, T0(5));
    // demo capsule (S5)
    demo.visible = t >= T0(5) && t < T0(6) + 0.4;
    if (demo.visible) demoParts.forEach((m, i) => { const k = prog(t, T0(5) + 0.3 + i * 0.25, 0.5, ease.out); m.position.copy(m.userData.home).add(V3((i % 2 ? 1 : -1) * 8 * (1 - k), 6 * (1 - k), 3 * (1 - k))); m.visible = k > 0.01; });
    if (demo.visible && t > T0(6)) { const k = prog(t, T0(6), 0.4); demo.scale.setScalar(1 - k); } else demo.scale.setScalar(1);
    show(factLbl, t, T0(5) + 0.4, T0(6)); show(winLbl, t, T0(5) + 2.6, T0(6));
    // pods fly on (S6), demolition (S14), title restore (S15)
    pods.forEach(p => { const u = p.userData, o = u.order; const t0 = T0(6) + 0.3 + o * 0.022; p.visible = t >= t0;
      if (!p.visible) return; const k = prog(t, t0, 0.55, ease.out);
      p.position.copy(u.home).add(u.n.clone().multiplyScalar(14 * (1 - k))); p.position.y += 10 * (1 - k); p.rotation.set(0, u.ry, 0);
      u.mat.color.setHex(0xdfe1df); u.mat.emissive.setHex(0x000000);
      if (t >= T0(14) && t < T0(15)) { const s = saved.includes(p); if (s) { const kk = prog(t, T0(14) + 1.0 + (o % 7) * 0.12, 2.6, ease.inOut); const dx = Math.sin(o * 2.4), dz = Math.cos(o * 2.4); p.position.add(V3(dx * 140 * kk, Math.sin(kk * Math.PI) * 30, dz * 140 * kk)); p.rotation.y += kk * 3; u.mat.emissive.setHex(0x664400); }
        else { const kk = prog(t, T0(14) + 2.6 + (o % 9) * 0.05, 1.6, ease.in); p.position.y = lerp(p.position.y, 1.2 + (o % 6) * 0.5, kk); p.rotation.z = kk * (o % 2 ? 0.6 : -0.6); p.visible = kk < 0.999 || t < T0(14) + 5.5; } }
    });
    show(count, t, T0(6) + 3.4, T0(7));
    // S7 interior items
    items.forEach(([g, l], i) => { const t0 = T0(7) + 0.4 + i * 1.2; g.visible = t >= t0; if (g.visible) pop(g, t, t0); show(l, t, t0 + 0.2, T0(8)); });
    // crane + swap + stuck (S8-S10)
    crane.group.visible = t >= T0(8) && t < T0(11);
    if (crane.group.visible) { const sp = stuck.userData; let pull = 0; if (t >= T0(8) + 1.4 && t < T0(9)) pull = prog(t, T0(8) + 1.4, 1.6, ease.out) * 0.9; if (t >= T0(9)) pull = 0.9 + Math.sin(t * 40) * 0.06 * (t < T0(10) ? 1 : 0);
      stuck.position.copy(sp.home).add(sp.n.clone().multiplyScalar(pull)); const hook = stuck.localToWorld(V3(0, 1.4, 2)); crane.aim(hook.x, hook.y + 0.6, hook.z);
      if (t >= T0(9)) { sp.mat.emissive.setHex(0x661111); above.forEach((p, i) => { p.userData.mat.emissive.setHex(Math.sin(t * 8 + i) > 0 ? 0x993311 : 0x441100); p.position.x += Math.sin(t * 45 + i) * 0.04; }); } }
    const sw = stuck.userData.home.clone().add(stuck.userData.n.clone().multiplyScalar(5)); swapLbl.position.set(sw.x - 1, sw.y + 2.6, sw.z); stuckLbl.position.set(sw.x - 1, sw.y + 2.6, sw.z); xLbl.position.set(stuck.userData.home.x, 22, stuck.userData.home.z + 8); neverLbl.position.set(stuck.userData.home.x, 16, stuck.userData.home.z + 8);
    show(swapLbl, t, T0(8) + 1.0, T0(9)); show(stuckLbl, t, T0(9) + 2.2, T0(10)); show(xLbl, t, T0(10) + 0.2, T0(11)); show(neverLbl, t, T0(10) + 0.6, T0(11));
    show(y1972, t, T0(11) + 0.3, T0(12)); show(metaLbl, t, T0(11) + 2.4, T0(12));
    show(y2022, t, T0(14) + 0.3, T0(15)); show(musLbl, t, T0(14) + 1.6, T0(15));
    // Gus
    gus.visible = false; fitB.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.set(8.2, 5.3, 24); gus.rotation.set(0, 0.6 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(12) && t < T0(14)) { gus.visible = true; const w = podWin(gusPod); const k = prog(t, T0(12), 1.4, ease.out); const n = gusPod.userData.n; gus.position.copy(w).add(n.clone().multiplyScalar(lerp(6, -0.1, k))).add(V3(0, -0.55 + lerp(4, 0, k), 0)); gus.rotation.set(0, gusPod.userData.ry, 0); gus.userData.flap(t, k < 0.98); fitB.position.copy(w).add(n.clone().multiplyScalar(0.8)).add(V3(0, 1.5, 0)); show(fitB, t, T0(13) + 0.6, T0(14)); }
    else if (t >= T0(16) - 0.3) { const top = pods.reduce((a, b) => b.userData.home.y > a.userData.home.y ? b : a); gus.visible = true; const tp = top.localToWorld(V3(0, 1.2, 2)); const k = prog(t, T0(16) - 0.3, 1.0, ease.out); gus.position.copy(tp).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(16) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const R = (x, y, z) => [IC.x + x, IC.y + y, IC.z + z];
  gusPod.position.copy(gusPod.userData.home); const gn = gusPod.userData.n;
  gusPod.rotation.set(0, gusPod.userData.ry, 0); gusPod.updateMatrixWorld(); const GW = podWin(gusPod);
  const sh = stuck.userData.home;
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [8.2, 5.0, 24], radius: 4, radius2: 16, height: 0.8, height2: 4, a0: -2.2, a1: 0.5, lookY: 0.4 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 46, radius2: 36, height: 6, height2: 16, a0: 1.2, a1: -0.5, lookY: 15 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [0, 12, 40], look: [0, 16, 0] }, to: { pos: [0, 13, 30], look: [0, 17, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 36, radius2: 30, height: 5, height2: 10, a0: -0.9, a1: 0.7, lookY: 12 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 40, radius2: 32, height: 4, height2: 14, a0: 0.8, a1: -0.6, lookY: 18 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 1.4, 15.5], radius: 10, radius2: 7.5, height: 2.5, height2: 1.5, a0: -0.4, a1: 1.3, lookY: 0.2 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 52, radius2: 40, height: 10, height2: 22, a0: -0.8, a1: 0.9, lookY: 20 }, push: 0 })
    .add({ t0: T0(7), from: { pos: R(12, 4.8, 4), look: R(-1.5, 2.6, -0.5) }, to: { pos: R(8.5, 4.2, -2), look: R(-1.5, 2.6, 0) }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [sh.x, 0, sh.z], radius: 30, radius2: 24, height: sh.y + 4, height2: sh.y + 2, a0: 0.9, a1: 0.2, lookY: sh.y - 2 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [sh.x - 8, sh.y + 4, sh.z + 16], look: [sh.x, sh.y + 3, sh.z] }, to: { pos: [sh.x + 7, sh.y + 2, sh.z + 13], look: [sh.x, sh.y + 2, sh.z] }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [sh.x, 0, sh.z], radius: 34, radius2: 28, height: 8, height2: 10, a0: -0.4, a1: 0.4, lookY: 18 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 58, radius2: 44, height: 8, height2: 20, a0: 1.0, a1: -0.7, lookY: 22 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [GW.x + gn.x * 16 + 5, GW.y + 4, GW.z + gn.z * 16], look: [GW.x, GW.y, GW.z] }, to: { pos: [GW.x + gn.x * 7 + 1.5, GW.y + 1, GW.z + gn.z * 7], look: [GW.x, GW.y, GW.z] }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [GW.x + gn.x * 0.5, GW.y, GW.z + gn.z * 0.5], radius: 5.5, radius2: 4, height: 0.8, height2: 0.3, a0: gusPod.userData.ry - 0.8, a1: gusPod.userData.ry + 0.8, lookY: -0.2 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 62, radius2: 52, height: 12, height2: 26, a0: -0.7, a1: 0.8, lookY: 16 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 62, radius2: 54, height: 10, height2: 14, a0: -0.4, a1: 0.3, lookY: 20 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 9, radius2: 5.5, height: 2.5, height2: 1.6, a0: 0.0, a1: 3.0, lookY: 0.4 }, push: 0 });
  const topPod = pods.reduce((a, b) => b.userData.home.y > a.userData.home.y ? b : a);
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16)) { const tp = topPod.localToWorld(V3(0, 1.2, 2)); const k = prog(t, T0(16), D(16), ease.inOut); const a = lerp(0, 3.0, k), r = lerp(9, 5.5, k), h = lerp(2.5, 1.6, k); camera.position.set(tp.x + Math.sin(a) * r, tp.y + h, tp.z + Math.cos(a) * r); camera.lookAt(tp.x, tp.y + 0.4, tp.z); }
    if (t >= T0(15) && t < T0(16)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.9); } } };
  on(t => { show(title, t, T0(15) + 0.6, T0(16)); show(sub, t, T0(15) + 1.1, T0(16)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4) + 2.0, T0(5) + 2.6, T0(6) + 3.4, T0(9) + 2.2, T0(10) + 0.2, at(/^1972/), T0(12), T0(13) + 0.6, at(/^2022/)].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.4, T0(1) + 1.6, T0(3) + 0.8, T0(3) + 1.3, T0(3) + 1.8, T0(3) + 2.3, T0(4) + 2.0, T0(5) + 0.3, T0(5) + 0.8, T0(5) + 1.3, T0(5) + 1.8, T0(5) + 2.6, T0(6) + 0.4, T0(6) + 1.2, T0(6) + 2.0, T0(6) + 2.8, T0(6) + 3.4, T0(7) + 0.4, T0(7) + 1.6, T0(7) + 2.8, T0(7) + 4.0, T0(8) + 1.0, T0(11) + 2.4, T0(13) + 0.6, T0(14) + 1.6, T0(15) + 0.6, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.0, type: 'thud' }, { t: T0(9) + 2.2, type: 'thud' }, { t: T0(10) + 0.2, type: 'thud' }, { t: T0(14) + 3.0, type: 'thud' }, { t: T0(11) + 0.3, type: 'ding' }, { t: at(/^2022/) || T0(14) + 1, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
