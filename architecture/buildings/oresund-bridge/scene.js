// Øresund Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x runs Denmark (−) -> Sweden (+), the strait's ships sail along z. Vertical scale ~0.5 (1 unit ≈ 2 m).
import { withFollow, liveLabel, colorMesh, colorGeo, vcMat, beam, rectMinus, ship, sailboat, airliner, truck, tug, carriage, spanGeo, tunnelElement } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  scene.fog.near = 380; scene.fog.far = 1700;

  // ---------------- layout constants ----------------
  const SL = 60, PX = k => -640 + SL * k, NP = 24;             // piers at x = -640 .. 740
  const PY1 = 200, PY2 = 440, PYH = 102, MC = 320;               // pylons, pylon height, main-span centre
  const SHORE_DK = -640, SHORE_SE = 750;
  const ISL = { x0: -320, x1: -40, z: 30, top: 1.5 };
  const SLOT_DK = [-700, -640, -13, 13], SLOT_IS = [-320, -260, -13, 13];
  const YARD = [-900, -640, 262, 338], YARD_FLOOR = -7;
  const TUN = { x0: -640, x1: -330, y: -14.8 };
  const EL = 62;                                                   // tunnel element length
  const naiveY = 8;
  const deckFinal = x => x <= -40 ? 8 : x <= PY1 ? 8 + 25 * sm((x + 40) / 240) : x <= PY2 ? 33 + 2 * Math.sin(Math.PI * (x - PY1) / 240) : 33 - 26 * sm((x - PY2) / 300);
  const kRise = t => prog(t, T0(3) + 0.3, 2.2, ease.inOut);
  const sinkStart = x => T0(9) + 0.15 + (x + 640) / 600 * 0.9;
  const sinkK = (x, t) => prog(t, sinkStart(x), 0.9, ease.in);
  const deckY = (x, t) => x >= -40 ? lerp(naiveY, deckFinal(x), kRise(t)) : naiveY - 40 * sinkK(x, t);
  const tSwitch = T0(9) + 0.3;

  // ---------------- water, seabed, land ----------------
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
  for (const [x0, x1, z0, z1] of rectMinus([-640, 2600, -2600, 2600], [SLOT_IS])) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), waterMat); m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, -0.8, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m);
  }
  { // wave flecks on the strait (texture so camera moves read as motion)
    const rf = rng(321), list = [];
    for (let i = 0; i < 9000; i++) { const x = -640 + rf() * 1400, z = -520 + rf() * 1040; if (x > -330 && x < -30 && Math.abs(z) < 34) continue; list.push([x, z, rf()]); }
    const fg = new THREE.BoxGeometry(3.2, 0.06, 0.5), fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: 0xcfeaf3, roughness: 0.5 }), list.length);
    const o = new THREE.Object3D(); list.forEach(([x, z, r], i) => { o.position.set(x, -0.74, z); o.rotation.set(0, r * 0.5 - 0.25, 0); o.scale.set(0.6 + r, 1, 1); o.updateMatrix(); fm.setMatrixAt(i, o.matrix); });
    scene.add(fm);
    // shrubs / field patches on the Danish shore and in Sweden
    const rs = rng(99), sl = [];
    for (let i = 0; i < 2600; i++) {
      const se = i % 3 === 0, x = se ? 760 + rs() * 500 : -1250 + rs() * 600, z = -520 + rs() * 1040;
      if (!se && ((z > -100 && z < -40) || (Math.abs(z) < 16) || (z > 255 && z < 345 && x > -910))) continue;
      if (se && Math.abs(z) < 10) continue;
      sl.push([x, se ? 2 : 0, z, 0.6 + rs() * 1.4]);
    }
    const sg = new THREE.IcosahedronGeometry(1.6, 0), sm2 = new THREE.InstancedMesh(sg, kit.mat(0x7fb05e), sl.length);
    sl.forEach(([x, y, z, k], i) => { o.position.set(x, y + 0.6 * k, z); o.rotation.set(0, k * 3, 0); o.scale.set(k, k * 0.8, k); o.updateMatrix(); sm2.setMatrixAt(i, o.matrix); });
    sm2.castShadow = true; sm2.receiveShadow = true; scene.add(sm2);
  }
  const seabed = new THREE.Group(); scene.add(seabed);
  { const rr = rng(55), rl = []; for (let i = 0; i < 500; i++) { const x = -640 + rr() * 400, z = -120 + rr() * 240; if (Math.abs(z) < 15) continue; rl.push({ s: [1 + rr() * 3, 0.6 + rr() * 1.4, 1 + rr() * 3], p: [x, -12, z], c: [0x56705f, 0x8a9a7a, 0x6d7f6a][i % 3], ry: rr() * 3 }); }
    colorMesh(seabed, rl); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 800), waterMat); m.rotation.x = Math.PI / 2; m.position.set(-300, -0.82, 0); seabed.add(m); }
  for (const [x0, x1, z0, z1] of rectMinus([-640, 300, -500, 500], [[TUN.x0, TUN.x1 + 70, -13, 13]])) kit.plane(seabed, [x1 - x0, z1 - z0], 0x6f8a72, [(x0 + x1) / 2, -12, (z0 + z1) / 2]);
  kit.plane(seabed, [TUN.x1 + 70 - TUN.x0, 26], 0x5f7f78, [(TUN.x0 + TUN.x1 + 70) / 2, -15.6, 0]);
  for (const z of [-13, 13]) kit.box(seabed, [TUN.x1 + 70 - TUN.x0, 3.6, 0.4], 0x56705f, [(TUN.x0 + TUN.x1 + 70) / 2, -15.6, z]);
  seabed.visible = false;

  const landMat = kit.mat(0xd8cfb8), grassMat = kit.mat(0xa6cf82);
  const landBox = (parent, [x0, x1, z0, z1], top, bottom, mat) => kit.box(parent, [x1 - x0, top - bottom, z1 - z0], 0, [(x0 + x1) / 2, bottom, (z0 + z1) / 2], { material: mat });
  for (const r of rectMinus([-2600, SHORE_DK, -2600, 2600], [SLOT_DK, YARD])) landBox(scene, r, 0, -20, landMat);
  kit.plane(scene, [1400, 600], 0xa6cf82, [-1500, 0.02, -500]);
  landBox(scene, [SHORE_SE, 2600, -2600, 2600], 2, -20, landMat);
  kit.plane(scene, [1800, 900], 0xa6cf82, [1700, 2.02, 900]);

  // Danish road on land, and the open cut down to the tunnel
  for (let x = -1100; x < -700; x += 10) for (const z of [1.5, 8]) kit.box(scene, [10.2, 0.2, 6.4], 0x4f545a, [x + 5, 0.05, z]);
  const rampGeoBox = (parent, xa, ya, xb, yb, w, zc, c) => { const m = colorMesh(parent, [beam([xa, ya - 0.3, zc], [xb, yb - 0.3, zc], w, 0.6, c)]); return m; };
  const cutDK = new THREE.Group(); scene.add(cutDK);
  rampGeoBox(cutDK, -700, 0.3, -645, -14.8, 26, 0, 0x55595f);
  const portal = (parent, x, face) => {
    const g = new THREE.Group(); parent.add(g); g.position.set(x, 0, 0);
    colorMesh(g, [{ s: [4, 11.5, 26], p: [0, -9.5 + 5.75, 0], c: 0xd6d2c8 }, { s: [4.2, 1.2, 27], p: [0, 2.6, 0], c: 0xbfbab0 },
      ...[[-9, 3.4], [-5, 3.4], [1.25, 6], [7.75, 6]].map(([z, w]) => ({ s: [0.5, 5, w], p: [face * 2.05, -15.5 + 2.6, z], c: 0x14171b }))]);
    colorMesh(g, [{ s: [4, 6, 26], p: [0, -15.5 + 3, 0], c: 0xd6d2c8 }].map(b => b), new THREE.MeshStandardMaterial({ color: 0x14171b }));
    return g;
  };
  portal(cutDK, -642, -1);
  const lidDK = landBox(scene, [SLOT_DK[0], SLOT_DK[1], SLOT_DK[2], SLOT_DK[3]], 0.01, -0.6, landMat);
  const abut = colorMesh(scene, [beam([-700, 0.5, 0], [-640, naiveY - 0.5, 0], 12.4, 1.0, 0xd6d8d6)]);

  // ---------------- Copenhagen airport (Kastrup) ----------------
  const RWZ = -70;
  kit.box(scene, [520, 0.12, 16], 0x55595f, [-1000, 0, RWZ]);
  for (let x = -1250; x < -750; x += 16) kit.box(scene, [8, 0.04, 0.6], 0xf4f2ec, [x, 0.13, RWZ]);
  kit.box(scene, [520, 0.1, 10], 0x6b6f73, [-1000, 0, RWZ - 30]);
  kit.box(scene, [200, 0.1, 100], 0x8d9399, [-980, 0, RWZ - 90]);
  colorMesh(scene, [{ s: [180, 10, 22], p: [-980, 5, RWZ - 120], c: 0xe8eaec }, { s: [181, 3, 23], p: [-980, 7, RWZ - 120], c: 0x6d8ea8 },
    { s: [60, 14, 30], p: [-900, 7, RWZ - 128], c: 0xd5dade }, { s: [3.5, 34, 3.5], p: [-860, 17, RWZ - 60], c: 0xe8eaec }, { s: [8, 5, 8], p: [-860, 36, RWZ - 60], c: 0x6d8ea8 }]);
  const parked = [];
  for (let i = 0; i < 4; i++) { const a = airliner(scene, [0x2f5fa8, 0xc8452e, 0x2f8f6a, 0x2f5fa8][i]); a.position.set(-1040 + i * 38, 3.2, RWZ - 92); a.rotation.y = Math.PI / 2; parked.push(a); }
  const lblAir = kit.label(scene, 'CPH AIRPORT', [-800, 22, RWZ - 10], 4.5); lblAir.visible = false;

  // ---------------- cities ----------------
  kit.city(scene, [-1700, 420, -700, 1000], { seed: 21, minH: 8, maxH: 46, cell: 28, fill: 0.75 });
  kit.city(scene, [-1700, 60, -1000, 420], { seed: 25, minH: 8, maxH: 40, cell: 28, fill: 0.7 });
  kit.city(scene, [-1700, -700, -1150, -260], { seed: 22, minH: 6, maxH: 26, cell: 30, fill: 0.6 });
  kit.city(scene, [880, -1100, 1700, -160], { seed: 23, minH: 8, maxH: 40, cell: 28, fill: 0.7 });
  kit.city(scene, [880, 160, 1500, 700], { seed: 24, minH: 6, maxH: 24, cell: 30, fill: 0.55 });
  // Turning Torso on the Malmö skyline
  const torso = new THREE.Group(); torso.position.set(960, 2, -320); scene.add(torso);
  for (let k = 0; k < 9; k++) { const b = kit.box(torso, [14, 9.4, 14], 0xeef0f2, [0, k * 9.6, 0]); b.rotation.y = k * Math.PI / 2 / 8; }
  for (let i = 0; i < 26; i++) { const r = rng(40 + i); kit.tree(scene, [SHORE_SE + 20 + r() * 120, 2, -120 + r() * 240], 1.6 + r()); }
  for (let x = SHORE_SE; x < 1100; x += 10) for (const z of [-2.8, 2.8]) kit.box(scene, [10.2, 0.2, 5.4], 0x4f545a, [x + 5, 2.05, z]);

  // ---------------- the bridge ----------------
  const spanG = spanGeo(SL), spanM = vcMat();
  const spans = [];
  for (let i = 0; i < NP - 1; i++) {
    const m = new THREE.Mesh(spanG, spanM); m.castShadow = m.receiveShadow = true; scene.add(m);
    spans.push({ m, xa: PX(i), xb: PX(i + 1) });
  }
  const pierGeo = new THREE.BoxGeometry(5, 1, 10); pierGeo.translate(0, 0.5, 0);
  const pierMat = kit.mat(0xd0ccc4);
  const piers = [];
  for (let k = 0; k < NP; k++) {
    const m = new THREE.Mesh(pierGeo, pierMat); m.castShadow = m.receiveShadow = true; m.position.set(PX(k), -1, 0); scene.add(m);
    piers.push({ m, x: PX(k), main: PX(k) > PY1 && PX(k) < PY2, pylon: PX(k) === PY1 || PX(k) === PY2 });
  }
  const placeSpan = (sp, ya, yb, dy = 0) => {
    const { m, xa, xb } = sp; const L = Math.hypot(xb - xa, yb - ya);
    m.position.set((xa + xb) / 2, (ya + yb) / 2 + dy, 0); m.rotation.z = Math.atan2(yb - ya, xb - xa); m.scale.x = L / SL;
  };
  // pylons: pairs of free-standing tapered legs (no cross beam above the deck)
  const legGeo = new THREE.BoxGeometry(6, PYH, 6); legGeo.translate(0, PYH / 2, 0);
  { const p = legGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > PYH - 1) { p.setX(i, p.getX(i) * 0.55); p.setZ(i, p.getZ(i) * 0.55); } legGeo.computeVertexNormals(); }
  const legMat = kit.mat(0xdcd9d2);
  const legs = [];
  for (const x of [PY1, PY2]) for (const z of [-9.5, 9.5]) {
    const m = new THREE.Mesh(legGeo, legMat); m.castShadow = m.receiveShadow = true; m.position.set(x, -1, z); scene.add(m); legs.push(m);
  }
  const pylonBase = [PY1, PY2].map(x => kit.box(scene, [16, 3, 30], 0xc9c4ba, [x, -1.5, 0]));
  // harp cables
  const cableMat = kit.mat(0xf2f2ee, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.1 });
  const cables = [];
  for (const px of [PY1, PY2]) for (const z of [-9.5, 9.5]) for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const dx = s * (14 + i * 11.4), xd = px + dx, yd = deckFinal(xd), ya = deckFinal(px) + 12 + i * 5.6;
    const zd = z > 0 ? 6.0 : -6.0;
    cables.push(kit.rod(scene, [px, ya, z * 0.98], [xd, yd + 0.5, zd], 0.22, 0, { material: cableMat }));
  }
  // ghost tall bridge near the airport (the idea that fails)
  const ghostMat = kit.mat(0xff6b5a, { unique: true, transparent: true, opacity: 0.55, emissive: 0xff3b2a, emissiveIntensity: 0.25 });
  const ghosts = [];
  for (const x of [-520, -400]) for (const z of [-9.5, 9.5]) { const m = new THREE.Mesh(legGeo, ghostMat); m.position.set(x, -1, z); scene.add(m); ghosts.push(m); }
  const warn = kit.label(scene, '!', [-400, PYH + 12, 0], 14, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  // dimension labels
  const lbl490 = kit.label(scene, '490 m', [MC, 58, 0], 11); lbl490.visible = false;
  const dim490 = kit.rod(scene, [PY1 + 4, 48, 0], [PY2 - 4, 48, 0], 0.5, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }); dim490.visible = false;
  const lbl204 = kit.label(scene, '204 m', [PY1 - 2, PYH + 14, -10], 14); lbl204.visible = false;
  const lbl57 = kit.label(scene, '57 m', [MC - 74, 13, -14], 10); lbl57.visible = false;
  const dim57 = kit.rod(scene, [MC - 55, -0.8, -14], [MC - 55, 26.5, -14], 0.45, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.7 }); dim57.visible = false;

  // ---------------- Peberholm ----------------
  const island = new THREE.Group(); scene.add(island);
  for (const r of rectMinus([ISL.x0, ISL.x1, -ISL.z, ISL.z], [SLOT_IS])) landBox(island, r, ISL.top, -22, kit.mat(0xd8cfb8));
  for (const r of rectMinus([ISL.x0 + 4, ISL.x1 - 4, -ISL.z + 4, ISL.z - 4], [[SLOT_IS[0], SLOT_IS[1] + 2, -15, 15], [-300, 0, -12, 12]])) landBox(island, r, ISL.top + 0.15, ISL.top, kit.mat(0x9ec476));
  for (let x = -258; x < -40; x += 10) kit.box(island, [10.2, 0.2, 13.5], 0x4f545a, [x + 5, ISL.top + 0.01, 4.6]);
  for (let x = -258; x < -40; x += 10) kit.box(island, [10.2, 0.25, 8], 0x8a7f70, [x + 5, ISL.top + 0.01, -7]);
  rampGeoBox(island, -315, -14.8, -260, ISL.top + 0.3, 26, 0, 0x55595f);
  const rI = rng(77);
  for (let i = 0; i < 30; i++) { const x = ISL.x0 + 70 + rI() * 200, z = (rI() < 0.5 ? -1 : 1) * (15 + rI() * 12); kit.tree(island, [x, ISL.top, z], 1.2 + rI()); }
  portal(island, -318, 1);
  colorMesh(island, [beam([-120, ISL.top + 0.4, 4.6], [-40, naiveY - 0.4, 0], 13, 0.9, 0xd6d8d6)]);
  const lblIsl = kit.label(scene, 'NEW ISLAND · 4 km', [-180, 30, 0], 8); lblIsl.visible = false;
  // dredger
  const dredger = ship(scene, { L: 44, W: 10, hull: 0x3a5a3f, bottom: 0x8a3b32, stack: 0, seed: 9 });
  const dumps = [];
  for (let i = 0; i < 26; i++) { const b = kit.box(scene, [2.2, 2.2, 2.2], [0x8a7a66, 0xa89880, 0x6f6455][i % 3], [0, 0, 0], { center: true }); b.visible = false; dumps.push(b); }

  // ---------------- casting yard (north of the tunnel line) ----------------
  const yard = new THREE.Group(); scene.add(yard);
  landBox(yard, [YARD[0], YARD[1], YARD[2], YARD[3]], YARD_FLOOR, -20, kit.mat(0xa59c8c));
  colorMesh(yard, [...[-888, -864, -840, -816, -792].map(x => ({ s: [1.4, 1.6, 64], p: [x, 15.5, 300], c: 0xf2b632 })), { s: [100, 1.2, 1.2], p: [-840, 15.5, 268], c: 0x7d848b }, { s: [100, 1.2, 1.2], p: [-840, 15.5, 332], c: 0x7d848b }, { s: [100, 22, 1], p: [-840, 4, 332], c: 0xb8bec4 },
    ...[-888, -864, -840, -816, -792].flatMap(x => [{ s: [1.2, 22, 1.2], p: [x, 4, 268], c: 0x7d848b }, { s: [1.2, 22, 1.2], p: [x, 4, 332], c: 0x7d848b }]),
    { s: [60, 0.5, 4], p: [-840, YARD_FLOOR + 0.25, 285], c: 0x3f4347 }]);
  const lblYard = kit.label(scene, 'TUNNEL FACTORY', [-840, 26, 300], 6); lblYard.visible = false;
  const lblCount = liveLabel(scene, [-770, 12, 300], 9, { maxChars: 4 }); lblCount.visible = false;
  const gate = kit.box(scene, [2, 8, 76], 0x7d848b, [-641, YARD_FLOOR, 300]);
  const basinWaterMat = kit.mat(P.water, { unique: true, roughness: 0.35, metalness: 0.1 });
  const basinWater = new THREE.Mesh(new THREE.PlaneGeometry(258, 76), basinWaterMat); basinWater.rotation.x = -Math.PI / 2; basinWater.position.set(-770, -10, 300); scene.add(basinWater);
  const elShellMat = vcMat({ transparent: true }), elInnerMat = vcMat();
  const yardEls = [0, 1, 2].map(() => tunnelElement(yard, EL, elShellMat, elInnerMat));
  const yardPeople = kit.crowd(scene, 26, [-728, 270, -672, 286], YARD_FLOOR, 13);
  const topPeople = kit.crowd(scene, 10, [-726, 294, -676, 306], YARD_FLOOR + 6, 14);
  const yardTrucks = [0, 1].map(i => { const tr = truck(scene, [0xf2c14e, 0x4f8fd6][i]); tr.position.set(-712 + i * 26, YARD_FLOOR, 279); return tr; });
  const lbl176 = kit.label(scene, '176 m', [-700, 6, 300], 5); lbl176.visible = false;
  const lbl50k = kit.label(scene, '50,000 t', [-700, 16, 300], 5); lbl50k.visible = false;
  const dim176 = kit.rod(scene, [-731, YARD_FLOOR + 6.4, 300], [-669, YARD_FLOOR + 6.4, 300], 0.35, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.7 });
  dim176.visible = false;
  const tugs = [0, 1].map(i => tug(scene, [0xe86a5c, 0xf2c14e][i]));
  const towLines = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.15, 0x333333));

  // ---------------- the immersed tunnel ----------------
  const tunnel = new THREE.Group(); scene.add(tunnel);
  const tunEls = [];
  for (let i = 0; i < 5; i++) { const e = tunnelElement(tunnel, EL - 0.4, elShellMat, elInnerMat); tunEls.push({ g: e, x: TUN.x0 + EL / 2 + i * EL }); }
  const pontoons = [0, 1].map(() => colorMesh(scene, [{ s: [8, 2.5, 30], p: [-12, 0.2, 0], c: 0xf2b632 }, { s: [8, 2.5, 30], p: [12, 0.2, 0], c: 0xf2b632 }, { s: [32, 1.2, 3], p: [0, 3, 0], c: 0x7d848b }]));
  const winch = [0, 1, 2, 3].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.2, 0x333333));
  const lblCars = kit.label(scene, 'CARS', [-332, -6.5, 4.5], 3.4); lblCars.visible = false;
  const lblTrains = kit.label(scene, 'TRAINS', [-332, -19.5, -7], 3.4); lblTrains.visible = false;

  // ---------------- floating crane (S5) ----------------
  const CRX = 590, craneSpan = spans[(CRX - 30 + 640) / SL];
  const fcrane = new THREE.Group(); fcrane.position.set(CRX, 0, 0); scene.add(fcrane);
  colorMesh(fcrane, [
    { s: [80, 5, 9], p: [0, -0.3, -19], c: 0xf2b632 }, { s: [80, 5, 9], p: [0, -0.3, 19], c: 0xf2b632 },
    { s: [12, 4, 47], p: [-36, 0.4, 0], c: 0xf2b632 },
    ...[-28, 28].flatMap(x => [beam([x, 2, -19], [x, 70, -4], 2.6, 2.6, 0xe6a52a), beam([x, 2, 19], [x, 70, 4], 2.6, 2.6, 0xe6a52a)]),
    { s: [64, 4, 12], p: [0, 72, 0], c: 0xe6a52a }, { s: [10, 8, 10], p: [-36, 6, -19], c: 0xf4f1ea }, { s: [10.2, 1.4, 10.2], p: [-36, 8, -19], c: 0x2d3a46 },
  ]);
  const hoists = [-24, -8, 8, 24].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.25, 0x333333));
  const lbl140 = kit.label(scene, '140 m', [CRX, 92, 0], 9); lbl140.visible = false;

  // ---------------- ships ----------------
  const ambient = [];
  [[-150, 6, -590, 70], [-240, -5, 400, 60], [170, -7, 200, 64], [250, 5, 900, 50], [-330, 7, 650, 56], [120, 6, 1200, 40]].forEach(([z, v, x0, L], i) => {
    const s = ship(scene, { L, W: L / 5.6, seed: 3 + i * 7, hull: [0x2f3a4a, 0x2a5d8f, 0x3d3d3d, 0x7a2f2f][i % 4] });
    ambient.push({ s, z, v, x0 });
  });
  const sails = [];
  for (let i = 0; i < 10; i++) { const r = rng(100 + i); const b = sailboat(scene, [0xffffff, 0xe86a5c, 0x4f8fd6][i % 3]); sails.push({ b, x0: -500 + r() * 1200, z: (r() < 0.5 ? -1 : 1) * (60 + r() * 200), v: 2 + r() * 3 }); }
  on(t => {
    ambient.forEach(a => { const x = wrap(a.x0 + a.v * t, -600, 1500); a.s.position.set(x, 0, a.z); a.s.rotation.y = a.v > 0 ? 0 : Math.PI; });
    sails.forEach((s, i) => { s.b.position.set(wrap(s.x0 + s.v * t, -620, 900), 0, s.z); s.b.rotation.y = 0.3 + Math.sin(t * 0.7 + i) * 0.1; s.b.rotation.x = Math.sin(t * 1.3 + i) * 0.06; });
  });
  const hero = ship(scene, { L: 72, W: 13, seed: 5, stack: 4, hull: 0x24324a }); hero.rotation.y = -Math.PI / 2;   // bow -> +z
  const TSTOP = T0(2) + 0.55;
  const heroZ = t => t < TSTOP ? -48 - 12 * (TSTOP - t) + 1.2 * Math.max(0, 1 - (TSTOP - t) * 3) ** 2 : t < T0(4) + 0.1 ? -48 + Math.sin(clamp((t - TSTOP) / 0.6) * Math.PI) * -1.2 : -48 + 13 * (t - T0(4) - 0.1) + 3 * (t - T0(4) - 0.1) ** 2;
  const drog = ship(scene, { L: 62, W: 11, seed: 31, hull: 0x2a5d8f }); drog.rotation.y = -Math.PI / 2;

  // ---------------- planes ----------------
  const planeA = airliner(scene, 0x2f5fa8), planeB = airliner(scene, 0xc8452e), planeC = airliner(scene, 0x2f8f6a);
  const takeoff = (pl, t, tStart, x0 = -1060, z = RWZ, dir = 1) => {
    const d = Math.max(0, t - tStart), x = x0 + dir * (8 * d * d + 18 * d), xr = Math.abs(x - x0);
    const y = 3.2 + Math.max(0, (xr - 160) * 0.22);
    pl.position.set(x, y, z); pl.rotation.set(0, dir > 0 ? 0 : Math.PI, xr > 160 ? 0.2 : 0);
  };

  // ---------------- traffic: cars + trains ----------------
  const laneB = [-4.2, -1.4, 1.4, 4.2], laneT = [1.25 - 1.5, 1.25 + 1.5, 7.75 - 1.5, 7.75 + 1.5];
  const zBlend = x => x < -110 ? 0 : x > -40 ? 1 : sm((x + 110) / 70);
  const roadFinal = (x, t) => x < -700 ? 0.3 : x < -645 ? lerp(0.3, TUN.y, sm((x + 700) / 55)) : x < -315 ? TUN.y : x < -260 ? lerp(TUN.y, ISL.top + 0.3, sm((x + 315) / 55)) : x < -120 ? ISL.top + 0.3 : x < -40 ? lerp(ISL.top + 0.3, naiveY, sm((x + 120) / 80)) : deckY(x, t);
  const railFinal = (x, t) => x < -315 ? TUN.y : x < -260 ? lerp(TUN.y, ISL.top + 0.3, sm((x + 315) / 55)) : x < -110 ? ISL.top + 0.3 : x < -40 ? lerp(ISL.top + 0.3, naiveY - 6.2, sm((x + 110) / 70)) : deckY(x, t) - 6.2;
  const bridgeBuilt = (x, t) => t > T0(1) + 0.15 + clamp((x + 640) / 1380) * 2.6 + 0.4;
  const xray = t => t >= T0(15) && t < T0(16);
  const vehVisible = (x, y, t) => {
    if (t < T0(1)) return false;
    if (t >= T0(16) && t < T0(17)) return false;   // tunnel interior set has its own traffic
    if (t >= T0(5) && t < T0(6) && x > 538 && x < 642) return false;
    if (t < tSwitch) return x >= -640 && x <= 740 && bridgeBuilt(x, t);
    if (x < -40 && t < tSwitch + 0.6) return false;
    if (x >= -330 && x < -40 && t < T0(10) + 3.2) return false;
    if (y < -1) return xray(t) && t > T0(15) + 2.6 && x < -332;
    if (x < -1000 || x > 1000) return false;
    return x >= -40 || t >= T0(9) + 1.0;
  };
  const cars = [];
  const rC = rng(8);
  for (let i = 0; i < 56; i++) {
    const lane = i % 4, dir = lane < 2 ? -1 : 1;
    const c = kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length]);
    cars.push({ c, lane, dir, x0: -1000 + rC() * 2000, v: 20 + rC() * 9 });
  }
  const pathY = (x, t, rail) => t < tSwitch || x >= -40 ? (rail ? deckY(x, t) - 6.2 : deckY(x, t)) : (rail ? railFinal(x, t) : roadFinal(x, t));
  const pathZ = (x, t, zb, zt) => t < tSwitch ? zb : lerp(zt, zb, zBlend(x));
  on(t => cars.forEach(o => {
    const x = wrap(o.x0 + o.dir * o.v * t, -1000, 1000), y = pathY(x, t, false);
    const vis = vehVisible(x, y, t); o.c.visible = vis; if (!vis) return;
    const sl = (pathY(x + 1, t, false) - pathY(x - 1, t, false)) / 2;
    o.c.position.set(x, y, pathZ(x, t, laneB[o.lane], laneT[o.lane])); o.c.rotation.set(0, o.dir > 0 ? 0 : Math.PI, Math.atan(sl * o.dir));
  }));
  const trains = [0, 1].map(k => ({ dir: k ? -1 : 1, zb: k ? -2.2 : 2.2, zt: k ? -9 : -5, cars: [0, 1, 2, 3, 4, 5, 6].map(j => carriage(scene, j === 0)) }));
  const T17 = T0(17) + 1.2;
  const trainHead = (tr, t) => tr.dir > 0 ? wrap(40 + 34 * (t - T17), -1000, 1100) : wrap(160 - 34 * (t - T0(1) - 2), -1000, 1100);
  on(t => trains.forEach(tr => {
    const h = trainHead(tr, t);
    tr.cars.forEach((c, j) => {
      const x = h - tr.dir * j * 12.3, y = pathY(x, t, true);
      const vis = vehVisible(x, y + 6, t) && x > -1000 && x < 760 && (x >= -40 || t >= tSwitch || x >= -640) && !(x < -640);
      c.visible = vis; if (!vis) return;
      const sl = (pathY(x + 1, t, true) - pathY(x - 1, t, true)) / 2;
      c.position.set(x, y, pathZ(x, t, tr.zb, tr.zt)); c.rotation.set(0, tr.dir > 0 ? 0 : Math.PI, Math.atan(sl * tr.dir));
    });
  }));

  // ---------------- tunnel interior set (Gus gag), far away at z = -3000 ----------------
  const TV = 38, cam17 = t => lerp(130, 30, clamp((t - T0(17)) / D(17)));
  const IZ = -3000, tube = new THREE.Group(); tube.position.set(0, 0, IZ); scene.add(tube);
  const tubeL = [];
  tubeL.push({ s: [1400, 0.4, 12], p: [0, -0.2, 0], c: 0x4a4f55 }, { s: [1400, 0.4, 14], p: [0, 7.2, 0], c: 0xcfd3d6 });
  tubeL.push({ s: [1400, 7, 0.4], p: [0, 3.5, -6.2], c: 0xe9e6dd }, { s: [1400, 7, 0.4], p: [0, 3.5, 6.2], c: 0xe9e6dd });
  tubeL.push({ s: [1400, 0.8, 0.5], p: [0, 0.4, -5.8], c: 0xd0ccc4 }, { s: [1400, 0.8, 0.5], p: [0, 0.4, 5.8], c: 0xd0ccc4 });
  for (let x = -700; x < 700; x += 8) tubeL.push({ s: [3.5, 0.05, 0.18], p: [x, 0.02, 0], c: 0xf4f2ec });
  for (let x = -700; x < 700; x += 2.5) tubeL.push({ s: [0.35, 4.2, 0.08], p: [x, 3.6, -5.98], c: 0xb9b5ab }, { s: [0.35, 4.2, 0.08], p: [x, 3.6, 5.98], c: 0xb9b5ab });
  for (let x = -700; x < 700; x += 40) tubeL.push({ s: [2.2, 3.2, 0.1], p: [x, 1.6, -5.95], c: 0x2f8f6a }, { s: [12, 0.5, 0.1], p: [x + 14, 2.6, 5.95], c: 0x4f8fd6 });
  colorMesh(tube, tubeL);
  const lampMat = kit.mat(0xfff0c0, { unique: true, emissive: 0xffe39a, emissiveIntensity: 1.2 });
  const lampL = []; for (let x = -700; x < 700; x += 6) for (const z of [-2.5, 2.5]) lampL.push({ s: [3.2, 0.2, 0.6], p: [x, 6.9, z], c: 0xffffff });
  const lamps = new THREE.Mesh(colorGeo(lampL), lampMat); tube.add(lamps);
  const gusTruck = truck(tube, 0xe86a5c);
  const tubeCars = [0, 1, 2, 3].map(i => kit.car(tube, [0, 0, 0], P.cars[(i * 2) % P.cars.length]));
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const grump = kit.bubble(scene, "Where's the view?", [0, 0, 0], 1.0); grump.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 4.5); nextB.visible = false;

  // ---------------- titles ----------------
  const title = kit.label(scene, 'ØRESUND BRIDGE', [MC, 100, 0], 20); title.visible = false;
  const sub = kit.label(scene, 'Copenhagen – Malmö · 2000', [MC, 62, 0], 10); sub.visible = false;
  const lblTwo = kit.label(scene, 'CARS ON TOP', [0, 0, 0], 3.2), lblTwo2 = kit.label(scene, 'TRAINS BELOW', [0, 0, 0], 3.2);
  lblTwo.visible = lblTwo2.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focus = [[-560, -120], [100, 0], [320, -30], [320, 0], [320, 0], [590, 0], [-860, -80], [-420, 0], [-560, 0], [-600, 0], [-200, 0], [-760, 300], [-760, 300], [-700, 300], [-650, 280], [-480, 0], [0, IZ], [100, 0], [250, 0], [200, 0]];
  const sentenceAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (t >= T0(k)) i = k; return i; };

  const uw = { on: false, fc: scene.fog.color.clone(), n: scene.fog.near, f: scene.fog.far, bg: scene.background }, uwBg = new THREE.Color(0x4f8f98);
  // ---------------- timeline ----------------
  on(t => {
    const si = sentenceAt(t), [fx, fz] = focus[si];
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120, sun.position.y, fz + 140);
    setGolden(prog(t, T0(18) - 0.2, 1.4));

    // ---- bridge spans / piers
    spans.forEach((sp, i) => {
      const appear = T0(1) + 0.15 + clamp((sp.xa + 640) / 1380) * 2.6;
      if (t < appear) { sp.m.visible = false; return; }
      const drop = 14 * (1 - prog(t, appear, 0.4, ease.out));
      let ya = deckY(sp.xa, t), yb = deckY(sp.xb, t);
      if (sp.xb <= -40) { const k = sinkK((sp.xa + sp.xb) / 2, t); ya = yb = naiveY - 40 * k; sp.m.visible = k < 0.999; }
      else sp.m.visible = true;
      let dy = drop;
      if (sp === craneSpan && t >= T0(5) && t < T0(6)) dy = 34 * (1 - prog(t, T0(5) + 0.5, D(5) - 1.6, ease.inOut));
      placeSpan(sp, ya, yb, dy);
    });
    piers.forEach((p, k) => {
      const appear = T0(1) + 0.15 + clamp((p.x + 640) / 1380) * 2.6 - 0.15;
      let h = t < appear ? 0 : prog(t, appear, 0.35, ease.out) * (deckY(p.x, t) - 7 + 1);
      if (p.main) h *= 1 - prog(t, T0(3) + 0.1, 0.8, ease.in);
      if (p.x < -40) h = (naiveY - 7 + 1) * (t < appear ? 0 : prog(t, appear, 0.35, ease.out)) * (1 - sinkK(p.x, t));
      p.m.visible = h > 0.05; p.m.scale.y = Math.max(0.01, h);
    });
    abut.visible = t >= T0(1) + 0.1 && t < sinkStart(-640) + 0.3;
    // pylons + cables
    const gp = prog(t, T0(3) + 0.6, 1.8, ease.out);
    legs.forEach(m => { m.visible = gp > 0.001; m.scale.y = Math.max(0.001, gp); });
    pylonBase.forEach(m => (m.visible = gp > 0.001));
    cables.forEach((c, n) => kit.growRod(c, prog(t, T0(3) + 2.2 + (n % 10) * 0.12, 0.7, ease.out)));
    showPop(lbl490, t, T0(3) + 3.4, T0(4)); dim490.visible = lbl490.visible;
    showPop(lbl204, t, T0(4) + 0.5, T0(5)); showPop(lbl57, t, T0(4) + 2.4, T0(5)); dim57.visible = lbl57.visible;
    if (dim57.visible) kit.growRod(dim57, prog(t, T0(4) + 2.2, 0.5));

    // ghosts near the airport (S7)
    const gk = prog(t, T0(7) + 0.1, 1.0, ease.out) * (t < T0(8) ? 1 : 0);
    ghosts.forEach(m => { m.visible = gk > 0.001; m.scale.y = Math.max(0.001, gk); });
    showPop(warn, t, T0(7) + 1.5, T0(8));

    // Danish cut + tunnel reveal (S9)
    lidDK.visible = t < T0(9) + 0.9;
    cutDK.visible = t >= T0(9) + 0.9;
    // island rises (S10)
    const ik = prog(t, T0(10) + 0.5, 2.6, ease.out);
    island.visible = t >= T0(10) + 0.4 && !xray(t); island.position.y = lerp(-24, 0, ik);
    showPop(lblIsl, t, T0(10) + 2.6, T0(11));
    // dredger + falling rock (S10)
    dredger.visible = t >= T0(10) - 0.2 && t < T0(11);
    const dxp = -260 + (t - T0(10)) * 9; dredger.position.set(dxp, 0, -46); dredger.rotation.y = 0;
    dumps.forEach((b, i) => {
      const ph = ((t - T0(10)) * 1.3 + i / dumps.length) % 1;
      b.visible = dredger.visible && t > T0(10);
      b.position.set(dxp - 14 + (i % 5) * 6, 8 - ph * 10, -36 + ph * 10 - (i % 3) * 2); b.rotation.set(t * 2 + i, t + i, 0);
    });

    // ---- casting yard (S11-S14)
    const yardOn = t >= T0(11) && t < T0(15);
    basinWater.position.y = t < T0(14) ? -10 : lerp(YARD_FLOOR - 0.5, -0.8, prog(t, T0(14), 1.0, ease.out));
    yard.visible = true;
    lblYard.visible = false;
    showPop(lblCount, t, T0(12) + 0.4, T0(13));
    if (lblCount.visible) lblCount.userData.set(String(Math.max(1, Math.min(20, Math.floor(1 + 19 * prog(t, T0(12) + 0.4, D(12) - 0.8, ease.linear))))));
    yardEls.forEach((e, j) => {
      if (t < T0(13)) { const x = -860 + wrap((t - T0(11)) * 30 + j * 72, 0, 216); e.position.set(x, YARD_FLOOR, 300); e.visible = yardOn && x < -668; }
      else if (j === 0) {
        e.visible = t < T0(15);
        const water = basinWater.position.y, fl = Math.max(YARD_FLOOR, water - 5.4);
        const tow = prog(t, T0(14) + 1.3, D(14) - 1.3, ease.in);
        e.position.set(-700 + tow * 120, fl, 300 - tow * 8); e.rotation.y = 0;
      } else e.visible = false;
    });
    elShellMat.opacity = 1;
    yardPeople.forEach((p, n) => { p.visible = t >= T0(12) && t < T0(14); p.position.x = -728 + wrap(n * 5 + t * (1 + (n % 3) * 0.4) * (n % 2 ? 1 : -1), 0, 56); });
    topPeople.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(14); p.position.x = -726 + wrap(n * 6 + t * 1.4 * (n % 2 ? 1 : -1), 0, 50); });
    yardTrucks.forEach((tr, i) => { tr.visible = t >= T0(12) && t < T0(14); tr.position.x = -730 + wrap(i * 30 + t * 6, 0, 60); });
    showPop(lbl176, t, at(/^176/, T0(13), T0(13) + 1.2) - 0.1, T0(14)); dim176.visible = lbl176.visible;
    if (dim176.visible) kit.growRod(dim176, prog(t, at(/^176/, T0(13), T0(13) + 1.2) - 0.1, 0.5));
    showPop(lbl50k, t, at(/^50/, T0(13), T0(13) + 3) - 0.1, T0(14));
    basinWater.visible = t >= T0(14) && t < T0(15);
    gate.position.y = YARD_FLOOR - 9 * prog(t, T0(14) + 0.6, 0.8);
    const e0 = yardEls[0].position;
    tugs.forEach((g, i) => {
      g.visible = t >= T0(14) && t < T0(15);
      const zz = e0.z + (i ? 8 : -8);
      g.position.set(e0.x + 31 + 26, -0.4, zz + (i ? 6 : -6)); g.rotation.y = 0;
      const a = [e0.x + 31, e0.y + 5.5, zz], b = [g.position.x - 5, 0.6, g.position.z];
      const L = towLines[i]; L.visible = g.visible; const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      L.position.copy(A); L.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); L.scale.y = A.distanceTo(B);
    });

    // ---- immersed tunnel (S15)
    const X = xray(t);
    waterMat.opacity = X ? 0.42 : 1; waterMat.depthWrite = !X; seabed.visible = X;
    tunnel.visible = X;
    if (X && !uw.on) { uw.on = true; scene.fog.color.set(0x4f8f98); scene.fog.near = 30; scene.fog.far = 230; scene.background = uwBg; }
    else if (!X && uw.on) { uw.on = false; scene.fog.color.copy(uw.fc); scene.fog.near = uw.n; scene.fog.far = uw.f; scene.background = uw.bg; }
    tunEls.forEach((e, i) => {
      const t0 = T0(15) + 0.1 + (i - 2) * 0.9, k = i < 2 ? 1 : prog(t, t0, 1.1, ease.inOut);
      const gap = (1 - prog(t, t0 + 1.0, 0.4)) * 6 * (i >= 2 ? 1 : 0);
      e.g.position.set(e.x + gap, lerp(-6.5, -15.5, k), 0);
    });
    pontoons.forEach((p, i) => { const e = tunEls[3 + i]; p.visible = X; p.position.set(e.g.position.x, -0.6, 0); });
    winch.forEach((w, i) => {
      const e = tunEls[3 + (i >> 1)], dx = (i % 2 ? 12 : -12);
      w.visible = X; const A = new THREE.Vector3(e.g.position.x + dx, 1.5, 0), B = new THREE.Vector3(e.g.position.x + dx, e.g.position.y + 6, 0);
      w.position.copy(B); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.clone().sub(B).normalize()); w.scale.y = Math.max(0.01, A.distanceTo(B));
    });
    showPop(lblTrains, t, T0(15) + 2.7, T0(16)); showPop(lblCars, t, T0(15) + 2.2, T0(16));

    // ---- floating crane (S5)
    fcrane.visible = t >= T0(5) && t < T0(6);
    hoists.forEach((h, i) => {
      h.visible = fcrane.visible; if (!h.visible) return;
      const x = CRX + [-24, -8, 8, 24][i], top = 71, sp = craneSpan.m.position.y + (x - CRX) * Math.tan(craneSpan.m.rotation.z);
      h.position.set(x, sp + 0.5, 0); h.scale.y = Math.max(0.01, top - sp - 0.5); h.quaternion.identity();
    });
    showPop(lbl140, t, at(/^140/, T0(5), T0(5) + 3) - 0.1, T0(6));
    lbl140.position.y = craneSpan.m.position.y + 14;

    // ---- planes
    // A: hook take-off (S0), then the S6 airport shot
    if (t < T0(1)) takeoff(planeA, t, -1.2, -980);
    else takeoff(planeA, t, T0(6) - 2.0, -1000);
    planeA.visible = t < T0(2) || (t >= T0(6) && t < T0(7));
    // B: approach toward the ghost towers (S7)
    { const k = t - T0(7); planeB.position.set(-150 - 70 * k, 56 - 2.0 * k, -9.5); planeB.rotation.set(0, Math.PI, -0.06); planeB.visible = t >= T0(7) - 0.2 && t < T0(8); }
    // C: taxiing at the airport + background traffic
    { const k = t - T0(6); planeC.position.set(-760 - 14 * k, 3.2, RWZ - 30); planeC.rotation.set(0, Math.PI, 0); planeC.visible = t >= T0(6) && t < T0(8); }
    lblAir.position.set(planeA.position.x, planeA.position.y + 11, planeA.position.z); showPop(lblAir, t, T0(6) + 0.6, T0(7));

    // ---- hero ship + Drogden ship
    hero.position.set(MC + 4, 0, heroZ(t)); hero.visible = t < T0(5);
    hero.rotation.z = t > TSTOP && t < TSTOP + 0.8 ? Math.sin((t - TSTOP) * 18) * 0.012 * (1 - (t - TSTOP) / 0.8) : 0;
    drog.position.set(-500, 0, -60 + 14 * (t - T0(9))); drog.visible = t >= T0(8) && t < T0(11);

    // ---- Gus in the tunnel (S16)
    const tk = t - T0(16), trX = -120 + TV * tk;
    gusTruck.position.set(trX, 0, 2.6);
    tubeCars.forEach((c, i) => { c.position.set(trX - 40 + 34 * tk * (0.3 + i * 0.18) + i * 22, 0, i % 2 ? -2.6 : 2.6); if (i % 2) { c.position.x = trX + 60 - 30 * tk - i * 30; c.rotation.y = Math.PI; } });
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; gus.scale.setScalar(1.0);
      gus.position.set(trX - 1.5, 4.45, IZ + 2.6); gus.rotation.set(0, 0, 0);
      gus.userData.flap(t, Math.sin(t * 3) > 0.7);
      grump.position.set(trX - 0.6, 5.9, IZ + 2.6); showPop(grump, t, T0(16) + 1.6, T0(17));
    } else grump.visible = false;
    // finale: Gus flies to the pylon top
    const PT = [PY1, PYH - 1, -9.5];
    if (t >= T0(19) - 0.2) {
      gusOn = true; gus.scale.setScalar(2.2); const k = prog(t, T0(19) - 0.2, 1.4, ease.out);
      gus.position.set(PT[0] + lerp(-30, 0, k), PT[1] + lerp(20, 0, k), PT[2] + lerp(35, 0, k)); gus.rotation.set(0, -0.6 + 0.12 * Math.sin(t * 2) * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    nextB.position.set(PT[0] + 1.5, PT[1] + 3.6, PT[2]); showPop(nextB, t, T0(19) + 1.1, 1e9);

    // ---- two decks (S17)
    const xl = cam17(t) - 12;
    lblTwo.position.set(xl, deckY(xl, t) + 3.5, 6); lblTwo2.position.set(xl, deckY(xl, t) - 10.5, 6);
    showPop(lblTwo, t, T0(17) + 1.0, T0(18)); showPop(lblTwo2, t, T0(17) + 2.2, T0(18));

    // ---- titles
    showPop(title, t, T0(18) + 0.5, T0(19)); showPop(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // orbit-follow: camera circles a (possibly moving) centre; a = angle (pos = c + (sin a, ., cos a) * r)
  const orb = (cf, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => {
    const c = cf(t), k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k);
    return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, k), c[2] + Math.cos(a) * r], look: [c[0], c[1] + ly, c[2]] };
  };
  const shipC = t => [hero.position.x, 0, hero.position.z];
  // S0 hook: whip around a container ship while a jet climbs out of Kastrup
  dir.follow(0, orb(t => { const p = ambient[0].s.position; return [p.x, 6, p.z]; }, 44, 28, 9, 12, 4.2, 0.9, 4, u => 1 - Math.pow(1 - u, 1.5)));
  // S1 naive bridge marches across: fly fast alongside the trusses
  dir.follow(T0(1), (t, u) => { const x = lerp(-430, -70, u); return { pos: [x, 13, -24], look: [x + 60, 6, 0] }; });
  // S2 the hero ship stops short
  dir.follow(T0(2), orb(t => [MC + 4, 12, heroZ(t) + 24], 34, 28, 2, 4, 2.3, 3.3));
  // S3 middle lifts, pylons + cables
  dir.follow(T0(3), orb(() => [MC, 0, 0], 250, 200, 25, 70, 2.0, 4.05, 45));
  // S4 ship passes under; 204 m / 57 m
  dir.follow(T0(4), orb(() => [270, 0, -10], 135, 105, 20, 48, 2.0, 3.95, 50));
  // S5 floating crane drops a span
  dir.follow(T0(5), orb(() => [CRX, 0, 0], 80, 58, 22, 34, 2.2, 3.7, 32));
  // S6 airport: chase the jet on its take-off roll
  dir.follow(T0(6), orb(t => [planeA.position.x, planeA.position.y, planeA.position.z], 34, 26, 5, 9, 1.25, -0.35, 2));
  // S7 plane flies at the ghost towers
  dir.follow(T0(7), (t, u) => { const p = planeB.position, a = lerp(2.5, 0.85, u), r = lerp(42, 34, u); return { pos: [p.x + Math.sin(a) * r, p.y + lerp(9, 4, u), p.z + Math.cos(a) * r], look: [p.x - 45, p.y + 2, p.z] }; });
  // S8-S9 race along the deck toward Denmark as the road dives
  dir.follow(T0(8), (t, u) => { const x = lerp(-380, -650, u); return { pos: [x, lerp(15, 28, u), lerp(-22, -44, u)], look: [x - 55, lerp(6, -4, u), 0] }; });
  // S10 island rises
  dir.follow(T0(10), orb(() => [-180, 0, 0], 125, 92, 28, 44, 1.75, 4.45));
  // S11-S12 the factory line
  dir.follow(T0(11), orb(t => [lerp(-790, -700, prog(t, T0(13) - 0.6, 1.2)), -3, 300], 64, 46, 27, 15, 2.2, 6.6, 0, ease.linear));
  // S13 one element, people for scale
  // S14 flood + tow
  dir.follow(T0(14), orb(t => { const e = yardEls[0].position; return [e.x + 22, -2, e.z]; }, 72, 60, 42, 30, 2.3, 4.3));
  // S15 x-ray: sink elements into the trench
  dir.follow(T0(15), orb(() => [-362, -12, 0], 78, 62, 9, 8, 2.45, 0.6));
  // S16 Gus on a truck in the tunnel
  dir.follow(T0(16), orb(t => [-120 + TV * (t - T0(16)) - 1.5, 4.7, IZ + 2.6], 6.2, 5.2, 0.1, 0, 1.05, 2.25));
  // S17 two decks: train in the truss, cars above
  dir.follow(T0(17), (t, u) => { const x = cam17(t), y = deckY(x, t); return { pos: [x, y - 1, -16], look: [x - 12, y - 4, 0] }; });
  // S18-S19 golden hero, ending on Gus at the pylon top
  dir.follow(T0(18), orb(() => [MC, 0, 0], 245, 195, 48, 40, 2.0, 4.0, 58));
  dir.follow(T0(19), orb(() => [PY1, PYH, -9.5], 15, 10.5, 8, 5, 2.3, 4.6, 1));
  dir.punch([T0(2), at(/^490/), at(/^204/), at(/^57/), at(/^140/), T0(8), at(/^20$/, T0(12)), at(/^176/), at(/^50/), T0(16) + 1.6, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 3.4, T0(4) + 0.5, T0(4) + 2.4, T0(6) + 0.6, T0(10) + 2.6, T0(12) + 0.4, T0(15) + 2.2, T0(15) + 2.7, T0(16) + 1.6, T0(17) + 1.0, T0(17) + 2.2, T0(19) + 1.1].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: TSTOP, type: 'thud' }, { t: T0(5) + D(5) - 1.1, type: 'thud' }, { t: T0(7) + 1.5, type: 'ding' }, { t: T0(18) + 0.5, type: 'ding' });
  [0, 1, 2].forEach(i => sfx.push({ t: T0(15) + 0.1 + i * 0.9 + 1.1, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
