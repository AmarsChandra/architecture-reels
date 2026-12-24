// Atlantis The Royal — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { palmIsland, atlantisPalm, umbrella, SAND, PC, RC } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world ----------------
  kit.water(scene, [6000, 6000], [0, -0.8, 0]);
  const island = palmIsland(scene, kit, rng);
  kit.box(scene, [420, 0.5, 112], SAND, [0, -0.4, 0]);                  // site pad on the crescent apex
  const phi = Math.asin(330 / RC);
  atlantisPalm(scene, kit, [330, PC.z + Math.cos(phi) * RC - 10], phi);

  // beach: umbrellas, people, surf lines
  const beach = new THREE.Group(); scene.add(beach);
  const rB = rng(8);
  for (let x = -150; x <= 150; x += 9) for (const z of [36, 45]) umbrella(beach, kit, [x + (rB() - 0.5) * 3, z + (rB() - 0.5) * 2], [0xff6b3d, 0xffffff, 0x4f8fd6, 0xf2c14e][(x / 9 + z) & 3]);
  const sunbathers = kit.crowd(scene, 90, [-160, 30, 160, 52], 0, 4);
  const surf = [];
  for (let n = 0; n < 14; n++) { const m = kit.box(scene, [60 + rB() * 50, 0.15, 1.2], 0xf4fbff, [0, -0.62, 0]); m.castShadow = false; surf.push({ m, x: -200 + n * 30 + rB() * 20, ph: rB() }); }
  on(t => surf.forEach(s => { const u = (t * 0.25 + s.ph) % 1; s.m.position.set(s.x, -0.62, lerp(95, 56, u)); s.m.scale.x = 1 - 0.5 * u; }));

  // boats: sea side and lagoon side
  const boats = [];
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    const big = n % 4 === 0;
    kit.box(g, [big ? 22 : 10, 2, big ? 6 : 3.4], [0xffffff, 0xe86a5c, 0x4f8fd6, 0xffffff][n % 4], [0, -0.7, 0]);
    kit.box(g, [big ? 10 : 4, 2, big ? 5 : 2.6], 0xf4f1ea, [-1, 1.2, 0]);
    const wake = kit.box(g, [big ? 30 : 18, 0.05, big ? 5 : 2.6], 0xe8f4fa, [big ? -26 : -14, -0.7, 0]); wake.castShadow = false;
    const lagoon = n >= 11;
    boats.push({ g, z: lagoon ? [-95, -110, -125, -100, -140][n - 11] : 80 + (n % 6) * 30, v: (n % 2 ? 1 : -1) * (8 + (n % 5) * 2.5), x0: n * 97, span: lagoon ? 600 : 1100 });
  }
  on(t => boats.forEach(b => { const x = -b.span / 2 + (((b.x0 + b.v * t) % b.span) + b.span) % b.span; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // ---------------- Atlantis The Royal massing generator ----------------
  const PY = 12, BH = 12, BD = 20;          // podium top, block height (3 storeys), block depth
  const BRY = 84, BRL = 104;                // sky bridge bottom (22nd floor deck at y = 96), length
  const bld = new THREE.Group(); scene.add(bld);
  const podium = new THREE.Group(); bld.add(podium);
  kit.box(podium, [370, PY, 56], 0xe7ddcc, [0, 0, 0]);
  kit.box(podium, [372, 4, 57], 0x6d8ea8, [0, 3, 0], { roughness: 0.3 });
  kit.box(podium, [360, 0.6, 50], 0xd9cfbd, [0, PY, 0]);

  const r = rng(2023), blocks = [];
  function tower(side, levels, maxLen) {
    for (let L = 0; L < levels; L++) {
      const f = L / (levels - 1);
      const span = lerp(maxLen, 40, Math.pow(f, 0.7));
      const parts = span > 80 ? 2 : 1;
      let x0 = 52 + (L === 6 ? 0 : r() * 14);
      for (let p = 0; p < parts; p++) {
        const len = parts === 2 ? (span - 12) * (p ? 0.45 : 0.55) : span;
        const z = (r() - 0.5) * 10 + (parts === 2 ? (p ? 5 : -4) : 0);
        const rot = (r() - 0.5) * 0.24;
        const final = V(side * (x0 + len / 2), PY + L * BH, z);
        blocks.push({ side, L, len, dep: BD + (r() - 0.5) * 4, final, rot, inner: x0 });
        x0 += len + 12;                       // sky-court gap between sub-towers
      }
    }
  }
  tower(-1, 12, 112);   // residences
  tower(1, 14, 122);    // hotel
  const N = blocks.length;
  const topY = PY + 14 * BH;                // ~180
  const westTop = PY + 12 * BH;
  // 'stack' pose: both towers pushed together into one crooked pile
  blocks.forEach(b => { b.stack = b.final.clone(); b.stack.x -= b.side * (b.inner - 1); });
  // 'straight' pose: tiles of the flat slab
  const SL = 340, SROWS = 8, SCOLS = Math.ceil(N / SROWS), cellW = SL / SCOLS;
  const order = blocks.map((b, k) => k).sort((a, c) => blocks[a].stack.y - blocks[c].stack.y || blocks[a].stack.x - blocks[c].stack.x);
  order.forEach((k, n) => {
    const row = Math.floor(n / SCOLS), col = n % SCOLS;
    blocks[k].straight = V(-SL / 2 + (col + 0.5) * cellW, PY + row * BH, 0);
    blocks[k].ord = n / N;
  });

  // block meshes: unit body + window bands, scaled per block
  const bodyMat = kit.mat(0xf2ebdf, { unique: true });
  const glassMat = kit.mat(0x5f84a3, { roughness: 0.25, metalness: 0.1, unique: true });
  const slabMat2 = kit.mat(0xe9dfcf, { unique: true });
  const unitBox = new THREE.BoxGeometry(1, 1, 1); unitBox.translate(0, 0.5, 0);
  const bandBox = new THREE.BoxGeometry(1.004, 0.13, 1.03);
  const finBox = new THREE.BoxGeometry(0.012, 1.0, 1.06); finBox.translate(0, 0.5, 0);
  const pile = new THREE.Group(); bld.add(pile);
  blocks.forEach(b => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(unitBox, bodyMat); body.castShadow = body.receiveShadow = true; g.add(body);
    for (const y of [0.2, 0.53, 0.86]) { const w = new THREE.Mesh(bandBox, glassMat); w.position.y = y; g.add(w); }
    const nf = Math.max(3, Math.round(b.len / 9));
    for (let q = 1; q < nf; q++) { const fm = new THREE.Mesh(finBox, slabMat2); fm.position.x = -0.5 + q / nf; g.add(fm); }
    b.g = g; g.visible = false; pile.add(g);
  });
  const setPose = (b, pos, rot, sx, sy, sz) => { b.g.position.copy(pos); b.g.rotation.set(0, rot, 0); b.g.scale.set(sx, sy, sz); };

  // the naive slab (pivot at its base so it can wobble in the wind)
  const slab = new THREE.Group(); slab.position.set(0, PY, 0); bld.add(slab);
  kit.box(slab, [SL, SROWS * BH, 22], 0, [0, 0, 0], { material: slabMat2 });
  for (let l = 0; l < SROWS * 3; l++) kit.box(slab, [SL + 0.2, 1.5, 22.3], 0, [0, l * 4 + 1.4, 0], { material: glassMat });
  const SH = SROWS * BH, slabTop = PY + SH;
  const dimRod = kit.rod(scene, [-SL / 2, PY + 3, 16], [SL / 2, PY + 3, 16], 0.9, P.cable, { emissive: P.cable, emissiveIntensity: 0.4 });
  const lbl500 = kit.label(scene, '≈ 500 m', [0, slabTop + 20, 12], 18);

  // wind streaks
  const windMat = kit.mat(0xffffff, { transparent: true, opacity: 0.85, emissive: 0xffffff, emissiveIntensity: 0.6, unique: true });
  const streaks = [];
  const rW = rng(31);
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [0.8, 0.8, 22], 0, [0, 0, 0], { material: windMat, center: true }); m.castShadow = false; streaks.push({ m, x: -165 + rW() * 330, y: PY + 6 + rW() * (SH - 4), ph: rW() }); }
  const sailBubble = kit.bubble(scene, "It's a sail!", [60, slabTop + 6, 14], 12);

  // labels for the towers + the hole
  const lblHomes = kit.label(scene, 'HOMES', [-110, westTop + 16, 0], 16);
  const lblHotel = kit.label(scene, 'HOTEL', [110, topY + 16, 0], 16);
  const holeMat = kit.mat(0xff3b2f, { emissive: 0xff3b2f, emissiveIntensity: 0.6, unique: true });
  const holeZ = 15, hx = 50;
  const holeRods = [[[-hx, PY + 1, holeZ], [hx, PY + 1, holeZ]], [[hx, PY + 1, holeZ], [hx, BRY, holeZ]], [[hx, BRY, holeZ], [-hx, BRY, holeZ]], [[-hx, BRY, holeZ], [-hx, PY + 1, holeZ]]]
    .map(([a, b]) => kit.rod(scene, a, b, 0.9, 0, { material: holeMat }));
  const lblHole = kit.label(scene, '?!', [0, PY + 40, holeZ], 22, { color: '#ff4a2e', stroke: '#ffffff' });

  // sky bridge: steel truss + deck + pool
  const bridge = new THREE.Group(); bld.add(bridge);
  kit.box(bridge, [BRL, 1.5, 26], 0x8e959c, [0, 0, 0]);
  kit.box(bridge, [BRL - 2, 9, 22], 0x6d8ea8, [0, 1.5, 0], { roughness: 0.3 });
  kit.box(bridge, [BRL, 1.5, 26], 0xf2ebdf, [0, 10.5, 0]);
  const steel = kit.mat(0x7b838b, { metalness: 0.3 });
  for (const zz of [-13, 13]) for (let x = -BRL / 2; x < BRL / 2 - 1; x += 13) {
    kit.rod(bridge, [x, 0.5, zz], [x + 13, 11, zz], 0.5, 0, { material: steel });
    kit.rod(bridge, [x + 13, 0.5, zz], [x, 11, zz], 0.5, 0, { material: steel });
  }
  // deck furniture on top (y = 12 relative)
  const poolMat = kit.mat(0x38c8e6, { roughness: 0.15, metalness: 0.1, emissive: 0x0a6f8a, emissiveIntensity: 0.4, unique: true });
  const pool = kit.box(bridge, [90, 0.7, 11], 0, [0, 11.9, -2], { material: poolMat });
  pool.castShadow = false;
  const rail = kit.box(bridge, [BRL, 1.3, 0.3], 0xcfe4f0, [0, 12, 12.8], { transparent: true, opacity: 0.6 });
  rail.castShadow = false;
  const loungers = [];
  for (let x = -44; x <= 44; x += 8) { loungers.push(kit.box(bridge, [1.0, 0.4, 2.2], 0xffffff, [x, 12, 7])); umbrella(bridge, kit, [x + 4, 9.5], 0xffffff).position.y = 12; }
  const swimmers = [];
  for (let n = 0; n < 9; n++) { const p = kit.person(bridge, [-40 + n * 10, 11.2, -2 + (n % 2 ? 2 : -2)], 1); p.visible = false; swimmers.push(p); }
  const deckers = kit.crowd(bridge, 8, [-40, 4, 40, 10], 12, 12);
  const BR_FINAL = BRY;
  const lbl90 = kit.label(scene, '90 m POOL', [0, BRY + 21, -2], 6);
  const lbl22 = kit.label(scene, 'FLOOR 22', [-12, BRY + 17, 4], 4.5);
  // strand-jack cables from the towers down to the bridge
  const jackPts = [[-BRL / 2 + 3, -10], [-BRL / 2 + 3, 10], [BRL / 2 - 3, -10], [BRL / 2 - 3, 10]];
  const jackTop = BRY + 30;
  const jackMat = kit.mat(0x222222);
  const jacks = jackPts.map(([x, z]) => kit.rod(scene, [x, jackTop, z], [x, jackTop - 1, z], 0.35, 0, { material: jackMat }));
  const jackHeads = jackPts.map(([x, z]) => kit.box(scene, [3, 2.5, 3], 0xf2b632, [x, jackTop, z]));
  const lblJack = kit.label(scene, 'JACK IT UP', [0, jackTop + 12, 10], 10);

  // expansion joints (red slices) + continuous frame
  const jointMat = kit.mat(0xff3b2f, { transparent: true, opacity: 0.75, emissive: 0xff3b2f, emissiveIntensity: 0.5, unique: true });
  const joints = [-150, -95, 95, 150].map(x => { const m = kit.box(bld, [2, topY + 8, 48], 0, [x, 0, 0], { material: jointMat }); m.castShadow = false; return m; });
  const lblJoints = kit.label(scene, 'EXPANSION JOINTS', [0, topY + 26, 0], 14);
  const frameMat = kit.mat(0xff3b2f, { emissive: 0xff3b2f, emissiveIntensity: 0.4, unique: true });
  const frame = [];
  blocks.forEach(b => {
    const c = b.final, dx = Math.cos(b.rot) * b.len / 2, dz = -Math.sin(b.rot) * b.len / 2;
    frame.push(kit.rod(bld, [c.x - dx, c.y + BH / 2, c.z - dz], [c.x + dx, c.y + BH / 2, c.z + dz], 0.8, 0, { material: frameMat }));
  });
  for (const side of [-1, 1]) for (const x of [58, 80, 102, 124, 146]) {
    const lv = blocks.filter(b => b.side === side && Math.abs(b.final.x - side * x) < b.len / 2).map(b => b.L);
    if (!lv.length) continue;
    frame.push(kit.rod(bld, [side * x, PY, 0], [side * x, PY + (Math.max(...lv) + 1) * BH - 1, 0], 0.9, 0, { material: frameMat }));
  }
  frame.push(kit.rod(bld, [-BRL / 2, BRY + 6, 0], [BRL / 2, BRY + 6, 0], 1.0, 0, { material: frameMat }));
  const lblOne = kit.label(scene, 'ONE PIECE · NO JOINTS', [0, topY + 26, 0], 13);

  // salt spray
  const sprayMat = kit.mat(0xeaf6ff, { emissive: 0xffffff, emissiveIntensity: 0.3 });
  const sprayGeo = new THREE.SphereGeometry(0.55, 6, 4), spray = [];
  const rS = rng(44);
  for (let n = 0; n < 90; n++) { const m = new THREE.Mesh(sprayGeo, sprayMat); scene.add(m); m.visible = false; spray.push({ m, x: -90 + rS() * 100, y0: rS() * 4, h: 12 + rS() * 30, ph: rS(), zt: 14 + rS() * 4, yt: 14 + rS() * 40 }); }
  const lblSalt = kit.label(scene, 'NON-CORROSIVE', [-40, 66, 22], 9);
  const shieldMat = kit.mat(0x7fe3ff, { transparent: true, opacity: 0, emissive: 0x7fe3ff, emissiveIntensity: 0.7, unique: true });
  const shield = kit.box(scene, [200, 70, 0.4], 0, [-60, PY, 22], { material: shieldMat }); shield.castShadow = false;

  // terraces + private pools on exposed block tops
  const terraces = [];
  const covered = (x, z, L) => blocks.some(b => b.L === L + 1 && Math.abs(x - b.final.x) < b.len / 2 - 2 && Math.abs(z - b.final.z) < b.dep / 2 - 1);
  blocks.forEach(b => {
    for (let lx = -b.len / 2 + 4; lx <= b.len / 2 - 4; lx += 8) {
      const x = b.final.x + Math.cos(b.rot) * lx, z = b.final.z - Math.sin(b.rot) * lx, y = b.final.y + BH;
      if (covered(x, z, b.L)) continue;
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = b.rot; bld.add(g);
      kit.box(g, [7.6, 0.4, b.dep - 3], P.garden, [0, 0, 0]);
      kit.tree(g, [-2, 0.4, -4.5], 1.0);
      g.visible = false; terraces.push({ g, b });
    }
  });
  const privPools = [];
  terraces.forEach((tr, n) => { const m = kit.box(tr.g, [6, 0.5, 4], 0, [0.5, 0.3, 3], { material: poolMat }); m.visible = false; privPools.push(m); });
  { const keep = new Set(); const n = privPools.length; for (let q = 0; q < Math.min(44, n); q++) keep.add(Math.floor(q * n / Math.min(44, n))); privPools.forEach((m, k) => { if (!keep.has(k)) m.parent.remove(m); }); for (let k = n - 1; k >= 0; k--) if (!keep.has(k)) privPools.splice(k, 1); }
  const lbl44 = kit.label(scene, '44 PRIVATE POOLS', [-80, westTop + 22, 10], 14);

  // height bar
  const hbar = kit.rod(scene, [182, 0, 30], [182, topY, 30], 1.6, P.cable, { emissive: P.cable, emissiveIntensity: 0.4 });
  const lbl178 = kit.label(scene, '178 m', [182, topY + 14, 30], 22);

  // titles
  const title = kit.label(scene, 'ATLANTIS THE ROYAL', [0, topY + 40, 0], 26);
  const sub = kit.label(scene, 'Dubai · 2023', [0, topY + 18, 0], 13);

  // Gus + lifeguard
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const guard = kit.person(scene, [0, 0, 0], 1.25); guard.visible = false;
  const guardHat = kit.box(guard, [0.5, 0.18, 0.5], 0xff3b2f, [0, 1.68, 0]);
  const outBubble = kit.bubble(scene, 'Out, Gus!', [0, 0, 0], 3.2);
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 4.5);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.8);
  const splashGeo = new THREE.SphereGeometry(0.35, 6, 4), splashMat = kit.mat(0xe8fbff, { emissive: 0xffffff, emissiveIntensity: 0.3 });
  const splash = []; const rP = rng(9);
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(splashGeo, splashMat); m.visible = false; scene.add(m); const a = rP() * Math.PI * 2, v = 3 + rP() * 5; splash.push({ m, vx: Math.cos(a) * v * 0.5, vz: Math.sin(a) * v * 0.5, vy: 6 + rP() * 7 }); }

  // ---------------- visibility: choose clear camera spots on the finished building ----------------
  blocks.forEach(b => { setPose(b, b.final, b.rot, b.len, BH - 0.15, b.dep); b.g.visible = true; });
  bridge.position.y = BR_FINAL; terraces.forEach(tr => (tr.g.visible = true)); slab.visible = false;
  scene.updateMatrixWorld(true);
  const occluders = []; [pile, bridge, ...terraces.map(tr => tr.g)].forEach(o => o.traverse(x => x.isMesh && x !== pool && x !== rail && occluders.push(x)));
  const clear = (from, to) => kit.isClear(occluders, from, to, 1.0);
  const pickPair = (target, pairs, name) => {
    const tg = target.toArray();
    const ok = pairs.find(([a, b]) => [0, 0.35, 0.7, 1].every(k => clear(a.map((v, i) => lerp(v, b[i], k)), tg)));
    if (!ok) { console.error('no clear camera for ' + name); return pairs[0]; }
    return ok;
  };
  const poolPt = V(4, BRY + 12.3, -2);
  const gusPoolCam = pickPair(poolPt, [
    [[22, BRY + 22, 34], [10, BRY + 16, 15]], [[-18, BRY + 22, 34], [-6, BRY + 16, 15]], [[0, BRY + 26, 40], [2, BRY + 17, 16]]], 'pool');
  const railPt = V(-12, BRY + 13, 12.8);
  const gusRailCam = pickPair(railPt, [
    [[8, BRY + 20, 34], [-4, BRY + 15, 22]], [[-30, BRY + 20, 34], [-18, BRY + 15, 22]], [[-12, BRY + 24, 40], [-12, BRY + 16, 24]]], 'rail');
  const deckCam = pickPair(V(0, BRY + 15, 0), [[[-36, BRY + 34, 46], [30, BRY + 28, 36]], [[-30, BRY + 38, 52], [26, BRY + 30, 42]]], 'deck');
  blocks.forEach(b => (b.g.visible = false)); terraces.forEach(tr => (tr.g.visible = false)); slab.visible = true;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b, d) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a, d); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    focusSun(0, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    // wide pull-back needs the fog pushed out
    const far = t >= T0(18) && t < T0(19) ? lerp(900, 4200, prog(t, T0(18), D(18) * 0.8)) : (t < T0(1) ? 1400 : 900);
    scene.fog.far = far; scene.fog.near = far * 0.3;

    sunbathers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -160 + (((x0 + 160) + t * (1.4 + (n % 5) * 0.4) * (n % 2 ? 1 : -1)) % 320 + 320) % 320; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; });

    // site: podium + slab appear in S1
    const built = t >= T0(1);
    podium.visible = built;
    podium.scale.y = Math.max(0.01, prog(t, T0(1), 0.6, ease.out));
    const slabOn = t >= T0(1) && t < T0(4) + 0.35;
    slab.visible = slabOn;
    slab.scale.y = Math.max(0.01, prog(t, T0(1) + 0.4, 1.8, ease.out));
    const wob = t >= T0(3) && t < T0(4) ? Math.sin((t - T0(3)) * 9) * 0.012 * prog(t, T0(3) + 0.3, 0.6) : 0;
    slab.rotation.x = -Math.abs(wob);
    kit.growRod(dimRod, t >= T0(1) + 1.2 && t < T0(2) ? prog(t, T0(1) + 1.2, 1.0, ease.out) : 0);
    showPop(lbl500, t, T0(1) + 1.8, T0(2));

    // wind (S3 hits the slab, S5 slips through the gaps)
    const windOn = (t >= T0(3) && t < T0(4)) || (t >= T0(5) && t < T0(6));
    const through = t >= T0(5);
    streaks.forEach(s => {
      s.m.visible = windOn; if (!windOn) return;
      const u = (t * 0.7 + s.ph) % 1;
      if (!through) { const z = lerp(170, 22, u); s.m.position.set(s.x, s.y, z); s.m.scale.z = z < 40 ? 0.2 + (z - 22) / 22 : 1; }
      else { const z = lerp(170, -170, u); s.m.position.set(s.x + Math.sin(u * 9 + s.ph * 6) * 6, s.y + Math.sin(u * 7) * 4, z); s.m.scale.z = 1; }
    });
    showPop(sailBubble, t, T0(3) + 1.0, T0(4));

    // blocks: chop (S4) -> crooked stack (S4) -> hover (S6) -> split (S7) -> final
    const blocksOn = t >= T0(4) + 0.3;
    const gapK = prog(t, T0(4) + 0.3, 0.6, ease.out);
    const hover = t >= T0(6) - 0.1 && t < T0(7) + 1.4 ? Math.sin(prog(t, T0(6) - 0.1, D(6) + 1.5, ease.linear) * Math.PI) : 0;
    blocks.forEach((b, k) => {
      b.g.visible = blocksOn; if (!blocksOn) return;
      const st = b.straight.clone(); st.y += gapK * b.ord * 6; st.z += gapK * (k % 2 ? 4 : -4);
      const kk = prog(t, T0(4) + 1.1 + b.ord * 1.9, 1.0);
      const split = prog(t, T0(7) + 0.2 + (b.L / 14) * 0.6, 1.3);
      const tgt = b.stack.clone().lerp(b.final, split);
      const pos = st.clone().lerp(tgt, kk); pos.y += Math.sin(kk * Math.PI) * 10 + hover * (4 + b.L * 0.8);
      setPose(b, pos, lerp(0, b.rot, kk), lerp(cellW - 1.2, b.len, kk), BH - 0.15, lerp(22, b.dep, kk));
    });
    showPop(lblHomes, t, T0(7) + 1.4, T0(8));
    showPop(lblHotel, t, T0(7) + 1.8, T0(8));

    // S8 the hole
    holeRods.forEach((m, n) => kit.growRod(m, t >= T0(8) && t < T0(9) ? prog(t, T0(8) + 0.2 + n * 0.25, 0.4) : 0));
    showPop(lblHole, t, T0(8) + 1.4, T0(9));

    // S9-S10 bridge: assembled on the podium, then strand-jacked up
    bridge.visible = t >= T0(9);
    const asm = prog(t, T0(9), 0.5, ease.back);
    const lift = prog(t, T0(10) + 1.3, D(10) - 1.4, ease.inOut);
    bridge.position.y = t < T0(9) ? PY : lerp(PY, BR_FINAL, lift);
    bridge.scale.set(1, Math.max(0.01, asm), 1);
    const jOn = t >= T0(10) && t < T0(11);
    jacks.forEach((m, n) => { m.visible = jOn; m.scale.y = Math.max(0.01, (jackTop - (bridge.position.y + 11)) * prog(t, T0(10) + 0.1 + n * 0.12, 0.7, ease.out)); });
    jackHeads.forEach((m, n) => { m.visible = jOn; });
    showPop(lblJack, t, T0(10) + 0.9, T0(11));
    if (t >= T0(10) + 1.3 && t < T1(10)) bridge.position.x = Math.sin(t * 30) * 0.08;
    else bridge.position.x = 0;

    // S11-S12 pool fills, swimmers
    const fill = t < T0(12) ? 0.02 : prog(t, T0(12) + 0.2, 2.2, ease.out);
    pool.scale.x = Math.max(0.01, fill); pool.visible = t >= T0(11) - 0.2;
    swimmers.forEach((p, n) => { p.visible = t >= T0(12) + 0.8 + n * 0.15; p.position.x = -40 + n * 10 + Math.sin(t * 1.3 + n) * 3; p.position.y = 11.2 + Math.sin(t * 3 + n) * 0.15; });
    deckers.forEach((p, n) => { p.visible = t >= T0(11); p.position.x = -40 + ((n * 11 + t * (1.5 + n % 3 * 0.4)) % 80); });
    showPop(lbl22, t, T0(12) + 0.3, T0(13));
    showPop(lbl90, t, T0(12) + 2.0, T0(13));

    // S14 heat: the building stretches, joints slice through it
    const heat = t >= T0(14) && t < T0(15) ? prog(t, T0(14) + 0.6, 1.2) : 0;
    bld.scale.x = 1 + heat * 0.02 * (0.6 + 0.4 * Math.sin(t * 7));
    const jIn = prog(t, T0(14) + 1.6, 0.6, ease.out), jOut = prog(t, T0(15) + 1.6, 0.8);
    joints.forEach((m, n) => { m.visible = t >= T0(14) + 1.5 && t < T0(15) + 2.4; m.scale.y = Math.max(0.01, jIn * (1 - jOut)); m.position.y = 0; });
    showPop(lblJoints, t, T0(14) + 1.9, T0(15));

    // S15 x-ray: the continuous frame grows and glows
    const xr = t >= T0(15) && t < T0(16) + 0.2 ? prog(t, T0(15), 0.5) * (1 - prog(t, T0(16) - 0.1, 0.3)) : 0;
    bodyMat.transparent = xr > 0; bodyMat.opacity = 1 - 0.75 * xr; bodyMat.depthWrite = xr < 0.5;
    glassMat.transparent = xr > 0; glassMat.opacity = 1 - 0.8 * xr; slabMat2.transparent = xr > 0; slabMat2.opacity = 1 - 0.8 * xr;
    const fg = prog(t, T0(15) + 0.5, D(15) * 0.55, ease.out);
    frame.forEach((m, n) => kit.growRod(m, t >= T0(15) && t < T0(16) ? clamp(fg * 1.5 - (n % 9) * 0.06) : 0));
    frameMat.emissiveIntensity = 0.4 + 1.5 * Math.max(0, Math.sin(clamp((t - (T0(15) + D(15) * 0.7)) / 0.6) * Math.PI));
    showPop(lblOne, t, T0(15) + 2.6, T0(16));

    // S16 salt spray + shield
    const sOn = t >= T0(16) && t < T0(17);
    spray.forEach(s => { s.m.visible = sOn; if (!sOn) return; const u = ((t - T0(16)) * 0.8 + s.ph) % 1; s.m.position.set(s.x + u * 6, lerp(s.y0, s.yt, u) + Math.sin(u * Math.PI) * s.h * 0.5, lerp(70, s.zt, u)); });
    shieldMat.opacity = sOn ? 0.35 * Math.max(0, Math.sin(clamp((t - T0(16) - 1.3) / 1.6) * Math.PI)) : 0; shield.visible = shieldMat.opacity > 0.01;
    showPop(lblSalt, t, T0(16) + 1.3, T0(17));

    // S17 terraces + private pools
    terraces.forEach((tr, n) => { const ta = T0(17) + 0.4 + (n / terraces.length) * 1.6; tr.g.visible = t >= ta; if (tr.g.visible) kit.popScale(tr.g, prog(t, ta, 0.4, ease.back)); });
    privPools.forEach((m, n) => { const ta = T0(17) + 2.2 + (n / privPools.length) * 1.8; m.visible = t >= ta; if (m.visible) kit.popScale(m, prog(t, ta, 0.35, ease.back)); });
    showPop(lbl44, t, T0(17) + 3.0, T0(18));

    // S18 height bar
    kit.growRod(hbar, t >= T0(18) && t < T0(19) ? prog(t, T0(18) + 0.2, 1.1, ease.out) : 0);
    showPop(lbl178, t, T0(18) + 1.1, T0(19));

    // S19 titles
    showPop(title, t, T0(19) + 0.6, 1e9);
    showPop(sub, t, T0(19) + 1.1, 1e9);

    // Gus: on the slab (S2) blown off (S3); cannonball (S13); on the railing (S20)
    let gusOn = false;
    whoa.visible = false;
    if (t >= T0(2) - 0.4 && t < T0(4)) {
      gusOn = true;
      const land = prog(t, T0(2) - 0.4, 0.9, ease.out), blow = prog(t, T0(3) + 0.9, 1.4, ease.in);
      gus.position.set(40 + lerp(25, 0, land) - blow * 20, slabTop + lerp(14, 0, land) + blow * 22, 9 + lerp(25, 0, land) - blow * 40);
      gus.rotation.set(blow * 5, Math.PI * 0.5 + blow * 3, 0); gus.userData.flap(t, land < 0.98 || blow > 0);
      whoa.position.set(40, slabTop + 5, 11); showPop(whoa, t, T0(3) + 0.4, T0(3) + 1.3);
    } else if (t >= T0(13) && t < T0(14)) {
      gusOn = true; gus.rotation.set(0, 0, 0);
      const tt = t - T0(13), dive = prog(t, T0(13), 1.2, ease.in);
      if (tt < 1.2) { gus.position.set(lerp(poolPt.x - 9, poolPt.x, dive), poolPt.y + lerp(9, 0, dive), lerp(poolPt.z + 2, poolPt.z, dive)); gus.rotation.z = -dive * 1.2; gus.rotation.y = Math.PI * 0.8; gus.userData.flap(t, dive < 0.6); }
      else if (tt < 2.4) { gus.position.set(poolPt.x, poolPt.y - 0.9 + Math.sin((tt - 1.2) * 6) * 0.3, poolPt.z); gus.rotation.y = 1.2; gus.userData.flap(t, false); }
      else { const w = prog(t, T0(13) + 2.4, D(13) - 2.4, ease.linear); gus.position.set(poolPt.x - 2 + w * 12, poolPt.y - 0.2 + Math.abs(Math.sin(t * 9)) * 0.4, poolPt.z - 7); gus.rotation.y = 0; gus.userData.flap(t, false); }
    } else if (t >= T0(20) - 0.2) {
      gusOn = true; gus.rotation.set(0, 0, 0);
      const k = prog(t, T0(20) - 0.2, 1.0, ease.out);
      gus.position.set(railPt.x + lerp(-20, 0, k), railPt.y + 0.65 + lerp(12, 0, k), railPt.z + lerp(14, 0, k)); gus.rotation.y = -0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    // splash when Gus hits the water
    const st = t - (T0(13) + 1.2);
    splash.forEach(s => { s.m.visible = st > 0 && st < 1.3; if (s.m.visible) s.m.position.set(poolPt.x + s.vx * st * 2, poolPt.y + s.vy * st - 9 * st * st, poolPt.z + s.vz * st * 2); });
    guard.visible = t >= T0(13) + 1.8 && t < T0(14);
    if (guard.visible) { const w = prog(t, T0(13) + 2.4, D(13) - 2.4, ease.linear); guard.position.set(poolPt.x - 4.5 + w * 12, poolPt.y - 0.3, poolPt.z - 9); guard.rotation.y = 0; }
    outBubble.position.set(guard.position.x - 1, poolPt.y + 2.6, guard.position.z); showPop(outBubble, t, T0(13) + 2.0, T0(14));
    nextB.position.set(railPt.x + 0.8, railPt.y + 3.6, railPt.z); showPop(nextB, t, T0(20) + 0.7, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const fr = island.fronds.find(f => f.side === 1 && f.i === 6);
  const fperp = new THREE.Vector3(-fr.dir.z, 0, fr.dir.x);
  const fp = s => fr.base.clone().addScaledVector(fr.dir, s);
  const h0 = fp(25).addScaledVector(fperp, -24), h1 = fp(fr.len - 10).addScaledVector(fperp, -30);
  dir.add({ t0: 0, from: { pos: [h0.x, 13, h0.z], look: fp(110).setY(1).toArray() }, to: { pos: [h1.x, 30, h1.z], look: [0, 30, 0] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [-235, 28, 190], look: [-20, 40, 0] }, to: { pos: [-120, 70, 150], look: [10, 60, 0] }, drift: 0.25 })
    .add({ t0: T0(2) - 0.4, from: { pos: [62, slabTop + 7, 34], look: [40, slabTop + 1, 9] }, to: { pos: [130, slabTop - 4, 150], look: [30, slabTop - 30, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 240, radius2: 175, height: 55, height2: 95, a0: 0.75, a1: -0.25, lookY: 75 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [-150, 40, -190], look: [0, 75, 40] }, to: { pos: [60, 60, -170], look: [0, 80, 40] }, push: 0.08, drift: 0.15 })
    .add({ t0: T0(6), from: { pos: [-110, 50, 230], look: [0, 80, 0] }, to: { pos: [70, 70, 200], look: [0, 90, 0] }, drift: 0.2 })
    .add({ t0: T0(8), from: { pos: [30, 30, 210], look: [0, 50, 0] }, to: { pos: [-4, 46, 72], look: [0, 50, -40] }, ease: ease.linear, push: 0, drift: 0.08 })
    .add({ t0: T0(9), from: { pos: [75, 34, 95], look: [0, 22, 0] }, to: { pos: [95, 120, 135], look: [0, 92, 0] }, ease: ease.inOut, push: 0.05, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: deckCam[0], look: [-2, BRY + 13, -2] }, to: { pos: deckCam[1], look: [-6, BRY + 13, -2] }, push: 0.05, drift: 0.12 })
    .add({ t0: T0(13), from: { pos: gusPoolCam[0], look: poolPt.toArray() }, to: { pos: gusPoolCam[1], look: [poolPt.x + 4, poolPt.y + 1, poolPt.z - 6] }, push: 0.1, drift: 0.6 })
    .add({ t0: T0(14), from: { pos: [210, 60, 215], look: [0, 85, 0] }, to: { pos: [140, 95, 175], look: [0, 90, 0] }, drift: 0.25 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 185, radius2: 150, height: 95, height2: 70, a0: -0.75, a1: 0.25, lookY: 85 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [-75, 9, 82], look: [-45, 22, 15] }, to: { pos: [-15, 26, 62], look: [-30, 40, 10] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(17), from: { pos: [-170, westTop + 25, 105], look: [-75, westTop - 30, 0] }, to: { pos: [20, topY + 20, 110], look: [60, topY - 40, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(18), from: { pos: [230, 110, 210], look: [40, 100, 0] }, to: { pos: [520, 820, 760], look: [0, 0, -360] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 330, radius2: 250, height: 60, height2: 140, a0: -0.9, a1: -0.15, lookY: 120 }, push: 0 })
    .add({ t0: T0(20), from: { pos: gusRailCam[0], look: railPt.toArray() }, to: { pos: gusRailCam[1], look: railPt.toArray() }, push: 0.1, drift: 0.55 });

  // punch-zooms on the punchlines and the numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(9), T0(11), at(/kilomet/i), at(/22/), at(/^90/), at(/^44/), at(/178/), at(/sail/i), T0(13) + 1.2, T0(13) + 2.0, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.8, T0(3) + 1.0, T0(7) + 1.4, T0(7) + 1.8, T0(8) + 1.4, T0(12) + 2.0, T0(13) + 2.0, T0(14) + 1.9, T0(16) + 1.3, T0(17) + 3.0, T0(18) + 1.1, T0(19) + 0.6, T0(20) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T1(10) - 0.1, type: 'thud' }, { t: T0(13) + 1.2, type: 'thud' }, { t: T0(15) + D(15) * 0.7, type: 'ding' }, { t: T0(9), type: 'ding' });

  console.error(`atlantis: ${N} blocks, ${terraces.length} terraces, ${privPools.length} private pools, ${frame.length} frame rods`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
