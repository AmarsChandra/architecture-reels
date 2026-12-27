// Khaju Bridge (Isfahan): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: bridge along x (-66..66), river flows toward +z (downstream = +z). Banks at |x| > 62, top y = 2.
import { withFollow, screenPlace, toScreen, brickTexture, arcadeWall, cart, note } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, N = S.length, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.2) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };

  // ---------------- dimensions ----------------
  const NB = 23, RX = 62, PITCH = (2 * RX) / NB, AW = 3.2;          // bays across the river
  const bayX = i => -RX + (i + 0.5) * PITCH, pierX = j => -RX + j * PITCH;
  const BED = -2.2, FOOT = 0.4, DECK0 = 5.4, DECK = 6.2, BANK = 2.0;
  const ZUP = -8, ZDN = 6, GATEZ = 6.15;

  // ---------------- materials ----------------
  const brick = new THREE.MeshStandardMaterial({ map: brickTexture('#d79a5e', '#efd8b0', 3), roughness: 0.9 });
  const brick2 = new THREE.MeshStandardMaterial({ map: brickTexture('#cf8f55', '#e9cfa2', 7), roughness: 0.9 });
  const stoneM = kit.mat(0xc9bda6), stoneDk = kit.mat(0xa99c86), tileM = kit.mat(0x2f9fb0, { roughness: 0.4 }), tileY = kit.mat(0xf0c548, { roughness: 0.5 });
  const shadeM = kit.mat(0x3a2a20);

  // ---------------- ground, banks, city ----------------
  kit.plane(scene, [3000, 3000], 0xb9a88a, [0, BED - 0.05, 0]);                      // river bed
  for (const s of [-1, 1]) {
    kit.box(scene, [900, BANK - BED, 3000], 0xe2d3b3, [s * (RX + 2 + 450), BED, 0]);   // bank ground
    kit.box(scene, [2.2, BANK - BED + 0.6, 3000], 0xb7a78c, [s * (RX + 1.1), BED, 0]); // embankment wall
    kit.box(scene, [10, 0.12, 3000], 0xd8c39c, [s * (RX + 7), BANK, 0]);               // promenade
  }
  const rC = rng(21), houseCols = [0xeedfc4, 0xe6d2b0, 0xf1e6d2, 0xdcc6a2];
  const houses = new THREE.Group(); scene.add(houses);
  for (const s of [-1, 1]) for (let x = 92; x < 330; x += 12) for (let z = -340; z < 330; z += 12) {
    if (z < -12 && z > -150 && x < 150) continue;                                    // gardens
    if (rC() > 0.7) continue;
    const w = 7 + rC() * 4, d = 7 + rC() * 4, h = 4 + rC() * 7;
    kit.box(houses, [w, h, d], houseCols[(rC() * 4) | 0], [s * x, BANK, z]);
    if (rC() < 0.08) { const dm = new THREE.Mesh(new THREE.SphereGeometry(w * 0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), rC() < 0.5 ? tileM : kit.mat(0xe6d2b0)); dm.position.set(s * x, BANK + h, z); dm.castShadow = true; houses.add(dm); }
  }
  // far snowy mountains (upstream, -z)
  for (let k = 0; k < 7; k++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xa89b8a)); m.material.flatShading = true;
    m.scale.set(150 + k * 13, 90 + (k % 3) * 30, 90); m.position.set(-520 + k * 170, -10, -760 - (k % 2) * 60); scene.add(m);
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xffffff)); cap.scale.set(m.scale.x * 0.42, m.scale.y * 0.35, m.scale.z * 0.45);
    cap.position.set(m.position.x, m.position.y + m.scale.y * 0.72, m.position.z); scene.add(cap);
  }
  // promenade trees (both banks)
  const rT = rng(9), trees = [];
  for (const s of [-1, 1]) for (let z = -160; z < 220; z += 7) { if (Math.abs(z) < 12) continue; trees.push(kit.tree(scene, [s * (RX + 9 + rT() * 2), BANK, z + rT() * 2], 1.1 + rT() * 0.5)); }

  // upstream gardens + irrigation channels
  const gardenM = kit.mat(0x86c26a, { unique: true }), gardenTreeM = kit.mat(0x6faa55, { unique: true });
  const green = new THREE.Color(0x86c26a), brown = new THREE.Color(0xc4a56a), tgreen = new THREE.Color(0x6faa55), tbrown = new THREE.Color(0xa88a4e);
  const gardenTrees = [], channels = [];
  const chanM = kit.mat(0x5fb0d6, { roughness: 0.3, emissive: 0x2a6f99, emissiveIntensity: 0.2 });
  for (const s of [-1, 1]) for (let j = 0; j < 10; j++) {
    const z = -20 - j * 12;
    for (let i = 0; i < 6; i++) {
      const x = s * (76 + i * 12);
      kit.box(scene, [10, 0.25, 9], 0, [x, BANK, z - 6], { material: gardenM });
      for (let q = 0; q < 2; q++) { const tr = kit.tree(scene, [x + (q ? 2.5 : -2.5), BANK + 0.2, z - 6 + (q ? -2 : 2)], 0.8); tr.children[1].material = gardenTreeM; gardenTrees.push(tr); }
    }
    const ch = kit.box(scene, [1, 0.18, 1.2], 0, [0, BANK + 0.02, z], { material: chanM }); ch.castShadow = false;
    ch.userData = { s, z }; channels.push(ch);
  }

  // ---------------- water ----------------
  const wM = (c) => kit.mat(c, { roughness: 0.3, metalness: 0.1, unique: true });
  const upW = new THREE.Mesh(new THREE.PlaneGeometry(2 * RX, 1200), wM(0x6fb3d2)); upW.rotation.x = -Math.PI / 2; upW.position.set(0, 0, GATEZ - 600); upW.receiveShadow = true; scene.add(upW);
  const dnW = new THREE.Mesh(new THREE.PlaneGeometry(2 * RX, 1200), wM(0x6fb3d2)); dnW.rotation.x = -Math.PI / 2; dnW.position.set(0, 0, GATEZ + 600); dnW.receiveShadow = true; scene.add(dnW);
  // spill sheets in the channels between the stepped piers (visible once the gates are cracked open)
  const spillM = kit.mat(0x86c3dc, { roughness: 0.25, unique: true });
  const spills = [];
  for (let i = 0; i < NB; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(AW, 1), spillM); m.visible = false; scene.add(m); spills.push(m); }
  // levels over time
  const lvl = (t) => {
    let up, dn;
    if (t < T0(1)) up = dn = 0.6;
    else if (t < T0(2)) up = dn = -0.8;
    else if (t < T0(3)) up = dn = lerp(-0.8, 1.5, prog(t, T0(2) + 0.4, 2.2));
    else if (t < T0(4)) up = dn = lerp(1.5, -0.9, prog(t, T0(3), 2.0));
    else if (t < T0(6)) up = dn = lerp(-0.9, -1.7, prog(t, T0(4) + 0.3, 2.0));
    else { up = lerp(-1.7, 0.1, prog(t, T0(6) + 0.6, 2.4)); dn = t < T0(8) ? -1.7 : lerp(-1.7, -1.35, prog(t, T0(8), 1)); }
    return { up, dn };
  };
  // foam streaks (instanced), advected downstream; flow speed varies by sentence
  const speedAt = t => (t < T0(1) ? 7 : t < T0(2) ? 2.5 : t < T0(3) ? lerp(2.5, 11, prog(t, T0(2) + 0.4, 1.5)) : t < T0(4) ? 6 : t < T0(6) ? 1.6 : t < T0(8) ? 1.0 : 2.2);
  const flowTab = [0]; for (let k = 1; k <= Math.ceil(DUR * 20) + 2; k++) flowTab.push(flowTab[k - 1] + speedAt((k - 0.5) / 20) / 20);
  const flowAt = t => { const k = clamp(t * 20, 0, flowTab.length - 2), i = Math.floor(k); return lerp(flowTab[i], flowTab[i + 1], k - i); };
  const NF = 1400, foam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.04, 1), kit.mat(0xf4fbff, { emissive: 0xffffff, emissiveIntensity: 0.2 }), NF);
  foam.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(foam);
  const rF = rng(33), foamD = [];
  for (let i = 0; i < NF; i++) foamD.push({ x: -RX + 1 + rF() * (2 * RX - 2), z0: -150 + rF() * 300, len: 1.2 + rF() * 2.6, w: 0.12 + rF() * 0.2, ph: rF() * 6 });
  const inChannel = x => { const k = (x + RX) / PITCH - 0.5, i = Math.round(k); return i >= 0 && i < NB && Math.abs(x - bayX(i)) < AW / 2 - 0.2; };
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  let spillOn = 0;
  const updFoam = (t, L) => {
    const f = flowAt(t);
    for (let i = 0; i < NF; i++) {
      const d = foamD[i]; let z = -150 + ((((d.z0 + 150) + f * (0.8 + (i % 5) * 0.1)) % 300) + 300) % 300;
      let y, show = true, sc = 1;
      if (z > ZUP - 2 && z < 16) { show = inChannel(d.x); }
      if (z < GATEZ) y = L.up; else if (z < 15) { y = spillOn > 0 ? lerp(L.up, L.dn, (z - GATEZ) / (15 - GATEZ)) : L.dn; if (!spillOn && z < 7) show = false; } else y = L.dn;
      if (z > GATEZ - 3 && z < GATEZ && L.up > L.dn + 0.5 && !spillOn) show = false;
      _p.set(d.x + Math.sin(t * 1.3 + d.ph) * 0.3, y + 0.03, z); _s.set(show ? d.w : 0, 1, show ? d.len * sc : 0);
      _m4.compose(_p, _q, _s); foam.setMatrixAt(i, _m4);
    }
    foam.instanceMatrix.needsUpdate = true;
  };

  // ---------------- naive bridge (S1-S3) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  kit.box(naive, [132, 1.2, 8], 0, [0, 3.6, 0], { material: stoneM });
  for (const x of [-40, -20, 0, 20, 40]) kit.box(naive, [3.4, 3.6 - BED, 3.4], 0, [x, BED, 0], { material: stoneDk });
  for (const s of [-1, 1]) kit.box(naive, [132, 0.8, 0.4], 0xb5a68c, [0, 4.8, s * 3.8]);
  const naivePiers = naive.children.slice(1, 6);
  const splashM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 }), splashes = [];
  for (const x of [-40, -20, 0, 20, 40]) for (let q = 0; q < 6; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + (q % 3) * 0.2, 0), splashM); m.userData = { x, q }; m.visible = false; scene.add(m); splashes.push(m); }

  // ---------------- Khaju Bridge ----------------
  const bridge = new THREE.Group(); scene.add(bridge);
  const base = new THREE.Group(); bridge.add(base);       // footings + downstream steps
  const lower = new THREE.Group(); bridge.add(lower);     // lower arcade walls + corridor + deck slab
  const steps = [];
  for (let j = 1; j < NB; j++) {
    const x = pierX(j), w = PITCH - AW;
    kit.box(base, [w, FOOT - BED, ZDN + 1 - ZUP], 0, [x, BED, (ZUP + ZDN + 1) / 2], { material: stoneM });
    const nose = kit.box(base, [w * 0.72, FOOT - BED, w * 0.72], 0, [x, BED, ZUP], { material: stoneM }); nose.rotation.y = Math.PI / 4;
    for (let k = 0; k < 4; k++) { const top = FOOT - 0.55 * (k + 1); steps.push(kit.box(base, [w + 0.3, top - BED, 2], 0, [x, BED, ZDN + 2 + 2 * k], { material: k % 2 ? stoneDk : stoneM })); }
  }
  const arches = []; for (let i = 0; i < NB; i++) arches.push({ cx: bayX(i), w: AW, ys: FOOT - BED + 2.2, h: 1.6 });
  for (const [z0, dep, m] of [[ZUP + 2, -1.3 - (ZUP + 2), brick], [1.3, ZDN - 1.3, brick2]]) arcadeWall(lower, { x0: -66, x1: 66, y: BED, H: DECK0 - BED, z0, depth: dep, arches, material: m });
  kit.box(lower, [128, 0.3, 2.6], 0, [0, FOOT, 0], { material: stoneDk });                  // corridor floor
  const deck = kit.box(lower, [132, DECK - DECK0, 13], 0, [0, DECK0, 0], { material: stoneM });
  for (const s of [-1, 1]) kit.box(lower, [132, 0.35, 0.12], 0, [0, DECK0 + 0.1, s * 6.55], { material: tileM });
  for (const s of [-1, 1]) kit.box(lower, [4, DECK - BED, 13], 0, [s * 64, BED, 0], { material: stoneM });  // abutments
  // approach ramps from deck down to the banks
  for (const s of [-1, 1]) { const r = kit.box(scene, [17, 0.8, 12], 0, [s * 74.3, (DECK + BANK) / 2 - 0.4, 0], { material: stoneM }); r.rotation.z = -s * Math.atan2(DECK - BANK, 16.6); }
  // parapets on the plain top deck (before the galleries)
  const parapets = new THREE.Group(); bridge.add(parapets);
  for (const s of [-1, 1]) kit.box(parapets, [132, 0.9, 0.5], 0, [0, DECK, s * 6.2], { material: brick });
  // sluice gates (wooden), one per bay on the downstream face
  const gateM = kit.mat(0x7a5232), gateBand = kit.mat(0x3d2a1a), gates = [];
  for (let i = 0; i < NB; i++) {
    const g = new THREE.Group(); g.position.set(bayX(i), 0, GATEZ + 0.15); bridge.add(g);
    kit.box(g, [AW + 0.3, 1.4 - BED, 0.3], 0, [0, BED, 0], { material: gateM });
    for (let k = 0; k < 3; k++) kit.box(g, [AW + 0.34, 0.18, 0.34], 0, [0, BED + 0.6 + k * 1.2, 0], { material: gateBand });
    g.visible = false; gates.push(g);
  }
  // upper galleries (S9): outer + inner arcade walls, raised floor, roof, each side
  const gal = new THREE.Group(); gal.position.y = DECK; bridge.add(gal);
  const garches = []; for (let i = 0; i < NB; i++) garches.push({ cx: bayX(i), w: 2.4, ys: 1.9, h: 1.0 });
  for (const s of [-1, 1]) {
    kit.box(gal, [132, 0.4, 2.5], 0, [0, 0, s * 5.25], { material: stoneDk });
    arcadeWall(gal, { x0: -66, x1: 66, y: 0.4, H: 3.6, z0: s > 0 ? 5.7 : -6.5, depth: 0.8, arches: garches, material: brick });
    arcadeWall(gal, { x0: -66, x1: 66, y: 0.4, H: 3.6, z0: s > 0 ? 4.0 : -4.4, depth: 0.4, arches: garches, material: brick2 });
    kit.box(gal, [132, 0.45, 2.9], 0, [0, 4.0, s * 5.25], { material: stoneM });
    kit.box(gal, [132, 0.3, 0.1], 0, [0, 3.3, s * 6.55], { material: tileM });
  }
  // central pavilion (two octagonal halves pushing out of each face) (S13)
  const pav = new THREE.Group(); pav.position.y = DECK; bridge.add(pav);
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 7.2, 8, 1, false, Math.PI / 8), brick); o.position.set(0, 3.6, s * 6.4); o.castShadow = o.receiveShadow = true; pav.add(o);
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.5, 8, 1, false, Math.PI / 8), stoneM); rf.position.set(0, 7.45, s * 6.4); rf.castShadow = true; pav.add(rf);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(4.66, 4.66, 0.5, 8, 1, false, Math.PI / 8), tileM); band.position.set(0, 6.3, s * 6.4); pav.add(band);
    for (let k = 0; k < 8; k++) {   // dark arched recesses on the faces
      const a = k * Math.PI / 4, r = 4.3; if (Math.cos(a) * s < -0.3) continue;
      const rec = kit.box(pav, [2.0, 3.6, 0.3], 0, [Math.sin(a) * r, 1.0, s * 6.4 + Math.cos(a) * r], { material: shadeM }); rec.rotation.y = a;
      const tl = kit.box(pav, [2.4, 0.4, 0.32], 0, [Math.sin(a) * (r + 0.05), 4.8, s * 6.4 + Math.cos(a) * (r + 0.05)], { material: tileY }); tl.rotation.y = a;
    }
  }
  // lanterns in the lower arches (evening)
  const lanternM = kit.mat(0xffd27a, { unique: true, emissive: 0xffb347, emissiveIntensity: 0 });
  const lanterns = [];
  for (let i = 0; i < NB; i++) for (const z of [-5.6, 5.6]) { const l = kit.box(bridge, [0.35, 0.45, 0.35], 0, [bayX(i), 3.55, z], { material: lanternM }); l.castShadow = false; lanterns.push(l); }

  const PERCH_J = 13;
  // ---------------- people, carts ----------------
  const pp = (x, y, z, s = 1) => kit.person(scene, [x, y, z], s);
  // hook: crowd stuck on the left bank promenade, and on the right bank
  const rP = rng(5), bankCrowd = [];
  for (let i = 0; i < 90; i++) { const s = i < 70 ? -1 : 1; const p = pp(s * (RX + 1.8 + rP() * 3.8), BANK, (i < 70 ? -46 + rP() * 92 : -10 + rP() * 20)); p.userData = { ph: rP() * 6, z0: p.position.z, v: (rP() - 0.5) * 1.6 }; bankCrowd.push(p); }
  // walkers on the plain/top deck (centre lane early, galleries later)
  const deckW = [];
  for (let i = 0; i < 26; i++) { const p = pp(0, DECK, 0); p.userData = { x0: -60 + ((i * 47) % 120), v: (i % 2 ? 1 : -1) * (1.1 + (i % 4) * 0.25), lane: i % 2 ? 1 : -1, ph: i * 1.7 }; p.visible = false; deckW.push(p); }
  const galW = [];
  for (let i = 0; i < 64; i++) { const p = pp(0, DECK + 0.4, 0); p.userData = { x0: -62 + ((i * 41.3) % 124), v: (i % 2 ? 1 : -1) * (1.0 + (i % 3) * 0.3), s: i % 2 ? 1 : -1, ph: i * 1.3 }; p.visible = false; galW.push(p); }
  const carts = [];
  const cartCols = [0xb5653a, 0x9a7a55, 0xc98d4a, 0x7d5a3c];
  for (let i = 0; i < 8; i++) { const c = cart(kit, scene, cartCols[i % 4]); c.g.visible = false; carts.push({ c, x0: -60 + i * 16, v: (i % 2 ? 1 : -1) * 3.2, z: i % 2 ? -1.8 : 1.8 }); }
  // corridor strollers (lower level)
  const corW = [];
  for (let i = 0; i < 22; i++) { const p = pp(0, FOOT + 0.3, 0); p.userData = { x0: -60 + ((i * 37) % 120), v: (i % 2 ? 1 : -1) * (0.9 + (i % 3) * 0.25), z: i % 2 ? -0.85 : 0.85, ph: i * 2.1 }; p.visible = false; corW.push(p); }
  // people sitting on the downstream steps
  const sitters = [];
  for (let j = 1; j < NB; j++) for (let q = 0; q < 2; q++) {
    if ((j * 7 + q * 3) % 5 === 0 || j === PERCH_J || j === PERCH_J - 1) continue;
    const k = (j + q) % 2 ? 1 : 2, top = FOOT - 0.55 * (k + 1);
    const p = pp(pierX(j) + (q ? 0.55 : -0.55), top, ZDN + 2 + 2 * k - 0.3, 0.95); p.scale.y = 0.62; p.userData = { ph: j * 1.3 + q }; p.visible = false; sitters.push(p);
  }
  // singers in the lower corridor near the centre (S15+)
  const SING_X = bayX(13) - PITCH / 2;      // pier between bay 12 and 13 (centre of a corridor stretch)
  const singers = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const p = pp(SING_X + PITCH / 2 + Math.cos(a) * 1.6, FOOT + 0.3, Math.sin(a) * 0.9); p.userData = { ph: i * 0.7 }; p.visible = false; singers.push(p); }
  const noteM = kit.mat(0xfff1c2, { emissive: 0xffd27a, emissiveIntensity: 0.6 });
  const notes = []; for (let i = 0; i < 10; i++) { const n = note(scene, noteM); n.visible = false; notes.push(n); }

  // ---------------- Gus ----------------
  const GS = 1.0;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const heat = []; const heatM = kit.mat(0xfff3d6, { transparent: true, opacity: 0.55, unique: true });
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 4, 12, Math.PI), heatM); m.visible = false; scene.add(m); heat.push(m); }
  const sweat = []; const sweatM = kit.mat(0x7fd0ff, { emissive: 0x3aa0e0, emissiveIntensity: 0.4 });
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), sweatM); m.scale.y = 1.5; m.visible = false; scene.add(m); sweat.push(m); }
  const GAG = V3(bayX(14), DECK, 0.5), ARCH_IN = V3(bayX(14), 2.42, 6.3);
  const PERCH = V3(pierX(PERCH_J) + 0.2, FOOT - 0.55, ZDN + 2 + 0.2);   // top of first downstream step
  const GUS_END = PERCH.clone();

  // ---------------- overlays ----------------
  const L = {
    flood: kit.label(scene, 'SPRING FLOOD', [0, 0, 0], 1), base: kit.label(scene, 'STEPPED BASE', [0, 0, 0], 1), gates: kit.label(scene, 'SLUICE GATES', [0, 0, 0], 1),
    dam: kit.label(scene, 'DAM', [0, 0, 0], 1), both: kit.label(scene, 'BRIDGE + DAM', [0, 0, 0], 1), levels: kit.label(scene, '2 LEVELS', [0, 0, 0], 1),
    pav: kit.label(scene, 'PAVILION', [0, 0, 0], 1), len: kit.label(scene, '≈ 130 m', [0, 0, 0], 1), arches: kit.label(scene, '20+ ARCHES', [0, 0, 0], 1),
    title: kit.label(scene, 'KHAJU BRIDGE', [0, 0, 0], 1), sub: kit.label(scene, 'Isfahan, Iran', [0, 0, 0], 1, { weight: 700 }),
  };
  const B = {
    cross: kit.bubble(scene, 'How do we cross?', [0, 0, 0], 1), move: kit.bubble(scene, 'Move!', [0, 0, 0], 1), lane: kit.bubble(scene, 'My lane!', [0, 0, 0], 1),
    hot: kit.bubble(scene, 'Too hot!', [0, 0, 0], 1), shade: kit.bubble(scene, 'Shade!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1),
  };
  Object.values(L).concat(Object.values(B)).forEach(o => { o.userData.aspect = o.scale.x / o.scale.y; o.visible = false; });
  // measuring line for S14
  const meas = kit.rod(scene, [-64, DECK + 12, 8], [64, DECK + 12, 8], 0.18, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.5 }); meas.visible = false;
  const archGlow = []; const glowM = kit.mat(0xffe08a, { emissive: 0xffc24a, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 });
  for (let i = 0; i < NB; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(AW, 2.8), glowM); m.position.set(bayX(i), 2.6 - 1.0, ZDN + 0.02); m.visible = false; scene.add(m); archGlow.push(m); }

  // ---------------- helpers ----------------
  const pk = (t, t0, dur = 0.4) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const flapRest = () => gus.children.forEach(o => { if (o.userData.side) o.rotation.x = 1.3 * o.userData.side; });

  // ---------------- timeline ----------------
  let gusEndRot = 0;
  on(t => {
    // light: evening in S15, golden from S16
    const eve = inS(t, 15) ? prog(t, T0(15), 1.2) : 0, gold = prog(t, T0(16) - 0.2, 1.4);
    setGolden(Math.max(eve * 0.85, gold));
    hemi.intensity = (1.5 - 0.5 * Math.max(eve * 0.85, gold)) * (1 - 0.35 * eve);
    sun.intensity = 2.6 * (1 - 0.45 * eve);
    lanternM.emissiveIntensity = Math.max(eve, gold * 0.8) * (1.6 + 0.3 * Math.sin(t * 7));

    // water
    const Lv = lvl(t); upW.position.y = Lv.up; dnW.position.y = Lv.dn;
    spillOn = t >= T0(8) ? 1 : 0;
    spills.forEach((m, i) => { m.visible = spillOn > 0; if (!m.visible) return; const a = V3(bayX(i), Lv.up, GATEZ + 0.3), b = V3(bayX(i), Lv.dn, 15); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.y = a.distanceTo(b); m.rotation.set(-Math.PI / 2 + Math.atan2(a.y - b.y, b.z - a.z), 0, 0); });
    updFoam(t, Lv);

    // gardens: green -> brown in S4, back to green with channels in S7
    const dry = inS(t, 4) || inS(t, 5) || inS(t, 6) ? prog(t, T0(4) + 0.8, 2.2) : 0;
    const wet = t >= T0(7) ? prog(t, T0(7) + 0.4, 2.4) : 0;
    const dk = (t >= T0(4) && t < T0(7)) ? dry : (t >= T0(7) ? 1 - wet : 0);
    gardenM.color.copy(green).lerp(brown, dk); gardenTreeM.color.copy(tgreen).lerp(tbrown, dk);
    gardenTrees.forEach((tr, k) => { tr.rotation.z = dk * 0.25 * ((k % 2) ? 1 : -1); tr.scale.setScalar(0.8 * (1 - 0.2 * dk)); });
    channels.forEach((ch, k) => { const g = t >= T0(7) ? prog(t, T0(7) + 0.1 + (k % 10) * 0.1, 1.6, ease.out) : 0; ch.visible = g > 0.01; const len = 70 * g; ch.scale.x = Math.max(0.01, len); ch.position.set(ch.userData.s * (RX + 2 + len / 2), BANK + 0.02, ch.userData.z); });

    // naive bridge: pops up in S1, piers shake in S2, sinks away in S3
    const nUp = prog(t, T0(1) + 0.1, 0.9, ease.back), nDown = prog(t, T0(3) + 0.1, 0.9, ease.in);
    naive.visible = t >= T0(1) && t < T0(3) + 1.0;
    naive.position.y = (1 - nUp) * -12 - nDown * 14;
    naive.rotation.z = inS(t, 2) ? Math.sin(t * 30) * 0.004 * prog(t, T0(2) + 1.2, 1) : 0;
    naivePiers.forEach((p, k) => (p.position.x = [-40, -20, 0, 20, 40][k] + (inS(t, 2) ? Math.sin(t * 40 + k) * 0.12 * prog(t, T0(2) + 1.2, 1) : 0)));

    splashes.forEach(m => { const { x, q } = m.userData; m.visible = inS(t, 2) && t > T0(2) + 1.0; if (!m.visible) return; const u = ((t - T0(2)) * 1.6 + q / 6) % 1; m.position.set(x + (q - 2.5) * 0.7, Lv.up + Math.sin(u * Math.PI) * 2.2, -1.8 - u * 1.2); m.scale.setScalar(0.4 + Math.sin(u * Math.PI)); m.rotation.set(t * 3 + q, t * 2, 0); });
    // Khaju: base rises in S3, lower level grows right after
    const bUp = prog(t, T0(3) + 0.5, 1.4, ease.out), lUp = prog(t, T0(3) + 1.3, 1.6, ease.out);
    bridge.visible = t >= T0(3) + 0.4;
    base.position.y = (1 - bUp) * -6; lower.scale.y = Math.max(0.001, lUp);
    parapets.visible = t < T0(9) + 0.8; parapets.scale.y = Math.max(0.01, lUp);
    // gates: drop in S5, closed through S7, then cracked open (lifted 1 m) for the spill
    gates.forEach((g, i) => {
      if (t < T0(5) + 0.3) { g.visible = false; return; }
      g.visible = true; const k = prog(t, T0(5) + 0.4 + Math.abs(i - 11) * 0.06, 0.6, ease.in);
      g.position.y = (1 - k) * 9 + (t >= T0(8) ? 1.0 * prog(t, T0(8), 0.8) : 0) + (inS(t, 6) ? -Math.abs(Math.sin(t * 9 + i)) * 0.02 : 0);
    });
    // galleries rise in S9, pavilion in S13
    const gUp = t >= T0(9) ? prog(t, T0(9) + 0.6, 1.5, ease.out) : 0;
    gal.visible = gUp > 0.001; gal.scale.y = Math.max(0.001, gUp);
    const pUp = t >= T0(13) ? prog(t, T0(13) + 0.3, 1.4, ease.back) : 0;
    pav.visible = pUp > 0.001; pav.scale.set(1, Math.max(0.001, pUp), 1);

    // bank crowd (hook): shuffling, bobbing; gone once the real bridge opens
    bankCrowd.forEach((p, n) => { p.visible = t < T0(8); const u = p.userData; p.position.z = u.z0 + Math.sin(t * 0.9 + u.ph) * 1.2 + u.v * Math.sin(t * 0.5 + u.ph) * 2; p.position.y = BANK + Math.abs(Math.sin(t * 6 + u.ph)) * 0.12; });
    // deck walkers: on the naive bridge (S1-S2) and jammed top deck (S8), then walking in the galleries
    deckW.forEach((p, n) => {
      const u = p.userData; const onNaive = t >= T0(1) + 0.6 && t < T0(3), jam = t >= T0(8) && t < T0(9) + 1.6;
      p.visible = onNaive || jam || (t >= T0(9) + 1.6 && t < T0(16) && n % 3 === 0);
      if (!p.visible) return;
      const sp = jam ? 0.35 : 1;
      const x = wrap(u.x0 + u.v * t * sp, -60, 60);
      const y = onNaive ? 4.8 + naive.position.y : DECK;
      const z = onNaive ? u.lane * 1.8 : (jam ? u.lane * (0.5 + (n % 5) * 0.8) : u.lane * 3.2);
      p.position.set(x, y + Math.abs(Math.sin(t * 7 + u.ph)) * 0.1, z);
    });
    galW.forEach(p => { const u = p.userData; p.visible = t >= T0(9) + 1.4; if (!p.visible) return; p.position.set(wrap(u.x0 + u.v * t, -62, 62), DECK + 0.4 + Math.abs(Math.sin(t * 7 + u.ph)) * 0.08, u.s * 5.1); });
    carts.forEach((c, n) => {
      const jam = t >= T0(8) && t < T0(9) + 1.6; c.c.g.visible = t >= T0(8) && t < T0(16);
      if (!c.c.g.visible) return;
      const sp = jam ? 0.12 : 1, x = wrap(c.x0 + c.v * t * sp, -58, 58);
      c.c.g.position.set(x, DECK, jam ? c.z * 0.6 + Math.sin(t * 2 + n) * 0.3 : c.z); c.c.g.rotation.y = (c.v > 0 ? 0 : Math.PI) + (jam ? Math.sin(t * 3 + n) * 0.25 : 0);
      c.c.wheels.forEach(w => (w.rotation.y = x * 1.6)); c.c.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * (jam ? 4 : 9) + k * Math.PI / 2) * 0.45));
    });
    corW.forEach(p => { const u = p.userData; p.visible = t >= T0(10) && t < T0(16); if (!p.visible) return; p.position.set(wrap(u.x0 + u.v * t, -60, 60), FOOT + 0.3 + Math.abs(Math.sin(t * 7 + u.ph)) * 0.08, u.z); });
    sitters.forEach((p, n) => { p.visible = t >= T0(12) + 0.3; if (!p.visible) return; const k = pk(t, T0(12) + 0.3 + (n % 12) * 0.08, 0.4); p.scale.set(0.95 * k, 0.62 * k, 0.95 * k); p.rotation.z = Math.sin(t * 2 + p.userData.ph) * 0.06; p.visible = k > 0.01; });
    singers.forEach(p => { p.visible = t >= T0(15); if (!p.visible) return; p.position.y = FOOT + 0.3 + Math.abs(Math.sin(t * 4 + p.userData.ph)) * 0.18; p.rotation.y = t * 0.3; });
    notes.forEach((n, i) => {
      n.visible = t >= T0(15) + 0.5;
      if (!n.visible) return;
      const u = ((t - T0(15)) * 0.45 + i / notes.length) % 1;
      n.position.set(SING_X + PITCH / 2 + Math.sin(i * 2.3 + t) * 1.8, FOOT + 2.2 + u * 3.2, Math.cos(i * 1.7) * 0.8 + (i % 3 === 0 ? 2.5 * u : 0));
      n.scale.setScalar(0.8 * Math.sin(u * Math.PI) + 0.05); n.lookAt(camera.position);
    });

    // S14: measuring line + arches light up one by one
    const mOn = inS(t, 14); meas.visible = mOn; if (mOn) { const k = prog(t, T0(14) + 0.3, 2.0, ease.out); meas.scale.y = Math.max(0.01, 128 * k); }
    archGlow.forEach((m, i) => { m.visible = inS(t, 14) && t > wt(/twenty|20/i, 14, 3.5) - 0.8 + i * 0.05; });

    // Gus: gag (S11) then final perch (S17)
    let gp = null, flap = false, rotY = 0;
    heat.forEach(h => (h.visible = false)); sweat.forEach(s => (s.visible = false));
    if (inS(t, 11)) {
      const tA = T0(11), tFly = T0(11) + D(11) * 0.58;
      if (t < tA + 0.9) { const k = prog(t, tA, 0.9, ease.out); gp = V3(GAG.x + lerp(-12, 0, k), GAG.y + lerp(7, 0, k), GAG.z + lerp(6, 0, k)); flap = k < 0.98; rotY = 0.6; }
      else if (t < tFly) {
        gp = GAG.clone(); rotY = 0.6 + Math.sin(t * 3) * 0.1;
        gp.y += Math.abs(Math.sin(t * 14)) * 0.08;                  // panting bob
        heat.forEach((h, i) => { h.visible = true; const u = ((t - tA) * 0.8 + i / heat.length) % 1; h.position.set(GAG.x - 1.6 + (i % 3) * 1.6, DECK + 0.3 + u * 3, GAG.z - 1.2 + (i % 2)); h.rotation.set(0, Math.PI / 2 + 0.3, Math.sin(t * 6 + i) * 0.3); h.scale.setScalar(0.6 + u); });
        sweat.forEach((s, i) => { s.visible = true; const u = ((t - tA) * 1.6 + i / 4) % 1; s.position.set(GAG.x + 0.6 + (i % 2 ? 0.3 : -0.3), GAG.y + 1.4 - u * 1.3, GAG.z + (i < 2 ? 0.35 : -0.35) * (1 + u)); });
      } else {
        const k = prog(t, tFly, T1(11) - tFly - 1.0, ease.inOut);
        const a = GAG.clone(), b = ARCH_IN.clone(), c = V3(GAG.x, DECK + 3, 9);
        gp = a.clone().multiplyScalar((1 - k) * (1 - k)).add(c.clone().multiplyScalar(2 * k * (1 - k))).add(b.clone().multiplyScalar(k * k));
        flap = k < 0.99; rotY = k < 0.99 ? -Math.PI / 2 + 0.3 : -1.28 + Math.sin(t * 2) * 0.12;
      }
      gus.rotation.z = 0;
    }
    if (t >= T0(17) - 0.01) { gp = GUS_END.clone(); flap = false; rotY = gusEndRot + Math.sin(t * 1.8) * 0.1; gp.y += Math.abs(Math.sin(t * 2.4)) * 0.03; }
    gus.visible = !!gp;
    if (gp) { gus.position.copy(gp); gus.rotation.y = rotY; gus.userData.flap(t, flap); if (!flap) flapRest(); }
  });

  // ---------------- camera ----------------
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };

  // final shot: Gus front three-quarter on the step, camera pushing in from downstream, arches + crowd behind
  const GUS_NDC = 0.5, GUS_D0 = 7.8, GUS_D1 = 6.4, GA0 = -1.27, GA1 = -0.78;
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.6 * GS;
    const a = lerp(GA0, GA1, u), d = lerp(GUS_D0, GUS_D1, u);
    const back = V3(Math.sin(a), 0, Math.cos(a));
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.22 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  { const a = (GA0 + GA1) / 2, b = V3(Math.sin(a), 0, Math.cos(a)); const f = b.clone().applyAxisAngle(V3(0, 1, 0), 0.75); gusEndRot = Math.atan2(-f.z, f.x); }

  // post: screen-space labels and bubbles (kept out of the caption band, NDC -0.16..0.16)
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const DEBUG = true;
  const BAND_LO = -0.19, BAND_HI = 0.19;
  let cam_ = camera;
  const bubbleAt = (b, t, t0, t1, wp, cam, frac = 0.07, xmax = 0.5) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam);
    if (z > 1) { b.visible = false; return; }
    const h = frac * 2;
    if (y > BAND_LO - h && y < BAND_HI) y = (y > -0.1) ? BAND_HI + 0.02 : BAND_LO - h - 0.02;
    y = clamp(y, -0.92, 0.9 - h); x = clamp(x, -0.85, xmax);
    screenPlace(b, cam, x, y, frac, pk(t, t0));
  };
  const top = (o, t, t0, t1, frac = 0.085, oy = 0.74) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, 0, oy, frac, pk(t, t0)); };
  const post = (t, cam) => {
    cam_ = cam;
    if (t >= 0.5 && t < T0(1)) screenPlace(B.cross, cam, -0.55, 0.42, 0.07, pk(t, 0.5)); else B.cross.visible = false;
    top(L.flood, t, T0(2) + 1.6, T0(3)); top(L.base, t, T0(3) + 1.0, T0(4)); top(L.gates, t, T0(5) + 0.9, T0(6));
    top(L.dam, t, T0(6) + 1.2, T0(7)); top(L.both, t, T0(7) + 1.4, T0(8)); top(L.levels, t, wt(/levels/i, 9, 1.0), T0(10));
    top(L.pav, t, T0(13) + 1.0, T0(14)); top(L.len, t, wt(/hundred|130/i, 14, 2.0), T0(15)); top(L.arches, t, wt(/twenty|20/i, 14, 3.5), T0(15), 0.07, 0.42);
    if (t >= T0(8) + 0.8 && t < T0(9)) screenPlace(B.move, cam, -0.62, 0.5, 0.07, pk(t, T0(8) + 0.8)); else B.move.visible = false;
    if (t >= T0(8) + 1.8 && t < T0(9)) screenPlace(B.lane, cam, 0.12, 0.22, 0.06, pk(t, T0(8) + 1.8)); else B.lane.visible = false;
    const tFly = T0(11) + D(11) * 0.58;
    bubbleAt(B.hot, t, T0(11) + 1.0, tFly, GAG.clone().add(V3(0.4, 1.7, 0)), cam);
    bubbleAt(B.shade, t, T1(11) - 0.9, T0(12), ARCH_IN.clone().add(V3(0.6, 1.4, 0)), cam);
    top(L.title, t, T0(16) + 0.5, T0(17), 0.09, 0.74); top(L.sub, t, T0(16) + 1.0, T0(17), 0.065, 0.42);
    if (t >= T0(17) + 0.7) {
      const [hx] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam);
      screenPlace(B.next, cam, hx + 0.08, Math.min(ty - 0.04, -0.3), 0.07, pk(t, T0(17) + 0.7));
    } else B.next.visible = false;
    if (DEBUG && t >= T0(17)) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% top=${((1 - y1) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}% x=${((x0 + 1) * 50).toFixed(0)}-${((x1 + 1) * 50).toFixed(0)}%`); }
  };

  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const X = RX + 6;
  // S0 hook: fast low run along the left-bank crowd, flooded river on the right
  dir.follow(0, (t, u) => { const z = lerp(-44, 30, u); return { pos: [-X - 1.5, BANK + 2.2 + Math.sin(t * 2.6) * 0.25, z], look: [-RX + 8, BANK - 0.5, z + 9] }; });
  // S1 plain bridge pops up
  dir.follow(T0(1), orbitF(-10, 0, 0, 40, 30, 7, 4.5, 1.0, 0.2, 2));
  // S2 flood slams the piers: low by the water, close on a pier
  dir.follow(T0(2), (t, u) => { const k = K(u), x = lerp(-34, 12, k); return { pos: [x, 2.4 + Math.sin(t * 4) * 0.15, -9.5], look: [x + 9, 1.6, 0] }; });
  // S3 stepped base + arches rise: downstream, pushing toward the steps
  dir.follow(T0(3), (t, u) => { const k = K(u), x = lerp(-34, 4, k); return { pos: [x, lerp(4.5, 2.4, k), lerp(24, 17, k)], look: [x + 10, 1.2, 6] }; });
  // S4 summer: gardens drying on the upstream left bank, bridge behind
  dir.follow(T0(4), lin([-150, 22, -60], [-108, 12, -44], [-80, 2, -80], [-70, 2, -50]));
  // S5 close on the downstream face as the gates drop
  dir.follow(T0(5), lin([-16, 1.2, 15], [-2, 1.6, 13], [-10, 1.6, 6], [4, 1.6, 6]));
  // S6-S7 dam + irrigation: rise from upstream over the river, sweeping toward the left-bank gardens
  dir.follow(T0(6), lin([-34, 3.2, -30], [-12, 2.4, -20], [-14, 0.5, -6], [4, 0.8, -6]));
  dir.follow(T0(7), lin([-64, 13, -20], [-90, 8.5, -44], [-100, 2, -64], [-122, 2, -90]));
  // S8-S9 top deck jam, then galleries rise
  dir.follow(T0(8), (t, u) => {
    const k = K(clamp((t - T0(8)) / (T0(10) - T0(8))));
    return { pos: [lerp(-46, -10, k), lerp(9.5, 12.5, k), lerp(9, 15, k)], look: [lerp(-30, 6, k), DECK + 1.2, 0] };
  });
  // S10 through the lower corridor
  dir.follow(T0(10), (t, u) => { const x = lerp(-40, -8, K(u)); return { pos: [x, FOOT + 2.6, 0.0], look: [x + 8, FOOT + 1.5, 0.0] }; });
  // S11 Gus gag: close on the sunny deck, then follow him down to the arch
  dir.follow(T0(11), (t, u) => {
    const tFly = T0(11) + D(11) * 0.58;
    if (t < tFly) { const k = K(clamp((t - T0(11)) / (tFly - T0(11)))); return { pos: [GAG.x + lerp(6, 3.4, k), DECK + lerp(2.4, 1.6, k), GAG.z + lerp(2.6, 2.0, k)], look: [GAG.x, DECK + 0.8, GAG.z] }; }
    const k = K(clamp((t - tFly) / (T1(11) + 0.12 - tFly)));
    return { pos: [GAG.x + lerp(9, 3.5, k), lerp(8, 4.0, k), lerp(16, 10.5, k)], look: [GAG.x, lerp(4.5, 3.0, k), lerp(5, 6.3, k)] };
  });
  // S12 steps become seats: low along the steps
  dir.follow(T0(12), lin([-30, 1.2, 17.5], [-8, 1.6, 16.5], [-20, -0.6, 9], [2, -0.4, 9]));
  // S13 pavilion rises: orbit round the downstream half
  dir.follow(T0(13), orbitF(0, DECK, 6.4, 22, 17, 2, 6, 0.9, -0.4, 3));
  // S14 full length: high sweep along the downstream face
  dir.follow(T0(14), lin([-95, 22, 60], [40, 34, 92], [-20, 4, 0], [10, 4, 0]));
  // S15 evening: inside the corridor by the singers
  dir.follow(T0(15), (t, u) => { const k = K(u), bx = SING_X + PITCH / 2; return { pos: [bx + lerp(-0.9, 0.9, k), lerp(2.1, 1.7, k), lerp(5.6, 3.4, k)], look: [bx + lerp(-0.4, 0.4, k), FOOT + 1.4, 0] }; });
  // S16 golden hero shot
  dir.follow(T0(16), lin([58, 8, 40], [24, 4.5, 21], [0, 4, 2], [-10, 4, 0]));
  // S17 final
  dir.follow(T0(17), finalCam);

  dir.punch([T0(2) + 1.3, T0(3) + 1.0, T0(5) + 0.9, T0(6) + 1.2, T0(9) + 1.0, wt(/hundred|130/i, 14, 2.0), wt(/twenty|20/i, 14, 3.5), T0(16) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(1) + 0.1, T0(2) + 1.6, T0(3) + 1.0, T0(5) + 0.9, T0(6) + 1.2, T0(7) + 1.4, T0(8) + 0.8, T0(8) + 1.8, wt(/levels/i, 9, 1.0), T0(11) + 1.0, T1(11) - 0.9, T0(13) + 1.0, wt(/hundred|130/i, 14, 2.0), wt(/twenty|20/i, 14, 3.5), T0(16) + 0.5, T0(17) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(5) + 0.9 + i * 0.12, type: 'thud' });
  sfx.push({ t: T0(2) + 1.3, type: 'thud' }, { t: T0(3) + 0.6, type: 'thud' }, { t: T0(7) + 0.5, type: 'ding' }, { t: T0(13) + 0.6, type: 'ding' });

  // framing checks
  scene.updateMatrixWorld(true);
  const occ = []; [lower, base, gal, pav].forEach(g => g.traverse(x => x.isMesh && occ.push(x)));
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.6)) console.error(`khaju-bridge: blocked view in ${name}`); };
  const ff = finalCam(T0(17), 0).pos; chk('final', ff, [GUS_END.x, GUS_END.y + 0.6, GUS_END.z]);
  chk('gag', [GAG.x + 6, DECK + 2.4, GAG.z + 2.6], [GAG.x, DECK + 0.8, GAG.z]);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
