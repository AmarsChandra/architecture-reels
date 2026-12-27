// Nautilus House, Naucalpan (Mexico City) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- suburb ----------------
  kit.plane(scene, [3000, 3000], 0x86a95a, [0, -0.02, 0]);
  kit.plane(scene, [36, 36], 0x97ba66, [0, -0.01, 0]);
  kit.box(scene, [3, 0.04, 30], 0xcdb894, [0, 0, 22]);
  { const tg = new THREE.ConeGeometry(0.3, 0.8, 4), pg = new THREE.CircleGeometry(1.1, 6);
    const tm = [kit.mat(0x5f8f3e), kit.mat(0x7aa84a), kit.mat(0xe0a23a)], pm = [new THREE.MeshStandardMaterial({ color: 0x9cbb66 }), new THREE.MeshStandardMaterial({ color: 0x77984a }), new THREE.MeshStandardMaterial({ color: 0xb3c27a })];
    for (let n = 0; n < 750; n++) { const a = rnd() * 6.283, r = 10 + rnd() * 55, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 3 && z > 8) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.35, z); m.scale.setScalar(0.6 + rnd() * 0.9); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x + rnd() * 3, 0.02, z + rnd() * 3); q.scale.setScalar(0.8 + rnd() * 1.5); scene.add(q); } } }
  const boxHouse = (x, z, c, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); kit.box(g, [9, 6, 8], c, [0, 0, 0]); kit.box(g, [9.4, 0.4, 8.4], 0x9a9a94, [0, 6, 0]); for (const [wx, wy] of [[-2.6, 1.2], [2.6, 1.2], [-2.6, 3.8], [2.6, 3.8]]) kit.box(g, [1.8, 1.4, 0.1], 0x2b3a4a, [wx, wy, 4.02]); kit.box(g, [1.4, 2.4, 0.1], 0x6b4a2e, [0, 0, 4.02]); return g; };
  const nb = [[-22, 4, 0xd9d4c8], [24, 2, 0xe3c9a8], [-26, -22, 0xcfd7dc], [22, -24, 0xd9d4c8], [-4, -34, 0xe3c9a8], [40, -10, 0xcfd7dc], [-42, -8, 0xe9e2d0]];
  const neighbours = nb.map(([x, z, c]) => boxHouse(x, z, c));
  for (let n = 0; n < 16; n++) { const a = n * 0.95 + 0.3, r = 30 + (n % 3) * 9; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 1.6 + (n % 3) * 0.4); }
  // cacti / agaves near the lot
  for (const [x, z] of [[-11, 6], [10, 8], [-12, -8], [12, -9], [-8, 11], [9, -14]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 4), kit.mat(0x4f8f6a)); l.position.y = 0.9; l.rotation.set(0.5 * Math.cos(k * 0.9), k * 0.9, 0.5 * Math.sin(k * 0.9)); g.add(l); } }
  // trees that appear in S3 (nature)
  const natTrees = []; for (const [x, z] of [[-19, -5], [31, -15], [-14, -19], [15, -21], [-25, 7], [25, 9]]) { const tr = kit.tree(scene, [x, 0, z], 2.0); tr.visible = false; natTrees.push(tr); }

  // ---------------- plain box (S1-S4) ----------------
  const plain = boxHouse(0, -1, 0xbdbab2, 1.1); plain.visible = false;
  const boxLbl = L('BOX', [0, 9.6, 3], 2.4, { color: '#ffffff' });

  // ---------------- the shell ----------------
  const A = 1.2, Bk = Math.log(2.5) / (2 * Math.PI), K = 0.55, U = 3.5 * Math.PI, U0 = 0.15;
  const rr = u => A * Math.exp(Bk * u), rho = u => K * rr(u);
  const P = u => V3(rr(u) * Math.cos(u), rr(u) * Math.sin(u), 0);
  const ER = u => V3(Math.cos(u), Math.sin(u), 0);
  const NU = 300, NV = 32;
  const geo = new THREE.BufferGeometry(); {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= NU; i++) { const u = U0 + (U - U0) * i / NU, p = P(u), e = ER(u), q = rho(u);
      for (let j = 0; j <= NV; j++) { const v = j / NV * Math.PI * 2; pos.push(p.x + q * Math.cos(v) * e.x, p.y + q * Math.cos(v) * e.y, q * Math.sin(v)); uv.push(i / NU * 14, j / NV * 2); } }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); }
  const segIdx = NV * 6, fullIdx = NU * segIdx;
  const shellTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#efe3c8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c9a67a'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 6, 128); g.fillStyle = 'rgba(160,120,80,0.25)'; for (let i = 0; i < 60; i++) g.fillRect((i * 37) % 128, (i * 53) % 128, 4, 4); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const shellMat = new THREE.MeshStandardMaterial({ map: shellTex, roughness: 0.8, side: THREE.DoubleSide, transparent: false, opacity: 1 });
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xfff3dc, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const latMat = new THREE.MeshBasicMaterial({ color: 0x5a4a3e, wireframe: true });
  const outer = new THREE.Group(); outer.rotation.y = -Math.PI / 2 + 0.8; scene.add(outer);
  const shellG = new THREE.Group(); shellG.scale.set(1, 1, 1.5); outer.add(shellG);
  const shell = new THREE.Mesh(geo, shellMat); shell.castShadow = true; shell.receiveShadow = true; shellG.add(shell);
  const ghost = new THREE.Mesh(geo, ghostMat); shellG.add(ghost);
  const lattice = new THREE.Mesh(geo, latMat); lattice.scale.setScalar(1.004); shellG.add(lattice);
  geo.computeBoundingBox(); outer.position.y = -geo.boundingBox.min.y;
  const SW = (x, y, z) => { outer.updateMatrixWorld(true); return shellG.localToWorld(V3(x, y, z)); };
  // mouth: backing disc + stained glass
  const Pe = P(U), Re = rho(U);
  const backing = new THREE.Mesh(new THREE.CircleGeometry(Re * 0.99, 40), new THREE.MeshStandardMaterial({ color: 0x2a2622, side: THREE.DoubleSide })); backing.rotation.y = Math.PI / 2; backing.position.copy(Pe); shellG.add(backing);
  const tiles = []; { const RAIN = [0xe8455a, 0xff8a3a, 0xf2c33a, 0x5fbf5a, 0x3fa7d6, 0x5a5ad6, 0xb05ad6];
    for (let s = -Re + 0.3; s < Re; s += 0.42) for (let w = -Re + 0.3; w < Re; w += 0.42) { if (s * s + w * w > (Re - 0.25) ** 2) continue; const c = RAIN[Math.floor(rnd() * 7)];
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.3), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5 })); m.position.set(Pe.x + 0.06, Pe.y - s, w); m.userData.d = rnd(); m.visible = false; shellG.add(m); tiles.push(m); } }
  // chambers (septa) + stair inside, shown in cutaway
  const septa = []; for (let u = 1.2 * Math.PI; u < 3.3 * Math.PI; u += 0.42 * Math.PI) { const m = new THREE.Mesh(new THREE.CircleGeometry(rho(u) * 0.97, 28), new THREE.MeshStandardMaterial({ color: 0xf7e8d6, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); m.position.copy(P(u)); const tng = V3(-Math.sin(u), Math.cos(u), 0); m.quaternion.setFromUnitVectors(V3(0, 0, 1), tng); m.visible = false; shellG.add(m); septa.push(m); }
  const steps = [], stepU = []; for (let k = 0; k < 30; k++) { const u = 3.4 * Math.PI - k * 0.065 * Math.PI; const p = P(u).add(V3(0, -0.45 * rho(u), 0)); const m = kit.box(shellG, [1.0, 0.18, 1.3], 0x8a5a32, [p.x, p.y, 0]); m.rotation.z = Math.atan2(Math.cos(u), -Math.sin(u)); m.visible = false; steps.push(m); stepU.push(u); }
  // mini real nautilus (S3/S4)
  const mini = new THREE.Group(); scene.add(mini); mini.visible = false; { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xf3e4cc, map: shellTex, side: THREE.DoubleSide })); m.scale.set(0.2, 0.2, 0.3); m.position.y = 0; mini.add(m); }
  const natLbl = L('NATURE', [9, 8.2, 8], 1.8, { color: '#7fe08a' }), nautLbl = L('NAUTILUS', [0, 12, 4], 2.4, { color: '#ffd23a' });
  // bricks (S6)
  const bricks = []; for (let n = 0; n < 12; n++) { const b = kit.box(scene, [1.6, 0.7, 0.8], 0xb5543a, [0, 0, 0], { center: true }); b.visible = false; bricks.push(b); }
  const latLbl = L('IRON LATTICE', [0, 15.5, 2], 1.8, { color: '#ffd23a' }), cemLbl = L('+ CEMENT', [0, 13.6, 2], 1.8, { color: '#ffffff' }), onePc = L('ONE PIECE', [0, 17.6, 2], 2.0, { color: '#7fe08a' });
  const darkLbl = L('DARK!', [0, 8.6, 6], 2.0, { color: '#ff7a59' }), glassLbl = L('HUNDREDS OF WINDOWS', [0, 8.8, 6], 1.5, { color: '#ffd23a' });
  const stairLbl = L('ONE SPIRAL STAIR', [0, 16, 0], 1.8, { color: '#ffd23a' }), y2006 = L('2006', [0, 17, 0], 3.4), quake = L('QUAKE? NO PROBLEM', [0, 14.4, 2], 1.6, { color: '#ff7a59' });
  const famLbl = L('FAMILY OF 4', [0, 7.0, 7], 1.8, { color: '#ffd23a' });
  const family = [[1.2, 1.1], [-1.2, 1.1], [2.4, 0.72], [-2.4, 0.72]].map(([x, s]) => { const p = kit.person(scene, [x, 0, 5.5], s); p.visible = false; return p; });
  const dizzy = []; for (let n = 0; n < 4; n++) { const st = L('★', [0, 0, 0], 0.7, { color: '#ffd23a' }); dizzy.push(st); }
  const sparks = []; { const RAIN = [0xe8455a, 0xff8a3a, 0xf2c33a, 0x5fbf5a, 0x3fa7d6, 0xb05ad6]; for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.35), new THREE.MeshBasicMaterial({ color: RAIN[n % 6], transparent: true, opacity: 0.85, side: THREE.DoubleSide })); m.visible = false; scene.add(m); sparks.push(m); } }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9);
  const gusMats = []; gus.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); gusMats.push(o.material); } });
  const nextB = B('Next?', [0, 0, 0], 1.3), torchB = B('Lights?', [0, 0, 0], 1.0);
  const title = L('NAUTILUS HOUSE', [0, 0, 0], 3.2), sub = L('Mexico City · 2006', [0, 0, 0], 1.9);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const MOUTH = () => SW(Pe.x, Pe.y, 0);
  const DM = V3(Math.sin(0.8), 0, Math.cos(0.8)), SM = V3(Math.cos(0.8), 0, -Math.sin(0.8));
  const M0 = MOUTH(); const MP = (dist, side, h) => [M0.x + DM.x * dist + SM.x * side, h, M0.z + DM.z * dist + SM.z * side];
  darkLbl.position.set(...MP(1.5, 0, 8.4)); glassLbl.position.set(...MP(1.5, 0, 8.8)); famLbl.position.set(...MP(4.5, 0, 6.6));
  family.forEach((p, n) => p.position.set(...MP(4.2, [1.2, -1.2, 2.4, -2.4][n], 0)));
  const TOP = () => { const u = 2.5 * Math.PI; return SW(P(u).x, P(u).y + rho(u), 0); };
  let shakeAmt = 0;
  on(t => {
    // plain box
    plain.visible = t >= T0(1) + 0.4 && t < T0(4) + 1.4; if (plain.visible) { const k = t < T0(4) ? prog(t, T0(1) + 0.4, 0.6, ease.back) : 1 - prog(t, T0(4) + 0.3, 1.0, ease.inOut); plain.scale.setScalar(1.1 * Math.max(0.01, k)); }
    show(boxLbl, t, T0(2) + 0.1, T0(3) + 2.0);
    natTrees.forEach((tr, n) => { tr.visible = t >= T0(3) + 0.6 + n * 0.15; if (tr.visible) pop(tr, t, T0(3) + 0.6 + n * 0.15); });
    show(natLbl, t, T0(3) + 1.2, T0(4));
    // mini shell: appears in S3 near the box, flies to centre & grows in S4
    mini.visible = t >= T0(3) + 1.8 && t < T0(5) + 0.4;
    if (mini.visible) { const k = prog(t, T0(4) + 0.3, 1.6, ease.inOut); mini.position.set(lerp(9, 0, k), lerp(4.5, 6, k) + Math.sin(t * 2) * 0.3, lerp(8, 2, k)); mini.rotation.set(0, t * 1.5 * (1 - k) - Math.PI / 2 * k, 0); mini.scale.setScalar(t < T0(4) ? prog(t, T0(3) + 1.8, 0.5, ease.back) : lerp(1, 3.4, k)); }
    show(nautLbl, t, T0(4) + 0.6, T0(5) + 1.0);
    // big shell states
    const grow = t < T0(5) ? 0 : prog(t, T0(5) + 0.2, 3.6, ease.inOut);
    const latK = t < T0(7) ? 0 : 1, cem = t < T0(7) ? 0 : prog(t, T0(7) + 1.5, 2.6, ease.inOut);
    ghost.visible = t >= T0(5) && t < T0(7) + 4.2; ghost.geometry === geo && ghost.visible && 0;
    const gCount = Math.max(segIdx, Math.floor(grow * NU) * segIdx);
    lattice.visible = t >= T0(7) && t < T0(8) + 0.2; shell.visible = t >= T0(7) + 1.5;
    // per-mesh draw ranges (shared geometry -> use groups via onBeforeRender)
    ghost.userData.count = gCount; lattice.userData.count = fullIdx; shell.userData.count = t >= T0(8) ? fullIdx : Math.max(segIdx, Math.floor(cem * NU) * segIdx);
    // cutaway (S10, S14)
    const cut = (t >= T0(10) && t < T0(11)) || (t >= T0(14) && t < T0(15));
    const cutK = cut ? clamp(Math.min((t - (t < T0(11) ? T0(10) : T0(14))) / 0.6, ((t < T0(11) ? T0(11) : T0(15)) - t) / 0.4), 0, 1) : 0;
    shellMat.transparent = cutK > 0; shellMat.opacity = 1 - 0.75 * cutK; shellMat.depthWrite = cutK < 0.5;
    septa.forEach(m => m.visible = cutK > 0.05); steps.forEach((m, n) => m.visible = cutK > 0.05 && (t >= T0(14) || t > T0(10) + 0.3 + n * 0.05));
    show(stairLbl, t, T0(10) + 1.0, T0(11));
    backing.visible = t >= T0(7) + 3.5; backing.material.color.setHex(t >= T0(9) ? 0xd8c7a8 : 0x2a2622);
    tiles.forEach(m => { const t0 = T0(9) + 0.4 + m.userData.d * 2.4; m.visible = t >= t0; if (m.visible) m.scale.setScalar(prog(t, t0, 0.25, ease.back)); m.material.emissiveIntensity = 0.45 + 0.25 * Math.sin(t * 3 + m.userData.d * 20); });
    // labels
    show(latLbl, t, T0(7) + 0.3, T0(7) + 1.9); show(cemLbl, t, T0(7) + 1.5, T0(8)); show(onePc, t, T0(7) + 1.9 + 0.2, T0(8));
    show(darkLbl, t, T0(8) + 0.5, T0(9)); show(glassLbl, t, T0(9) + 1.6, T0(10));
    show(y2006, t, T0(11) + 0.3, T0(12)); show(quake, t, T0(11) + 2.0, T0(12));
    shakeAmt = t >= T0(11) + 1.6 && t < T0(11) + 3.6 ? 0.35 * Math.sin(prog(t, T0(11) + 1.6, 2.0) * Math.PI) : 0;
    neighbours.forEach((h, n) => { h.rotation.z = shakeAmt * 0.12 * Math.sin(t * 30 + n); });
    // bricks tumble (S6)
    bricks.forEach((b, n) => { const t0 = T0(6) + 0.2 + n * 0.12; b.visible = t >= t0 && t < T0(7); if (!b.visible) return; const u = 3.4 * Math.PI - n * 0.09 * Math.PI; const p = SW(P(u).x, P(u).y + rho(u), 0); const v = t - t0; const fall = Math.max(0, v - 0.6); b.position.set(p.x + fall * (n % 2 ? 1.8 : -1.8), Math.max(0.35, p.y - 4.9 * fall * fall), p.z + fall * 1.2); b.rotation.set(fall * 4, n, fall * 3 * (n % 2 ? 1 : -1)); });
    // family
    family.forEach((p, n) => { p.visible = t >= T0(15) + 0.4 + n * 0.2 && t < T0(17); if (p.visible) { pop(p, t, T0(15) + 0.4 + n * 0.2); p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.15; p.rotation.y = Math.sin(t * 2 + n) * 0.3; } });
    show(famLbl, t, T0(15) + 1.4, T0(16));
    // Gus
    gus.visible = false; nextB.visible = false; torchB.visible = false; dizzy.forEach(s => s.visible = false); sparks.forEach(s => s.visible = false);
    gusMats.forEach(m => { m.emissive && m.emissive.setHex(0x000000); });
    if (t < T0(1)) { gus.visible = true; gus.position.set(-22, 6.4 * 1 + 0.02, 4); gus.rotation.set(0, 0.5 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(8) && t < T0(9)) { gus.visible = true; const m = MOUTH(); gus.position.set(...MP(2.6, 1.2, 0)); gus.rotation.set(0, 0.8 + Math.PI + 0.3, 0); gus.userData.flap(t, false); torchB.position.copy(gus.position).add(V3(0.2, 2.1, 0.3)); show(torchB, t, T0(8) + 0.8, T0(9)); }
    else if (t >= T0(12) && t < T0(14)) {
      gus.visible = true; const m = MOUTH(); const k = prog(t, T0(12), 1.0, ease.out);
      { const q = MP(lerp(7, 2.0, k), lerp(4, 0.5, k) + Math.sin(t * 2) * 0.4, lerp(5, 3.0, k) + Math.sin(t * 3) * 0.3); gus.position.set(...q); } gus.rotation.set(0, 0.8 + Math.PI + Math.sin(t * 2.5) * 0.6, 0); gus.userData.flap(t, true);
      if (t >= T0(13)) { const hsl = (t * 1.6) % 1; gusMats.forEach((mm, i) => mm.emissive && mm.emissive.setHSL((hsl + i * 0.13) % 1, 1, 0.35));
        sparks.forEach((s, n) => { s.visible = true; const a = t * 1.5 + n * 0.35, r = 1.2 + (n % 3) * 0.5; s.position.set(gus.position.x + Math.cos(a) * r, gus.position.y + 0.6 + Math.sin(a * 1.3) * 0.8, gus.position.z + Math.sin(a) * r); s.lookAt(camera.position); }); }
    }
    else if (t >= T0(14) && t < T0(15)) { gus.visible = true; const k = prog(t, T0(14) + 0.2, D(14) - 0.8, ease.inOut); const fi = k * (steps.length - 1), i0 = Math.floor(fi), f = fi - i0; const u = lerp(stepU[i0], stepU[Math.min(steps.length - 1, i0 + 1)], f); const p = SW(P(u).x, P(u).y - 0.45 * rho(u) + 0.1, 0); gus.position.copy(p); gus.position.y += Math.abs(Math.sin(t * 10)) * 0.25; gus.rotation.set(0, -Math.PI / 2 + (Math.cos(u) > 0 ? 0 : Math.PI), 0); gus.userData.flap(t, false);
      if (k > 0.97) dizzy.forEach((s, n) => { s.visible = true; const a = t * 5 + n * 1.57; s.position.copy(gus.position).add(V3(Math.cos(a) * 0.7, 1.6, Math.sin(a) * 0.7)); }); }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const top = TOP(); const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(top).add(V3(lerp(6, 0, k), lerp(5, 0.0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9); }
    setGolden(prog(t, T0(16) - 0.2, 1.6));
  });
  // shared geometry, different draw counts per mesh
  for (const m of [shell, ghost, lattice]) { m.userData.count = fullIdx; m.onBeforeRender = () => { geo.setDrawRange(0, m.userData.count); }; m.onAfterRender = () => { geo.setDrawRange(0, Infinity); }; }

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [-22, 6.4, 4], radius: 4, radius2: 17, height: 1.2, height2: 4, a0: -2.2, a1: 0.5, lookY: 0.5 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, -1], radius: 23, radius2: 15, height: 4, height2: 7, a0: 2.21, a1: -1.31, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [0, 5, 22], look: [0, 4, 0] }, to: { pos: [0, 4.6, 15], look: [0, 4, 0] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [21, 3, 15], look: [3, 4, 2] }, to: { pos: [-15, 6, 15], look: [3, 4, 2] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 18, radius2: 20, height: 5, height2: 7, a0: -0.35, a1: 1.0, lookY: 5 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, -1], radius: 30, radius2: 24, height: 6, height2: 10, a0: 1.2, a1: -1.1, lookY: 7 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 18, radius2: 13, height: 3, height2: 6, a0: -0.48, a1: 1.98, lookY: 6 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, -1], radius: 28, radius2: 22, height: 6, height2: 9, a0: -1.48, a1: 0.98, lookY: 7 }, push: 0 })
    .add({ t0: T0(8), from: { pos: MP(15, 3, 3.5), look: MP(0, 0, 3) }, to: { pos: MP(10, 1.5, 3), look: MP(0, 0, 3) }, push: 0 })
    .add({ t0: T0(9), orbit: { center: MP(0, 0, 0), radius: 12, radius2: 8, height: 2.5, height2: 4.5, a0: -0.5, a1: 2.1, lookY: 3.2 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, -1], radius: 25, radius2: 19, height: 6, height2: 8, a0: 1.8, a1: 2.9, lookY: 7 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, -1], radius: 32, radius2: 25, height: 6, height2: 9, a0: -0.79, a1: 0.89, lookY: 7 }, push: 0 })
    .add({ t0: T0(12), from: { pos: MP(16, 6, 5), look: MP(2.5, 0.8, 3.5) }, to: { pos: MP(8.5, 1.5, 3.8), look: MP(2.0, 0.5, 3.1) }, push: 0 })
    .add({ t0: T0(13), orbit: { center: MP(2.0, 0.5, 3.0), radius: 6, radius2: 4.2, height: 0.8, height2: 0.4, a0: -0.1, a1: 1.7, lookY: 0.2 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, -1], radius: 21, radius2: 17, height: 5, height2: 7, a0: 1.9, a1: 2.8, lookY: 6 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: MP(3, 0, 0), radius: 17, radius2: 11, height: 3, height2: 6, a0: -0.63, a1: 2.23, lookY: 4 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, -1], radius: 36, radius2: 30, height: 7, height2: 10, a0: -0.5, a1: 0.3, lookY: 7 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 9, radius2: 5.5, height: 2.5, height2: 1.6, a0: 0.0, a1: 3.0, lookY: 0.4, centerFn: true }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(17)) { const tp = TOP(); const k = prog(t, T0(17), D(17), ease.inOut); const a = lerp(0, 3.0, k), r = lerp(9, 5.5, k), h = lerp(2.5, 1.6, k); camera.position.set(tp.x + Math.sin(a) * r, tp.y + h, tp.z + Math.cos(a) * r); camera.lookAt(tp.x, tp.y + 0.4, tp.z); }
    if (shakeAmt > 0) { camera.position.x += Math.sin(t * 47) * shakeAmt; camera.position.y += Math.sin(t * 53) * shakeAmt * 0.6; }
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4) + 0.6, T0(6) + 0.8, T0(7) + 1.5, T0(8) + 0.5, T0(9) + 1.6, at(/^2006/), T0(12), T0(13) + 0.3, T0(15) + 1.4].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.4, T0(2) + 0.1, T0(3) + 0.6, T0(3) + 1.2, T0(3) + 1.8, T0(4) + 0.6, T0(7) + 0.3, T0(7) + 1.5, T0(8) + 0.5, T0(8) + 0.8, T0(9) + 0.5, T0(9) + 1.0, T0(9) + 1.6, T0(9) + 2.2, T0(10) + 1.0, T0(11) + 0.3, T0(15) + 0.4, T0(15) + 1.4, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 0.9, type: 'thud' }, { t: T0(6) + 1.4, type: 'thud' }, { t: T0(11) + 1.6, type: 'thud' }, { t: T0(13) + 0.3, type: 'ding' }, { t: T0(11) + 0.3, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
