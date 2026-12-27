// Washington Monument — scene + shot list. One block per script sentence (T0(i) = start of sentence i). Units: metres.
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
  camera.near = 0.05; camera.far = Math.max(camera.far, 4000); camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 200, bottom: -60, near: 1, far: 600 }); sun.shadow.camera.updateProjectionMatrix();
  const HB = 8.4, HT = 5.25, SH = 152, PH = 17, CHG = 46;   // base/top half-widths, shaft height, pyramidion, colour change

  // ---------------- National Mall ----------------
  kit.plane(scene, [5000, 5000], 0x86ad62, [0, -0.02, 0]);
  const knoll = new THREE.Mesh(new THREE.CylinderGeometry(45, 70, 3, 40), kit.mat(0x8db767)); knoll.position.y = -1.5; knoll.receiveShadow = true; scene.add(knoll);
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 0.2, 40), kit.mat(0xd8d2c4)); plaza.position.y = 0; plaza.receiveShadow = true; scene.add(plaza);
  for (const z of [-55, 55]) { kit.plane(scene, [1500, 6], 0xd9cfb6, [0, 0.01, z]); for (let x = -700; x <= 700; x += 22) if (Math.abs(x) > 80) kit.tree(scene, [x, 0, z + (z > 0 ? 12 : -12)], 5); }
  kit.water(scene, [520, 50], [-420, -0.3, 0]);
  const lincoln = new THREE.Group(); lincoln.position.set(-760, 0, 0); scene.add(lincoln);
  kit.box(lincoln, [40, 5, 60], 0xe9e3d6, [0, 0, 0]); kit.box(lincoln, [34, 18, 54], 0xf2ede2, [0, 5, 0]); kit.box(lincoln, [38, 3, 58], 0xe9e3d6, [0, 23, 0]);
  const capitol = new THREE.Group(); capitol.position.set(820, 0, 0); scene.add(capitol);
  kit.box(capitol, [60, 26, 200], 0xf2ede2, [0, 0, 0]); const cdr = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 24, 24), kit.mat(0xf2ede2)); cdr.position.y = 38; capitol.add(cdr);
  const cdome = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf6f2ea)); cdome.position.y = 50; cdome.scale.y = 1.3; capitol.add(cdome);
  kit.city(scene, [-600, -700, 700, -260], { seed: 5, minH: 15, maxH: 40, cell: 30, fill: 0.7 });
  kit.city(scene, [-600, 260, 700, 700], { seed: 8, minH: 15, maxH: 40, cell: 30, fill: 0.7 });
  for (let n = 0; n < 46; n++) { const g = new THREE.Group(); const a = n * 2.399, r = 220 + (n * 53) % 520; g.position.set(Math.cos(a) * r, 170 + (n * 37) % 170, Math.sin(a) * r); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(14 + (k % 2) * 6, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })); m.position.set((k - 1.5) * 16, (k % 2) * 6, (k % 3) * 6); m.scale.y = 0.6; g.add(m); } scene.add(g); }
  // bench + Gus spot
  const bench = new THREE.Group(); bench.position.set(34, 0, 42); bench.rotation.y = -0.5; scene.add(bench);
  kit.box(bench, [3, 0.15, 0.9], 0x6b4220, [0, 0.9, 0]); kit.box(bench, [3, 0.7, 0.12], 0x6b4220, [0, 1.1, -0.42]);
  for (const x of [-1.3, 1.3]) kit.box(bench, [0.15, 0.9, 0.8], 0x2b2f33, [x, 0, 0]);
  const visitors = new THREE.Group(); scene.add(visitors); kit.crowd(visitors, 30, [-22, 14, 22, 40], 0, 8);

  // ---------------- monument ----------------
  const hw = y => lerp(HB, HT, y / SH);
  const LOW = 0xd0bd98, HIGH = 0xf3eee4;
  const courses = [];
  const mkCourse = (y0, y1, color) => { const g = new THREE.CylinderGeometry(hw(y1) * Math.SQRT2, hw(y0) * Math.SQRT2, y1 - y0, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, (y0 + y1) / 2, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true, transparent: true, opacity: 1 })); m.castShadow = true; m.receiveShadow = true; scene.add(m); m.userData = { y0, y1 }; courses.push(m); return m; };
  const NL = 12, NU = 22;
  for (let k = 0; k < NL; k++) mkCourse(CHG * k / NL, CHG * (k + 1) / NL, k % 2 ? LOW : 0xccb891);
  for (let k = 0; k < NU; k++) mkCourse(CHG + (SH - CHG) * k / NU, CHG + (SH - CHG) * (k + 1) / NU, k % 2 ? HIGH : 0xf0eadf);
  const pyr = new THREE.Group(); scene.add(pyr);
  { const g = new THREE.ConeGeometry(HT * Math.SQRT2, PH, 4); g.rotateY(Math.PI / 4); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: HIGH, roughness: 0.6, flatShading: true })); m.position.y = PH / 2; m.castShadow = true; pyr.add(m); }
  const tipM = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 0.95, roughness: 0.12, emissive: 0x334455 });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 4), tipM); tip.rotation.y = Math.PI / 4; tip.position.y = PH + 0.25; pyr.add(tip);
  const band = new THREE.Mesh(new THREE.BoxGeometry(2 * hw(CHG) + 0.3, 0.6, 2 * hw(CHG) + 0.3), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0 })); band.position.y = CHG; scene.add(band);
  // ghost (planned design) + Mills's colonnade
  const ghostM = new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.0, depthWrite: false, wireframe: true });
  const ghost = new THREE.Group(); scene.add(ghost);
  { const g = new THREE.CylinderGeometry(HT * Math.SQRT2, HB * Math.SQRT2, SH, 4, 8); g.rotateY(Math.PI / 4); g.translate(0, SH / 2, 0); ghost.add(new THREE.Mesh(g, ghostM));
    const c = new THREE.ConeGeometry(HT * Math.SQRT2, PH, 4, 2); c.rotateY(Math.PI / 4); c.translate(0, SH + PH / 2, 0); ghost.add(new THREE.Mesh(c, ghostM)); }
  const colon = new THREE.Group(); scene.add(colon); colon.visible = false;
  const colPieces = [];
  kit.box(colon, [70, 3, 70], 0xe9e3d6, [0, 0, 0]);
  for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 20, 12), kit.mat(0xf2ede2)); c.position.set(Math.cos(a) * 30, 13, Math.sin(a) * 30); c.castShadow = true; colon.add(c); colPieces.push(c); }
  const ent = new THREE.Mesh(new THREE.CylinderGeometry(32, 32, 4, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xe9e3d6, side: THREE.DoubleSide })); ent.position.y = 25; colon.add(ent); colPieces.push(ent);
  const puffs = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false })); m.visible = false; scene.add(m); puffs.push(m); }
  const bags = []; for (let n = 0; n < 5; n++) { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 10), kit.mat(0x6f8a3a)); s.scale.y = 1.1; g.add(s); kit.box(g, [1.4, 1, 1.4], 0x5a6f2e, [0, 2.2, 0]); g.visible = false; scene.add(g); bags.push(g); }
  // derrick crane on the stump
  const crane = new THREE.Group(); scene.add(crane); crane.visible = false;
  kit.rod(crane, V3(-4, 0, -4), V3(0, 18, 0), 0.4, 0x6b4a2e); kit.rod(crane, V3(4, 0, -4), V3(0, 18, 0), 0.4, 0x6b4a2e); kit.rod(crane, V3(0, 0, 4), V3(0, 18, 0), 0.4, 0x6b4a2e);
  const boom = new THREE.Group(); boom.position.y = 4; crane.add(boom); kit.rod(boom, V3(0, 0, 0), V3(16, 12, 0), 0.32, 0x6b4a2e);
  const hookBlock = kit.box(scene, [3, 1.6, 3], LOW, [0, 0, 0], { center: true, unique: true }); hookBlock.visible = false;
  // compare blocks (S7)
  const oldB = kit.box(scene, [8, 5, 8], 0xd8c6a4, [0, 0, 0], { center: true, unique: true }), newB = kit.box(scene, [8, 5, 8], 0xf6f3ec, [0, 0, 0], { center: true, unique: true }); oldB.visible = newB.visible = false;
  // interior stair + memorial stones (S9)
  const inside = new THREE.Group(); scene.add(inside); inside.visible = false;
  for (let k = 0; k < 18; k++) { const y = 2 + k * 3.2; const f = kit.box(inside, [7, 0.3, 1.6], 0x5a5f66, [0, 0, 0], { center: true }); const s = k % 4; f.position.set([0, 2.8, 0, -2.8][s], y, [2.8, 0, -2.8, 0][s]); f.rotation.y = s % 2 ? Math.PI / 2 : 0; f.rotation.z = 0.35 * (s < 2 ? 1 : -1) * (s % 2 ? -1 : 1); }
  kit.box(inside, [2.6, 60, 2.6], 0x9aa0a8, [0, 0, 0]);
  const stones = []; const SCOL = [0xc96a4a, 0x9ab0c8, 0xd9c27a, 0x8a9a7a, 0xb88ab0, 0xe0d8c8];
  for (let k = 0; k < 40; k++) { const s = k % 4; const y = 4 + Math.floor(k / 4) * 5.4 + (k % 2) * 1.5; const w = hw(y) - 1.6; const st = kit.box(inside, [1.8, 1.4, 0.2], SCOL[k % 6], [0, 0, 0], { center: true }); const off = ((k * 7) % 5 - 2) * 1.0;
    if (s === 0) st.position.set(off, y, -w); else if (s === 1) st.position.set(w, y, off); else if (s === 2) st.position.set(-w, y, off); else st.position.set(off, y, -w + 0.01);
    st.rotation.y = s === 1 || s === 2 ? Math.PI / 2 : 0; stones.push(st); }
  // finale: flags + fireworks
  const flags = []; for (let k = 0; k < 50; k++) { const a = k / 50 * Math.PI * 2; const g = new THREE.Group(); g.position.set(Math.cos(a) * 22, 0, Math.sin(a) * 22); scene.add(g);
    kit.rod(g, V3(0, 0, 0), V3(0, 9, 0), 0.08, 0xdddddd); const fl = kit.box(g, [1.8, 1.0, 0.05], k % 3 === 0 ? 0x2a4a8a : k % 3 === 1 ? 0xc83a3a : 0xf2f2f2, [0.9, 7.8, 0]); g.rotation.y = -a; flags.push(g); }
  const fw = []; for (let b = 0; b < 4; b++) for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.0, 6, 5), new THREE.MeshBasicMaterial({ color: [0xff5a5a, 0xffffff, 0x6aa8ff, 0xffd23a][b] })); m.visible = false; m.userData = { b, d: V3(Math.cos(n * 0.35) * Math.cos(n * 1.3), Math.sin(n * 1.3), Math.sin(n * 0.35) * Math.cos(n * 1.3)).normalize() }; scene.add(m); fw.push(m); }
  // labels
  const barH = kit.box(scene, [1.4, 1, 1.4], 0xffd23a, [0, 0, 0], { unique: true });
  const colsL = L('COLUMNS', [36, 34, 30], 9, { color: '#9fd6ff' }), cutL = L('TOO PRICEY', [0, 42, 30], 10, { color: '#ff8a6a' });
  const l1848 = L('1848', [0, 0, 0], 12), l150 = L('150 FT', [0, 0, 0], 8.5), l1854 = L('1854', [0, 0, 0], 12, { color: '#ff8a6a' }), brokeL = L('$0 LEFT', [0, 0, 0], 8, { color: '#ff8a6a' });
  const years = []; for (let y = 1855; y <= 1878; y++) years.push(L(String(y), [0, 0, 0], 11, { color: '#ffffff' }));
  const oldL = L('OLD', [0, 0, 0], 3.2), newL = L('NEW', [0, 0, 0], 3.2), chgL = L('COLOR CHANGE', [0, 0, 0], 10, { color: '#ffd23a' });
  const stoneL = L('MEMORIAL STONES', [0, 0, 0], 4.2, { color: '#ffd23a' });
  const l1884 = L('DEC 6, 1884', [0, 0, 0], 11), alL = L('ALUMINUM TIP', [0, 0, 0], 2.4, { color: '#cfe3ff' });
  const l555 = L('555 FT', [0, 0, 0], 24), tallL = L("WORLD'S TALLEST", [0, 0, 0], 17, { color: '#ffd23a' }), l1885 = L('1885', [0, 0, 0], 22, { color: '#ffd23a' });
  // Gus + mirror Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const twin = kit.pigeon(scene, 1.0); twin.visible = false; twin.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.color.lerp(new THREE.Color(0xcfe3ff), 0.5); } });
  const drops = []; for (let n = 0; n < 3; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6fd3ff })); m.scale.y = 1.6; m.visible = false; scene.add(m); drops.push(m); }
  const stareB = B("Don't blink…", [0, 0, 0], 0.9), nextB = B('Next?', [0, 0, 0], 1.6);
  const title = L('WASHINGTON MONUMENT', [0, 0, 0], 3.0), sub = L('Washington, D.C. · 1884', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const tStart = T0(4) + 0.6, tLowEnd = T0(5) - 0.2, tUp0 = T0(8) + 0.2, tUp1 = T0(8) + D(8) * 0.85;
  const TIP = V3(0, SH + PH + 0.7, 0);
  on(t => {
    sun.target.position.set(0, 60, 0); sun.position.set(-120, 260, 160);
    setGolden(prog(t, T0(16) - 0.2, 1.6));
    // ghost + colonnade (S1-S3)
    ghostM.opacity = t >= T0(1) && t < T0(4) + 0.5 ? 0.5 * prog(t, T0(1) + 0.2, 0.8) * (1 - prog(t, T0(4), 0.5)) : 0; ghost.visible = ghostM.opacity > 0.01;
    colon.visible = t >= T0(1) + 0.3 && t < T0(3) + 1.6; if (colon.visible) { colon.scale.set(1, Math.max(0.01, prog(t, T0(1) + 0.3, 1.0, ease.back)), 1); const k = prog(t, T0(3) + 0.8, 0.7, ease.in); colPieces.forEach(c => c.scale.setScalar(Math.max(0.01, 1 - k))); }
    puffs.forEach((m, n) => { const u = t - T0(3) - 0.9; m.visible = u > 0 && u < 1.3; if (!m.visible) return; const a = n / 16 * Math.PI * 2; m.position.set(Math.cos(a) * (30 + u * 8), 13 + u * 6, Math.sin(a) * (30 + u * 8)); m.scale.setScalar(1 + u); m.material.opacity = 0.8 * (1 - u / 1.3); });
    bags.forEach((g, n) => { const u = t - T0(3) - 0.9; g.visible = u > 0 && u < 2.2; if (!g.visible) return; g.position.set(-12 + n * 6, 20 + u * 30, 36); g.rotation.z = u * 2; });
    show(colsL, t, T0(1) + 1.2, T0(3)); show(cutL, t, T0(3) + 0.6, T0(4));
    // courses
    const lowK = prog(t, tStart, tLowEnd - tStart), upK = prog(t, tUp0, tUp1 - tUp0);
    courses.forEach((m, k) => { if (k < NL) m.visible = t >= tStart && k < Math.ceil(lowK * NL); else m.visible = t >= tUp0 && (k - NL) < Math.ceil(upK * NU); });
    const xr = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, 0.5) * (1 - prog(t, T0(10) - 0.4, 0.4)) : 0;
    courses.forEach(m => { m.material.opacity = 1 - 0.78 * xr; m.material.depthWrite = xr < 0.05; m.castShadow = xr < 0.05; });
    inside.visible = xr > 0.02; stones.forEach((s, k) => { s.visible = t >= T0(9) + 0.5 + k * 0.05; if (s.visible && t < T0(10)) pop(s, t, T0(9) + 0.5 + k * 0.05, 0.3); });
    const topY = t < tUp0 ? CHG * lowK : CHG + (SH - CHG) * upK;
    crane.visible = (t >= tStart && t < T0(10)); crane.position.y = topY; boom.rotation.y = t < T0(5) + 1.0 || (t >= tUp0 && t < tUp1) ? t * 0.9 : (T0(5) + 1.0) * 0.9;
    hookBlock.visible = crane.visible && ((t >= tStart && t < T0(5) + 0.8) || (t >= tUp0 && t < tUp1)); if (hookBlock.visible) { const a = boom.rotation.y; const u = (t * 0.7) % 1; hookBlock.position.set(Math.cos(a) * 14, lerp(2, topY + 14, Math.sin(u * Math.PI)), -Math.sin(a) * 14); hookBlock.material.color.setHex(t < tUp0 ? LOW : HIGH); }
    // labels on the build
    l1848.position.set(0, 70, 26); show(l1848, t, T0(4) + 0.4, T0(4) + D(4) * 0.55);
    l150.position.set(18, CHG + 6, 14); show(l150, t, T0(4) + D(4) * 0.55, T0(5));
    l1854.position.set(0, 88, 20); show(l1854, t, T0(5) + 0.6, T0(6)); brokeL.position.set(0, 72, 20); show(brokeL, t, T0(5) + 1.6, T0(6));
    years.forEach((l, k) => { const a = T0(6) + 0.3 + k * (D(6) - 0.5) / years.length; l.position.set(0, 74, 20); l.visible = t >= a && t < a + (D(6) - 0.5) / years.length; if (l.visible) l.scale.copy(l.userData.baseScale || l.scale); });
    const season = t >= T0(6) && t < T0(7) ? Math.sin((t - T0(6)) * 4) : -1; knoll.material.color.setHex(0x8db767).lerp(new THREE.Color(0xf4f6f8), clamp(season, 0, 1) * 0.8);
    // compare blocks (S7)
    const cmp = t >= T0(7) && t < T0(8) + 0.3; oldB.visible = newB.visible = cmp; if (cmp) { const k = prog(t, T0(7) + 0.3, 0.7, ease.back); oldB.position.set(-6, CHG + 6, 12); newB.position.set(6, CHG + 6 + (1 - k) * 20, 12); pop(oldB, t, T0(7) + 0.1); }
    oldL.position.set(-6, CHG + 11, 12); newL.position.set(6, CHG + 11, 12); show(oldL, t, T0(7) + 0.6, T0(8)); show(newL, t, T0(7) + 1.0, T0(8));
    band.material.opacity = t >= T0(8) + D(8) * 0.5 && t < T0(9) + 0.2 ? 0.5 + 0.4 * Math.sin(t * 8) : 0; chgL.position.set(22, CHG + 2, 16); show(chgL, t, T0(8) + D(8) * 0.5, T0(9));
    stoneL.position.set(0, 52, 12); show(stoneL, t, T0(9) + 1.4, T0(10));
    // capstone (S10)
    const capK = prog(t, T0(10) + 0.4, D(10) * 0.75, ease.inOut); pyr.visible = t >= T0(10) + 0.3; pyr.position.y = SH + (1 - capK) * 40;
    tipM.emissiveIntensity = 1; tipM.emissive.setHex(t >= T0(10) + D(10) * 0.7 ? 0x667788 : 0x334455);
    l1884.position.set(0, SH + 44, 0); show(l1884, t, T0(10) + 0.4, T0(11)); alL.position.copy(TIP).add(V3(3.2, 1.2, 2)); show(alL, t, T0(10) + D(10) * 0.75, T0(11));
    const bk = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.3, 1.2, ease.out) : 0; barH.visible = bk > 0.01; barH.position.set(22, 0, 14); barH.scale.set(1, Math.max(0.01, bk * (SH + PH)), 1);
    l555.position.set(22, SH + PH + 14, 14); show(l555, t, T0(11) + 1.3, T0(12)); tallL.position.set(0, SH + PH + 44, 0); show(tallL, t, T0(11) + 2.0, T0(12));
    // finale
    flags.forEach((g, k) => { g.visible = t >= T0(15) + 0.2 + k * 0.012; if (g.visible && t < T0(16)) pop(g, t, T0(15) + 0.2 + k * 0.012, 0.3); g.children[1] && (g.children[1].rotation.y = Math.sin(t * 6 + k) * 0.3); });
    fw.forEach(m => { const ud = m.userData; const t0 = T0(15) + 0.6 + ud.b * 0.9; const u = t - t0; m.visible = u > 0 && u < 1.6 && t < T0(16) + 0.3; if (!m.visible) return; const c = V3([-60, 60, -40, 50][ud.b], 120 + ud.b * 25, [30, 20, -40, -30][ud.b]); m.position.copy(c).addScaledVector(ud.d, 26 * Math.sqrt(u)); m.position.y -= u * u * 6; m.scale.setScalar(2 * (1 - u / 1.6)); });
    l1885.position.set(0, SH + PH + 22, 0); show(l1885, t, T0(15) + 0.4, T0(16));
    band.visible = true;
    // Gus
    gus.visible = twin.visible = false; drops.forEach(d => d.visible = false);
    if (t < T0(1)) { gus.visible = true; gus.position.copy(bench.position).add(V3(0, 1.0, 0)); gus.rotation.set(0, -0.5 + Math.PI, 0); gus.userData.flap(t, false); gus.position.y += Math.abs(Math.sin(t * 5)) * 0.05; }
    else if (t >= T0(12) && t < T0(15)) { gus.visible = true;
      if (t < T0(13)) { gus.position.copy(bench.position).add(V3(0, 1.0, 0)); gus.rotation.set(0, Math.PI - 0.5, 0); gus.userData.flap(t, t > T0(13) - 0.5); }
      else if (t < T0(14)) { const k = prog(t, T0(13), D(13), ease.inOut); const a = k * Math.PI * 5; const r = lerp(16, 4.5, k); gus.position.set(Math.sin(a) * r, lerp(4, TIP.y - 0.2, k), Math.cos(a) * r); gus.rotation.set(0, a + Math.PI / 2, 0); gus.userData.flap(t, true); }
      else { gus.position.copy(TIP).add(V3(0, -0.1, 1.6)); gus.rotation.set(0, Math.PI, 0); gus.position.y += Math.sin(t * 3) * 0.08; gus.userData.flap(t, true);
        twin.visible = true; twin.position.copy(TIP).add(V3(0, -0.1, 0.45)); twin.rotation.set(0, 0, 0); twin.position.y = gus.position.y; twin.userData.flap(t, true);
        drops.forEach((d, n) => { const u = ((t - T0(14)) * 1.2 + n / 3) % 1; d.visible = t > T0(14) + 1.2; d.position.copy(gus.position).add(V3(-0.3 + n * 0.3, 1.2 - u * 1.0, 0.1)); }); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(TIP).add(V3(lerp(-7, 0, k), lerp(5, -0.4, k), lerp(7, 1.4, k))); gus.rotation.set(0, Math.PI * 0.9, 0); gus.userData.flap(t, true); }
    stareB.position.copy(gus.position).add(V3(0.4, 1.9, 0.3)); show(stareB, t, T0(14) + 0.4, T0(15));
    nextB.position.copy(gus.position).add(V3(0.4, 2.2, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const bp = bench.position;
  dir.add({ t0: 0, orbit: { center: [bp.x, 1.3, bp.z], radius: 4, radius2: 14, height: 0.6, height2: 6, a0: -0.6, a1: 1.6, lookY: 1.0 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 120, radius2: 70, height: 10, height2: 80, a0: 0.0, a1: 2.4, lookY: 60 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [60, 18, 110], look: [0, 25, 0] }, to: { pos: [40, 22, 76], look: [0, 25, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 110, radius2: 86, height: 26, height2: 40, a0: -0.6, a1: 0.8, lookY: 22 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 70, radius2: 45, height: 8, height2: 40, a0: 0.9, a1: -1.4, lookY: 25 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 55, radius2: 38, height: 70, height2: 30, a0: -1.8, a1: 1.8, lookY: 40 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 80, radius2: 60, height: 14, height2: 40, a0: 0.0, a1: 3.0, lookY: 40 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, CHG + 4, 12], radius: 34, radius2: 20, height: 10, height2: 2, a0: -1.6, a1: 1.6, lookY: 2 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [110, 14, 28], look: [0, 30, 0] }, to: { pos: [-70, 175, 70], look: [0, 110, 0] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 40, radius2: 28, height: 14, height2: 52, a0: -1.3, a1: 1.3, lookY: 30 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [60, SH + 70, 60], look: [0, SH, 0] }, to: { pos: [-40, SH + 26, 30], look: [0, SH + 6, 0] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 200, radius2: 125, height: 40, height2: 130, a0: -2.1, a1: 2.3, lookY: 88 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [bp.x + 10, 5, bp.z + 12], look: [bp.x, 1.5, bp.z] }, to: { pos: [bp.x + 3.5, 2.2, bp.z + 3.5], look: [bp.x, 1.5, bp.z] }, push: 0 })
    .add({ t0: T0(13), from: { pos: [40, 6, 44], look: [0, 10, 0] }, to: { pos: [14, SH + PH + 4, 18], look: [0, SH + PH - 1, 0] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, TIP.y - 0.1, 1.0], radius: 4.5, radius2: 3.2, height: 0.6, height2: 0.8, a0: 1.2, a1: 2.0, lookY: 0.1 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 200, radius2: 140, height: 50, height2: 80, a0: -1.8, a1: 1.6, lookY: 88 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 220, radius2: 165, height: 45, height2: 70, a0: 1.6, a1: -1.2, lookY: 86 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, TIP.y - 0.4, 1.4], radius: 8, radius2: 5.5, height: 2.2, height2: 1.2, a0: 0.3, a1: 2.6, lookY: 0.3 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(1) + 1.2, T0(3) + 0.8, at(/^1848/), at(/^1854/), T0(7) + 0.3, T0(8) + D(8) * 0.5, T0(9) + 0.5, T0(10) + D(10) * 0.75, T0(11) + 1.3, T0(14) + 0.4, T0(15) + 0.6, T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.2, T0(3) + 0.6, T0(4) + 0.4, T0(4) + D(4) * 0.55, T0(5) + 0.6, T0(5) + 1.6, T0(7) + 0.6, T0(7) + 1.0, T0(8) + D(8) * 0.5, T0(9) + 1.4, T0(10) + 0.4, T0(11) + 1.3, T0(11) + 2.0, T0(14) + 0.4, T0(15) + 0.4, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.9, type: 'thud' }, { t: T0(10) + 0.4 + D(10) * 0.75, type: 'thud' }, { t: T0(10) + D(10) * 0.75, type: 'ding' });
  for (let b = 0; b < 4; b++) sfx.push({ t: T0(15) + 0.6 + b * 0.9, type: 'thud' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
