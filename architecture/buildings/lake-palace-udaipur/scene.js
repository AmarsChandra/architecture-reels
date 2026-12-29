// Lake Palace (Jag Niwas), Udaipur — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: the palace island sits at the origin in the lake. Water level y = 0 (WL), lakebed y = -6.
// The city shore runs along z = +150 (ghats step down into the water), the city fills z > 175.
// The dam closes the far end of the lake at z = -450. +x = east.
import { instBoxes, instGeo, withFollow, placeHud, local, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0xd93a5a, 0xf2a23a, 0x2f6fb3, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e];

  const BED = -6, PY = 2, SH = 5;            // lakebed, palace floor level, storey height
  const SHORE = 150, LAND = 2.5;             // shoreline z, land height
  const DAMZ = -450;

  // ---------------- materials ----------------
  const bedM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const landM = kit.mat(0xd8c7a4, { unique: true });
  const stepM = kit.mat(0xd9cdb6, { unique: true });
  const wallM = new THREE.MeshStandardMaterial({ color: 0xd9b27c, roughness: 0.75, flatShading: true });
  const trimM = new THREE.MeshStandardMaterial({ color: 0xe8c99a, roughness: 0.7 });
  const winM = kit.mat(0x4a3d36, { unique: true });
  const inlayDark = kit.mat(0x2b2b30, { unique: true });
  const hotC = new THREE.Color(0xff7a3a), sandC = new THREE.Color(0xd9b27c), whiteC = new THREE.Color(0xf6f3ec), trimSand = new THREE.Color(0xe8c99a);
  // procedural textures: wavelets on the water (scrolled every frame), cracked mud on the bed
  const canvasTex = (draw, rep) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); draw(g); const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep, rep); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx; };
  const waveTex = canvasTex(g => { g.fillStyle = '#4a9fc0'; g.fillRect(0, 0, 256, 256); const r = rng(11); for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256, w = 10 + r() * 26; g.strokeStyle = r() > 0.4 ? 'rgba(235,250,255,0.85)' : 'rgba(30,110,150,0.6)'; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4, x + w, y); g.stroke(); } }, 400);
  const mudTex = canvasTex(g => { g.fillStyle = '#b99a74'; g.fillRect(0, 0, 256, 256); const r = rng(12); g.strokeStyle = 'rgba(110,80,55,0.9)'; for (let i = 0; i < 40; i++) { let x = r() * 256, y = r() * 256; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); } }, 500);
  const waterM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: waveTex, roughness: 0.3, metalness: 0.1 });

  // ---------------- lakebed, water, land, ghats ----------------
  const flat = (w, d, x, y, z, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  bedM.map = mudTex; flat(5000, 5000, 0, BED, 0, bedM);
  const water = flat(5000, 5000, 0, 0, 0, waterM);
  // river channel (seen when the lake drains)
  const river = []; { const rm = kit.mat(0x4f9fbf, { roughness: 0.3 }); for (let k = 0; k < 30; k++) { const z = 120 - k * 20, x = 70 + 30 * Math.sin(k * 0.45); const m = flat(9, 22, x, BED + 0.08, z, rm); m.rotation.z = 0.3 * Math.cos(k * 0.45); river.push(m); } }
  // cracks on the dry bed (drought)
  const cracks = (() => { const r = rng(3), L = []; for (let i = 0; i < 3200; i++) { const x = (r() - 0.5) * 420, z = -200 + r() * 350; if (Math.abs(x) < 58 && Math.abs(z) < 48) continue; L.push({ p: [x, BED + 0.03, z], s: [3 + r() * 6, 0.05, 0.22], r: r() * Math.PI }); } return instBoxes(scene, kit.mat(0x7a5f45), L, false); })();
  // city land (south shore) + side shores
  kit.box(scene, [4000, LAND - BED, 2000], 0, [0, BED, SHORE + 25 + 1000], { material: landM });
  for (const sx of [-1, 1]) kit.box(scene, [2000, LAND + 4 - BED, 4000], 0, [sx * (620 + 1000), BED, 0], { material: landM });
  // ghats: steps from the promenade down to the lakebed
  for (let k = 0; k < 12; k++) kit.box(scene, [420, LAND - k * 0.72 - BED, 2.1], 0, [0, BED, SHORE + 24 - k * 2.0], { material: k % 2 ? stepM : landM });
  // little shrine-free kiosks on the ghats (plain pavilions)
  for (const x of [-120, -60, 60, 130]) { const g = new THREE.Group(); g.position.set(x, LAND, SHORE + 30); scene.add(g); for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) kit.box(g, [0.5, 4, 0.5], 0xf3ece0, [a, 0, b]); kit.box(g, [5.4, 0.5, 5.4], 0xf3ece0, [0, 4, 0]); const d = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf3ece0)); d.position.y = 4.5; g.add(d); }
  // the dam (S7 on)
  const dam = kit.box(scene, [1300, 1, 14], 0, [0, BED, DAMZ], { material: kit.mat(0xa89a86) });
  const damTop = kit.box(scene, [1300, 1.2, 15], 0, [0, BED, DAMZ], { material: kit.mat(0xc8bca8) });
  const butt = (() => { const L = []; for (let x = -640; x <= 640; x += 16) L.push({ p: [x, BED + 5, DAMZ + 8], s: [3, 10, 3] }); return instBoxes(scene, kit.mat(0x958774), L); })();
  // hills all round the lake
  { const r = rng(21), L = [], L2 = []; const cg = new THREE.ConeGeometry(1, 1, 7); cg.translate(0, 0.5, 0);
    for (let i = 0; i < 140; i++) { const a = r() * Math.PI * 2, R = 620 + r() * 900; const x = Math.sin(a) * R, z = Math.cos(a) * R * 0.9 - 100; const s = 120 + r() * 220, h = 70 + r() * 150; if (Math.abs(x) - s < 640 && z + s > DAMZ - 30 && z - s < 900) continue; (r() > 0.5 ? L : L2).push({ p: [x, BED, z], s: [s, h, s], r: r() * 6 }); }
    for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 1400, z = DAMZ - 260 - r() * 500; L.push({ p: [x, BED, z], s: [90 + r() * 70, 50 + r() * 70, 90 + r() * 70], r: r() * 6 }); }
    instGeo(scene, cg, kit.mat(0x9aa36e), L, false); instGeo(scene, cg, kit.mat(0xa9a079), L2, false); }

  // ---------------- city ----------------
  const LANEX = -30;
  { const r = rng(5), cols = [0xf6f1e6, 0xefe4cf, 0xe6eef2, 0xf2dcc0, 0xd9e6ea], M = cols.map(c => kit.mat(c)), lists = cols.map(() => []), wins = [], roofs = [];
    const cell = 15;
    for (let x = -600; x < 600; x += cell) for (let z = SHORE + 40; z < 900; z += cell) {
      const xc = x + cell / 2, zc = z + cell / 2;
      if (Math.abs(xc - LANEX) < 26 && zc < 620) continue;           // hook lane (built separately)
      if (Math.abs(xc - 40) < 34 && zc < 225) continue;              // the first shore palace
      if (r() > 0.9) continue;
      const w = cell * (0.7 + r() * 0.25), d = cell * (0.7 + r() * 0.25), h = 6 + Math.pow(r(), 1.6) * (zc < 300 ? 16 : 26);
      lists[Math.floor(r() * cols.length)].push({ p: [xc, LAND + h / 2, zc], s: [w, h, d] });
      roofs.push({ p: [xc, LAND + h + 0.4, zc], s: [w * 0.4, 0.8, d * 0.4] });
      if (zc < 420 && Math.abs(xc) < 260) for (let y = 2; y < h - 1; y += 3.2) for (let k = -1; k <= 1; k++) { wins.push({ p: [xc + k * w * 0.3, LAND + y, zc - d / 2 - 0.05], s: [1.0, 1.5, 0.1] }); wins.push({ p: [xc - w / 2 - 0.05, LAND + y, zc + k * d * 0.3], s: [0.1, 1.5, 1.0] }); wins.push({ p: [xc + w / 2 + 0.05, LAND + y, zc + k * d * 0.3], s: [0.1, 1.5, 1.0] }); }
    }
    lists.forEach((l, k) => instBoxes(scene, M[k], l)); instBoxes(scene, kit.mat(0xdccfb8), roofs, false); instBoxes(scene, winM, wins, false);
  }
  // hook lane: dense, colourful frontage on both sides, from z = 620 down to the ghats
  { const r = rng(41), cols = [0xf6f1e6, 0xf2dcc0, 0xe6eef2, 0xf0c9a0, 0xb9dbe6, 0xf3e3a8], W2 = [], AW = [], BAL = [], SHOP = [];
    const awnC = [0xd93a5a, 0x2f8fd6, 0xf2c14e, 0x3a9a6a, 0xe8762e, 0x8a4fb0], awnL = awnC.map(() => []);
    for (const sx of [-1, 1]) for (let z = SHORE + 40; z < 620; z += 9) {
      const h = 8 + Math.floor(r() * 4) * 3.2, x = LANEX + sx * 9.5, ci = Math.floor(r() * cols.length);
      kit.box(scene, [10, h, 9.05], 0, [x, LAND, z + 4.5], { material: kit.mat(cols[ci]) });
      const fx = LANEX + sx * 4.45;
      for (let y = 4.2; y < h - 1; y += 3.2) for (const dz of [2.2, 6.8]) W2.push({ p: [fx, LAND + y, z + dz], s: [0.12, 1.8, 1.3] });
      for (let y = 5; y < h - 1; y += 6.4) BAL.push({ p: [fx + sx * -0.5, LAND + y - 0.9, z + 4.5], s: [1.0, 0.25, 3.4] });
      awnL[Math.floor(r() * awnC.length)].push({ p: [fx - sx * 0.8, LAND + 2.8, z + 4.5], s: [1.6, 0.18, 7.6], r: 0 });
      SHOP.push({ p: [fx - sx * 0.06, LAND + 1.2, z + 4.5], s: [0.12, 2.4, 5.5] });
    }
    instBoxes(scene, winM, W2, false); instBoxes(scene, kit.mat(0xffffff), BAL, false); instBoxes(scene, kit.mat(0x6a4a32), SHOP, false);
    awnL.forEach((l, k) => instBoxes(scene, kit.mat(awnC[k]), l, false));
    // bunting across the lane
    const BU = []; for (let z = SHORE + 50; z < 600; z += 14) for (let k = 0; k < 9; k++) BU.push({ p: [LANEX - 4 + k, LAND + 9.5 - 0.6 * Math.sin(k / 8 * Math.PI), z], s: [0.6, 0.6, 0.06], r: 0 });
    instBoxes(scene, kit.mat(0xf2c14e), BU.filter((_, i) => i % 2), false); instBoxes(scene, kit.mat(0xd93a5a), BU.filter((_, i) => !(i % 2)), false);
  }
  // promenade trees
  { const L = []; for (let x = -400; x < 400; x += 16) if (Math.abs(x - 40) > 30 && Math.abs(x - LANEX) > 12) L.push({ p: [x, LAND, SHORE + 33 + (x % 3)], s: [1.5, 1.5, 1.5] });
    const tr = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tr.translate(0, 0.8, 0); const cr = new THREE.IcosahedronGeometry(1.3, 0); cr.translate(0, 2.4, 0);
    instGeo(scene, tr, kit.mat(0x8a6a4a), L); instGeo(scene, cr, kit.mat(0x6faa55), L); }

  // ---------------- the first idea: a palace on the shore (S1-S2) ----------------
  const SP = V3(40, LAND, 200);
  const shoreMat = new THREE.MeshStandardMaterial({ color: 0xd9b27c, roughness: 0.8, flatShading: true });
  const shorePal = new THREE.Group(); shorePal.position.copy(SP); scene.add(shorePal);
  kit.box(shorePal, [46, 14, 22], 0, [0, 0, 0], { material: shoreMat });
  kit.box(shorePal, [48, 1, 24], 0, [0, 14, 0], { material: trimM });
  { const L = []; for (let y = 3; y < 13; y += 5) for (let x = -20; x <= 20; x += 4) L.push({ p: [x, y, -11.05], s: [1.6, 2.6, 0.12] }); instBoxes(shorePal, winM, L, false); }
  const shoreCrowd = []; { const r = rng(12); for (let k = 0; k < 46; k++) { const p = local(kit, scene, [0, 0, 0], CLOTH[k % CLOTH.length], 1.0); shoreCrowd.push({ p, x0: SP.x - 30 + r() * 60, z: SP.z - 14 - r() * 8, v: (r() > 0.5 ? 1 : -1) * (1.2 + r() * 1.3), ph: r() * 9 }); } }
  const carts = []; { for (let k = 0; k < 6; k++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [3.2, 1.0, 1.8], 0, [0, 0.7, 0], { material: kit.mat([0xd93a5a, 0x2f8fd6, 0xf2c14e][k % 3]) }); for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 10), kit.mat(0x3a2a20)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.55, s * 1.0); g.add(w); }
      const pull = local(kit, g, [2.4, 0, 0], CLOTH[(k + 3) % 8], 1); carts.push({ g, x0: SP.x - 40 + k * 14, v: k % 2 ? 4 : -4, z: SP.z - 19 - (k % 2) * 3 }); } }
  const dust = []; for (let k = 0; k < 20; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xe0c9a0, transparent: true, opacity: 0.7, depthWrite: false })); scene.add(m); dust.push({ m, ph: k * 0.37, x: SP.x - 26 + (k * 5.3) % 52, z: SP.z - 15 - (k % 4) * 2 }); }

  // ---------------- island + palace ----------------
  { const g = new THREE.CylinderGeometry(64, 70, 7.2, 11); const rock = new THREE.Mesh(g, kit.mat(0x9a8a76, { unique: true })); rock.position.y = BED + 3.6; rock.scale.z = 0.82; rock.castShadow = true; rock.receiveShadow = true; scene.add(rock); }
  const islandTrees = []; { const r = rng(8); for (let k = 0; k < 9; k++) { const a = r() * 6.28, R = 10 + r() * 40; islandTrees.push(kit.tree(scene, [Math.cos(a) * R, 1.2, Math.sin(a) * R * 0.8], 1.6 + r())); } }
  const pal = new THREE.Group(); pal.position.y = BED; scene.add(pal);
  const P = new THREE.Group(); P.position.y = -BED; pal.add(P);         // palace coordinates: y = world y once pal.scale.y = 1
  const occ = [];
  const blk = (x0, x1, z0, z1, y0, y1, m = wallM) => { const b = kit.box(P, [x1 - x0, y1 - y0, z1 - z0], 0, [(x0 + x1) / 2, y0, (z0 + z1) / 2], { material: m }); occ.push(b); return b; };
  // plinth: walls straight out of the water, hiding the rock
  blk(-57, 57, -47, 47, BED, PY);
  // wings around two courtyards: main (x -34..6) and garden (x 14..34), both z -26..26
  const WINGS = [[-54, 54, 26, 44, 2], [-54, 54, -44, -26, 2], [-54, -34, -26, 26, 2], [34, 54, -26, 26, 2], [6, 14, -26, 26, 2]];
  WINGS.forEach(w => blk(w[0], w[1], w[2], w[3], PY, PY + w[4] * SH));
  const TOWERS = [[-45, 35], [45, 35], [-45, -35], [45, -35]];
  TOWERS.forEach(([x, z]) => blk(x - 9.5, x + 9.5, z - 9.5, z + 9.5, PY, PY + 3 * SH));
  blk(-13, 13, 26, 46, PY, PY + 3 * SH);                                  // front pavilion
  // cornices + parapets
  { const L = [];
    const ring = (x0, x1, z0, z1, y) => { L.push({ p: [(x0 + x1) / 2, y, z1 + 0.35], s: [x1 - x0 + 1.4, 0.5, 0.7] }, { p: [(x0 + x1) / 2, y, z0 - 0.35], s: [x1 - x0 + 1.4, 0.5, 0.7] }, { p: [x0 - 0.35, y, (z0 + z1) / 2], s: [0.7, 0.5, z1 - z0 + 1.4] }, { p: [x1 + 0.35, y, (z0 + z1) / 2], s: [0.7, 0.5, z1 - z0 + 1.4] }); };
    ring(-57, 57, -47, 47, PY);
    for (const y of [PY + SH, PY + 2 * SH]) ring(-54, 54, -44, 44, y);
    TOWERS.forEach(([x, z]) => { ring(x - 9.5, x + 9.5, z - 9.5, z + 9.5, PY + 2 * SH); ring(x - 9.5, x + 9.5, z - 9.5, z + 9.5, PY + 3 * SH); });
    ring(-13, 13, 26, 46, PY + 2 * SH); ring(-13, 13, 26, 46, PY + 3 * SH);
    // merlons along the roof edges
    for (let x = -53; x <= 53; x += 2.4) for (const z of [44.3, -44.3]) L.push({ p: [x, PY + 2 * SH + 0.8, z], s: [1.0, 1.1, 0.5] });
    for (let z = -43; z <= 43; z += 2.4) for (const x of [54.3, -54.3]) L.push({ p: [x, PY + 2 * SH + 0.8, z], s: [0.5, 1.1, 1.0] });
    var trimMesh = instBoxes(P, trimM, L, false); }
  // windows (arched openings) on all outer faces + courtyard faces
  const WIN = [];
  { const face = (ax, c, a0, a1, n, y0, floors, sgn) => { for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) { const a = lerp(a0, a1, (k + 0.5) / n), y = y0 + f * SH + 1.1; WIN.push(ax === 'z' ? { p: [a, y + 1.4, c + sgn * 0.06], s: [1.7, 2.8, 0.14] } : { p: [c + sgn * 0.06, y + 1.4, a], s: [0.14, 2.8, 1.7] }); } };
    face('z', 44, -36, -13, 6, PY, 2, 1); face('z', 44, 13, 36, 6, PY, 2, 1); face('z', 46, -12, 12, 6, PY, 3, 1);
    face('z', -44, -36, 36, 16, PY, 2, -1);
    face('x', 54, -26, 26, 11, PY, 2, 1); face('x', -54, -26, 26, 11, PY, 2, -1);
    TOWERS.forEach(([x, z]) => { face('z', z + 9.5 * Math.sign(z), x - 8, x + 8, 4, PY, 3, Math.sign(z)); face('x', x + 9.5 * Math.sign(x), z - 8, z + 8, 4, PY, 3, Math.sign(x)); });
    // courtyard faces
    face('z', 26, -34, 6, 8, PY, 2, -1); face('z', -26, -34, 6, 8, PY, 2, 1); face('x', -34, -26, 26, 10, PY, 2, 1); face('x', 6, -26, 26, 10, PY, 2, -1);
    face('z', 26, 14, 34, 4, PY, 2, -1); face('z', -26, 14, 34, 4, PY, 2, 1); face('x', 34, -26, 26, 10, PY, 2, -1); face('x', 14, -26, 26, 10, PY, 2, 1);
  }
  const winMesh = instBoxes(P, winM, WIN, false);
  // arch tops: small half-discs over each window
  { const g = new THREE.CylinderGeometry(0.85, 0.85, 0.14, 10, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2);
    const L = WIN.map(o => ({ p: [o.p[0], o.p[1] + 1.4, o.p[2]], r: o.s[0] < 0.5 ? Math.PI / 2 : 0 })); instGeo(P, g, winM, L, false); }
  // jharokha balconies on the front (projecting bays with little domes)
  { const dg = new THREE.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const x of [-30, -20, 20, 30]) { const g = new THREE.Group(); g.position.set(x, PY + SH + 1, 45); P.add(g); kit.box(g, [3.2, 0.4, 2], 0, [0, 0, 0], { material: trimM }); for (const a of [-1.3, 1.3]) kit.box(g, [0.3, 2.8, 0.3], 0, [a, 0.4, 0.7], { material: trimM }); kit.box(g, [3.4, 0.35, 2.2], 0, [0, 3.2, 0], { material: trimM }); const d = new THREE.Mesh(dg, trimM); d.position.y = 3.5; g.add(d); } }
  // chhatris (domed kiosks) on the towers and the pavilion
  const chhatri = (x, z, y, s) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); P.add(g);
    for (const [a, b] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) kit.box(g, [0.45, 3.4, 0.45], 0, [a, 0, b], { material: trimM });
    kit.box(g, [6.2, 0.5, 6.2], 0, [0, 3.4, 0], { material: trimM });
    const d = new THREE.Mesh(new THREE.SphereGeometry(2.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), wallM); d.position.y = 3.9; d.castShadow = true; g.add(d);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 8), kit.mat(0xd8a640, { metalness: 0.4, roughness: 0.4 })); f.position.y = 7.4; g.add(f); return g; };
  TOWERS.forEach(([x, z]) => chhatri(x, z, PY + 3 * SH, 1.25));
  chhatri(0, 36, PY + 3 * SH, 1.9);
  for (const x of [-26, 26]) chhatri(x, 38, PY + 2 * SH, 0.8);
  for (const x of [-26, 26]) chhatri(x, -38, PY + 2 * SH, 0.8);
  // marble inlay (S10 on): dark band at plinth top + coloured stone diamonds between windows
  const inlay = new THREE.Group(); P.add(inlay); inlay.visible = false;
  { const D1 = [], D2 = [], D3 = [];
    for (const y of [PY + 0.5, PY + SH - 0.3, PY + 2 * SH - 0.3]) { D1.push({ p: [0, y, 44.1], s: [108, 0.35, 0.1] }, { p: [0, y, -44.1], s: [108, 0.35, 0.1] }, { p: [54.1, y, 0], s: [0.1, 0.35, 88] }, { p: [-54.1, y, 0], s: [0.1, 0.35, 88] }); }
    D1.push({ p: [0, PY - 0.4, 47.1], s: [114, 0.4, 0.1] }, { p: [57.1, PY - 0.4, 0], s: [0.1, 0.4, 94] }, { p: [-57.1, PY - 0.4, 0], s: [0.1, 0.4, 94] });
    WIN.forEach((o, i) => { if (Math.abs(o.p[2]) < 40 && Math.abs(o.p[0]) < 50) return; const q = o.s[0] < 0.5 ? [o.p[0] + Math.sign(o.p[0]) * 0.02, o.p[1] + 2.5, o.p[2] + 1.6] : [o.p[0] + 1.6, o.p[1] + 2.5, o.p[2] + Math.sign(o.p[2]) * 0.02]; (i % 2 ? D2 : D3).push({ p: q, s: o.s[0] < 0.5 ? [0.12, 0.5, 0.5] : [0.5, 0.5, 0.12] }); });
    instBoxes(inlay, inlayDark, D1, false); instBoxes(inlay, kit.mat(0x2f8f8a), D2, false); instBoxes(inlay, kit.mat(0xc0392b), D3, false); }
  // courtyard lids (removed in S11)
  const lids = [blk(-34, 6, -26, 26, PY, PY + 2 * SH), blk(14, 34, -26, 26, PY, PY + 2 * SH)];
  // courtyard floors, colonnades, lotus pool, fountains, garden
  const court = new THREE.Group(); P.add(court);
  kit.box(court, [40, 0.1, 52], 0, [-14, PY, 0], { material: kit.mat(0xf3efe6) });
  kit.box(court, [20, 0.1, 52], 0, [24, PY, 0], { material: kit.mat(0x9ccf7a) });
  const cols = new THREE.Group(); P.add(cols);
  { const g = new THREE.CylinderGeometry(0.42, 0.5, SH - 0.6, 8); g.translate(0, (SH - 0.6) / 2, 0); const cap = new THREE.BoxGeometry(1.2, 0.4, 1.2); cap.translate(0, SH - 0.5, 0);
    const L = []; const ringC = (x0, x1, z0, z1) => { for (let x = x0; x <= x1 + 1e-6; x += (x1 - x0) / Math.round((x1 - x0) / 3.4)) for (const z of [z0, z1]) L.push({ p: [x, 0, z] }); for (let z = z0; z <= z1 + 1e-6; z += (z1 - z0) / Math.round((z1 - z0) / 3.4)) for (const x of [x0, x1]) L.push({ p: [x, 0, z] }); };
    ringC(-31.5, 3.5, -23.5, 23.5); ringC(16.5, 31.5, -23.5, 23.5);
    for (const lv of [0, 1]) { const LL = L.map(o => ({ p: [o.p[0], PY + lv * SH, o.p[2]] })); instGeo(cols, g, trimM, LL); instGeo(cols, cap, trimM, LL, false); }
    // gallery slabs between the two column levels
    for (const [x0, x1] of [[-34, 6], [14, 34]]) for (const lv of [1, 2]) { const y = PY + lv * SH - 0.3; kit.box(cols, [x1 - x0, 0.6, 3.6], 0, [(x0 + x1) / 2, y, 24.2], { material: wallM }); kit.box(cols, [x1 - x0, 0.6, 3.6], 0, [(x0 + x1) / 2, y, -24.2], { material: wallM }); kit.box(cols, [3.6, 0.6, 52], 0, [x0 + 1.8, y, 0], { material: wallM }); kit.box(cols, [3.6, 0.6, 52], 0, [x1 - 1.8, y, 0], { material: wallM }); }
  }
  const lotus = new THREE.Group(); P.add(lotus);
  const POOL = V3(-14, PY, 0);
  kit.box(lotus, [24, 0.5, 34], 0, [POOL.x, PY, 0], { material: trimM });
  const poolW = kit.box(lotus, [22, 0.55, 32], 0, [POOL.x, PY, 0], { material: kit.mat(0x4fc3dc, { roughness: 0.2, emissive: 0x2a90b0, emissiveIntensity: 0.3 }) });
  kit.box(lotus, [3, 1.2, 3], 0, [POOL.x, PY, 0], { material: trimM });
  const pads = [], flowers = [];
  { const r = rng(15), pg = new THREE.CylinderGeometry(0.9, 0.9, 0.08, 10), fg = new THREE.ConeGeometry(0.45, 0.7, 6);
    for (let k = 0; k < 40; k++) { let x, z; do { x = (r() - 0.5) * 20; z = (r() - 0.5) * 30; } while (Math.hypot(x, z) < 3); const m = new THREE.Mesh(pg, kit.mat(0x4d9a4a)); m.position.set(POOL.x + x, PY + 0.6, z); lotus.add(m); pads.push({ m, d: k / 40 });
      if (k % 2 === 0) { const f = new THREE.Mesh(fg, kit.mat(0xf28fb5)); f.rotation.x = Math.PI; f.position.set(POOL.x + x + 0.2, PY + 0.95, z); lotus.add(f); flowers.push({ m: f, d: k / 40 }); } } }
  const jets = [];
  { const jm = new THREE.MeshStandardMaterial({ color: 0xd8f4ff, emissive: 0x8fd8ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 }), jg = new THREE.CylinderGeometry(0.12, 0.18, 1, 6); jg.translate(0, 0.5, 0);
    for (const [x, z] of [[0, 0], [0, -9], [0, 9], [-7, -4], [7, -4], [-7, 4], [7, 4], [0, -14], [0, 14]]) { const m = new THREE.Mesh(jg, jm); m.position.set(POOL.x + x, PY + 0.6, z); lotus.add(m); const drops = []; for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), jm); lotus.add(d); drops.push(d); } jets.push({ m, x: POOL.x + x, z, h: x === 0 && z === 0 ? 4.5 : 2.6, drops, ph: (x + z) * 0.3 }); } }
  const gardenTrees = []; for (const [x, z] of [[20, -18], [28, -8], [20, 4], [28, 14], [21, 20]]) gardenTrees.push(kit.tree(P, [x, PY, z], 1.6));
  // jetty (ending): a little stone landing in front of the palace
  const JET = { x0: 8, x1: 26, z0: 46, z1: 58, top: 1.6 };
  const jettyG = new THREE.Group(); scene.add(jettyG);
  const jetty = kit.box(jettyG, [JET.x1 - JET.x0, JET.top - BED, JET.z1 - JET.z0], 0, [(JET.x0 + JET.x1) / 2, BED, (JET.z0 + JET.z1) / 2], { material: trimM });
    const lamps = []; for (const x of [JET.x0 + 1, JET.x1 - 1]) { kit.box(jettyG, [0.3, 3, 0.3], 0x3a3a3a, [x, JET.top, JET.z1 - 1]); const l = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), kit.mat(0xffe0a0, { unique: true, emissive: 0xffc060, emissiveIntensity: 0.2 })); l.position.set(x, JET.top + 3.3, JET.z1 - 1); jettyG.add(l); lamps.push(l); }

  const guests = []; for (let k = 0; k < 4; k++) { const p = local(kit, scene, [0, 0, 0], CLOTH[(k * 5 + 1) % 8], 1); p.visible = false; guests.push({ p, x0: JET.x0 + 1 + k * 4.5, z: 47.6 + (k % 2) * 1.3, v: k % 2 ? 1.6 : -1.4 }); }
  // ---------------- water ripples ----------------
  const RIP = 1200;
  const ripM = new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.9 });
  const ripple = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), ripM, RIP); scene.add(ripple);
  const ripD = []; { const r = rng(77); for (let i = 0; i < RIP; i++) { let x, z; do { x = (r() - 0.5) * 520; z = -460 + r() * 612; } while (Math.abs(x) < 60 && Math.abs(z) < 50); ripD.push({ x, z, l: 1.5 + r() * 3.5, ph: r(), v: 0.6 + r() * 1.2 }); } }
  const _o = new THREE.Object3D();
  const setRipples = (t, wl) => { ripple.visible = wl > -5.4; if (!ripple.visible) return; for (let i = 0; i < RIP; i++) { const d = ripD[i]; const ph = (t * d.v * 0.35 + d.ph) % 1; _o.position.set(d.x + ph * 10, wl + 0.04, d.z); const s = Math.max(0.01, Math.sin(ph * Math.PI)); _o.scale.set(d.l * s, 1, 0.22); _o.updateMatrix(); ripple.setMatrixAt(i, _o.matrix); } ripple.instanceMatrix.needsUpdate = true; };

  // ---------------- boats ----------------
  const boat = (c) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [7, 1.1, 2.4], 0, [0, -0.3, 0], { material: kit.mat(0xf3efe6) }); kit.box(g, [7.2, 0.3, 2.5], 0, [0, 0.75, 0], { material: kit.mat(c) });
    for (const [a, b] of [[-2, -1], [2, -1], [-2, 1], [2, 1]]) kit.box(g, [0.15, 1.8, 0.15], 0, [a, 0.8, b], { material: kit.mat(0x6a4a32) }); kit.box(g, [4.8, 0.25, 2.6], 0, [0, 2.6, 0], { material: kit.mat(c) });
    for (let k = 0; k < 3; k++) local(kit, g, [-1.5 + k * 1.5, 0.4, 0], CLOTH[(k * 3) % 8], 0.9); return g; };
  const boats = []; for (let k = 0; k < 9; k++) boats.push({ g: boat([0xd93a5a, 0x2f8fd6, 0xf2c14e, 0x3a9a6a][k % 4]), R: 80 + (k % 3) * 18, a0: k / 9 * Math.PI * 2, v: (k % 2 ? 1 : -1) * (0.09 + (k % 3) * 0.02) });
  const ferry = boat(0xe8762e);

  // ---------------- people: ghats, lane, drought walkers, cricket ----------------
  const ghatPeople = []; { const r = rng(17); for (let k = 0; k < 70; k++) { const step = Math.floor(r() * 5); const p = local(kit, scene, [-90 + r() * 180, LAND - step * 0.72, SHORE + 22 - step * 2], CLOTH[k % 8], 1); p.rotation.y = Math.PI + (r() - 0.5); ghatPeople.push({ p, ph: r() * 6 }); } }
  const laneWalkers = []; { const r = rng(18); for (let k = 0; k < 50; k++) laneWalkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), x: LANEX + (r() - 0.5) * 6, z0: SHORE + 40 + r() * 460, v: (r() > 0.5 ? 1 : -1) * (1 + r()), ph: r() * 9 }); }
  const scooters = []; for (let k = 0; k < 10; k++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.7, 0.8, 1.8], 0, [0, 0.3, 0], { material: kit.mat([0xd93a5a, 0x2f8fd6, 0xf2c14e, 0xffffff][k % 4]) }); local(kit, g, [0, 0.5, -0.1], CLOTH[(k + 2) % 8], 0.9); scooters.push({ g, x: LANEX + (k % 2 ? 1.6 : -1.6), z0: SHORE + 60 + k * 45, v: k % 2 ? 7 : -7 }); }
  const camels = []; for (let k = 0; k < 2; k++) { const g = new THREE.Group(); scene.add(g); const cm = kit.mat(0xc49a63); kit.box(g, [3, 1.4, 1.1], 0, [0, 2.2, 0], { material: cm }); kit.box(g, [1.2, 0.9, 1.0], 0, [0, 3.5, 0], { material: cm }); kit.box(g, [0.5, 1.8, 0.5], 0, [1.8, 3.2, 0], { material: cm }); kit.box(g, [1, 0.5, 0.5], 0, [2.2, 4.1, 0], { material: cm }); for (const [a, b] of [[-1.1, -0.4], [-1.1, 0.4], [1.1, -0.4], [1.1, 0.4]]) kit.box(g, [0.3, 2.2, 0.3], 0, [a, 0, b], { material: cm }); camels.push({ g, z0: SHORE + 120 + k * 150, v: k ? 2.2 : -2.2 }); }
  const walkers = []; { const r = rng(19); for (let k = 0; k < 40; k++) walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), x: -40 + r() * 100, z0: SHORE + 6 - r() * 40, d: r() * 1.5, v: 4 + r() * 2 }); }
  const CK = { x: -62, z: 92 };                                     // the batter's spot on the dry lakebed
  const kids = []; const kid = (x, z, c, ry) => { const p = local(kit, scene, [x, BED, z], c, 0.75); p.rotation.y = ry; kids.push(p); return p; };
  const batter = kid(CK.x, CK.z, 0xffffff, 0); const bat = new THREE.Group(); bat.position.set(0.3, 1.0, 0); batter.add(bat); kit.box(bat, [0.18, 1.3, 0.12], 0, [0, -1.2, 0], { material: kit.mat(0xd8b070) });
  const bowler = kid(CK.x, CK.z + 18, 0x2f8fd6, Math.PI);
  for (const [x, z] of [[CK.x - 9, CK.z + 6], [CK.x - 6, CK.z - 10], [CK.x - 14, CK.z - 3]]) kid(x, z, CLOTH[Math.floor(Math.abs(x)) % 8], Math.atan2(CK.x - x, CK.z - z));
  { kit.box(scene, [2.6, 0.04, 20], 0, [CK.x, BED, CK.z + 9], { material: kit.mat(0xd8c098) }); for (const zz of [CK.z - 0.9, CK.z + 18.9]) for (const dx of [-0.25, 0, 0.25]) kit.box(scene, [0.08, 0.8, 0.08], 0, [CK.x + dx, BED, zz], { material: kit.mat(0xf3efe6) }); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), kit.mat(0xc0392b)); scene.add(ball);

  // ---------------- sun, heat, breeze ----------------
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(12, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false })); scene.add(sunDisc);
  const rays = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 10, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd060, fog: false })); scene.add(m); rays.push(m); }
  const heat = []; for (let k = 0; k < 36; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.22, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffa060, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = Math.PI / 2; scene.add(m); heat.push({ m, ph: k * 0.61, i: k }); }
  const streakM = new THREE.MeshBasicMaterial({ color: 0x1e6bff, transparent: true, opacity: 0.9, depthWrite: false });
  const streaks = []; { const r = rng(88); for (let k = 0; k < 70; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(9, 0.45, 0.45), streakM); scene.add(m); streaks.push({ m, y: 3 + r() * 18, z: (r() - 0.5) * 90, ph: r(), v: 0.8 + r() * 0.4 }); } }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const GSF = 1.4;
  const GUSF = V3(17, JET.top + 0.02, 55.5);
  const GC = V3(CK.x + 6, BED, CK.z - 1);                          // Gus fielding spot

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.1, Y2 = 0.66;
  const YEL = '#ffd34a', ORG = '#ff7a5c', BLU = '#8fd0ff';
  const wn = {
    cool: wAt(/^cool/i, 0), scorch: wAt(/^scorch/i, 0), shore1: wAt(/^shore/i, 1), view: wAt(/^view/i, 1),
    packed: wAt(/^packed/i, 2), bakes: wAt(/^bake/i, 2), row: wAt(/^row/i, 3), four: wAt(/^(four|4)/i, 3),
    edge: wAt(/^edge/i, 4), water4: wAt(/^water/i, 4), float: wAt(/^float/i, 5), natural: wAt(/^natural/i, 6), man: wAt(/^man/i, 6),
    damming: wAt(/^dam/i, 7), six: wAt(/^(six|600|more)/i, 7), air: wAt(/^air/i, 8), cool8: wAt(/^cool/i, 8),
    sun9: wAt(/^sun/i, 9), hammers: wAt(/^hammer/i, 9), white: wAt(/^white/i, 10), inlaid: wAt(/^inlaid/i, 10),
    hollow: wAt(/^hollow/i, 11), courtyards: wAt(/^courtyard/i, 11), carved: wAt(/^carved/i, 11), fount: wAt(/^fountain/i, 12), lotus: wAt(/^lotus/i, 12), breeze12: wAt(/^breeze/i, 12),
    drought: wAt(/^drought/i, 13), mud13: wAt(/^mud/i, 13), y2005: wAt(/^(two|2005)/i, 14), walked: wAt(/^walked/i, 14),
    cricket: wAt(/^cricket/i, 15), smashed: wAt(/^smash/i, 15), six15: wAt(/^six/i, 15), catch: wAt(/^catch/i, 15),
    finished: wAt(/^finish/i, 16), y1746: wAt(/^(seventeen|1746)/i, 16), three: wAt(/^(three|3)/i, 16), hotel: wAt(/^hotel/i, 17), floats: wAt(/^float/i, 17),
  };
  // cricket timeline
  const tHit = wn.smashed ?? T0(15) + 2.2, tCatch = Math.min((wn.catch ?? T1(15) - 0.6) + 0.15, T1(15) - 0.3);
  const tBowl = tHit - 1.0;
  H(lbl('HOT CITY', { color: ORG }), wn.scorch ?? 2.6, T0(1), 0, Y2, 0.09);
  H(lbl('COOL PALACE', { color: YEL }), wn.cool ?? 1.6, T0(1), 0, Y1, 0.1);
  H(lbl('LAKE VIEW'), wn.view ?? T0(1) + 2.2, T0(2), 0, Y1, 0.1);
  H(lbl('TOO HOT', { color: ORG }), wn.bakes ?? T0(2) + 2.8, T0(3), 0, Y1, 0.11);
  H(lbl('PACKED'), wn.packed ?? T0(2) + 1, T0(3), 0, Y2, 0.08);
  H(lbl('4 ACRES', { color: YEL }), wn.four ?? T0(3) + 2.3, T0(4), 0, Y1, 0.11);
  H(lbl('EDGE TO EDGE', { color: YEL }), wn.edge ?? T0(4) + 1.2, T0(5), 0, Y1, 0.09);
  H(lbl('FLOATING?', { color: YEL }), wn.float ?? T0(5) + 2, T0(6), 0, Y1, 0.1);
  H(lbl('MAN-MADE', { color: ORG }), wn.man ?? wn.natural ?? T0(6) + 1.5, T0(7), 0, Y1, 0.11);
  H(lbl('DAMMED RIVER'), wn.damming ?? T0(7) + 0.8, T0(8), 0, Y2, 0.08);
  H(lbl('600+ YEARS', { color: YEL }), wn.six ?? T0(7) + 2.3, T0(8), 0, Y1, 0.1);
  H(lbl('FREE AC', { color: BLU }), wn.air ?? T0(8) + 1.2, T0(9), 0, Y1, 0.11);
  H(lbl('HOT ROOF', { color: ORG }), wn.hammers ?? T0(9) + 1.4, T0(10), 0, Y1, 0.11);
  H(lbl('WHITE MARBLE', { color: YEL }), wn.white ?? T0(10) + 1.5, T0(11), 0, Y1, 0.09);
  H(lbl('+ STONE INLAY'), wn.inlaid ?? T0(10) + 3, T0(11), 0, Y2, 0.075);
  H(lbl('COURTYARDS', { color: YEL }), wn.courtyards ?? T0(11) + 2.4, T0(12), 0, Y1, 0.1);
  H(lbl('LOTUS POOL', { color: YEL }), wn.lotus ?? T0(12) + 1.4, T0(13), 0, Y1, 0.1);
  H(lbl('+ FOUNTAINS', { color: BLU }), wn.fount ?? T0(12) + 0.4, T0(13), 0, Y2, 0.08);
  H(lbl('DRY LAKE', { color: ORG }), wn.drought ?? T0(13) + 1, T0(14), 0, Y1, 0.11);
  H(lbl('2005', { color: YEL }), wn.y2005 ?? T0(14) + 1.3, T0(15), 0, Y1, 0.12);
  H(lbl('WALK IN!'), wn.walked ?? T0(14) + 2.8, T0(15), 0, Y2, 0.09);
  H(lbl('HOWZAT!', { color: YEL }), tCatch + 0.1, T0(16), 0, Y1, 0.12);
  H(lbl('1746', { color: YEL }), wn.y1746 ?? T0(16) + 2, T0(17), 0, Y1, 0.12);
  H(lbl('3 YEARS'), wn.three ?? T0(16) + 3.8, T0(17), 0, Y2, 0.09);
  H(lbl('TODAY: HOTEL', { color: YEL }), wn.hotel ?? T0(17) + 1, T0(18), 0, Y1, 0.09);
  H(lbl('LAKE PALACE'), T0(18) + 0.3, END + 1, 0, 1.3, 0.085);
  H(lbl('Udaipur · 1746', { color: '#ffe9c2' }), T0(18) + 0.8, T0(19), 0, 0.92, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.5, END + 1, 0.3, -0.42, 0.085);

  // ---------------- timeline ----------------
  const tDrain6 = T0(6) + 0.3, tFill7 = T0(7) + 0.4, tDry = T0(13) + 0.2, tRefill = T0(16);
  const waterLevel = t => {
    if (t >= T0(6) && t < T0(8)) { if (t < T0(7)) return lerp(0, BED - 0.5, prog(t, tDrain6, 1.4)); return lerp(BED - 0.5, 0, prog(t, tFill7 + 0.8, 2.6, ease.inOut)); }
    if (t >= T0(13) && t < tRefill + 1.2) { if (t < tRefill) return lerp(0, BED - 0.5, prog(t, tDry, 1.0)); return lerp(BED - 0.5, 0, prog(t, tRefill, 1.2)); }
    return 0;
  };
  const tmp = new THREE.Color();
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.4));
    camera.near = 0.3;
    const wl = waterLevel(t);
    water.position.y = wl; water.visible = wl > BED + 0.3;
    setRipples(t, wl); waveTex.offset.set(t * 0.012, t * 0.004);
    const dry = wl < BED + 0.3;
    river.forEach(m => m.visible = dry && t < T0(8));
    cracks.visible = dry && t >= T0(13);
    // dam rises in S7
    const dk = t < T0(7) ? 0 : prog(t, T0(7) + 0.3, 1.4, ease.back);
    dam.visible = damTop.visible = butt.visible = dk > 0.01; dam.scale.y = Math.max(0.01, dk * 20); dam.position.y = BED; damTop.position.y = BED + dk * 10; butt.scale.y = Math.max(0.01, dk); butt.position.y = (1 - dk) * -5;
    // first palace on the shore (S1-S2), gone in S3
    const sk = t < T0(1) ? 0 : t < T0(3) ? prog(t, T0(1) + 0.2, 0.7, ease.back) : 1 - prog(t, T0(3), 0.6, ease.in);
    shorePal.visible = sk > 0.01; shorePal.scale.set(1, Math.max(0.01, sk), 1);
    const hot2 = t >= T0(2) && t < T0(3) ? prog(t, (wn.bakes ?? T0(2) + 2.5) - 0.4, 0.8) : 0;
    shoreMat.emissive.copy(hotC); shoreMat.emissiveIntensity = 0.5 * hot2;
    shoreCrowd.forEach(o => { const v = t < T0(3) + 0.3; o.p.visible = v; if (!v) return; const x = o.x0 + ((t * o.v * 2 + 200) % 60) - 30; o.p.position.set(SP.x + ((x - SP.x + 3000) % 60) - 30, LAND + Math.abs(Math.sin(t * 7 + o.ph)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    carts.forEach(o => { const v = t < T0(3) + 0.3; o.g.visible = v; if (!v) return; const x = SP.x + (((o.x0 - SP.x) + t * o.v + 3000) % 80) - 40; o.g.position.set(x, LAND, o.z); o.g.rotation.y = o.v > 0 ? Math.PI : 0; });
    dust.forEach(o => { const v = t >= T0(2) && t < T0(3); o.m.visible = v; if (!v) return; const u = ((t * 0.9 + o.ph) % 1); o.m.position.set(o.x + u * 3, LAND + 0.6 + u * 3, o.z); o.m.scale.setScalar(0.6 + u * 2.4); o.m.material.opacity = 0.7 * (1 - u); });
    // island trees vanish as the palace goes up
    const pk = t < T0(4) ? 0 : prog(t, T0(4) + 0.2, Math.max(1.2, (wn.water4 ?? T1(4) - 0.6) - T0(4) - 0.2), ease.out);
    islandTrees.forEach(tr => kit.popScale(tr, t < T0(4) ? 1 : 1 - prog(t, T0(4), 0.4)));
    pal.visible = pk > 0.01; pal.scale.y = Math.max(0.01, pk); jettyG.visible = pk > 0.95;
    // heat on the palace roof (S9), white marble from S10
    const mk = t < T0(10) ? 0 : prog(t, (wn.white ?? T0(10) + 1.5) - 0.3, 1.2);
    tmp.copy(sandC).lerp(whiteC, mk); wallM.color.copy(tmp); trimM.color.copy(trimSand).lerp(new THREE.Color(0xffffff), mk);
    const hot9 = t >= T0(9) && t < T0(11) ? prog(t, T0(9) + 0.4, 0.9) * (1 - mk) : 0;
    wallM.emissive.copy(hotC); wallM.emissiveIntensity = 0.45 * hot9;
    inlay.visible = t >= (wn.inlaid ?? T0(10) + 3) - 0.2;
    sunDisc.visible = (t >= T0(2) && t < T0(3)) || (t >= T0(9) && t < T0(11));
    if (sunDisc.visible) { if (t < T0(3)) sunDisc.position.set(SP.x - 40, 150, SP.z + 160); else sunDisc.position.set(10, 120, -150); }
    rays.forEach((m, k) => { const a = k / rays.length * Math.PI * 2 + t * 0.6; m.visible = sunDisc.visible; m.position.set(sunDisc.position.x + Math.cos(a) * 21, sunDisc.position.y + Math.sin(a) * 21, sunDisc.position.z); m.rotation.z = a - Math.PI / 2; });
    heat.forEach(o => { const v = hot9 > 0.08; o.m.visible = v; if (!v) return; const yy = (t * 5 + o.ph * 7) % 12; const x = -48 + (o.i % 9) * 12, z = -30 + Math.floor(o.i / 9) * 20; o.m.position.set(x, PY + 2 * SH + 1 + yy, z); o.m.material.opacity = 0.6 * hot9 * (1 - yy / 12); });
    // courtyards (S11): lids lift away, columns rise
    const lk = t < T0(11) ? 0 : prog(t, (wn.hollow ?? T0(11) + 1) - 0.1, 1.0, ease.in);
    lids.forEach(l => { l.visible = lk < 0.99; l.position.y = PY + SH + lk * 30; l.scale.setScalar(Math.max(0.01, 1 - lk * 0.6)); });
    const ck = t < T0(11) ? 0 : prog(t, (wn.carved ?? T0(11) + 2.5) - 0.4, 0.8, ease.back);
    cols.visible = ck > 0.01; cols.scale.y = Math.max(0.01, ck);
    court.visible = lk > 0.3;
    // lotus pool + fountains (S12 on)
    const fk = t < T0(12) ? 0 : 1;
    lotus.visible = t >= T0(11) + 0.5 && lk > 0.5;
    poolW.scale.y = Math.max(0.05, t < T0(12) ? 0.05 : prog(t, T0(12), 0.5));
    pads.forEach(o => kit.popScale(o.m, t < T0(12) ? 0 : prog(t, (wn.lotus ?? T0(12) + 1.3) - 0.3 + o.d * 0.8, 0.35, ease.back)));
    flowers.forEach(o => kit.popScale(o.m, t < T0(12) ? 0 : prog(t, (wn.lotus ?? T0(12) + 1.3) + o.d * 0.8, 0.35, ease.back)));
    jets.forEach(j => { const on = fk && t >= (wn.fount ?? T0(12) + 0.4) - 0.1; j.m.visible = on; j.drops.forEach(d => d.visible = on); if (!on) return; const h = j.h * (0.85 + 0.15 * Math.sin(t * 9 + j.ph)) * prog(t, (wn.fount ?? T0(12) + 0.4) - 0.1, 0.4); j.m.scale.y = Math.max(0.01, h);
      j.drops.forEach((d, k) => { const u = (t * 1.3 + k / 6 + j.ph) % 1, a = k * 1.05 + j.ph; d.position.set(j.x + Math.cos(a) * u * 1.6, PY + 0.6 + h + 1.2 * u - 3.2 * u * u, j.z + Math.sin(a) * u * 1.6); }); });
    // windows glow from the hotel line on
    winM.emissive.setHex(0xffb050); winM.emissiveIntensity = t >= (wn.hotel ?? T0(17) + 1) - 0.2 ? 0.55 : 0;
    lamps.forEach(l => l.material.emissiveIntensity = t >= T0(17) ? 1.2 : 0.2);
    guests.forEach(o => { const v = t >= T0(17); o.p.visible = v; if (!v) return; const span = JET.x1 - JET.x0 - 2, q = (((o.x0 - JET.x0 - 1) + t * o.v) % (2 * span) + 2 * span) % (2 * span), x = JET.x0 + 1 + (q < span ? q : 2 * span - q); o.p.position.set(x, JET.top + Math.abs(Math.sin(t * 6 + o.x0)) * 0.06, o.z); o.p.rotation.y = ((q < span ? 1 : -1) * Math.sign(o.v)) > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // boats: circle the palace while there is water
    boats.forEach(o => { const a = o.a0 + (dry ? 0 : t * o.v); o.g.position.set(Math.sin(a) * o.R, Math.max(wl, BED + 0.6), Math.cos(a) * o.R * 0.85 + 6); o.g.rotation.y = a + (o.v > 0 ? 0 : Math.PI); o.g.rotation.z = 0.04 * Math.sin(t * 2 + o.a0); o.g.visible = !(t >= T0(3) && t < T0(4)); });
    // ferry (S3): ghats -> island
    { const v = t >= T0(3) && t < T0(4); ferry.visible = v; if (v) { const u = prog(t, T0(3) + 0.1, T1(3) - T0(3), ease.smooth); ferry.position.set(lerp(-6, -4, u), 0.1 + 0.1 * Math.sin(t * 5), lerp(SHORE - 6, 76, u)); ferry.rotation.y = Math.PI / 2; ferry.rotation.z = 0.05 * Math.sin(t * 3); } }
    // breeze (S8, S12)
    const bOn = t >= T0(8) && t < T0(9);
    streaks.forEach(o => { o.m.visible = bOn; if (!bOn) return; const u = ((t - (t < T0(10) ? T0(8) : T0(12))) * 0.3 * o.v + o.ph) % 1; const inner = t >= T0(12); const x = inner ? lerp(-70, 50, u) : lerp(-260, 60, u); o.m.position.set(x, (inner ? PY + 1 : 0) + o.y * (inner ? 0.5 : 1) + 0.6 * Math.sin(u * 20 + o.ph * 9), inner ? o.z * 0.3 : o.z); });
    // ghat people bob, lane life
    ghatPeople.forEach(o => { o.p.rotation.z = 0.08 * Math.sin(t * 3 + o.ph); });
    laneWalkers.forEach(o => { const z = SHORE + 40 + (((o.z0 - SHORE - 40) + t * o.v + 4600) % 460); o.p.position.set(o.x, LAND + Math.abs(Math.sin(t * 7 + o.ph)) * 0.08, z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; });
    scooters.forEach(o => { const z = SHORE + 40 + (((o.z0 - SHORE - 40) + t * o.v + 4600) % 460); o.g.position.set(o.x, LAND, z); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; });
    camels.forEach(o => { const z = SHORE + 50 + (((o.z0 - SHORE - 50) + t * o.v + 4500) % 450); o.g.position.set(LANEX + (o.v > 0 ? 2.6 : -2.6), LAND + Math.abs(Math.sin(t * 3)) * 0.1, z); o.g.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    // drought walkers (S14)
    walkers.forEach(o => { const v = t >= T0(14) - 0.3 && t < T0(16); o.p.visible = v; if (!v) return; const z = Math.max(50, o.z0 - (t - T0(14) + o.d) * o.v * 3); o.p.position.set(o.x, BED + Math.abs(Math.sin(t * 8 + o.x)) * 0.1, z); o.p.rotation.y = Math.PI; });
    // cricket kids (S13-S15)
    const kOn = t >= T0(13) && t < T0(16); kids.forEach(p => p.visible = kOn);
    ball.visible = kOn && t >= T0(15);
    { const run = prog(t, tBowl - 1.2, 1.2, ease.linear); bowler.position.z = CK.z + 18 - (t >= T0(15) ? run * 4 : 0); bowler.position.y = BED + (t >= T0(15) && run < 1 ? Math.abs(Math.sin(t * 12)) * 0.15 : 0);
      bat.rotation.x = t < tHit - 0.2 ? 0.4 + 0.1 * Math.sin(t * 3) : t < tHit + 0.3 ? lerp(0.4, -2.4, prog(t, tHit - 0.2, 0.3, ease.in)) : -2.4 + prog(t, tHit + 0.3, 0.6) * 2.8; }
    // ball path: bowled, hit high, caught by Gus
    const gusAir = (u) => V3(GC.x - 2 * u, BED + 4 * Math.sin(u * Math.PI / 2), GC.z + 1);
    const AIRY = Math.PI + 0.4, GG = 1.8, beakAt = (p) => V3(p.x + 1.23 * GG * Math.cos(AIRY), p.y + 1.17 * GG, p.z - 1.23 * GG * Math.sin(AIRY));
    let caught = false;
    if (ball.visible) {
      if (t < tBowl) ball.position.set(CK.x + 0.4, BED + 1.6, CK.z + 17.5);
      else if (t < tHit) { const u = (t - tBowl) / (tHit - tBowl); ball.position.set(CK.x + 0.3, BED + 1.6 + 1.2 * Math.sin(u * Math.PI) - 0.8 * u, lerp(CK.z + 17, CK.z + 0.5, u)); }
      else if (t < tCatch) { const u = (t - tHit) / (tCatch - tHit); const tgt = beakAt(gusAir(1)); ball.position.set(lerp(CK.x + 0.3, tgt.x, u), lerp(BED + 1.2, tgt.y, u) + 13 * Math.sin(u * Math.PI), lerp(CK.z + 0.5, tgt.z, u)); }
      else caught = true;
    }

    // ---------------- Gus: cricket catch (S15) and the ending (S19) ----------------
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(GG);
      // stands ready, then flaps up to meet the ball, then glides down holding it
      const up = prog(t, tCatch - 0.9, 0.9, ease.out), down = prog(t, tCatch + 0.35, 0.8, ease.inOut);
      const p = gusAir(up * (1 - down)); gus.position.copy(p);
      gus.position.x -= 2.2 * down;
      gus.userData.flap(t, up > 0.02 && down < 0.98);
      if (up <= 0.02 || down >= 0.98) fold();
      gus.rotation.y = up > 0.02 && down < 0.98 ? AIRY : -Math.PI / 2 - 0.5;   // faces the batter, then turns to the camera
      head.rotation.z = up > 0.02 && !caught ? 0.5 : 0;
      if (up <= 0.02) head.rotation.y = 0.3 * Math.sin(t * 4);
      if (caught) { const bp = V3(0.98 + 0.25, 1.17, 0); head.updateMatrixWorld(); gus.updateMatrixWorld(); ball.position.copy(gus.localToWorld(bp.clone())); ball.position.y += 0.1; }
    } else if (t >= T0(19) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(19), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 0.8;
      head.rotation.y = -0.3 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(1.25, -0.15, clamp((t - T0(19)) / (END - T0(19))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };   // camera south (+z) of Gus
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: fast, low flight down the busy lane toward the lake
    .follow(0, (t, u) => { const z = lerp(345, SHORE + 34, ease.cruise(u)); return { pos: [LANEX + 1.0 * Math.sin(u * 5), LAND + 3.4 + 3 * u * u, z], look: [LANEX + 0.5, LAND + 3 + 2 * u, z - 30] }; }, { fov: 64 })
    // S1 the first palace pops up on the shore: swing low past the ghat crowd
    .follow(T0(1), (t, u) => ({ pos: [lerp(-14, 26, u), lerp(3.5, 8, u), lerp(SHORE + 4, SHORE + 12, u)], look: [lerp(SP.x - 14, SP.x, u), LAND + 7, SP.z - 6] }), { fov: 60 })
    // S2 crowds, carts and dust in front of it: fast pan along the frontage
    .follow(T0(2), (t, u) => ({ pos: [lerp(20, 62, u), LAND + lerp(2.6, 4, u), SP.z - lerp(27, 22, u)], look: [lerp(30, 54, u), LAND + lerp(3.5, 6, u), SP.z - 11] }), { fov: 62 })
    // S3 the ferry rows out to the rocky island: the camera swings round it
    .follow(T0(3), (t, u) => { const fz = lerp(SHORE - 6, 76, ease.smooth(clamp(u))), fx = -5, a = lerp(1.4, -0.3, u), r = lerp(13, 17, u); return { pos: [fx + Math.sin(a) * r, lerp(3, 7, u), fz + Math.cos(a) * r], look: [fx, 1.5, fz - lerp(2, 14, u)] }; }, { fov: 60 })
    // S4 the palace goes up edge to edge: tight orbit at the waterline
    .follow(T0(4), (t, u) => { const a = lerp(1.05, 0.3, u), r = lerp(92, 80, u); return { pos: [Math.sin(a) * r, lerp(3, 11, u), Math.cos(a) * r], look: [0, lerp(5, 9, u), 0] }; }, { fov: 60 })
    // S5 from the ghats: skim low over the water toward the floating palace
    .follow(T0(5), (t, u) => ({ pos: [lerp(-46, -14, u), lerp(2.2, 4, u), lerp(SHORE - 12, 82, u)], look: [lerp(-10, 6, u), 6, 0] }), { fov: 56 })
    // S6 the lake drains: drop down the palace wall with the water
    .follow(T0(6), (t, u) => { const a = lerp(0.7, 1.1, u), r = lerp(92, 86, u); return { pos: [Math.sin(a) * r, lerp(6, 1, u), Math.cos(a) * r], look: [0, lerp(4, -1, u), 0] }; }, { fov: 60 })
    // S7 the dam rises and the valley fills: fly along the dam face
    .follow(T0(7), (t, u) => ({ pos: [lerp(90, -40, u), lerp(10, 16, u), DAMZ + lerp(45, 60, u)], look: [lerp(50, -70, u), BED + 3, DAMZ] }), { fov: 60 })
    // S8 cool breezes skim over the water into the palace: race along with them
    .follow(T0(8), (t, u) => ({ pos: [lerp(-150, -72, u), lerp(3, 7, u), lerp(46, 30, u)], look: [lerp(-60, -20, u), 5, lerp(10, 0, u)] }), { fov: 60 })
    // S9-S10 hot sun on the roof, then the marble dress: slide along the front
    .follow(T0(9), (t, u) => { const k = clamp((t - T0(9)) / (T1(10) - T0(9))); return { pos: [lerp(72, -50, k), lerp(4, 12, k), lerp(70, 62, k) + 6 * Math.sin(k * 3)], look: [lerp(40, -60, k), lerp(20, 9, k), lerp(36, 44, k)] }; }, { fov: 58 })
    // S11 the courtyards open up: dive in over the roof
    .follow(T0(11), (t, u) => { const a = lerp(-0.9, 0.3, u), r = lerp(70, 44, u); return { pos: [-12 + Math.sin(a) * r, lerp(48, 24, u), Math.cos(a) * r], look: [-12, lerp(8, 4, u), 0] }; }, { fov: 58 })
    // S12 the lotus pool and fountains, inside the courtyard
    .follow(T0(12), (t, u) => ({ pos: [lerp(-31, 2, u), PY + lerp(4, 6, u), lerp(21, 15, u)], look: [POOL.x + lerp(-8, 6, u), PY + 2, -2] }), { fov: 62 })
    // S13-S14 the lake dries out; people walk across the mud
    .follow(T0(13), (t, u) => { const k = clamp((t - T0(13)) / (T1(14) - T0(13))); return { pos: [lerp(44, 8, k), lerp(3, -3.5, k), lerp(SHORE - 6, 78, k)], look: [lerp(-10, 2, k), lerp(-3, 4, k), lerp(70, 20, k)] }; }, { fov: 62 })
    // S15 cricket on the lakebed: Gus takes the catch, camera circling
    .follow(T0(15), (t, u) => { const a = lerp(0.9, 0.15, u), r = lerp(12, 10, u); return { pos: [GC.x - 2 + Math.sin(a) * r, BED + lerp(2, 2.8, u), GC.z + Math.cos(a) * r], look: [GC.x - 3, BED + 4, GC.z - 1] }; }, { fov: 60 })
    // S16-S17 grand finale: sweep round the palace on the refilled lake
    .follow(T0(16), (t, u) => { const k = clamp((t - T0(16)) / (T1(17) - T0(16))); const a = lerp(-1.0, 1.3, k), r = lerp(100, 80, k); return { pos: [Math.sin(a) * r, lerp(26, 8, k), Math.cos(a) * r + 6], look: [0, lerp(6, 9, k), 0] }; }, { fov: 58 })
    // S18 golden hour hero
    .follow(T0(18), (t, u) => { const k = ease.inOut(u); const a = lerp(-0.7, 0.1, k), r = lerp(78, 104, k); return { pos: [Math.sin(a) * r, lerp(2.5, 30, k), Math.cos(a) * r], look: [0, lerp(9, 13, k), 0] }; }, { fov: 56 })
    // S19 Gus on the jetty, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(12.2, 11.2, clamp((t - T0(19)) / (END - T0(19)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.2 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.2 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.cool, wn.view, wn.bakes, wn.four, wn.edge, wn.float, wn.natural, wn.six, wn.air, wn.hammers, wn.white, wn.courtyards, wn.lotus, wn.drought, wn.y2005, tCatch, wn.y1746, wn.three, wn.hotel, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.3, type: 'thud' }, { t: T0(4) + 0.4, type: 'thud' }, { t: T0(7) + 0.5, type: 'thud' }, { t: (wn.white ?? T0(10) + 1.5), type: 'ding' }, { t: tHit, type: 'thud' }, { t: tCatch, type: 'ding' }, { t: (wn.lotus ?? T0(12) + 1.3), type: 'ding' });

  scene.updateMatrixWorld(true);
  { const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 12, GUSF.y + 3.5, GUSF.z + dz * 12], [GUSF.x, GUSF.y + 1, GUSF.z], 1.0)) console.error('lake-palace: blocked final view'); }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
