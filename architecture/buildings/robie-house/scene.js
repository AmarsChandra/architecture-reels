// Robie House: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): the street runs along x at z 14..26; the narrow lot is x -29..29, z -9..10 on its north side.
// The house group H sits 3 m low ("main floor at the sidewalk") until S14 lifts it.
import { withFollow, screenPlace, toScreen, inst, tiledBox, hipGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, d = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  scene.fog.near = 320; scene.fog.far = 1100;

  // ---------------- textures ----------------
  const canvasTex = (w, h, draw, repeat = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const BR = ['#a3593c', '#97503a', '#ad6443', '#8c4834', '#a65e45'];
  // ordinary brick: 0.5 x 0.22 m bricks, white joints both ways. Tile = 1.08 x 0.52 m
  const ordTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#ece4d4'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let row = 0; row < 2; row++) for (let i = -1; i < 3; i++) {
      const x = i * 256 + (row ? 128 : 0) + 10, y = row * 128 + 10;
      g.fillStyle = BR[Math.floor(r() * BR.length)]; g.fillRect(x, y, 236, 108);
    }
  });
  // Roman brick: long thin bricks, deep shadowed bed joints, flush red head joints. Tile = 1.88 x 0.28 m
  const romTex = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#4e3d31'; g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let row = 0; row < 2; row++) {
      const y = row * 128 + 18;
      g.fillStyle = '#8e4533'; g.fillRect(0, y, w, 92);                        // head joints (flush, brick red)
      for (let i = -1; i < 3; i++) {
        const x = i * 512 + (row ? 170 : 0) + 11;
        g.fillStyle = BR[Math.floor(r() * BR.length)]; g.fillRect(x, y, 490, 92);
      }
      const gr = g.createLinearGradient(0, y - 18, 0, y); gr.addColorStop(0, '#3a2c22'); gr.addColorStop(1, '#6b584a');
      g.fillStyle = gr; g.fillRect(0, y - 18, w, 18);
    }
  });
  const glassTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#cfe0da'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2e2a26'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
    const dia = (cx, cy, s, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx, cy - s); g.lineTo(cx + s * 0.6, cy); g.lineTo(cx, cy + s); g.lineTo(cx - s * 0.6, cy); g.closePath(); g.fill(); g.stroke(); };
    g.lineWidth = 3;
    for (const x of [24, 104]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    dia(64, 70, 46, '#e7a83a'); dia(64, 70, 22, '#c0392b'); dia(64, 170, 30, '#5f9a4a'); dia(64, 228, 16, '#e7a83a');
    for (const y of [130, 200]) { g.beginPath(); g.moveTo(24, y); g.lineTo(104, y); g.stroke(); }
  }, false);

  // ---------------- ground, streets ----------------
  kit.plane(scene, [3000, 3000], 0xb9c39a, [0, -0.06, 0]);
  const asphalt = kit.mat(0x4b5057), walk = kit.mat(0xd6d0c4);
  kit.box(scene, [520, 0.1, 12], 0, [0, -0.04, 20], { material: asphalt });          // 58th street (along x)
  kit.box(scene, [12, 0.1, 520], 0, [-38, -0.03, 0], { material: asphalt });          // cross street (along z)
  for (const z of [12.5, 27.5]) kit.box(scene, [520, 0.16, 3], 0, [0, -0.04, z], { material: walk });
  for (const x of [-45.5, -30.5]) kit.box(scene, [3, 0.15, 520], 0, [x, -0.04, 0], { material: walk });
  for (let x = -250; x < 250; x += 7) if (Math.abs(x + 38) > 8) kit.box(scene, [3.4, 0.12, 0.3], 0xf2c14e, [x, 0, 20]);
  for (let z = -250; z < 250; z += 7) if (Math.abs(z - 20) > 8) kit.box(scene, [0.3, 0.12, 3.4], 0xf2c14e, [-38, 0, z]);
  const lot = kit.box(scene, [58, 0.08, 19], 0x9fc47a, [0, -0.04, 0.5]);

  // ---------------- neighbourhood: tall narrow houses with fences, trees ----------------
  const roofGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1); roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateX(Math.PI / 6);
  { const p = roofGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + 0.25) * 1.333); roofGeo.computeVertexNormals(); }
  const roofCols = [0x5d4a44, 0x4a525c, 0x6b3f36, 0x3f4650];
  const hcol = [0xb0603f, 0x9a4e3a, 0xc9a77c, 0xd6c3a0, 0x8a5a44, 0xbfb6a6, 0xa3735a];
  const rH = rng(58), fenceBars = [];
  const house = (x, zFront, dirZ) => {             // dirZ = +1: faces +z (north side of street); -1 faces -z
    const w = 8 + rH() * 2.5, d = 11, h = 7 + rH() * 4.5, zc = zFront - dirZ * d / 2;
    const g = new THREE.Group(); g.position.set(x, 0, zc); scene.add(g);
    kit.box(g, [w, h, d], hcol[Math.floor(rH() * hcol.length)], [0, 0, 0]);
    const rf = new THREE.Mesh(roofGeo, kit.mat(roofCols[Math.floor(rH() * 4)])); rf.scale.set(d + 0.6, 3.2, w + 0.6); rf.rotation.y = Math.PI / 2; rf.position.y = h; rf.castShadow = true; g.add(rf);
    const fz = dirZ * (d / 2 + 0.05);
    for (let fl = 0; fl < Math.floor(h / 3.2); fl++) for (const wx of [-w / 4, w / 4]) kit.box(g, [1.3, 1.6, 0.2], 0x41566b, [wx, 1.1 + fl * 3.2, fz], { roughness: 0.3 });
    kit.box(g, [w * 0.7, 0.3, 2.4], 0xe9e2d4, [0, 2.7, fz + dirZ * 1.2]);                          // porch roof
    for (const px of [-w * 0.33, w * 0.33]) kit.box(g, [0.3, 2.7, 0.3], 0xe9e2d4, [px, 0, fz + dirZ * 2.2]);
    kit.box(g, [1.0, 2.1, 0.2], 0x6b3f2a, [0, 0, fz]);
  };
  for (let x = 36; x < 230; x += 12.5) house(x, 5, 1);
  for (let x = -54; x > -230; x -= 12.5) house(x, 5, 1);
  for (let x = -224; x < 230; x += 12.5) if (Math.abs(x + 38) > 10) house(x, 32, -1);
  kit.city(scene, [-260, -120, 260, -22], { seed: 4, minH: 7, maxH: 16, cell: 14, fill: 0.75 });
  kit.city(scene, [-260, 52, 260, 170], { seed: 9, minH: 7, maxH: 18, cell: 14, fill: 0.75 });
  // iron fences along front yards (thin bars: lots of detail for the street run)
  const barGeo = new THREE.BoxGeometry(0.07, 1.3, 0.07), barMat = kit.mat(0x1f2328);
  const barList = [];
  for (const [z, x0, x1] of [[10.6, 31, 230], [10.6, -230, -48], [29.4, -230, -46], [29.4, -30, 230]]) for (let x = x0; x < x1; x += 0.45) barList.push([x, z]);
  const bars = inst(scene, barGeo, barMat, barList.length, false);
  { const o = new THREE.Object3D(); barList.forEach(([x, z], i) => { o.position.set(x, 0.65, z); o.updateMatrix(); bars.setMatrixAt(i, o.matrix); }); }
  for (const [z, x0, x1] of [[10.6, 31, 230], [10.6, -230, -48], [29.4, -230, -46], [29.4, -30, 230]]) kit.box(scene, [x1 - x0, 0.08, 0.08], 0x1f2328, [(x0 + x1) / 2, 1.25, z]);
  const trees = [];
  for (let x = -226; x < 230; x += 9) {
    if (Math.abs(x + 38) < 8) continue;
    if (!(x > -33 && x < 26)) trees.push(kit.tree(scene, [x, 0, 13.4], 1.5 + ((x * 7) % 5 + 5) % 5 * 0.12));
    trees.push(kit.tree(scene, [x + 4, 0, 26.6], 1.5 + ((x * 3) % 5 + 5) % 5 * 0.12));
  }
  for (let z = -220; z < 230; z += 9) if (Math.abs(z - 20) > 10) for (const x of [-46.6, -29.4]) if (!(z > -14 && z < 12)) trees.push(kit.tree(scene, [x, 0, z], 1.6));
  // lamp posts
  for (let x = -220; x < 230; x += 18) for (const z of [13.6, 26.4]) { if (z < 20 && x + 2 > -48 && x + 2 < 27) continue; kit.box(scene, [0.22, 5.2, 0.22], 0x2f343a, [x + 2, 0, z]); kit.box(scene, [0.5, 0.4, 0.5], 0xf6efd8, [x + 2, 5.2, z]); }
  // parked cars
  const rC = rng(12);
  for (let x = -224; x < 230; x += 6.4) {
    if (Math.abs(x + 38) < 9) continue;
    if (rC() < 0.78 && !(x > -32 && x < 26)) kit.car(scene, [x, 0, 15.3], P.cars[Math.floor(rC() * 7)], 0);
    if (rC() < 0.78) kit.car(scene, [x + 2, 0, 24.7], P.cars[Math.floor(rC() * 7)], Math.PI);
  }
  // moving traffic
  const traffic = [];
  for (let n = 0; n < 40; n++) {
    const lane = n % 2, c = kit.car(scene, [0, 0, 0], P.cars[(n * 3) % 7], lane ? Math.PI : 0);
    traffic.push({ c, lane, x0: n * 11.9 + (n % 3) * 3, v: lane ? 11 : 12.5 });
  }
  const cross = [];
  for (let n = 0; n < 8; n++) { const lane = n % 2, c = kit.car(scene, [0, 0, 0], P.cars[(n * 5 + 1) % 7], lane ? Math.PI / 2 : -Math.PI / 2); cross.push({ c, lane, z0: n * 61, v: 9 + (n % 3) * 1.5 }); }
  on(t => {
    traffic.forEach(o => { const s = ((o.x0 + o.v * t) % 460 + 460) % 460 - 230; o.c.position.set(o.lane ? -s : s, 0, o.lane ? 18.6 : 21.4); o.c.rotation.y = o.lane ? Math.PI : 0; });
    cross.forEach(o => { const s = ((o.z0 + o.v * t) % 460 + 460) % 460 - 230; o.c.position.set(o.lane ? -36.4 : -39.6, 0, o.lane ? s : -s); o.c.visible = !(((t >= T0(10) - 0.1 && t < T0(11)) || (t >= T0(8) - 0.1 && t < T0(9))) && Math.abs(s) < 22); });
  });
  // pedestrians on the sidewalks
  const peds = [];
  for (let n = 0; n < 46; n++) { const side = n % 2; peds.push({ p: kit.person(scene, [0, 0, 0]), z: side ? 27.6 : 12.2 + (n % 3) * 0.3, x0: n * 19.3, v: (n % 3 ? 1 : -1) * (1.1 + (n % 4) * 0.25) }); }
  on(t => peds.forEach((o, n) => { const s = ((o.x0 + o.v * t) % 400 + 400) % 400 - 200; o.p.position.set(s, Math.abs(Math.sin(t * 7 + n)) * 0.06, o.z); }));

  // ---------------- naive tall box (S1-S3) ----------------
  const ordMat = new THREE.MeshStandardMaterial({ map: ordTex, roughness: 0.9 });
  const tall = new THREE.Group(); scene.add(tall);
  tiledBox(tall, [11, 13, 10], ordMat, [0, 0, 0], [1.08, 0.52]);
  { const rf = new THREE.Mesh(roofGeo, kit.mat(0x5d4a44)); rf.scale.set(10.6, 3.6, 11.6); rf.rotation.y = Math.PI / 2; rf.position.y = 13; rf.castShadow = true; tall.add(rf); }
  for (let fl = 0; fl < 4; fl++) for (const wx of [-3.3, 0, 3.3]) kit.box(tall, [1.4, 1.8, 0.2], 0x41566b, [wx, 1.0 + fl * 3.1, 5.05], { roughness: 0.3 });
  tall.visible = false;
  // prairie grass (S2)
  const tuftGeo = new THREE.ConeGeometry(0.35, 1.3, 4), tuftMat = kit.mat(0xc2b46a);
  const rT = rng(21), tuftList = [];
  for (let n = 0; n < 420; n++) { const x = -27 + rT() * 54, z = -8 + rT() * 17; if (Math.abs(x) < 6.5 && Math.abs(z) < 6) continue; tuftList.push([x, z, 0.6 + rT() * 0.9, rT() * 6]); }
  const tufts = inst(scene, tuftGeo, tuftMat, tuftList.length, false);
  const _o = new THREE.Object3D();

  // ---------------- Robie House ----------------
  const H = new THREE.Group(); scene.add(H);
  const brickMat = new THREE.MeshStandardMaterial({ map: ordTex, roughness: 0.9 });
  const TB = [1.08, 0.52];
  const stone = kit.mat(0xe6dcc5), plaster = kit.mat(0xf1ebe0);
  const bx = (p, s, m, pos) => kit.box(p, s, 0, pos, { material: m });
  const shell = new THREE.Group(); H.add(shell);               // everything except roofs / upper floor / interior
  tiledBox(shell, [36, 3, 9], brickMat, [-2, 0, -0.5], TB);                                 // ground floor
  bx(shell, [36.4, 0.2, 9.4], stone, [-2, 2.95, -0.5]);
  bx(shell, [40.6, 0.3, 9.6], kit.mat(0xb79a7a), [-4, 3, 0]);                                // main floor slab
  tiledBox(shell, [40, 0.9, 0.5], brickMat, [-4, 3.3, 4.25], TB);                          // south sill wall
  bx(shell, [40.4, 0.15, 0.8], stone, [-4, 4.2, 4.25]);
  const clearGlass = new THREE.MeshStandardMaterial({ color: 0x5f7f96, roughness: 0.25, transparent: true, opacity: 1 });
  bx(shell, [40, 1.9, 0.12], clearGlass, [-4, 4.35, 4.3]);                                   // south glass band
  const piers = [];
  for (let x = -23.75; x <= 15.8; x += 1.6) piers.push(tiledBox(shell, [0.42, 1.9, 0.62], brickMat, [x, 4.35, 4.3], TB));
  bx(shell, [40.4, 0.15, 0.8], stone, [-4, 6.25, 4.25]);
  tiledBox(shell, [40, 3.1, 0.5], brickMat, [-4, 3.3, -4.25], TB);                          // north wall
  bx(shell, [28, 1.1, 0.1], kit.mat(0x41566b, { roughness: 0.3 }), [-6, 4.6, -4.55]);
  const westWall = new THREE.Group(); shell.add(westWall);
  tiledBox(westWall, [0.5, 0.9, 9], brickMat, [-24, 3.3, 0], TB);
  bx(westWall, [0.12, 1.9, 8.5], clearGlass, [-24, 4.35, 0]);
  tiledBox(westWall, [0.5, 1.2, 9], brickMat, [-24, 6.25, 0], TB);
  tiledBox(shell, [0.5, 3.1, 9], brickMat, [16, 3.3, 0], TB);                               // east end
  tiledBox(shell, [40, 0.3, 0.5], brickMat, [-4, 6.4, 4.25], TB);                           // lintel brick
  // the hidden front door (S14) on the ground floor south wall
  const door = kit.box(H, [1.2, 2.3, 0.14], 0x3f7d5b, [3, 0, 4.05], { unique: true, emissive: 0x3f7d5b, emissiveIntensity: 0.25 });
  // interior (seen with the roof lifted off, S10-S12)
  const inside = new THREE.Group(); H.add(inside);
  bx(inside, [39, 0.05, 8.2], kit.mat(0xc9a27a), [-4, 3.3, 0]);
  const parts = [-14.5, 6.5, 11].map(x => bx(inside, [0.25, 2.9, 8.2], plaster, [x, 3.35, 0]));
  bx(inside, [5, 0.05, 4], kit.mat(0x9b5a3c), [-17, 3.36, 0]);                                // rug
  bx(inside, [4.2, 0.8, 1.2], kit.mat(0x6f7f5a), [-17, 3.35, -2.8]);                          // sofa
  bx(inside, [4.2, 0.6, 0.4], kit.mat(0x6f7f5a), [-17, 3.95, -3.3]);
  bx(inside, [5, 0.8, 1.6], kit.mat(0x7a4a30), [5, 3.35, 0]);                                 // dining table
  for (let k = 0; k < 6; k++) bx(inside, [0.6, 1.4, 0.6], kit.mat(0x5a3522), [3 + (k % 3) * 2, 3.35, k < 3 ? -1.4 : 1.4]);
  const residents = [[-19, -1], [-15, 1.2], [-11, -0.5], [3, -2.2], [7, 2.2], [9.5, -1.8]].map(([x, z]) => kit.person(inside, [x, 3.35, z], 1));
  // fireplace + chimney (rises in S12)
  const chim = new THREE.Group(); chim.position.set(-4.5, 0, 0); H.add(chim);
  tiledBox(chim, [2.6, 11.8, 2.2], brickMat, [0, 0, 0], TB);
  bx(chim, [3.0, 0.3, 2.6], stone, [0, 11.8, 0]);
  bx(chim, [0.12, 1.1, 1.3], kit.mat(0x1a1410), [-1.32, 3.35, 0]);
  bx(chim, [0.12, 1.1, 1.3], kit.mat(0x1a1410), [1.32, 3.35, 0]);
  const flames = [];
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 6), kit.mat(0xff9a2e, { unique: true, emissive: 0xff6a00, emissiveIntensity: 1.2 }));
    f.position.set(sx * 1.45, 3.7, -0.35 + k * 0.35); chim.add(f); flames.push(f);
  }
  bx(chim, [1.4, 0.12, 0.1], stone, [0, 0, 0]).visible = false;
  // main roof (cantilevers past both ends) + hidden steel
  const roofG = new THREE.Group(); roofG.position.set(-4.25, 6.4, 0); H.add(roofG);
  const soffitMat = new THREE.MeshStandardMaterial({ color: 0xeadfcb, roughness: 0.85, transparent: true, opacity: 1 });
  const hipMat = new THREE.MeshStandardMaterial({ color: 0x7e4632, roughness: 0.85, transparent: true, opacity: 1, side: THREE.DoubleSide });
  const RW = 52.5, RD = 13;
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.38, RD), soffitMat); soffit.position.y = 0.19; soffit.castShadow = soffit.receiveShadow = true; roofG.add(soffit);
  const hip = new THREE.Mesh(hipGeo(RW - 0.4, RD - 0.4, 1.1), hipMat); hip.position.y = 0.38; hip.castShadow = true; roofG.add(hip);
  const steelMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const steel = [];
  for (const z of [-2.4, 2.4]) steel.push(bx(roofG, [RW - 0.6, 0.26, 0.22], steelMat, [0, 0.06, z]));
  for (let x = -24; x <= 24; x += 4) steel.push(bx(roofG, [0.18, 0.22, RD - 1], steelMat, [x, 0.08, 0]));
  steel.forEach(s => (s.visible = false));
  // upper (bedroom) floor + its roof
  const upper = new THREE.Group(); H.add(upper);
  tiledBox(upper, [14, 2.8, 7], brickMat, [-1, 6.75, 0], TB);
  bx(upper, [12, 1.2, 0.1], kit.mat(0x41566b, { roughness: 0.3 }), [-1, 7.6, 3.55]);
  { const s = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 11), soffitMat); s.position.set(-1, 9.7, 0); s.castShadow = true; upper.add(s);
    const h2 = new THREE.Mesh(hipGeo(21.6, 10.6, 0.8), hipMat); h2.position.set(-1, 9.85, 0); h2.castShadow = true; upper.add(h2); }
  // art glass panels (S15)
  const artMat = new THREE.MeshStandardMaterial({ map: glassTex, emissiveMap: glassTex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.4 });
  const panels = [];
  for (let x = -23.75 + 0.8; x < 15.8; x += 1.6) { const p = bx(shell, [1.15, 1.86, 0.05], artMat, [x, 4.37, 4.4]); p.castShadow = false; panels.push(p); }
  // street wall with stone coping and urns (outside H, stays at street level)
  tiledBox(scene, [46, 1.0, 0.5], brickMat, [-6, 0, 8.6], TB);
  kit.box(scene, [46.4, 0.14, 0.8], 0xe6dcc5, [-6, 1.0, 8.6]);
  for (const x of [-27, -12, 3, 15]) { kit.box(scene, [1.2, 0.7, 1.2], 0xe6dcc5, [x, 1.14, 8.6]); kit.tree(scene, [x, 1.4, 8.6], 0.45); }
  const fireLight = new THREE.PointLight(0xff9a40, 0, 12); fireLight.position.set(-6.2, 4, 0); H.add(fireLight);

  // ---------------- brick demo wall (S5-S7), back of the lot ----------------
  const DW = new THREE.Group(); DW.position.set(0, 0, -13.5); scene.add(DW);
  const backMat = kit.mat(0xece4d4, { unique: true });
  const backing = bx(DW, [12.4, 4.3, 0.2], backMat, [0, 0, 0]);
  kit.box(DW, [12.8, 0.25, 0.5], 0xe6dcc5, [0, 4.3, 0.05]);
  const ordB = [], romB = [], fillB = [];
  for (let r = 0; r < 16; r++) for (let i = 0; i < 24; i++) { const x = -6 + 0.27 + i * 0.54 + (r % 2) * 0.27; if (x > 5.73) continue; ordB.push([x, 0.15 + r * 0.26, r]); }
  for (let r = 0; r < 30; r++) {
    const xs = []; for (let i = -1; i < 14; i++) { const x = -6 + 0.45 + i * 0.94 + (r % 3) * 0.31; if (x < -5.55 || x > 5.55) continue; xs.push(x); romB.push([x, 0.09 + r * 0.14, r]); }
    for (let k = 0; k < xs.length - 1; k++) fillB.push([(xs[k] + xs[k + 1]) / 2, 0.09 + r * 0.14, r]);
  }
  const brickGeoO = new THREE.BoxGeometry(0.5, 0.22, 0.2), brickGeoR = new THREE.BoxGeometry(0.9, 0.1, 0.2), fillGeo = new THREE.BoxGeometry(0.045, 0.1, 0.2);
  const bmat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const iO = inst(DW, brickGeoO, bmat, ordB.length), iR = inst(DW, brickGeoR, bmat, romB.length), iF = inst(DW, fillGeo, kit.mat(0x8e4533), fillB.length);
  const rB = rng(8), colr = new THREE.Color();
  ordB.forEach((b, i) => iO.setColorAt(i, colr.set(BR[Math.floor(rB() * 5)])));
  romB.forEach((b, i) => iR.setColorAt(i, colr.set(BR[Math.floor(rB() * 5)])));
  const setInst = (im, list, f) => { list.forEach((b, i) => { const [sx, sy] = f(b, i); _o.position.set(b[0], b[1], 0.2); _o.scale.set(Math.max(1e-3, sx), Math.max(1e-3, sy), 1); _o.rotation.set(0, 0, 0); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); }); im.instanceMatrix.needsUpdate = true; };

  // ---------------- overlays ----------------
  const L = (txt, col) => { const s = kit.label(scene, txt, [0, 0, 0], 1, col ? { color: col } : {}); s.visible = false; return s; };
  const Bb = txt => { const s = kit.bubble(scene, txt, [0, 0, 0], 1); s.visible = false; return s; };
  const Lb = {
    flat: L('PRAIRIE = FLAT'), ft60: L('60 FT'), grid: L('GRID'), roman: L('ROMAN BRICK'), stripes: L('SHADOW STRIPES'),
    ft20: L('≈ 20 FT'), noPost: L('NO POSTS', '#ffd36b'), steel: L('HIDDEN STEEL', '#ff8a6b'), summer: L('SUMMER SUN', '#ffd36b'), winter: L('WINTER SUN', '#ffd36b'),
    room: L('ONE LONG ROOM'), door: L('HIDDEN DOOR'), glass: L('ART GLASS'), title: L('ROBIE HOUSE'), sub: L('Chicago'),
  };
  const B = { sofa: Bb('Nice sofa!'), dinner: Bb('Is that soup?'), solid: Bb('Solid!'), next: Bb('Next?'), where: Bb('Door?') };
  // dimension rods
  const dimMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dim60 = new THREE.Group(); scene.add(dim60);
  bx(dim60, [0.35, 0.2, 19], dimMat, [27.5, 0.3, 0.5]); for (const z of [-9, 10]) bx(dim60, [0.35, 1.6, 0.35], dimMat, [27.5, 0, z]);
  dim60.visible = false;
  const dim20 = new THREE.Group(); H.add(dim20);
  bx(dim20, [6.5, 0.14, 0.14], dimMat, [-27.25, 5.4, 6.2]); for (const x of [-24, -30.5]) bx(dim20, [0.14, 1.0, 0.14], dimMat, [x, 4.9, 6.2]);
  dim20.visible = false;
  // sun diagram (S10)
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), kit.mat(0xffd36b, { unique: true, emissive: 0xffb02e, emissiveIntensity: 1.4 })); scene.add(sunBall); sunBall.visible = false;
  const rayMat = kit.mat(0xffd36b, { unique: true, emissive: 0xffc23a, emissiveIntensity: 1.0, transparent: true, opacity: 0.85 });
  const rays = [0, 1, 2, 3].map(() => { const g = new THREE.CylinderGeometry(0.09, 0.09, 1, 6); g.translate(0, 0.5, 0); const m = new THREE.Mesh(g, rayMat); scene.add(m); m.visible = false; return m; });
  const patch = kit.box(H, [7.5, 0.04, 1], 0xffe08a, [-19.5, 3.36, 0], { unique: true, emissive: 0xffc860, emissiveIntensity: 0.9 }); patch.castShadow = false; patch.visible = false;
  const horizon = [6.8, 4.25, 1.07].map(y => { const g = new THREE.BoxGeometry(1, 0.09, 0.09); g.translate(0.5, 0, 0); const m = new THREE.Mesh(g, kit.mat(0xffe08a, { unique: true, emissive: 0xffc860, emissiveIntensity: 1.2 })); m.position.set(-34, y, y > 2 ? 6.65 : 9.05); scene.add(m); m.visible = false; return m; });

  // ---------------- Gus ----------------
  const GS = 0.8;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const perch = V3(-30.0, 6.8, 5.75);           // south-west tip of the main roof (raised house)

  // ---------------- timeline ----------------
  const setRay = (m, a, b) => { const d = b.clone().sub(a); m.position.copy(a); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); m.scale.set(1, Math.max(0.01, d.length()), 1); };
  on(t => {
    const gold = prog(t, T0(18) - 0.2, 1.4);
    setGolden(gold);
    sun.target.position.set(-6, 0, 4); sun.position.set(-6 + 120 + 120 * gold, sun.position.y, 4 + 140);

    trees.forEach((tr, n) => { tr.rotation.z = Math.sin(t * 1.7 + n) * 0.03; });
    // tall box (S1 drop, S3 squash)
    tall.visible = t >= T0(1) && t < T0(3) + 1.0;
    if (tall.visible) {
      const drop = prog(t, T0(1) + 0.15, 0.55, ease.in);
      const sq = prog(t, T0(3) + 0.2, 0.8, ease.inOut);
      tall.position.y = lerp(45, 0, drop);
      tall.scale.set(lerp(1, 2.6, sq), lerp(1, 0.22, sq) * (1 + 0.08 * Math.sin(clamp((t - T0(1) - 0.7) / 0.35) * Math.PI) * (t < T0(2) ? 1 : 0)), lerp(1, 0.8, sq));
    }
    // prairie grass
    const gk = t >= T0(2) && t < T0(3) + 1.0 ? prog(t, T0(2) + 0.3, 1.0, ease.out) * (1 - prog(t, T0(3) + 0.3, 0.6)) : 0;
    tufts.visible = gk > 0.01;
    if (tufts.visible) { tuftList.forEach(([x, z, s, ph], i) => { _o.position.set(x, 0.65 * s * gk, z); _o.rotation.set(Math.sin(t * 3 + ph) * 0.3, 0, Math.sin(t * 3.6 + ph) * 0.35); _o.scale.setScalar(s * gk + 1e-3); _o.updateMatrix(); tufts.setMatrixAt(i, _o.matrix); }); tufts.instanceMatrix.needsUpdate = true; }

    // house appears in S3, stretches along the lot in S4, lifts in S14
    H.visible = t >= T0(3) + 0.95;
    const grow = prog(t, T0(3) + 0.95, 0.9, ease.back);
    const stretch = prog(t, T0(4) + 0.5, 1.6, ease.inOut);
    H.scale.set(lerp(0.45, 1, stretch) * lerp(0.7, 1, grow), Math.max(0.01, grow), 1);
    H.position.set(0, lerp(-3, 0, prog(t, T0(14) + 0.2, 1.6, ease.inOut)), 0);
    // textures: Roman brick after S7
    const romanOn = t >= T0(7);
    if ((brickMat.map === romTex) !== romanOn) { brickMat.map = romanOn ? romTex : ordTex; brickMat.needsUpdate = true; }
    // roof cantilevers slide out (S8); before that the roof stops at the walls
    const cant = prog(t, T0(8) + 0.6, 1.4, ease.out);
    roofG.scale.x = lerp(40.6 / RW, 1, cant);
    dim60.visible = t >= wt(/sixty/i, 4) - 0.2 && t < T0(5);
    dim20.visible = t >= wt(/twenty/i, 8) && t < T0(9);
    // x-ray steel (S9)
    const xr = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, 0.5) : 0;
    soffitMat.opacity = hipMat.opacity = 1 - 0.8 * xr; soffitMat.depthWrite = hipMat.depthWrite = xr < 0.4;
    const sg = prog(t, T0(9) + 0.5, D(9) * 0.6, ease.out);
    steel.forEach((s, n) => { s.visible = xr > 0.3; s.scale.set(n < 2 ? Math.max(0.01, sg) : 1, 1, n < 2 ? 1 : Math.max(0.01, clamp(sg * 1.6 - n * 0.06))); });
    steelMat.emissiveIntensity = 0.3 + 0.9 * Math.max(0, Math.sin((t - T0(9)) * 5));
    // roof lift-off cutaway (S11-S12), see-through end wall + glass for S10-S12
    const lift = t >= T0(11) && t < T0(13) ? prog(t, T0(11) + 0.1, 0.9, ease.inOut) * (1 - prog(t, T1(12) - 0.35, 0.35)) : 0;
    roofG.position.y = 6.4 + 14 * lift; upper.position.y = 14 * lift;
    roofG.visible = upper.visible = lift < 0.98;
    westWall.visible = !(t >= T0(10) && t < T0(13));
    clearGlass.opacity = t >= T0(10) && t < T0(13) ? 0.25 : 1; clearGlass.depthWrite = clearGlass.opacity > 0.5;
    inside.visible = t >= T0(10) && t < T0(15);
    parts.forEach((p, n) => { const k = prog(t, T0(11) + 0.9 + n * 0.25, 0.6, ease.in); const sy = Math.max(0.01, 1 - k); p.scale.y = sy; p.position.y = 3.35 + 1.45 * sy; p.visible = sy > 0.02; });
    residents.forEach((p, n) => { p.position.y = 3.35 + Math.abs(Math.sin(t * 4 + n)) * 0.08; p.rotation.y = Math.sin(t * 1.3 + n) * 0.6; });
    // chimney rises (S12)
    const ch = t >= T0(12) ? prog(t, T0(12) + 0.15, 0.9, ease.back) : 0;
    chim.visible = ch > 0.01; chim.scale.y = Math.max(0.01, ch);
    flames.forEach((f, n) => { f.scale.set(1, 0.7 + 0.5 * Math.abs(Math.sin(t * 11 + n * 1.7)), 1); });
    fireLight.intensity = ch > 0.5 && t < T0(15) ? 3 + Math.sin(t * 13) * 0.8 : 0;
    // sun diagram (S10): summer (steep, stopped by the eave) then winter (low, reaches deep inside)
    const sOn = t >= T0(10) && t < T0(11);
    sunBall.visible = sOn; patch.visible = sOn;
    rays.forEach(r => (r.visible = sOn));
    if (sOn) {
      const yOff = H.position.y, sw = prog(t, T0(10) + D(10) * 0.45, 0.9, ease.inOut);
      const ang = lerp(72, 25, sw) * Math.PI / 180, dir = V3(0, Math.sin(ang), Math.cos(ang));
      const edge = V3(-19.5, 6.35 + yOff, 6.6);
      sunBall.position.copy(edge).addScaledVector(dir, 34).add(V3(-6, 0, 0));
      const floorY = 3.36 + yOff;
      rays.forEach((r, n) => {
        const a = edge.clone().add(V3(lerp(-3, 3, n / 3), 0, 0));
        const start = a.clone().addScaledVector(dir, 30);
        const hitZ = a.z - (a.y - floorY) / Math.tan(ang);
        setRay(r, start, V3(a.x, floorY, hitZ));
      });
      const reach = 6.6 - (6.35 - 3.36) / Math.tan(ang);              // where the edge ray meets the floor
      const z0 = Math.max(reach, 0.2), len = Math.max(0.05, 4.3 - z0);
      patch.visible = reach < 4.2; patch.scale.z = len; patch.position.z = z0 + len / 2;
    }
    // hidden door slides round the back (S14)
    const dk = prog(t, wt(/door/i, 14, 2.2) - 0.1, 1.2, ease.inOut);
    { const path = dk < 0.6 ? dk / 0.6 : 1, turn = dk < 0.6 ? 0 : (dk - 0.6) / 0.4;
      door.position.set(lerp(3, 16.1, path), 0 + 1.15, lerp(4.05, -4.0, turn)); door.rotation.y = turn > 0 ? Math.PI / 2 : 0;
      }
    // art glass pops in (S15)
    panels.forEach((p, n) => { const ta = T0(15) + 0.25 + n * (D(15) * 0.75 / panels.length); const k = t >= ta ? prog(t, ta, 0.35, ease.back) : 0; p.visible = k > 0.01; p.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); });
    // horizon lines (S17)
    horizon.forEach((m, n) => { const k = t >= T0(17) && t < T0(18) ? prog(t, T0(17) + 0.4 + n * 0.3, D(17) * 0.6, ease.inOut) : 0; m.visible = k > 0.01; m.scale.x = Math.max(0.01, 58 * k); });
    // brick demo wall
    DW.visible = t >= T0(5) - 0.05 && t < T0(8);
    if (DW.visible) {
      setInst(iO, ordB, b => { const k = prog(t, T0(6) + 0.2 + (15 - b[2]) * 0.035, 0.35); return [1, 1 - k]; });
      setInst(iR, romB, b => { const k = prog(t, T0(6) + 0.45 + (29 - b[2]) * 0.02, 0.4, ease.out); return [k, 1]; });
      const ft = wt(/flush/i, 6, 2.6);
      setInst(iF, fillB, b => { const k = t >= ft + (29 - b[2]) * 0.012 ? 1 : 0; return [1, k]; });
      const rk = prog(t, T0(7) + 0.3, 1.3, ease.inOut);
      backing.position.z = -0.16 * rk; backMat.color.set(0xece4d4).lerp(new THREE.Color(0x4e3f33), rk);
    }

    // Gus: gag on the roof tip (S16), then the closing perch (S19)
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16), 1.3, ease.out);
      gus.position.set(perch.x + lerp(-9, 0, k), perch.y + lerp(5, 0, k), perch.z + lerp(9, 0, k));
      const b = t > T0(16) + 1.5 ? Math.abs(Math.sin((t - T0(16) - 1.5) * 6.5)) * 0.55 * (t < T1(16) - 0.4 ? 1 : 0) : 0;
      gus.position.y += b; gus.rotation.set(0, Math.PI - 0.35, 0);
      gus.userData.flap(t, k < 0.98 || b > 0.08);
      gus.scale.set(GS * (1 + (b < 0.05 && k >= 1 ? 0.12 : 0)), GS * (1 - (b < 0.05 && k >= 1 ? 0.12 : 0)), GS);
    } else if (t >= T0(19) - 0.5) {
      gOn = true; const k = prog(t, T0(19) - 0.5, 0.9, ease.out);
      gus.position.set(perch.x + lerp(-5, 0, k), perch.y + lerp(3, 0, k), perch.z + lerp(4, 0, k));
      gus.rotation.set(0, Math.PI + (k > 0.98 ? Math.sin(t * 2.6) * 0.1 : 0), k > 0.98 ? Math.max(0, Math.sin(t * 4.2)) * 0.16 : 0);
      gus.scale.setScalar(GS);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- overlays in camera space ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const headOf = () => { const h = V3(); gus.updateMatrixWorld(); return gus.localToWorld(h.set(0.7, 1.3, 0)); };
  const post = (t, cam) => {
    shown(Lb.flat, t, T0(2) + 0.6, T0(3), 0, 0.74, 0.075, cam);
    shown(Lb.ft60, t, wt(/sixty/i, 4), T0(5), 0, 0.74, 0.085, cam);
    shown(Lb.grid, t, T0(5) + 1.2, T0(6), 0, 0.74, 0.085, cam);
    shown(Lb.roman, t, wt(/roman/i, 6, 1.5), T0(7), 0, 0.74, 0.08, cam);
    shown(Lb.stripes, t, wt(/stripes/i, 7, 2.2), T0(8), 0, 0.74, 0.075, cam);
    shown(Lb.ft20, t, wt(/twenty/i, 8, 2.5), T0(9), 0, 0.74, 0.085, cam);
    shown(Lb.noPost, t, wt(/posts/i, 8, 3.6), T0(9), 0, -0.74, 0.075, cam);
    shown(Lb.steel, t, wt(/steel/i, 9, 2.4), T0(10), 0, 0.74, 0.08, cam);
    shown(Lb.summer, t, T0(10) + 0.4, T0(10) + D(10) * 0.45, 0, 0.74, 0.075, cam);
    shown(Lb.winter, t, T0(10) + D(10) * 0.45 + 0.2, T0(11), 0, 0.74, 0.075, cam);
    shown(Lb.room, t, wt(/room/i, 11, 2.5), T0(12), 0, 0.74, 0.08, cam);
    shown(B.sofa, t, T0(13) + 0.5, T0(14), -0.62, -0.42, 0.075, cam);
    shown(B.dinner, t, T0(13) + 1.3, T0(14), 0.05, -0.62, 0.075, cam);
    shown(Lb.door, t, wt(/door/i, 14, 2.2), T0(15), 0, 0.74, 0.08, cam);
    shown(Lb.glass, t, wt(/glass/i, 15, 1.4), T0(16), 0, 0.74, 0.08, cam);
    if (t >= T1(16) - 1.0 && t < T0(17)) { const [hx, hy] = toScreen(headOf(), cam); screenPlace(B.solid, cam, hx + 0.08, Math.max(hy + 0.06, 0.22), 0.08, pk(t, T1(16) - 1.0)); } else B.solid.visible = false;
    shown(Lb.title, t, T0(18) + 0.4, T0(19), 0, 0.78, 0.1, cam);
    shown(Lb.sub, t, T0(18) + 0.9, T0(19), 0, 0.57, 0.06, cam);
    if (t >= T0(19) + 0.5) { const [hx, hy] = toScreen(headOf(), cam); screenPlace(B.next, cam, hx + 0.1, Math.min(hy - 0.04, -0.37), 0.072, pk(t, T0(19) + 0.5)); } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }), post);
  // S0 hook: fast low run along the street, right past parked cars, trees and fences, ending on the empty lot
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u), x = lerp(170, 16, 1 - Math.pow(1 - u, 1.6)), y = lerp(1.7, 4.5, k * k), z = lerp(17.2, 19, k * k);
    const lk = V3(x - lerp(14, 4, k), lerp(1.3, 2.5, k), lerp(9, 2, k));
    return { pos: [x, y, z], look: lk.toArray() };
  });
  dir.add({ t0: T0(1), from: { pos: [13, 1.4, 21], look: [0, 7, 0] }, to: { pos: [9, 11, 25], look: [0, 13, 0] }, push: 0.06, drift: 0.3 });   // S1-S2
  dir.add({ t0: T0(3), orbit: { center: [-2, 0, 0], radius: 34, radius2: 28, height: 20, height2: 13, a0: 0.75, a1: -0.15, lookY: 3 }, push: 0 });
  dir.follow(T0(4), (t, u) => { const a = lerp(-0.95, 0.55, ease.cruise(u)), r = lerp(30, 24, u); return { pos: [2 + Math.sin(a) * r, lerp(34, 24, u), 4 + Math.cos(a) * r], look: [2, 0, 1] }; });
  dir.add({ t0: T0(5), from: { pos: [-3.2, 1.4, -8.6], look: [-0.5, 1.9, -13.4] }, to: { pos: [1.5, 2.3, -10.6], look: [0.8, 2.1, -13.4] }, push: 0.04, drift: 0.2 });
  dir.follow(T0(6), (t, u) => { const x = lerp(-5.4, 1.2, ease.cruise(u)), z = lerp(-10.8, -12.3, u * u), y = lerp(2.4, 1.8, u); return { pos: [x, y, z], look: [x + lerp(1.0, 2.2, u * u), lerp(2.2, 1.9, u), -13.4] }; });
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-43, -31.5, k), lerp(1.0, 1.6, k), lerp(15.5, 9.0, k)], look: [lerp(-27, -24, k), lerp(3.0, 3.4, k), lerp(4, 1, k)] }; });
  dir.add({ t0: T0(9), orbit: { center: [-4, 0, 0], radius: 40, radius2: 30, height: 22, height2: 15, a0: -0.9, a1: -0.25, lookY: 1.5 }, push: 0 });
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(0.6, 0.08, k), r = lerp(22, 14.5, k); return { pos: [-19 - Math.cos(a) * r, lerp(4.2, 2.3, k), 2.5 + Math.sin(a) * r], look: [-19, 1.4, 2.8] }; });
  dir.add({ t0: T0(11), orbit: { center: [-5, 0, 0], radius: 28, radius2: 18, height: 20, height2: 11, a0: 1.0, a1: -0.35, lookY: 0.6 }, push: 0 });
  dir.follow(T0(13), (t, u) => { const k = ease.out(u), m = ease.smooth(u); return { pos: [lerp(14, -1, k), lerp(1.6, 4.2, m), lerp(16.8, 15.6, u)], look: [lerp(-4, 7, m), lerp(2.0, 1.6, m), lerp(2, 3, m)] }; });
  dir.follow(T0(15), (t, u) => { const x = lerp(-21, 11, ease.cruise(u)); return { pos: [x, 5.3, 10.5], look: [x + 6.5, 5.1, 4.3] }; });
  dir.follow(T0(16), (t, u) => { const g = perch; const a = lerp(-1.25, -0.2, ease.cruise(u)), d = lerp(8.5, 4.2, ease.cruise(u)); return { pos: [g.x + Math.sin(a) * d, g.y + lerp(2.4, 1.1, u), g.z + Math.cos(a) * d], look: [g.x, g.y + 0.8, g.z] }; });
  dir.follow(T0(17), (t, u) => { const x = lerp(-33, 6, ease.cruise(u)); return { pos: [x, 4.6, 23.2], look: [x + 7, 4.4, 2] }; });
  dir.add({ t0: T0(18), from: { pos: [-41, 4.4, 25], look: [-7, 4.8, 1] }, to: { pos: [-34, 5.0, 19.5], look: [-7, 4.6, 1] }, push: 0.05, drift: 0.14 });
  // S19: push in toward Gus, side view, camera north of him looking south over the street; Gus held at ~74% height
  const endCam = (t, u) => {
    const g = perch.clone().add(V3(0, 0.55 * GS, 0));
    const d = lerp(7.0, 4.0, ease.cruise(u)), a = lerp(-0.1, 0.75, ease.cruise(u));
    const pos = g.clone().add(V3(Math.sin(a) * d * -1, 0.62 * d, -Math.cos(a) * d));
    const f = g.clone().sub(pos).normalize();
    const right = f.clone().cross(V3(0, 1, 0)).normalize(), up = right.clone().cross(f).normalize();
    const tanH = Math.tan(25 * Math.PI / 180);
    const look = pos.clone().add(f).addScaledVector(up, 0.48 * tanH).addScaledVector(right, 0.2 * tanH);
    return { pos: pos.toArray(), look: look.toArray() };
  };
  dir.follow(T0(19), endCam);

  dir.punch([T0(2) + 0.1, T0(3) + 0.2, wt(/sixty/i, 4), T0(6) + 0.1, wt(/stripes/i, 7, 2.2), wt(/twenty/i, 8, 2.5), wt(/steel/i, 9, 2.4), wt(/winter/i, 10, 2.5), T0(12) + 0.2, wt(/door/i, 14, 2.2), T1(16) - 1.0, T0(18) + 0.4].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 0.6, wt(/sixty/i, 4), T0(5) + 1.2, wt(/roman/i, 6, 1.5), wt(/stripes/i, 7, 2.2), wt(/twenty/i, 8, 2.5), wt(/posts/i, 8, 3.6), wt(/steel/i, 9, 2.4), T0(10) + 0.4, wt(/room/i, 11, 2.5), T0(13) + 0.5, T0(13) + 1.3, wt(/door/i, 14, 2.2), wt(/glass/i, 15, 1.4), T1(16) - 1.0, T0(18) + 0.4, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.7, type: 'thud' }, { t: T0(12) + 0.4, type: 'thud' }, { t: wt(/flush/i, 6, 2.6), type: 'ding' }, { t: T0(14) + 1.8, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // Gus size/placement report for the final shot (projected bbox at 1080)
  {
    updaters.forEach(f => f(T1(19) - 0.3)); dir.apply(T1(19) - 0.3);
    gus.updateMatrixWorld(); const cs = [[1.1, 1.2, 0], [-1.05, 0.62, 0], [0.05, 0, 0], [0.68, 1.47, 0]].map(([x, y, z]) => gus.localToWorld(V3(x, y, z)).project(camera));
    const xs = cs.map(v => v.x), ys = cs.map(v => v.y);
    console.error(`robie: Gus end width ${(50 * (Math.max(...xs) - Math.min(...xs))).toFixed(1)}% of frame, centre at ${(50 * (1 - (Math.max(...ys) + Math.min(...ys)) / 2)).toFixed(1)}% height`);
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
