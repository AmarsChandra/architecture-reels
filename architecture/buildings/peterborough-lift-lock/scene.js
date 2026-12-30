// Peterborough Lift Lock: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Lower canal water y = 0 (x < -23), cliff at x = 23, upper canal water y = 19.8 (x > 23).
// Tub A at z = -TZ starts at the top, tub B at z = +TZ starts at the bottom. Each sits on one ram in a cylinder; the cylinders share a pipe at y = PIPEY.
import { LOW, UP, LG, HG, CLX, TL, HL, TW, TZ, CH, PITF, RAMR, CYLR, RL, PIPEY, CYLB, TOP, BX, BZ, BBOT, sm, waterTex, boat, duck, withFollow, placeHud, beams, boxes, trees, TREE_TOP, TREE_R } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const DUR = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 400; scene.fog.far = 2200;
  camera.far = 5000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 1200 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // ---------------- word times ----------------
  const w20 = at(/^(twenty|20)/i) ?? 2.0;
  const wLocks = at(/^locks/i, T0(1)) ?? T0(1) + 2.3;
  const wWait = at(/^waiting/i, T0(2)) ?? T0(2) + 2.4;
  const wTubs = at(/^tubs/i, T0(3)) ?? T0(3) + 2.4;
  const w43 = at(/^(forty|43)/i, T0(4)) ?? T0(4) + 0.6;
  const w1500 = at(/^(fifteen|1|1,500|1500)/i, w43 + 0.8) ?? T0(4) + 2.6;
  const wEngine = at(/^engine/i, T0(5)) ?? T0(5) + 2.4;
  const wBal = at(/^balance/i, T0(6)) ?? T0(6) + 3.6;
  const wRam = at(/^ram/i, T0(7)) ?? T0(7) + 1.0;
  const w23 = at(/^(two|2)/i, T0(7)) ?? T0(7) + 1.4;
  const wPipe = at(/^pipe/i, T0(8)) ?? T0(8) + 1.3;
  const wDown = at(/^down/i, T0(8)) ?? T0(8) + 2.5;
  const w30 = at(/^(thirty|30)/i, T0(9)) ?? T0(9) + 2.4;
  const wGate = at(/^gate/i, T0(10)) ?? T0(10) + 0.5;
  const w130 = at(/^(hundred|130|a)$/i, T0(10) + 2.0) ?? T0(10) + 3.0;
  const wValve = at(/^valve/i, T0(11)) ?? T0(11) + 0.5;
  const wSinks = at(/^sinks/i, T0(11)) ?? T0(11) + 1.9;
  const wBoat = at(/^boat/i, T0(12)) ?? T0(12) + 1.0;
  const wWeight = at(/^weight/i, T0(13)) ?? T0(13) + 2.3;
  const wDuck = at(/^duck/i, T0(14)) ?? T0(14) + 2.4;
  const wDuckl = at(/^ducklings/i, T0(14)) ?? T0(14) + 3.4;
  const wSwap = at(/^swap/i, T0(15)) ?? T0(15) + 0.5;
  const wMin = at(/^minutes/i, T0(15)) ?? T0(15) + 1.8;
  const wConc = at(/^concrete/i, T0(16)) ?? T0(16) + 2.4;
  const w1904 = at(/^(nineteen|1904)/i, T0(17)) ?? T0(17) + 0.6;
  const wHigh = at(/^highest/i, T0(17)) ?? T0(17) + 2.6;

  // ---------------- tub timeline: structural water level (yA, yB) and extra water on top (oA, oB) ----------------
  const tRise0 = T0(3) + 0.3, tRise1 = wTubs + 1.2;
  const tGateA = wGate - 0.1, tValve = wValve + 0.3, tValve1 = T1(11) + 0.2;
  const tSwap0 = wSwap - 0.1, tSwap1 = T1(15);
  const tSlow0 = T0(16) + 0.5, tSlow1 = T0(19) - 0.3;
  const wig = t => t >= T0(8) + 0.4 && t < T1(8) ? 1.6 * Math.sin((t - T0(8) - 0.4) / (T1(8) - T0(8) - 0.4) * Math.PI * 2) * sm(0, 0.15, (t - T0(8) - 0.4) / 4) : 0;
  function tubs(t) {
    let yA, yB, oA = 0, oB = 0;
    if (t < tRise0) { yA = -9; yB = -9; }
    else if (t < tRise1) { const k = ease.inOut(prog(t, tRise0, tRise1 - tRise0, ease.linear)); yA = lerp(-9, TOP, k); yB = lerp(-9, LOW, Math.min(1, k * 1.6)); }
    else if (t < tValve) { yA = TOP; yB = LOW; oA = t < tGateA ? 0 : 0.3 * prog(t, tGateA + 0.3, 1.6, ease.out); const w = wig(t); yA -= w; yB += w; }
    else if (t < tSwap0) { const k = ease.inOut(prog(t, tValve, tValve1 - tValve, ease.linear)); yA = lerp(TOP, LOW - 0.3, k); yB = lerp(LOW, TOP, k); oA = 0.3;
      if (t > T0(12)) { const d = prog(t, T0(12), 1.2); yA = lerp(LOW - 0.3, LOW, d); oA = lerp(0.3, 0, d); }
      oB = t >= T0(14) + 0.2 ? 0.3 * prog(t, T0(14) + 0.4, 1.2, ease.out) : 0; }
    else if (t < tSlow0) { const k = ease.inOut(prog(t, tSwap0, tSwap1 - tSwap0, ease.linear)); yA = lerp(LOW, TOP, k); yB = lerp(TOP, LOW - 0.3, k); oB = 0.3; oA = 0; }
    else { const k = ease.inOut(prog(t, tSlow0, tSlow1 - tSlow0, ease.linear)); yA = lerp(TOP, LOW, k); yB = lerp(LOW - 0.3, TOP, k); oB = 0.3 * (1 - k); }
    return { yA, yB, oA, oB };
  }
  const tubsOn = t => t >= tRise0;

  // ---------------- materials ----------------
  const concM = kit.mat(0xd8d0c2, { roughness: 0.92 });
  const concD = kit.mat(0xbdb4a5, { roughness: 0.95 });
  const steelM = kit.mat(0x4d6f86, { roughness: 0.6, metalness: 0.25 });
  const steelD = kit.mat(0x34495a, { roughness: 0.6, metalness: 0.3 });
  const grassM = kit.mat(0x8cc06a, { roughness: 0.95 });
  const rockM = kit.mat(0x9c8f80, { roughness: 0.95 });
  const pathM = kit.mat(0xd9c9a6, { roughness: 0.95 });
  // cutaway materials (fade to see-through)
  const cutTop = kit.mat(0x8cc06a, { unique: true, transparent: true, opacity: 1 });
  const cutPit = kit.mat(0xc9c0b0, { unique: true, transparent: true, opacity: 1 });
  const soilTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(19); g.fillStyle = '#8a6a4c'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) { g.fillStyle = ['#7d5f43', '#94745a', '#86684b', '#9a7a5c'][(y / 16) % 4]; g.fillRect(0, y, 256, 8 + r() * 6); }
    for (let n = 0; n < 260; n++) { g.fillStyle = r() > 0.5 ? '#a8987f' : '#5f4a36'; const s = 2 + r() * 6; g.fillRect(r() * 256, r() * 256, s, s * 0.7); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 4); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const soilIn = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1, side: THREE.BackSide });

  // ---------------- terrain ----------------
  const mkBox = (x0, x1, y0, y1, z0, z1, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = false; b.receiveShadow = true; scene.add(b); return b; };
  const plateauMats = [rockM, rockM, grassM, rockM, rockM, rockM];
  const lowMats = [grassM, grassM, grassM, grassM, concD, concD];
  // low ground (outside the cutaway block)
  for (const sd of [1, -1]) {
    mkBox(-1400, -BX, -40, LG, sd > 0 ? CH : -1400, sd > 0 ? 1400 : -CH, lowMats);
    mkBox(-BX, CLX, -40, LG, sd > 0 ? BZ : -1400, sd > 0 ? 1400 : -BZ, grassM);
    // plateau (cliff face at x = CLX)
    mkBox(CLX, 1400, -40, HG, sd > 0 ? CH : -1400, sd > 0 ? 1400 : -CH, plateauMats);
  }
  // upper canal floor/headwall and lower canal floor
  mkBox(CLX, 1400, -40, UP - 2.8, -CH, CH, [concD, concD, concD, concD, concD, concD]);
  mkBox(-1400, -BX, -40, -3, -CH, CH, concD);
  // cutaway block: top strips, pit floor and walls fade; interior soil walls seen from inside
  const cutStrips = []; for (const sd of [1, -1]) cutStrips.push(mkBox(-BX, CLX, LG - 0.6, LG, sd > 0 ? CH + 0.6 : -BZ, sd > 0 ? BZ : -CH - 0.6, cutTop));
  const pitParts = [];
  pitParts.push(mkBox(-BX, CLX, PITF - 0.6, PITF, -CH, CH, cutPit));
  for (const sd of [1, -1]) pitParts.push(mkBox(-BX, CLX, PITF, LG, sd > 0 ? CH : -CH - 0.6, sd > 0 ? CH + 0.6 : -CH, cutPit));
  const soil = new THREE.Mesh(new THREE.BoxGeometry(2 * BX - 0.2, LG - BBOT, 2 * BZ - 0.2), soilIn); soil.position.set(0, (LG + BBOT) / 2, 0); scene.add(soil);
  // concrete copings along the channels
  for (const sd of [1, -1]) { kit.box(scene, [1400 - BX, 0.5, 1.4], 0, [-(1400 + BX) / 2, LG - 0.1, sd * (CH + 0.7)], { material: concM }); kit.box(scene, [600, 0.5, 1.4], 0, [CLX + 300, HG - 0.1, sd * (CH + 0.7)], { material: concM }); }
  kit.box(scene, [26, 1.0, 2.0], 0, [-BX - 13, -3, 0], { material: concM }).scale.y = 4.4; // lower dividing pier
  // upper headwall cap and cliff railings
  kit.box(scene, [1.4, 1.2, 2 * CH], 0, [CLX + 0.7, UP - 2.8, 0], { material: concM });
  kit.box(scene, [1.4, 3.8, 2.4], 0, [CLX + 0.7, UP - 2.8, 0], { material: concM });

  // rocky ledges on the cliff face
  { const rl = [], rr = rng(77); for (let z = -400; z < 400; z += 2.2) { if (Math.abs(z) < CH + 1) continue; for (let k = 0; k < 3; k++) { const h = 1.5 + rr() * 4, y = LG + rr() * (HG - LG - h); rl.push([CLX - 0.2 - rr() * 0.8, y + h / 2, z + rr(), 0.8 + rr() * 1.4, h, 1.6 + rr() * 2]); } }
    boxes(scene, rl, kit.mat(0x8c8072, { roughness: 1 })); const ss = []; for (let z = -400; z < 400; z += 3) { if (Math.abs(z) < CH + 1) continue; ss.push([CLX - 0.3, LG + 3 + (Math.abs(z * 7.3) % 12), z, 0.5, 0.35, 3]); } boxes(scene, ss, kit.mat(0x6f9a4a), false); }
  // ---------------- water ----------------
  const wtex = waterTex(rng, 41, '#4f8fae', [240, 240]);
  const lowW = new THREE.Mesh(new THREE.PlaneGeometry(3000 - BX, 3000), new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.35, metalness: 0.1 }));
  lowW.rotation.x = -Math.PI / 2; lowW.position.set(-(3000 + BX) / 2 + BX - BX, LOW, 0); lowW.position.x = -BX - (3000 - BX) / 2; lowW.receiveShadow = true; scene.add(lowW);
  const wtex2 = wtex.clone(); wtex2.needsUpdate = true; wtex2.repeat.set(200, 240);
  const upW = new THREE.Mesh(new THREE.PlaneGeometry(2500, 3000), new THREE.MeshStandardMaterial({ map: wtex2, roughness: 0.35, metalness: 0.1 }));
  upW.rotation.x = -Math.PI / 2; upW.position.set(CLX + 1250, UP, 0); upW.receiveShadow = true; scene.add(upW);
  // pit lid before the tubs exist (the canal runs right up to the cliff)
  const wtex3 = wtex.clone(); wtex3.needsUpdate = true; wtex3.repeat.set(4.6, 3.6);
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(2 * BX, 2 * CH), new THREE.MeshStandardMaterial({ map: wtex3, roughness: 0.35, metalness: 0.1 }));
  lid.rotation.x = -Math.PI / 2; lid.position.set(0, LOW, 0); scene.add(lid);
  on(t => { wtex.offset.set(0.03 * Math.sin(t * 0.9), 0.05 * t); wtex2.offset.set(0.03 * Math.sin(t * 0.8), 0.05 * t); wtex3.offset.set(0.05 * Math.sin(t * 0.7), 0.1 * t); });

  // ---------------- canal gates (lower at x = -BX, upper at x = CLX) ----------------
  const gateM = kit.mat(0x2f4656, { roughness: 0.6, metalness: 0.3 });
  const canalGates = {};
  for (const [nm, z] of [['A', -TZ], ['B', TZ]]) {
    const lo = new THREE.Group(); scene.add(lo); kit.box(lo, [0.5, 4.2, TW + 0.4], 0, [0, 0, 0], { material: gateM }); for (let k = 0; k < 4; k++) kit.box(lo, [0.6, 0.2, TW + 0.4], 0x1f2f3a, [0, 0.5 + k, 0]); lo.position.set(-BX - 0.3, -3, z);
    const up = new THREE.Group(); scene.add(up); kit.box(up, [0.5, 3.6, TW + 0.4], 0, [0, 0, 0], { material: gateM }); for (let k = 0; k < 3; k++) kit.box(up, [0.6, 0.2, TW + 0.4], 0x1f2f3a, [0, 0.6 + k, 0]); up.position.set(CLX + 0.3, UP - 2.8, z);
    canalGates[nm] = { lo, up };
  }
  // gate hoist frames over the canal ends
  for (const x of [-BX - 0.3, CLX + 0.3]) for (const z of [-TZ, TZ]) { const y0 = x > 0 ? UP - 2.8 : -3, y1 = x > 0 ? HG + 5 : LG + 6;
    for (const sd of [1, -1]) kit.box(scene, [0.7, y1 - y0, 0.7], 0, [x, y0, z + sd * (TW / 2 + 0.6)], { material: steelD });
    kit.box(scene, [0.8, 0.8, TW + 2.4], 0, [x, y1 - 0.8, z], { material: steelD }); }

  // ---------------- the two tubs, rams, cylinders and pipe ----------------
  const tubMk = (z, nm) => {
    const g = new THREE.Group(); scene.add(g); g.position.set(0, -9, z);
    kit.box(g, [TL + 0.4, 0.45, TW + 0.6], 0, [0, -2.55, 0], { material: steelM });
    for (const sd of [1, -1]) kit.box(g, [TL + 0.4, 3.3, 0.35], 0, [0, -2.55, sd * (TW / 2 + 0.12)], { material: steelM });
    // outside stiffeners and top rails (detail)
    const st = []; for (let x = -HL + 1; x <= HL - 1; x += 2.4) for (const sd of [1, -1]) st.push([x, -0.9, sd * (TW / 2 + 0.38), 0.28, 3.3, 0.25]);
    boxes(g, st, steelD);
    for (const sd of [1, -1]) { kit.box(g, [TL + 0.4, 0.22, 0.5], 0, [0, 0.75, sd * (TW / 2 + 0.12)], { material: kit.mat(0xe7c24a) }); }
    // under-girders (deep trusses)
    kit.box(g, [TL - 2, 2.2, TW - 1.5], 0, [0, -4.9, 0], { material: steelD });
    const rib = []; for (let x = -HL + 1.5; x <= HL - 1.5; x += 3) rib.push([x, -3.8, 0, 0.35, 2.3, TW + 0.2]); boxes(g, rib, steelM);
    const diag = []; for (let x = -HL + 1.5; x < HL - 3; x += 3) for (const sd of [1, -1]) diag.push([[x, -4.95, sd * (TW / 2 - 0.2)], [x + 3, -2.7, sd * (TW / 2 - 0.2)], 0.22, 0.22]); beams(g, diag, steelM);
    // ram head saddle
    kit.box(g, [4, 1.2, 4], 0, [0, -6.2, 0], { material: steelD });
    // end gates
    const gates = {};
    for (const sd of [1, -1]) { const gp = new THREE.Group(); g.add(gp); gp.position.set(sd * (HL + 0.05), -2.55, 0); kit.box(gp, [0.4, 3.3, TW + 0.6], 0, [0, 0, 0], { material: gateM }); kit.box(gp, [0.5, 0.18, TW + 0.6], 0x1f2f3a, [0, 1.6, 0]); gates[sd > 0 ? 'up' : 'lo'] = gp; }
    // water inside
    const wt = wtex.clone(); wt.needsUpdate = true; wt.repeat.set(4.3, 1.0);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(TL - 0.2, TW - 0.2), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.3, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2; water.receiveShadow = true; g.add(water);
    on(t => wt.offset.set(0.08 * Math.sin(t * 1.1 + z), 0.12 * t));
    return { g, gates, water, z, nm };
  };
  const tubA = tubMk(-TZ, 'A'), tubB = tubMk(TZ, 'B');
  const ramM = kit.mat(0xb9c3cb, { unique: true, roughness: 0.25, metalness: 0.7, emissive: 0xffd84a, emissiveIntensity: 0 });
  const cylM = kit.mat(0x5b6670, { unique: true, roughness: 0.5, metalness: 0.4, transparent: true, opacity: 1 });
  const pipeM = kit.mat(0x5b6670, { unique: true, roughness: 0.5, metalness: 0.4, emissive: 0x3ab0ff, emissiveIntensity: 0 });
  const rams = {}, cyls = [];
  for (const tb of [tubA, tubB]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(RAMR, RAMR, RL, 20).translate(0, -RL / 2, 0), ramM); r.castShadow = true; scene.add(r); rams[tb.nm] = r;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(CYLR, CYLR, PITF - CYLB, 20, 1, true).translate(0, (PITF + CYLB) / 2, 0), cylM); c.position.set(0, 0, tb.z); scene.add(c); cyls.push(c);
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(CYLR + 0.3, CYLR + 0.3, 1.2, 20), cylM); cb.position.set(0, CYLB, tb.z); scene.add(cb); cyls.push(cb);
    for (let y = PITF - 2; y > CYLB + 1; y -= 3) { const ring = new THREE.Mesh(new THREE.TorusGeometry(CYLR + 0.05, 0.16, 6, 20), cylM); ring.rotation.x = Math.PI / 2; ring.position.set(0, y, tb.z); scene.add(ring); cyls.push(ring); }
  }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2 * TZ, 14), pipeM); pipe.rotation.x = Math.PI / 2; pipe.position.set(0, PIPEY, 0); scene.add(pipe);
  for (const sd of [1, -1]) { const el = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.0, 14), pipeM); el.position.set(0, PIPEY - 0.4, sd * TZ); scene.add(el); }
  const valveBody = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), kit.mat(0x8a3b2e)); valveBody.position.set(0, PIPEY, 0); scene.add(valveBody);
  const valveWheel = new THREE.Group(); valveWheel.position.set(0, PIPEY + 2.3, 0); scene.add(valveWheel);
  { const wm = kit.mat(0xe04a3a, { emissive: 0xe04a3a, emissiveIntensity: 0.25 }); const tor = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 8, 22), wm); tor.rotation.x = Math.PI / 2; valveWheel.add(tor);
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.12), wm); sp.rotation.y = k * Math.PI / 3; valveWheel.add(sp); }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.3, 8), wm); stem.position.y = -1.15; valveWheel.add(stem); }
  // flow arrows (water moving between cylinders)
  const flowM = kit.mat(0x4fc3ff, { emissive: 0x4fc3ff, emissiveIntensity: 0.9 });
  const flows = []; for (let n = 0; n < 14; n++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 8), flowM); c.visible = false; scene.add(c); flows.push(c); }

  // ---------------- towers (concrete) ----------------
  const towerList = [{ z: 0, hw: 2.4, hx: 6, top: 34 }, { z: -16.4, hw: 1.6, hx: 4.2, top: 30 }, { z: 16.4, hw: 1.6, hx: 4.2, top: 30 }];
  const towerParts = [];
  const tConc = kit.mat(0xd8d0c2, { unique: true, roughness: 0.92, transparent: true }), tConcD = kit.mat(0xbdb4a5, { unique: true, roughness: 0.95, transparent: true });
  const tSteel = kit.mat(0x34495a, { unique: true, roughness: 0.6, metalness: 0.3, transparent: true }), tWin = kit.mat(0x5d5a55, { unique: true, transparent: true });
  const towerMats = [tConc, tConcD, tSteel, tWin];
  const towerG = new THREE.Group(); scene.add(towerG);
  for (const tw of towerList) {
    const g = new THREE.Group(); g.position.set(0, PITF, tw.z); towerG.add(g);
    const h = tw.top - PITF;
    kit.box(g, [2 * tw.hx, h, 2 * tw.hw], 0, [0, 0, 0], { material: tConc });
    // stepped buttresses and formwork joints (detail)
    for (const sx of [1, -1]) kit.box(g, [1.4, h * 0.82, 2 * tw.hw + 0.6], 0, [sx * (tw.hx + 0.6), 0, 0], { material: tConcD });
    const j = []; for (let y = 1.5; y < h; y += 1.6) j.push([0, y, 0, 2 * tw.hx + 0.12, 0.14, 2 * tw.hw + 0.12]); boxes(g, j, tConcD, false);
    // guide rails facing the tubs
    for (const sz of [1, -1]) { if (Math.abs(tw.z + sz * tw.hw) > 17.5) continue; kit.box(g, [0.6, h - 1, 0.4], 0, [-1.2, 0, sz * (tw.hw + 0.2)], { material: tSteel }); kit.box(g, [0.6, h - 1, 0.4], 0, [1.2, 0, sz * (tw.hw + 0.2)], { material: tSteel }); }
    // cornice and arched window slots
    kit.box(g, [2 * tw.hx + 1.2, 1.0, 2 * tw.hw + 1.2], 0, [0, h, 0], { material: tConcD });
    for (let y = 8; y < h - 2; y += 6) for (const sx of [-1, 1]) kit.box(g, [0.9, 2.2, 2 * tw.hw + 0.1], 0,  [sx * tw.hx * 0.45, y, 0], { material: tWin });
    towerParts.push({ g, tw, h });
  }
  // bridge across the tower tops + control cabin
  const bridgeY = 30;
  kit.box(towerG, [4, 0.7, 2 * 16.4 + 3.2], 0, [0, bridgeY, 0], { material: concD });
  for (const sx of [1, -1]) { const rl = []; for (let z = -17.6; z <= 17.6; z += 1.6) rl.push([sx * 1.9, bridgeY + 1.25, z, 0.1, 1.1, 0.1]); boxes(towerG, rl, steelD); kit.box(towerG, [0.12, 0.12, 35.2], 0, [sx * 1.9, bridgeY + 1.7, 0], { material: steelD }); }
  kit.box(towerG, [6, 3.4, 4.2], 0xe9e2d0, [0, 34.6, 0]);
  { const rg = new THREE.CylinderGeometry(4.6, 4.6, 6.6, 4); rg.rotateY(Math.PI / 4); const roof = new THREE.Mesh(rg, kit.mat(0x7a3a30)); roof.scale.set(1, 0.28, 0.66); roof.position.set(0, 39.0, 0); roof.castShadow = true; towerG.add(roof); }
  for (const sx of [-1.6, 0, 1.6]) kit.box(towerG, [0.9, 1.1, 4.3], 0x3b5266, [sx, 35.9, 0]);
  const towerTop = 40;

  // ---------------- town, trees, people, cars ----------------
  const houses = [];
  { const hr = rng(3);
    for (let n = 0; n < 70; n++) {
      const up = n % 3 === 0; const x = up ? 70 + hr() * 300 : -110 - hr() * 380, z = (hr() > 0.5 ? 1 : -1) * (60 + hr() * 320), y = up ? HG : LG;
      const gg = new THREE.Group(); gg.position.set(x, y, z); gg.rotation.y = Math.round(hr() * 4) * Math.PI / 2 + (hr() - 0.5) * 0.2; scene.add(gg);
      const w = 8 + hr() * 5, d = 7 + hr() * 3, h = 4 + hr() * 3;
      kit.box(gg, [w, h, d], [0xb5523b, 0xe9e2d0, 0x9fb4c8, 0xd7b98a, 0xc9c3b6][n % 5]);
      const rg = new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 0.6, 3); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2);
      const roof = new THREE.Mesh(rg, kit.mat([0x3d4148, 0x7a3a30, 0x4f5a66][n % 3])); roof.position.y = h + d * 0.3 - 0.2; roof.castShadow = true; gg.add(roof);
      houses.push({ x, z, r: Math.max(w, d) / 2 + 2, top: y + h + 4 });
    }
    // a church-free town skyline far down the lower canal
    kit.city(scene, [-700, -320, -420, 320], { seed: 5, minH: 8, maxH: 26, cell: 22, fill: 0.55 }).position.y = LG;
  }
  const treeList = [], tr = rng(11);
  for (let x = -600; x < 500; x += 6) for (let z = -400; z < 400; z += 6) {
    const jx = x + tr() * 5, jz = z + tr() * 5; if (tr() > 0.42) continue;
    const ax = Math.abs(jz);
    if (ax < CH + 3.5) continue;                                  // canals
    if (jx > -BX - 8 && jx < CLX + 4 && ax < BZ + 4) continue;    // lift + cutaway block
    if (jx > CLX - 2 && jx < CLX + 8) continue;                  // cliff edge
    if (jx > 26 && jx < 46 && ax < 45) continue;                  // viewing terrace on the plateau
    if (Math.abs(jx - 85) < 8) continue;                         // plateau road
    if (jx < -BX && ax < 26 && jx > -140) continue;              // tow-path promenade
    if (houses.some(h => Math.hypot(h.x - jx, h.z - jz) < h.r + 2)) continue;
    const y = jx > CLX ? HG : LG; treeList.push([jx, y, jz, 0.85 + tr() * 0.6]);
  }
  // promenade people along the lower banks and the terrace
  const people = [];
  for (let n = 0; n < 40; n++) { const sd = n % 2 ? 1 : -1, x = -BX - 6 - (n * 7.7) % 110, z = sd * (CH + 2.5 + (n % 3) * 1.4); const p = kit.person(scene, [x, LG, z]); people.push({ p, x0: x, z, v: (n % 4 - 1.5) * 0.7, ph: n }); }
  const terrace = []; for (let n = 0; n < 16; n++) { const z = -44 + n * 5.6 + (n % 2) * 1.3; if (Math.abs(z) < CH + 1.5) continue; const p = kit.person(scene, [CLX + 2.4 + (n % 3) * 0.6, HG, z]); p.rotation.y = Math.PI / 2; terrace.push(p); }
  // railing along the cliff edge
  { const rl = []; for (let z = -120; z <= 120; z += 2) { if (Math.abs(z) < CH + 1) continue; rl.push([CLX + 1.2, HG + 0.55, z, 0.12, 1.1, 0.12]); } boxes(scene, rl, steelD); for (const sd of [1, -1]) kit.box(scene, [0.14, 0.14, 102], 0, [CLX + 1.2, HG + 1.05, sd * (CH + 52)], { material: steelD }); }
  // bridge walk railing on bank tops near the lower gates
  // plateau road + cars
  { const rd = new THREE.Mesh(new THREE.PlaneGeometry(9, 900), kit.mat(0x4a4d52)); rd.rotation.x = -Math.PI / 2; rd.position.set(85, HG + 0.04, 0); rd.receiveShadow = true; scene.add(rd);
    for (let z = -440; z < 440; z += 6) kit.box(scene, [0.18, 0.02, 2.6], 0xf2d04a, [85, HG + 0.06, z]);
    kit.box(scene, [10, 1.2, 2 * CH + 4], 0, [85, HG - 0.9, 0], { material: concM }); }
  const cars = []; for (let n = 0; n < 12; n++) { const dirn = n % 2 ? 1 : -1; const c = kit.car(scene, [85 + (dirn > 0 ? -2 : 2), HG + 0.05, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][n % 6], dirn > 0 ? -Math.PI / 2 : Math.PI / 2); cars.push({ c, dirn, z0: n * 73 }); }
  // terrace paving
  { const pv = new THREE.Mesh(new THREE.PlaneGeometry(20, 92), pathM); pv.rotation.x = -Math.PI / 2; pv.position.set(CLX + 10, HG + 0.03, 0); pv.receiveShadow = true; scene.add(pv);
    for (const sd of [1, -1]) { const pv2 = new THREE.Mesh(new THREE.PlaneGeometry(116, 7), pathM); pv2.rotation.x = -Math.PI / 2; pv2.position.set(-BX - 58, LG + 0.03, sd * (CH + 3.6)); pv2.receiveShadow = true; scene.add(pv2); } }
  // clouds
  { const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 36; n++) { const a = cr() * 6.28, d = 700 + cr() * 700, gg = new THREE.Group(); gg.position.set(Math.cos(a) * d, 140 + cr() * 200, Math.sin(a) * d); scene.add(gg);
      for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(24 + cr() * 26, 0), cm); m.position.set((k - 2) * 30 + cr() * 10, cr() * 12, cr() * 24); m.scale.y = 0.55; gg.add(m); } gg.lookAt(0, gg.position.y, 0); } }

  // ---------------- boats ----------------
  const canalBoats = [];
  [[0xffffff, 2, 1.15], [0xd9534a, 1, 0.95], [0x2f6fae, 0, 1.05], [0xf2c14e, 1, 0.9], [0xffffff, 0, 1.0], [0x6cc3a0, 1, 0.9]].forEach(([c, k, s], n) => {
    const b = boat(kit, scene, c, k, s); canalBoats.push({ b, x0: -60 - n * 26, z: (n % 2 ? 1 : -1) * (6 + (n % 3) * 3.2), v: 2.2 + (n % 3) * 0.7, n, s }); });
  const upBoats = []; [[0xffffff, 0, 1.0], [0xd9534a, 2, 1.0], [0x2f6fae, 1, 0.9]].forEach(([c, k, s], n) => { const b = boat(kit, scene, c, k, s); upBoats.push({ b, x0: 60 + n * 40, z: (n % 2 ? 1 : -1) * 7.5, v: 1.6 + n * 0.5, n }); });
  // the big cruiser that enters tub A (S12-S13), a small boat riding tub B
  const cruiser = boat(kit, scene, 0xffffff, 2, 1.6);
  const smallB = boat(kit, scene, 0xf2c14e, 1, 0.9);
  const cruX = t => { if (t < T0(12)) return -95; const k = prog(t, T0(12) - 0.2, T1(13) - T0(12) + 0.4, ease.inOut); return lerp(-95, -6, k); };

  // ---------------- ghost lock staircase (S1-S2) ----------------
  const lockM = kit.mat(0xeaf2ff, { unique: true, transparent: true, opacity: 0.6, emissive: 0x9fc4ff, emissiveIntensity: 0.3 }); lockM.depthWrite = false;
  const lockWM = kit.mat(0x4fb0e0, { unique: true, transparent: true, opacity: 0.85, emissive: 0x3aa0e0, emissiveIntensity: 0.35 }); lockWM.depthWrite = false;
  const NCH = 5, CHL = 24, CHW = 12, LZ = 0;
  const chambers = [];
  for (let k = 0; k < NCH; k++) {
    const lvl = (k + 1) * UP / NCH, x0 = CLX - (NCH - k) * (CHL + 2), gg = new THREE.Group(); gg.position.set(x0 + CHL / 2, lvl, LZ); scene.add(gg);
    for (const sd of [1, -1]) kit.box(gg, [CHL, lvl + 2, 1.0], 0, [0, -lvl - 0.5, sd * CHW / 2], { material: lockM });
    for (const sd of [1, -1]) kit.box(gg, [1.2, lvl + 2.4, CHW], 0, [sd * CHL / 2, -lvl - 0.8, 0], { material: lockM });
    const wt = kit.box(gg, [CHL - 1, 0.3, CHW - 1], 0, [0, -0.4, 0], { material: lockWM });
    gg.children.forEach(c => { c.renderOrder = 5; c.castShadow = false; });
    gg.visible = false; chambers.push({ g: gg, x0, lvl, k, wt });
  }
  const qBoats = []; for (let k = 0; k < NCH; k++) { const b = boat(kit, scene, [0xffffff, 0xd9534a, 0x2f6fae, 0xf2c14e, 0x6cc3a0][k], k % 3, 0.75); b.visible = false; qBoats.push(b); }
  // clock for "waiting"
  const clock = new THREE.Group(); scene.add(clock); clock.visible = false;
  { const face = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.5, 28), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 })); face.rotation.z = Math.PI / 2; clock.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(4, 0.4, 8, 28), kit.mat(0x222222)); rim.rotation.y = Math.PI / 2; clock.add(rim);
    for (let k = 0; k < 12; k++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.25), kit.mat(0x222222)); const a = k * Math.PI / 6; tk.position.set(-0.3, Math.cos(a) * 3.3, Math.sin(a) * 3.3); tk.rotation.x = -a; clock.add(tk); } }
  const hands = [0, 1].map(k => { const h = new THREE.Group(); clock.add(h); const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, k ? 3.2 : 2.2, 0.3), kit.mat(0xd8442f)); m.position.set(-0.4, (k ? 3.2 : 2.2) / 2, 0); h.add(m); return h; });

  // ---------------- engine ghost (S5) ----------------
  const engM = kit.mat(0xff7a5c, { unique: true, transparent: true, opacity: 0.6, emissive: 0xff5a3c, emissiveIntensity: 0.3 }); engM.depthWrite = false;
  const engine = new THREE.Group(); scene.add(engine); engine.visible = false; engine.position.set(-4, LG, -32);
  kit.box(engine, [16, 9, 9], 0, [0, 0, 0], { material: engM }); kit.box(engine, [2.4, 12, 2.4], 0, [-5, 9, 0], { material: engM });
  const gears = []; for (const [x, y, r] of [[2, 5, 3.4], [6.2, 2.6, 2.0], [-1.6, 2.4, 1.6]]) { const gm = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.0, 10), engM); gm.rotation.x = Math.PI / 2; gm.position.set(x, y, 4.9); engine.add(gm); gears.push({ gm, r }); }
  const puffs = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), kit.mat(0x6d6d6d, { unique: true, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); puffs.push(m); }

  // ---------------- balance beam (S6) ----------------
  const balM = kit.mat(0xffd84a, { emissive: 0xffd84a, emissiveIntensity: 0.9 });
  const balBeam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1), balM); scene.add(balBeam); balBeam.visible = false;
  const pivot = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 3), balM); scene.add(pivot); pivot.visible = false;
  const balEnds = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), balM); m.visible = false; scene.add(m); return m; });

  // ---------------- waterfall into tub A (S10) and Gus's duck ----------------
  const fallM = kit.mat(0xbfe8f7, { emissive: 0x8fd0ee, emissiveIntensity: 0.4 });
  const fall = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.5), fallM); m.visible = false; scene.add(m); fall.push({ m, z: -TZ + ((n * 3.7) % 9) - 4.5, ph: (n * 0.137) % 1 }); }
  const splash = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), fallM); m.visible = false; scene.add(m); splash.push(m); }

  // ---------------- Gus (S14) ----------------
  const GX = 13.5, GZ = TZ - TW / 2 - 0.12;            // on tub B's inner wall top, near the upper gate
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup);
  const rduck = duck(kit, scene, 0xffd23a, 0xffd23a, 0.55); rduck.visible = false;
  const ducklings = [0, 1, 2].map(n => { const d = duck(kit, scene, 0xb08a4a, 0x8a6a3a, 0.5); d.visible = false; return d; });
  const bubMine = kit.bubble(scene, 'Hey, mine!', [0, 0, 0], 1.1); bubMine.visible = false;
  // ending Gus on a stone block at the terrace edge
  const EX = CLX + 5.5, EZ = -27;
  const pedestal = kit.box(scene, [1.8, 0.9, 1.8], 0, [EX, HG, EZ], { material: concM });
  const EY = HG + 0.9;
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup);
  const headParts = gusF.children.filter(c => c.isMesh && c.position.x > 0.45 && c.position.y > 0.9).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.85); bubNext.visible = false;
  const birds = []; for (let n = 0; n < 4; n++) { const bg = new THREE.Group(); scene.add(bg); const m = kit.mat(0x3a3f47); const bd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), m); bd.scale.set(1.6, 0.8, 0.8); bg.add(bd); for (const sd of [-1, 1]) { const w = kit.box(bg, [0.45, 0.05, 0.9], 0, [0, 0, sd * 0.5], { material: m, center: true }); w.userData.sd = sd; } bg.visible = false; birds.push({ g: bg, n }); }

  // ---------------- HUD labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  hud('20 m UP', w20 - 0.1, T0(1), 1.05, 0.13);
  hud('LOCKS?', wLocks - 0.1, T0(2), 1.05, 0.13);
  hud('WAIT...', wWait - 0.15, T0(3), 1.05, 0.13, { color: '#ffd84a' });
  hud('2 TUBS', wTubs - 0.1, T0(4), 1.05, 0.13);
  hud('43 m', w43 - 0.1, T0(5), 1.15, 0.12);
  hud('1,500 t', w1500 - 0.1, T0(5), 0.82, 0.12, { color: '#ffd84a' });
  hud('ENGINE?', wEngine - 0.15, T0(6), 1.05, 0.13, { color: '#ff7a5c' });
  hud('BALANCE', wBal - 0.15, T0(7), 1.05, 0.13, { color: '#ffd84a' });
  hud('RAM 2.3 m', w23 - 0.1, T0(8), 1.05, 0.12);
  hud('ONE PIPE', wPipe - 0.15, T0(9), 1.05, 0.13, { color: '#4fc3ff' });
  hud('30 cm', w30 - 0.1, T0(10), 1.05, 0.14, { color: '#ffd84a' });
  hud('+130 t', w130 - 0.1, T0(11), 1.05, 0.14, { color: '#ffd84a' });
  hud('VALVE', wValve - 0.15, T0(12), 1.05, 0.13, { color: '#ff7a5c' });
  hud('?', wBoat - 0.1, T0(13), 1.05, 0.16, { color: '#ffd84a' });
  hud('SAME WEIGHT', wWeight - 0.2, T0(14), 1.05, 0.105, { color: '#ffd84a' });
  hud('~2 MIN', wMin - 0.2, T0(16), 1.05, 0.13);
  hud('CONCRETE', wConc - 0.15, T0(17), 1.05, 0.12);
  hud('1904', w1904 - 0.1, T0(18), 1.15, 0.13);
  hud('HIGHEST', wHigh - 0.1, T0(18), 0.82, 0.12, { color: '#ffd84a' });
  hud('PETERBOROUGH', T0(18) + 0.4, T0(19), 1.2, 0.1);
  hud('Lift Lock, Ontario', T0(18) + 0.9, T0(19), 0.92, 0.07);
  const redX = kit.label(scene, 'X', [0, 0, 0], 4, { color: '#ff3b30' }); redX.visible = false;
  // dimension line on the cliff (S0)
  const dimM = kit.mat(0xffd84a, { emissive: 0xffd84a, emissiveIntensity: 0.8 });
  const dimLine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5).translate(0, 0.5, 0), dimM); dimLine.position.set(CLX - 1.0, LOW, -CH - 4); scene.add(dimLine); dimLine.visible = false;
  const dimCaps = [0, 1].map(k => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 3.2), dimM); m.position.set(CLX - 1.0, k ? UP : LOW + 0.25, -CH - 4); m.visible = false; scene.add(m); return m; });

  const stepM = kit.mat(0xffd84a, { unique: true, transparent: true, opacity: 0.85, emissive: 0xffd84a, emissiveIntensity: 0.8 }); stepM.depthWrite = false;
  const stepBar = new THREE.Group(); scene.add(stepBar); stepBar.visible = false; stepBar.position.set(HL - 4, UP, -TZ);
  for (const sd of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 0.12), stepM); b.position.z = sd * (TW / 2 - 0.15); stepBar.add(b); }
  { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, TW - 0.3), stepM); b.position.x = 4; stepBar.add(b); }
  // ---------------- per-frame ----------------
  let dir = null;
  const flowDir = t => { // +1: water flows from A's cylinder to B's (A going down)
    if (t >= T0(8) + 0.4 && t < T1(8)) return Math.cos((t - T0(8) - 0.4) / (T1(8) - T0(8) - 0.4) * Math.PI * 2) > 0 ? 1 : -1;
    if (t >= tValve && t < tValve1) return 1; if (t >= tSwap0 && t < tSwap1) return -1; return 0; };
  on(t => {
    const gold = prog(t, T0(16) + 0.3, 2.5);
    setGolden(gold);
    const st = sun.target.position; st.set(0, 5, 0);
    sun.position.set(st.x + 110 - 60 * gold, 200 - 100 * gold, st.z + 150 + 40 * gold);

    // tubs
    const { yA, yB, oA, oB } = tubs(t), on_ = tubsOn(t);
    for (const [tb, y, o] of [[tubA, yA, oA], [tubB, yB, oB]]) {
      tb.g.visible = on_; tb.g.position.y = y; tb.water.position.y = o;
      rams[tb.nm].visible = on_; rams[tb.nm].position.set(0, y - 6.8, tb.z);
      const atTop = y > UP - 1, atBot = y < LOW + 0.5;
      // tub gates: upper end opens with the canal gate when parked at the top; lower end when at the bottom
      const upOpen = atTop && ((tb.nm === 'A' && t >= tGateA && t < tValve - 0.2) || (tb.nm === 'B' && t >= T0(14) + 0.2 && t < tSwap0 - 0.2)) ? 1 : 0;
      const loOpen = atBot && ((tb.nm === 'A' && t >= T0(12) + 0.6 && t < tSwap0 - 0.25) || (tb.nm === 'B' && t >= T0(4) && t < tValve - 0.3)) ? 1 : 0;
      tb.gates.up.position.y = -2.55 - 2.9 * upOpen; tb.gates.lo.position.y = -2.55 - 2.9 * loOpen;
      canalGates[tb.nm].up.position.y = UP - 2.8 - 3.0 * upOpen; canalGates[tb.nm].lo.position.y = -3 - 3.6 * loOpen;
    }
    lid.visible = !on_ || yB < -1;
    // tower pour: grow in layers when they first appear and again in S16
    const tp1 = prog(t, T0(3) + 0.2, 2.2), tp2 = t >= wConc - 0.6 && t < wConc + 2.4 ? prog(t, wConc - 0.6, 2.6) : 1;
    const grow = Math.min(tp1, tp2), steps = Math.max(0.02, Math.ceil(grow * 14) / 14);
    towerG.visible = t >= T0(3) + 0.2; towerParts.forEach(p => { p.g.scale.y = steps; });
    towerG.children.forEach(c => { if (!c.isGroup) c.visible = grow >= 0.999; });
    // cutaway fade
    const cutK = Math.max(prog(t, T0(7), 0.2) * (t < T0(9) ? 1 : 0), t >= T0(11) && t < T0(12) ? prog(t, T0(11), 0.2) : 0);
    cutTop.opacity = 1 - 0.85 * cutK; cutPit.opacity = 1 - 0.8 * cutK; cutTop.depthWrite = cutPit.depthWrite = cutK < 0.05;
    cylM.opacity = 1;
    towerMats.forEach(m => { m.opacity = 1 - 0.75 * cutK; m.depthWrite = cutK < 0.05; });
    ramM.emissiveIntensity = t >= w23 - 0.2 && t < T0(8) ? 0.35 + 0.35 * Math.sin(t * 8) : 0;
    pipeM.emissiveIntensity = (t >= wPipe - 0.2 && t < T0(9)) || (t >= T0(11) && t < T0(12)) ? 0.5 + 0.4 * Math.sin(t * 7) : 0;
    valveWheel.rotation.y = t >= wValve - 0.1 && t < T0(12) ? (t - wValve) * 4 : 0;
    const fd = flowDir(t), showFlow = (t >= T0(8) && t < T0(9)) || (t >= T0(11) && t < T0(12));
    flows.forEach((c, n) => { c.visible = showFlow && fd !== 0; if (!c.visible) return; const u = ((t * 0.9 + n / flows.length) % 1);
      // path: down A's cylinder, along the pipe, up B's cylinder (reversed when fd < 0)
      const s = fd > 0 ? u : 1 - u; let p, d;
      if (s < 0.3) { const k = s / 0.3; p = [0, lerp(PITF - 3, PIPEY, k), -TZ]; d = [0, -1, 0]; }
      else if (s < 0.7) { const k = (s - 0.3) / 0.4; p = [0, PIPEY, lerp(-TZ, TZ, k)]; d = [0, 0, 1]; }
      else { const k = (s - 0.7) / 0.3; p = [0, lerp(PIPEY, PITF - 3, k), TZ]; d = [0, 1, 0]; }
      if (fd < 0) d = d.map(v => -v);
      c.position.set(p[0] + (s >= 0.3 && s < 0.7 ? 0 : 2.0), p[1], p[2]); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d)); });

    // canal boats
    canalBoats.forEach(cb => { let x = cb.x0 + ((t * cb.v) % 120); if (x > -BX - 12) x -= 120; cb.b.position.set(x, LOW + Math.sin(t * 2 + cb.n) * 0.08, cb.z); cb.b.rotation.set(Math.sin(t * 1.7 + cb.n) * 0.03, 0, Math.sin(t * 1.3 + cb.n) * 0.03); });
    upBoats.forEach(ub => { const x = ub.x0 + ((t * ub.v) % 160); ub.b.position.set(x, UP + Math.sin(t * 2 + ub.n) * 0.08, ub.z); ub.b.rotation.set(0, Math.PI, 0); });
    // cruiser: waits in the lower canal, enters tub A, rides it
    { const x = cruX(t); if (t < T0(12) + 2.4 || x < -HL - 3) cruiser.position.set(x, LOW + Math.sin(t * 1.8) * 0.06, -TZ); else cruiser.position.set(x, yA + oA, -TZ);
      if (t >= tSwap0) cruiser.position.set(-6, yA + oA, -TZ); cruiser.visible = t >= T0(12) - 0.3; cruiser.rotation.set(0, 0, Math.sin(t * 1.5) * 0.02); }
    smallB.visible = on_ && t >= T0(4); smallB.position.set(-11, yB + oB + Math.sin(t * 2) * 0.04, TZ - 1); smallB.rotation.y = 0;

    // ghost staircase S1-S2
    chambers.forEach(c => { const ta = T0(1) + 0.2 + c.k * 0.35; c.g.visible = t >= ta && t < T0(3) + 0.4;
      if (c.g.visible) { const k = prog(t, ta, 0.45, ease.back), sink = prog(t, T0(3), 0.4, ease.in); c.g.scale.set(1, Math.max(0.01, k * (1 - sink)), 1);
        c.wt.position.y = t >= T0(2) ? -0.4 - 1.6 * (0.5 + 0.5 * Math.sin(t * 3 + c.k * 1.3)) : -0.4; } });
    qBoats.forEach((b, k) => { const c = chambers[k]; b.visible = c.g.visible && t >= T0(1) + 0.8; if (!b.visible) return; b.position.set(c.x0 + CHL / 2 + Math.sin(t * 1.2 + k) * 1.5, c.lvl - 0.4 + c.wt.position.y + 0.4, LZ); b.scale.setScalar(0.75 * c.g.scale.y); });
    clock.visible = t >= wWait - 0.4 && t < T0(3); if (clock.visible) { clock.position.set(-40, 26, -6); kit.popScale(clock, prog(t, wWait - 0.4, 0.4, ease.back)); clock.scale.multiplyScalar(1); hands[0].rotation.x = -t * 2; hands[1].rotation.x = -t * 18; }

    // engine ghost S5
    engine.visible = t >= T0(5) + 0.2 && t < T0(6);
    if (engine.visible) { engine.scale.setScalar(Math.max(0.01, prog(t, T0(5) + 0.2, 0.5, ease.back))); engine.position.y = LG + Math.sin(t * 30) * 0.12; gears.forEach((g, i) => (g.gm.rotation.y = t * (i % 2 ? -4 : 3) / g.r)); }
    puffs.forEach((m, n) => { const dt = ((t - T0(5)) * 1.2 + n / puffs.length) % 1; m.visible = engine.visible; if (!m.visible) return; m.position.set(-9 + dt * 4, LG + 21 + dt * 10, -32 + Math.sin(n) * 1.5); m.scale.setScalar(0.6 + dt * 2.2); m.material.opacity = 0.8 * (1 - dt); });

    // balance beam S6
    { const vis = t >= T0(6) + 0.3 && t < T0(7); balBeam.visible = pivot.visible = vis; balEnds.forEach(m => (m.visible = vis));
      if (vis) { const k = prog(t, T0(6) + 0.3, 0.5, ease.back); const a = new THREE.Vector3(-HL - 3, yA + 3.6, -TZ), b = new THREE.Vector3(-HL - 3, yB + 3.6, TZ), mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a), L = d.length();
        balBeam.position.copy(mid); balBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()); balBeam.scale.set(1, 1, Math.max(0.01, L * k));
        pivot.position.set(-HL - 3, mid.y - 1.6, 0); pivot.scale.setScalar(k); balEnds[0].position.copy(a); balEnds[1].position.copy(b); balEnds.forEach(m => m.scale.setScalar(k)); } }

    // waterfall into tub A S10
    { const vis = t >= tGateA + 0.3 && t < tGateA + 2.6; fall.forEach(f => { f.m.visible = vis; if (!vis) return; const u = (t * 1.8 + f.ph) % 1; f.m.position.set(CLX - u * 2.4, UP - 0.1 - u * u * 0.9, f.z); });
      splash.forEach((m, n) => { m.visible = vis; if (!vis) return; const u = (t * 2.2 + n / 12) % 1, a = n * 2.1; m.position.set(HL - 1.5 + Math.cos(a) * u * 1.5, TOP + oA + 0.1 + u * 1.2 - u * u * 1.4, -TZ + Math.sin(a) * u * 3); }); }

    stepBar.visible = t >= w30 - 0.3 && t < T0(10) + 1.2; if (stepBar.visible) stepBar.scale.x = prog(t, w30 - 0.3, 0.4, ease.out);
    // promenade people and cars
    people.forEach(o => { o.p.position.x = o.x0 + Math.sin(t * 0.3 + o.ph) * 4 * o.v; o.p.position.y = LG + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05; o.p.rotation.y = Math.cos(t * 0.3 + o.ph) * o.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    cars.forEach(({ c, dirn, z0 }) => { let z = -440 + ((z0 + 12 * t) % 880); if (dirn < 0) z = -z; c.position.z = z; });

    if (dir) dir.apply(t);

    // ---------------- S14 Gus and the duck ----------------
    const gOn = t >= T0(14) - 0.05 && t < T0(15);
    gus.visible = gOn;
    const wallTop = yB + 0.86;
    const tDrop = wDuck - 0.35;
    if (gOn) {
      let face = -Math.PI / 2 + 0.3, hop = 0, peck = 0, gx = GX;
      if (t < tDrop - 0.6) { gx = lerp(GX - 3, GX, prog(t, T0(14), 0.8)); face = 0; hop = Math.abs(Math.sin(t * 13)) * 0.1; }
      else if (t < tDrop + 0.4) { face = -Math.PI / 2 + 0.25; peck = Math.sin(prog(t, tDrop - 0.4, 0.6) * Math.PI); }
      else if (t < wDuckl + 0.3) { face = -0.3 + 0.15 * Math.sin(t * 4); hop = 0; }
      else { face = -0.2; hop = Math.abs(Math.sin(t * 9)) * 0.22; }
      gus.position.set(gx, wallTop + hop, GZ); gus.rotation.set(0, face, -peck * 0.5);
      const flapNow = t > wDuckl + 0.3;
      if (flapNow) { gus.userData.flap(t, true); gusWings.forEach(wg => wg.scale.set(1, 1, 1)); } else { gus.userData.flap(t, false); gusWings.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); }
    }
    rduck.visible = gOn && t >= tDrop - 0.4;
    if (rduck.visible) {
      const surf = yB + oB;
      if (t < tDrop) { gus.updateMatrixWorld(true); const bp = new THREE.Vector3(1.0, 1.0, 0).applyMatrix4(gus.matrixWorld); rduck.position.copy(bp); rduck.rotation.set(0, 0, 0); }
      else if (t < tDrop + 0.45) { const k = (t - tDrop) / 0.45; rduck.position.set(GX + 0.6, lerp(wallTop + 0.9, surf, k * k), lerp(GZ + 0.9, GZ + 1.9, k)); rduck.rotation.set(k * 2, 0, 0); }
      else { const k = prog(t, wDuckl - 0.3, T0(15) - wDuckl + 0.3, ease.in); rduck.position.set(lerp(GX + 0.6, CLX + 14, k), surf + Math.sin(t * 5) * 0.05, lerp(GZ + 1.9, TZ - 1.0, Math.min(1, k * 2))); rduck.rotation.set(0, 0, Math.sin(t * 4) * 0.1); }
      if (rduck.position.x > CLX) rduck.position.y = UP + Math.sin(t * 5) * 0.05;
    }
    ducklings.forEach((d, n) => { d.visible = gOn && t >= tDrop - 0.4; if (!d.visible) return; const surf = yB + oB;
      const k = prog(t, wDuckl - 0.2 + n * 0.12, T0(15) - wDuckl + 0.1, ease.in);
      const sx = GX + 3.5 + n * 1.5, sz = GZ + 2.6 + n * 0.9;
      const tx = rduck.position.x - 1.6 * (n + 1), tz = rduck.position.z + (n % 2 ? 0.4 : -0.4);
      let x = lerp(sx, tx, k), z = lerp(sz, tz, k);
      if (t < wDuckl - 0.2) { x = sx + Math.sin(t * 1.5 + n) * 0.6; z = sz; }
      d.position.set(x, (x > CLX ? UP : surf) + Math.sin(t * 6 + n) * 0.04, z); d.rotation.set(0, t < wDuckl - 0.4 ? Math.PI : -Math.atan2(tz - sz, tx - sx) * (k > 0 ? 1 : 0), 0); });
    bubMine.visible = false;
    if (gOn && t >= wDuckl + 0.4) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubMine.position.copy(gus.position).addScaledVector(cr, 0.6).add(new THREE.Vector3(0, 1.45, 0)); pop(bubMine, t, wDuckl + 0.4); }

    // ---------------- ending Gus ----------------
    gusF.visible = t >= T0(19) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(19) - 0.05, 0.45, ease.out);
      gusF.position.set(EX, EY + lerp(1.6, 0, k), EZ);
      const c = camera.position.clone().sub(gusF.position), face = Math.atan2(-c.z, c.x);
      gusF.rotation.set(0, face - 1.12, 0);
      if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
      { const bb = Math.max(0, Math.sin(t * 7)) * 0.12; headParts.forEach(o => (o.m.position.x = o.x0 + bb)); }
    }
    bubNext.visible = false;
    if (t >= T0(19) + 0.35) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gusF.position).addScaledVector(cr, 0.85).add(new THREE.Vector3(0, 1.0, 0)); kit.popScale(bubNext, prog(t, T0(19) + 0.35, 0.45, ease.back)); }
    birds.forEach(({ g: bg, n }) => { bg.visible = t >= T0(19) - 0.1; if (!bg.visible) return; const tt = t - T0(19); bg.position.set(EX - 40 + tt * 5 + n * 4, EY + 16 + (n % 3) * 2 + Math.sin(tt * 2 + n) * 0.4, EZ + 40 + n * 3); bg.rotation.y = -0.3; bg.children.forEach(c => { if (c.userData.sd) c.rotation.x = c.userData.sd * Math.sin(tt * 9 + n) * 0.6; }); });

    // HUD
    { const k = t >= wEngine + 0.2 && t < T0(6) ? prog(t, wEngine + 0.2, 0.3, ease.back) : 0; redX.visible = k > 0; if (k > 0) placeHud(camera, redX, 0, -1.05, 0.3 * k); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
    // dimension line S0
    { const k = t < T0(1) ? prog(t, w20 - 0.4, 0.8, ease.out) : 0; dimLine.visible = k > 0; dimLine.scale.y = Math.max(0.01, UP * k); dimCaps[0].visible = k > 0; dimCaps[1].visible = k > 0.98; }
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const tubY = (t, nm) => { const s = tubs(t); return nm === 'A' ? s.yA : s.yB; };
  // S0 hook: race low along the lower canal past boats and bank trees toward the cliff, tilt up
  dir.follow(0, (t, u) => { const k = ease.inOut(u) * 0.5 + u * 0.5, x = lerp(-175, -46, k), y = 2.8 + 9 * sm(0.55, 1, u);
    return { pos: [x, y, 12.5], look: [x + 40, 3 + 16 * sm(0.4, 1, u), 2 - 4 * u] }; }, 56);
  // S1 staircase climbing to the cliff; S2 queue + clock
  dir.add({ t0: T0(1), from: { pos: [-150, 14, 42], look: [-50, 12, 0] }, to: { pos: [-128, 20, 46], look: [-30, 14, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(2), from: { pos: [-72, 9, 26], look: [-50, 9, 0] }, to: { pos: [-56, 13, 28], look: [-34, 13, 0] }, push: 0, drift: 0.2 });
  // S3 tubs rise and towers pour
  dir.add({ t0: T0(3), from: { pos: [-44, 5, 34], look: [0, 6, 0] }, to: { pos: [-32, 19, 28], look: [0, 13, 0] }, push: 0.05, drift: 0.35 });
  // S4 track along tub A (top) at wall height
  dir.follow(T0(4), (t, u) => { const x = lerp(-45, -21, u); return { pos: [x, TOP + 7, -TZ - 2.5], look: [x + 22, TOP + 0.5, -TZ] }; }, 54);
  // S5 engine ghost
  dir.add({ t0: T0(5), from: { pos: [-42, 7, -60], look: [-4, 9, -30] }, to: { pos: [-18, 15, -52], look: [-2, 10, -28] }, push: 0, drift: 0.2 });
  // S6 balance: swing between the tubs from the lower end
  dir.follow(T0(6), (t, u) => ({ pos: [-62 + 12 * u, 12 + 4 * u, 18 - 18 * u], look: [-14, 11, 0] }), 50);
  // S7 cutaway: down the ram of tub A into its cylinder
  dir.follow(T0(7), (t, u) => ({ pos: [-20 + 4 * u, 15 - 2 * u, -36 + 2 * u], look: [0, lerp(6, -13, u), -TZ] }), 58);
  // S8 cutaway: the connecting pipe, both rams
  dir.follow(T0(8), (t, u) => ({ pos: [-21 + 11 * u, 15 - 4 * u, 38 - 4 * u], look: [0, -14 + 2 * u, 0] }), 62);
  // S9 the 30 cm step at the upper gate of tub A
  dir.follow(T0(9), (t, u) => ({ pos: [HL - 12 + 6 * u, UP + 3.0 - 0.8 * u, -TZ + 2.6 - 0.8 * u], look: [HL + 0.5, UP - 0.1, -TZ - 3.2] }), 50);
  // S10 gate drops, water pours in
  dir.follow(T0(10), (t, u) => ({ pos: [HL - 14 + 9 * u, UP + 6.5 - 2.5 * u, -TZ - 11 + 3 * u], look: [HL, UP - 0.6, -TZ + 0.5] }), 52);
  // S11 cutaway wide: valve turns, A sinks, B rises
  dir.follow(T0(11), (t, u) => ({ pos: [-21 + 12 * u, 17 - 3 * u, -42 + 4 * u], look: [0, lerp(-7, -3, u), 0] }), 64);
  // S12 behind the cruiser approaching tub A
  dir.follow(T0(12), (t, u) => { const x = cruX(t); return { pos: [x - 16, 5.0, -TZ - 9 + 2 * u], look: [x + 12, 1.5, -TZ + 1] }; }, 54);
  // S13 cruiser glides into the tub
  dir.follow(T0(13), (t, u) => ({ pos: [-HL - 17 + 3.5 * u, 8.5, -TZ - 5 + 1.0 * u], look: [lerp(-10, 0, u), 0.5, -TZ] }), 52);
  // S14 Gus on tub B's wall at the top
  dir.follow(T0(14), (t, u) => { const yb = tubY(t, 'B') + 0.86; return { pos: [GX - 7 + 3.8 * u, yb + 3.4 - 0.4 * u, GZ + 6.8 - 0.6 * u], look: [GX + 0.5 + 3 * u, yb + 0.5, GZ + 1.0] }; }, 54);
  // S15 swap: wide from the lower canal
  dir.add({ t0: T0(15), from: { pos: [-52, 6, 34], look: [0, 10, 0] }, to: { pos: [-30, 22, 26], look: [0, 10, 0] }, push: 0, drift: 0.3 });
  // S16 concrete: rise close along the central tower face
  dir.follow(T0(16), (t, u) => ({ pos: [-34 + 12 * u, lerp(4, 26, 0.5 * u + 0.5 * ease.inOut(u)), 34 - 10 * u], look: [0, lerp(6, 22, 0.5 * u + 0.5 * ease.inOut(u)), 0] }), 54);
  // S17 golden hero, rising
  dir.add({ t0: T0(17), from: { pos: [-52, 4, -32], look: [0, 14, 0] }, to: { pos: [-32, 28, -40], look: [0, 18, 0] }, push: 0, drift: 0.4, ease: ease.linear });
  // S18 hero with title
  dir.add({ t0: T0(18), from: { pos: [-74, 9, 46], look: [0, 15, 0] }, to: { pos: [-46, 26, 30], look: [0, 18, 0] }, push: 0, drift: 0.25, ease: ease.linear });
  // S19 ending: slide alongside Gus on the terrace
  dir.follow(T0(19), (t, u) => { const a = lerp(1.75, 2.75, u), r = 5.8, fl = 0.3 * (1 - Math.cos((t - T0(19)) * 4.4)) / 2;
    return { pos: [EX + Math.sin(a) * r, EY + 1.0 + fl, EZ + Math.cos(a) * r], look: [EX, EY + 2.22 + fl, EZ] }; });
  dir.punch([w20, wLocks, wWait, wTubs, w43, w1500, wEngine, wBal, w23, wPipe, w30, w130, wValve, wBoat, wWeight, wDuckl, wMin, wConc, w1904, wHigh, T0(18) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: wEngine + 0.2, type: 'thud' }, { t: tGateA + 0.3, type: 'thud' }, { t: wValve, type: 'ding' }, { t: tDropT(), type: 'pop' }, { t: wDuckl + 0.4, type: 'pop' }, { t: T0(19) + 0.35, type: 'pop' });
  function tDropT() { return wDuck - 0.35; }

  // ---------------- cull trees that touch or block the camera ----------------
  {
    const samp = [], fw = new THREE.Vector3();
    for (let t = 0; t < DUR; t += 0.05) { dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fw); samp.push([camera.position.clone(), fw.clone()]); }
    const blocks = (x, z, y0, y1, r) => { for (const [c, f] of samp) {
        if (Math.hypot(c.x - x, c.z - z) < r + 2 && c.y < y1 + 2) return true;
        for (let d = 2; d < 30; d += 2) { const px = c.x + f.x * d, py = c.y + f.y * d, pz = c.z + f.z * d; if (py > y0 - 0.5 && py < y1 + 0.5 && Math.hypot(px - x, pz - z) < r + 0.3) return true; }
      } return false; };
    const keep = treeList.filter(([x, y, z, s]) => !blocks(x, z, y, y + TREE_TOP * s, TREE_R * s));
    treeList.length = 0; treeList.push(...keep);
    trees(scene, treeList);
  }
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity ----------------
  {
    const bad = [];
    for (let t = 0; t < DUR; t += 0.1) {
      updaters.forEach(f => f(t));
      const c = camera.position; let why = '';
      const ax = Math.abs(c.z);
      if (c.x > CLX) { if (c.y < (ax > CH ? HG : UP) + 0.8) why = 'plateau'; }
      else if (ax > CH) { if (c.y < LG + 0.8) why = 'ground'; }
      else if (c.x < -BX) { if (c.y < LOW + 0.8) why = 'water'; }
      else if (c.y < LOW + 0.8) why = 'pit';
      if (!why && towerG.visible) for (const tw of towerList) if (Math.abs(c.x) < tw.hx + 2.4 && Math.abs(c.z - tw.z) < tw.hw + 1.2 && c.y < tw.top + 2) { why = 'tower'; break; }
      if (!why && towerG.visible && Math.abs(c.x) < 3.5 && ax < 19 && c.y > bridgeY - 1 && c.y < towerTop + 1) why = 'bridge';
      if (!why && tubsOn(t)) { const s = tubs(t); for (const [z, y] of [[-TZ, s.yA], [TZ, s.yB]]) if (Math.abs(c.x) < HL + 1 && Math.abs(c.z - z) < TW / 2 + 1 && c.y > y - 7 && c.y < y + 1.6) { why = 'tub'; break; } }
      if (!why) for (const h of houses) if (Math.hypot(c.x - h.x, c.z - h.z) < h.r && c.y < h.top) { why = 'house'; break; }
      if (!why) for (const [x, y, z, s] of treeList) if (Math.hypot(c.x - x, c.z - z) < TREE_R * s + 0.8 && c.y < y + TREE_TOP * s + 1) { why = 'tree'; break; }
      if (!why && Math.abs(c.x - EX) < 1.5 && Math.abs(c.z - EZ) < 1.5 && c.y < EY + 0.5) why = 'pedestal';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('peterborough: camera inside geometry at ' + bad.join(' '));
    // ending metrics for Gus
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(19) + 0.6, T0(19) + 2, DUR - 0.05]) {
      updaters.forEach(f => f(t)); updaters.forEach(f => f(t));
      const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gusF.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const bx = pts.map(p => p.x);
      const legs = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27 * 1.1; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`peterborough ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...bx) - Math.min(...bx)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...legs.map(p => p.y))) / 2 * 100).toFixed(1)}% bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  console.error(`peterborough: ${treeList.length} trees, ${houses.length} houses`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
