// Woodbridge Tide Mill (Suffolk, on the tidal River Deben): a mill powered by the sea.
// Naive wheel in the river, slack water, digging the mill pond, the one-way sea gate filling it on the rising tide and
// shutting as the tide turns, a cut-away of the stored water and the drop, the sluice and the undershot wheel, the
// millstones, tides arriving ~50 min later each day, night milling, Gus the doorman made redundant by a hinge,
// the earlier mills, the 1793 building, the pond turned marina, the working mill today.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, concreteTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, calmWaterTex, prismGeo, zyPoly } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, naive: 1, slack: 2, dig: 3, rise: 4, shut: 5, drain: 6, drop: 7, sluice: 8, stones: 9, later: 10, night: 11, gag1: 12, gag2: 13, since: 14, built: 15, marina: 16, finale: 17, reveal: 18, follow: 19 };

  // ---------------- constants ----------------
  const QY = 2.4;                        // quay / land top
  const QZ = -8, PZ = 10;                // quay river face (z), pond south bank (z)
  const RB = -1.6;                       // mill race bed
  const PB = -1.2, PF = 1.5;             // pond bed, pond full level
  const RX0 = 6.8, RX1 = 9.7;            // mill race (x)
  const GX0 = -21.5, GX1 = -18.5, GXC = -20, GB = -1.4;   // sea-gate channel (x), its bed
  const SLZ = 6;                         // sluice (z)
  const WC = V3(7.5, 1.05, 0), WR = 2.5; // wheel centre / radius (5 m)
  const CX = 8.25;                       // cut-away plane x
  const POND = [-120, 60, PZ, 165];      // x0, x1, z0, z1  (~7 acres)
  const SMALL = [-30, 14, PZ, 52];       // later small pond
  const GF = V3(19, QY, -7.1);           // final bollard
  const wn = {};
  renderer.localClippingEnabled = true;
  const CUT = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e5);
  const mudY = z => z > QZ ? -1.7 : z > -60 ? lerp(-1.7, -2.6, (QZ - z) / 52) : z > -248 ? -2.6 : z > -300 ? lerp(-2.6, -1.7, (z + 248) / -52) : -1.7;

  // ---------------- time functions: tide, pond, gate, sluice ----------------
  const keys = (t, arr) => { if (t <= arr[0][0]) return arr[0][1]; for (let i = 1; i < arr.length; i++) if (t <= arr[i][0]) { const [ta, a] = arr[i - 1], [tb, b] = arr[i]; return lerp(a, b, ease.smooth(clamp((t - ta) / Math.max(1e-4, tb - ta)))); } return arr[arr.length - 1][1]; };
  Object.assign(wn, {
    wind: wAt(/^wind/i, 0, 2.28), stream: wAt(/^stream/i, 0, 2.92), sea: wAt(/^sea/i, 0, 4.18),
    wheel1: wAt(/^wheel/i, 1, T0(1) + 1.5), stops: wAt(/^stops/i, 2, T1(2) - 0.6), out2: wAt(/^out/i, 2, T0(2) + 2.2),
    dig: wAt(/^dig/i, 3, T0(3) + 1.1), mill3: wAt(/^mill/i, 3, T0(3) + 2.2), seven: wAt(/^seven/i, 3, T1(3) - 1.2),
    rises: wAt(/^rises/i, 4, T0(4) + 0.4), gate4: wAt(/^gate/i, 4, T0(4) + 2.9), fills: wAt(/^fills/i, 4, T1(4) - 0.6),
    turns: wAt(/^turns/i, 5, T0(5) + 0.4), shut5: wAt(/^shut/i, 5, T1(5) - 0.6),
    drains: wAt(/^drains/i, 6, T0(6) + 0.5), full: wAt(/^full/i, 6, T0(6) + 2.1),
    drop: wAt(/^drop/i, 7, T0(7) + 1.6), below: wAt(/^below/i, 7, T1(7) - 0.5),
    sluice: wAt(/^sluice/i, 8, T0(8) + 0.2), rushes: wAt(/^rushes/i, 8, T0(8) + 1.9), five: wAt(/^five/i, 8, T1(8) - 0.7),
    stones: wAt(/^stones/i, 9, T0(9) + 0.9), four: wAt(/^four/i, 9, T1(9) - 0.9),
    fifty: wAt(/^50|^fifty/i, 10, T0(10) + 1.3), every: wAt(/^every/i, 10, T1(10) - 0.6),
    clock: wAt(/^clock/i, 11, T0(11) + 1.3), night: wAt(/^night/i, 11, T1(11) - 0.4),
    doorman: wAt(/^doorman/i, 12, T0(12) + 1.3), bowing: wAt(/^bowing/i, 12, T0(12) + 2.6),
    shut13: wAt(/^shut/i, 13, T0(13) + 0.7), needed: wAt(/^needed/i, 13, T1(13) - 0.5),
    n1170: wAt(/^1170|^eleven/i, 14, T1(14) - 0.5), since: wAt(/^since/i, 14, T1(14) - 1.0),
    fourth: wAt(/^fourth/i, 15, T0(15) + 0.7), n1793: wAt(/^1793|^seventeen/i, 15, T1(15) - 0.5),
    marina: wAt(/^marina/i, 16, T0(16) + 1.2), half: wAt(/^half/i, 16, T0(16) + 2.2),
    still: wAt(/^still/i, 17, T0(17) + 2.8), grinding: wAt(/^grinding/i, 17, T0(17) + 3.1),
  });
  const RYK = [[0, 0.3], [T0(1), 0.9], [T0(2) + 1.5, 1.5], [T0(3), 1.6], [T1(3), -1.0], [T0(4), -1.0], [T1(4) - 0.2, 1.6], [wn.turns, 1.6], [T0(6), 1.1],
    [T0(7), -1.0], [T0(8), -1.9], [T0(12) - 0.01, -1.9], [T0(12), 0.0], [T1(12) - 0.3, 1.6], [wn.shut13, 1.5], [T0(14), 1.2], [T0(17), 0.2], [T0(18), -0.9], [END + 1, -1.0]];
  const RY = t => keys(t, RYK);
  const PY = t => {
    if (t < T0(SN.rise)) return PB;
    if (t < T0(SN.shut)) return clamp(RY(t) - 0.12, PB, PF);
    if (t < wn.sluice) return lerp(clamp(RY(T0(SN.shut)) - 0.12, PB, PF), PF, prog(t, T0(SN.shut), 0.8));
    if (t < T0(SN.gag1)) return keys(t, [[wn.sluice, PF], [T0(SN.stones), 1.3], [T0(SN.gag1), 0.4]]);
    if (t < T0(SN.gag2)) return clamp(RY(t) - 0.12, PB, PF);
    if (t < T0(SN.finale)) return lerp(clamp(RY(T0(SN.gag2)) - 0.12, PB, PF), PF, prog(t, T0(SN.gag2), 1.0));
    return lerp(PF, 1.3, prog(t, T0(SN.finale), 8, ease.linear));
  };
  const gateA = t => {
    let k = 0;
    if (t >= T0(SN.rise) && t < T0(SN.drain)) k = prog(t, wn.rises + 0.3, 0.8, ease.out) * (1 - prog(t, wn.shut5 - 0.45, 0.45, ease.in));
    if (t >= T0(SN.gag1) && t < T0(SN.since)) k = prog(t, T0(SN.gag1) + 0.15, 0.7, ease.out) * (1 - prog(t, wn.shut13 - 0.4, 0.4, ease.in));
    return k * (0.95 + 0.06 * Math.sin(t * 7.3));
  };
  const sluiceK = t => (t >= T0(SN.sluice) && t < T0(SN.gag1)) ? prog(t, wn.sluice - 0.2, 0.8, ease.inOut) : t >= T0(SN.finale) ? 1 : 0;
  // wheel angles (integrated angular speed), precomputed
  const DT = 0.02, NTAB = Math.ceil((END + 2) / DT);
  const wTab = new Float32Array(NTAB), nTab = new Float32Array(NTAB);
  const naiveW = t => t < T0(SN.slack) ? 1.6 : t < T0(SN.dig) ? lerp(1.6, 0, prog(t, T0(SN.slack) + 0.2, 2.2, ease.inOut)) - 0.5 * prog(t, wn.stops - 0.1, 0.6) : 0;
  for (let i = 1; i < NTAB; i++) { const t = i * DT; wTab[i] = wTab[i - 1] + 1.25 * sluiceK(t) * DT; nTab[i] = nTab[i - 1] + naiveW(t) * DT; }
  const tab = (A, t) => { const f = clamp(t / DT, 0, NTAB - 1.001), i = Math.floor(f); return lerp(A[i], A[i + 1], f - i); };

  // ---------------- materials / textures ----------------
  const wTex = calmWaterTex(5); wTex.repeat.set(480, 480);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xb8d0d2, roughness: 0.45, metalness: 0.08 });
  const pTex = calmWaterTex(9, '#6c9aa6'); pTex.repeat.set(22, 19);
  const pondMat = new THREE.MeshStandardMaterial({ map: pTex, color: 0xb8d0d2, roughness: 0.45, metalness: 0.08 });
  const smallWTex = calmWaterTex(12); smallWTex.repeat.set(1, 2);
  const smallWMat = new THREE.MeshStandardMaterial({ map: smallWTex, color: 0xb8d0d2, roughness: 0.95, metalness: 0 });
  const mudTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(21); g.fillStyle = '#8a7e68'; g.fillRect(0, 0, w, h); for (let n = 0; n < 300; n++) { g.fillStyle = r() > 0.5 ? 'rgba(60,50,40,0.12)' : 'rgba(200,190,170,0.10)'; g.fillRect(r() * w, r() * h, 3 + r() * 8, 1 + r() * 2); } });
  mudTex.repeat.set(300, 20);
  const mudMat = new THREE.MeshStandardMaterial({ map: mudTex, roughness: 0.95 });
  const paveTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(77); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 196 + r() * 22; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(90,85,80,0.3)'; g.fillRect(x, y, 32, 2); g.fillRect(x, y, 2, 32); } });
  paveTex.repeat.set(600, 4);
  const paveMat = new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 });
  const grassTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(31); g.fillStyle = '#93c070'; g.fillRect(0, 0, w, h); for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(70,120,50,0.18)' : 'rgba(200,230,150,0.16)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); } });
  grassTex.repeat.set(200, 200);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 });
  const bankMat = kit.mat(0x8f8470);
  const brickTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#a65a44'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(230,215,200,0.55)'; for (let y = 0; y < h; y += 16) { g.fillRect(0, y, w, 2); for (let x = (y / 16) % 2 ? 16 : 0; x < w; x += 32) g.fillRect(x, y, 2, 16); } });
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 });
  const boardTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(120,115,105,0.35)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, y + 3, w, 2); } });
  const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 });
  const roofTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#e4e0d8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(110,105,98,0.35)'; g.fillRect(0, y, w, 3); } });
  roofTex.repeat.set(0.4, 0.5);
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.85, flatShading: true });
  const woodMat = kit.mat(0x8a6a46), darkWood = kit.mat(0x5a4632);
  const winMat = new THREE.MeshStandardMaterial({ color: 0x2f3c4a, roughness: 0.3, metalness: 0.2, emissive: 0xffc46a, emissiveIntensity: 0 });
  const prism = prismGeo();

  // ---------------- river, mud, quay, land ----------------
  const river = new THREE.Mesh(new THREE.PlaneGeometry(6000, 2000), waterMat); river.rotation.x = -Math.PI / 2; river.position.set(0, 0, QZ - 1000); river.receiveShadow = true; scene.add(river);
  {
    const g = new THREE.PlaneGeometry(6000, 300, 1, 75); g.rotateX(-Math.PI / 2); g.translate(0, 0, QZ - 150);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, mudY(p.getZ(i)) + 0.12 * Math.sin(p.getZ(i) * 0.9)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mudMat); m.receiveShadow = true; scene.add(m);
  }
  const landBox = (x0, x1, z0, z1, top, y0 = -8, mats = [bankMat, bankMat, grassMat, bankMat, bankMat, bankMat]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, top - y0, z1 - z0), mats); m.position.set((x0 + x1) / 2, (top + y0) / 2, (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = true; scene.add(m); return m;
  };
  const quayMats = [bankMat, bankMat, paveMat, bankMat, bankMat, bankMat];
  landBox(-3000, GX0 - 0.5, QZ, PZ, QY, -8, quayMats); landBox(GX1 + 0.5, RX0 - 0.5, QZ, PZ, QY, -8, quayMats); landBox(RX1 + 0.5, 3000, QZ, PZ, QY, -8, quayMats);
  for (const [a, b, bed] of [[GX0, GX1, GB], [RX0, RX1, RB]]) {
    meshBox(scene, new THREE.BoxGeometry(0.5, QY - bed, PZ - QZ), brickMat, [a - 0.25, (QY + bed) / 2, (QZ + PZ) / 2]);
    meshBox(scene, new THREE.BoxGeometry(0.5, QY - bed, PZ - QZ), brickMat, [b + 0.25, (QY + bed) / 2, (QZ + PZ) / 2]);
    meshBox(scene, new THREE.BoxGeometry(b - a, bed + 8, PZ - QZ), mudMat, [(a + b) / 2, (bed - 8) / 2, (QZ + PZ) / 2], false);
  }
  // timber quay face + mooring piles
  { const ft = canvasTex(128, 64, (g, w, h) => { const r = rnd(8); for (let x = 0; x < w; x += 16) { const v = 90 + r() * 50; g.fillStyle = `rgb(${v},${v * 0.8 | 0},${v * 0.6 | 0})`; g.fillRect(x, 0, 16, h); g.fillStyle = 'rgba(30,20,10,0.7)'; g.fillRect(x, 0, 2, h); } g.fillStyle = 'rgba(200,190,160,0.35)'; g.fillRect(0, 40, w, 6); }); ft.repeat.set(1500, 1);
    meshBox(scene, new THREE.BoxGeometry(6000, QY + 2.2, 0.35), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.9 }), [0, -2.0 + (QY + 2.2) / 2, QZ - 0.1]); }
  const piles = []; for (let x = -400; x < 400; x += 3.2) if (!(x > GX0 - 1 && x < GX1 + 1) && !(x > RX0 - 1 && x < RX1 + 1)) piles.push({ p: [x, 0.0, QZ - 0.4], s: [0.35, 5.6, 0.35] });
  instBoxes(scene, darkWood, piles);
  // land around the pond, beyond it, and the grass cover over the future pond
  landBox(-3000, POND[0], PZ, POND[3], QY); landBox(POND[1], 3000, PZ, POND[3], QY); landBox(-3000, 3000, POND[3], 2500, QY);
  meshBox(scene, new THREE.BoxGeometry(POND[1] - POND[0], 8 + PB, POND[3] - POND[2]), mudMat, [(POND[0] + POND[1]) / 2, (PB - 8) / 2, (POND[2] + POND[3]) / 2], false);
  const cover = landBox(POND[0], POND[1], PZ, POND[3], QY, PB);
  // opposite bank
  landBox(-3000, 3000, -2000, -300, 1.2, -8, [bankMat, bankMat, grassMat, bankMat, bankMat, bankMat]);

  // water surfaces: pond, race (north stub + sloped south part), gate channel
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(POND[1] - POND[0], POND[3] - POND[2]), pondMat); pond.rotation.x = -Math.PI / 2; pond.position.set((POND[0] + POND[1]) / 2, 0, (POND[2] + POND[3]) / 2); pond.receiveShadow = true; scene.add(pond);
  const stub = new THREE.Mesh(new THREE.PlaneGeometry(RX1 - RX0, PZ - SLZ), smallWMat); stub.rotation.x = -Math.PI / 2; stub.position.set((RX0 + RX1) / 2, 0, (SLZ + PZ) / 2); scene.add(stub);
  const raceGeo = new THREE.PlaneGeometry(RX1 - RX0, SLZ - QZ + 3, 1, 8); raceGeo.rotateX(-Math.PI / 2);
  const race = new THREE.Mesh(raceGeo, smallWMat); race.position.set((RX0 + RX1) / 2, 0, (SLZ + QZ - 3) / 2); race.receiveShadow = true; scene.add(race);
  const raceZ0 = []; { const p = raceGeo.attributes.position; for (let i = 0; i < p.count; i++) raceZ0.push(p.getZ(i) + race.position.z); }
  const chan = new THREE.Mesh(new THREE.PlaneGeometry(GX1 - GX0, PZ - QZ), smallWMat); chan.rotation.x = -Math.PI / 2; chan.position.set(GXC, 0, (QZ + PZ) / 2); scene.add(chan);

  // ---------------- the mill ----------------
  const mill = new THREE.Group(); scene.add(mill);
  const millBody = new THREE.Group(); mill.add(millBody);
  meshBox(millBody, uvBox(12.2, 0.8, 10.2, 1.2, 0.4), brickMat, [0, 0.4, 0]);
  boardTex.repeat.set(1, 1);
  meshBox(millBody, uvBox(12, 7.8, 10, 2.0, 2.0), boardMat, [0, 0.8 + 3.9, 0]);
  { // mansard roof
    const s = new THREE.Shape(); s.moveTo(-5.5, 0); s.lineTo(-4.3, 3.1); s.lineTo(0, 5.0); s.lineTo(4.3, 3.1); s.lineTo(5.5, 0); s.lineTo(-5.5, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 12.8, bevelEnabled: false }); g.translate(0, 0, -6.4); g.computeVertexNormals();
    const m = new THREE.Mesh(g, roofMat); m.rotation.y = Math.PI / 2; m.position.y = 8.6; m.castShadow = true; m.receiveShadow = true; millBody.add(m);
    kit.box(millBody, [12.9, 0.25, 11.2], 0x6f6a62, [0, 8.5, 0]);
  }
  const wins = [];
  for (const yy of [1.9, 4.5, 7.1]) {
    for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) { if (!(yy > 6 && Math.abs(x) < 1)) wins.push({ p: [x, yy, -5.03], s: [0.95, 1.15, 0.12] }); wins.push({ p: [x, yy, 5.03], s: [0.95, 1.15, 0.12] }); }
    for (const z of [-2.6, 0, 2.6]) { wins.push({ p: [-6.03, yy, z], s: [0.12, 1.15, 0.95] }); if (yy > 6) wins.push({ p: [6.03, yy, z], s: [0.12, 1.15, 0.95] }); }
  }
  for (const z of [-4.75, 4.75]) for (const x of [-3.6, 0, 3.6]) if (!(z < 0 && x === 0)) { wins.push({ p: [x, 9.95, z * 1.145], s: [0.8, 0.9, 0.12] }); }
  instBoxes(millBody, winMat, wins, false);
  for (const z of [-4.75, 4.75]) for (const x of [-3.6, 0, 3.6]) if (!(z < 0 && x === 0)) { meshBox(millBody, new THREE.BoxGeometry(1.2, 1.3, 1.0), roofMat, [x, 9.9, z * 1.03]); const r = new THREE.Mesh(prism, roofMat); r.scale.set(1.4, 0.6, 1.1); r.position.set(x, 10.55, z * 1.03); millBody.add(r); }
  // lucam (hoist housing) on the river side
  meshBox(millBody, uvBox(3.0, 4.6, 1.8, 2, 2), boardMat, [0, 8.9, -5.8]);
  { const r = new THREE.Mesh(prism, roofMat); r.rotation.y = Math.PI / 2; r.scale.set(2.0, 1.4, 3.4); r.position.set(0, 11.2, -5.8); r.rotation.set(0, 0, 0); r.scale.set(3.4, 1.4, 2.0); r.castShadow = true; millBody.add(r); }
  kit.box(millBody, [1.2, 1.8, 0.1], 0x5a4632, [0, 7.6, -6.72]);
  kit.box(millBody, [0.25, 0.25, 1.4], 0x5a4632, [0, 11.0, -7.2]);
  kit.box(millBody, [1.2, 2.2, 0.1], 0x5a4632, [-3.3, 0.8, -5.06]);  // river door
  kit.box(millBody, [1.4, 2.3, 0.1], 0x5a4632, [-2.0, 0.8, 5.06]);   // land door
  mill.position.set(0, QY, 0);
  // wheel shed: posts + lean-to roof (east side, open so the wheel shows)
  const shed = new THREE.Group(); scene.add(shed);
  for (const z of [-3.9, 3.9]) kit.box(shed, [0.3, 4.2, 0.3], 0x6b5a46, [10.45, QY, z]);
  { const r = kit.box(shed, [5.4, 0.25, 8.6], 0x8f8a82, [8.3, QY + 4.8, 0], { center: true }); r.rotation.z = -0.3; }
  kit.box(shed, [4.6, 0.3, 0.3], 0x6b5a46, [8.3, QY + 3.95, -3.9]); kit.box(shed, [4.6, 0.3, 0.3], 0x6b5a46, [8.3, QY + 3.95, 3.9]);
  // the wheel (undershot, oak, 5 m)
  const wheel = new THREE.Group(); wheel.position.copy(WC); scene.add(wheel);
  for (const x of [-0.55, 0.55]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(WR - 0.25, 0.09, 6, 40), woodMat); rim.rotation.y = Math.PI / 2; rim.position.x = x; rim.castShadow = true; wheel.add(rim); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8; for (const x of [-0.55, 0.55]) { const s = kit.box(wheel, [0.12, 2 * (WR - 0.3), 0.14], null, [x, 0, 0], { material: woodMat, center: true }); s.rotation.x = a; } }
  for (let i = 0; i < 24; i++) { const a = i * Math.PI * 2 / 24, p = new THREE.Group(); p.rotation.x = a; wheel.add(p); kit.box(p, [1.3, 0.7, 0.07], null, [0, WR - 0.35, 0], { material: darkWood, center: true }); }
  { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.2, 10), darkWood); ax.rotation.z = Math.PI / 2; ax.position.x = -0.5; wheel.add(ax); }
  // sluice board + frame
  const sluice = kit.box(scene, [RX1 - RX0, QY - RB + 0.3, 0.25], 0x5a4632, [(RX0 + RX1) / 2, RB, SLZ]);
  for (const x of [RX0 - 0.15, RX1 + 0.15]) kit.box(scene, [0.3, 2.2, 0.3], 0x4a3a2a, [x, QY, SLZ]);
  kit.box(scene, [RX1 - RX0 + 0.8, 0.3, 0.3], 0x4a3a2a, [(RX0 + RX1) / 2, QY + 2.2, SLZ]);
  const rack = kit.box(scene, [0.18, 2.6, 0.18], 0x3a3f47, [(RX0 + RX1) / 2, QY - 0.2, SLZ], { metalness: 0.4 });
  // sea gate (flap hinged at the top, swings into the pond) + lever
  const gatePiv = new THREE.Group(); gatePiv.position.set(GXC, 1.5, PZ + 0.15); scene.add(gatePiv);
  kit.box(gatePiv, [GX1 - GX0 - 0.1, 1.5 - GB, 0.22], 0x6b4f36, [0, GB - 1.5, 0]);
  for (const x of [-1, 0, 1]) kit.box(gatePiv, [0.12, 1.5 - GB, 0.3], 0x3a2e22, [x, GB - 1.5, 0]);
  { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, GX1 - GX0 + 0.8, 8), kit.mat(0x3a3f47, { metalness: 0.5 })); ax.rotation.z = Math.PI / 2; gatePiv.add(ax); }
  kit.box(gatePiv, [0.14, 2.3, 0.14], 0x3a3f47, [1.35, 0, 0], { metalness: 0.4 });
  kit.box(gatePiv, [0.3, 0.3, 0.3], 0xd9a05a, [1.35, 2.3, 0]);
  sluice.userData.y0 = sluice.position.y; rack.userData.y0 = rack.position.y;
  // footbridges over the channels
  kit.box(scene, [GX1 - GX0 + 1.2, 0.25, 1.8], 0x6b5a46, [GXC, QY - 0.1, QZ + 1.0]);
  kit.box(scene, [RX1 - RX0 + 1.2, 0.25, 1.8], 0x6b5a46, [(RX0 + RX1) / 2, QY - 0.1, QZ + 1.0]);

  // ---------------- naive wheel in the river ----------------
  const NW = V3(55, 0, -27);
  const naive = new THREE.Group(); naive.position.copy(NW); scene.add(naive);
  for (const [x, z] of [[-1.2, -1.6], [-1.2, 1.6], [1.2, -1.6], [1.2, 1.6]]) kit.box(naive, [0.3, 6.6, 0.3], 0x5a4632, [x, -2.6, z]);
  kit.box(naive, [2.8, 0.25, 0.3], 0x5a4632, [0, 2.6, -1.6]); kit.box(naive, [2.8, 0.25, 0.3], 0x5a4632, [0, 2.6, 1.6]);
  const nWheel = new THREE.Group(); nWheel.position.set(0, 2.5, 0); naive.add(nWheel);
  for (const z of [-0.5, 0.5]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.07, 6, 32), woodMat); rim.position.z = z; nWheel.add(rim); }
  for (let i = 0; i < 16; i++) { const p = new THREE.Group(); p.rotation.z = i * Math.PI / 8; nWheel.add(p); kit.box(p, [0.06, 0.6, 1.1], null, [0, 1.9, 0], { material: darkWood, center: true }); kit.box(p, [0.08, 1.9, 0.08], null, [0, 0.95, 0.5], { material: woodMat, center: true }); }
  { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.4, 8), darkWood); ax.rotation.x = Math.PI / 2; nWheel.add(ax); }
  // flow arrows on the water
  const arrowMat = kit.mat(0x9fe0ff, { emissive: 0x1a4a6a });
  const fArrows = [];
  for (let i = 0; i < 14; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.3, 3), arrowMat); a.rotation.z = -Math.PI / 2; a.scale.set(1, 1, 0.25); scene.add(a); fArrows.push({ a, z: NW.z - 7 + (i % 7) * 2.3, ph: i * 0.37 }); }

  // ---------------- boats ----------------
  const moored = [];
  for (const row of [-34, -50]) for (let x = -230; x < 230; x += 16) if (!(row === -34 && x > 30 && x < 80) && !(row === -34 && x > -40 && x < -36)) moored.push({ x: x + (row === -50 ? 8 : 0), z: row, s: 0.8 + ((x * 7 + row) % 5 + 5) % 5 * 0.1, c: [0xf2efe6, 0x2f4f7f, 0xe8e2d6, 0x8a2f2f][((x / 16) | 0) & 3] });
  const boatG = moored.map(o => {
    const b = new THREE.Group(); scene.add(b); const L = 8 * o.s;
    kit.box(b, [L, 1.1, 2.6 * o.s], o.c, [0, -0.3, 0]);
    kit.box(b, [L * 0.35, 0.7, 1.8 * o.s], 0xf6f4ee, [-L * 0.05, 0.8, 0]);
    kit.box(b, [0.14, 10 * o.s, 0.14], 0xd8d8d8, [L * 0.12, 0.8, 0]);
    kit.box(b, [L * 0.45, 0.14, 0.14], 0xd8d8d8, [-L * 0.1, 2.0, 0]);
    kit.box(b, [L * 0.42, 0.35, 0.35], 0x2f6f8f, [-L * 0.1, 2.2, 0]);
    b.position.set(o.x, 0, o.z); return { b, ...o };
  });
  const dinghies = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group(); scene.add(b);
    kit.box(b, [3.6, 0.6, 1.4], [0xffffff, 0xe86a5c, 0x4f8fd6][i % 3], [0, -0.2, 0]);
    kit.box(b, [0.1, 5.2, 0.1], 0xd8d8d8, [0.4, 0.3, 0]);
    const sail = new THREE.Mesh(prism, kit.mat([0xfaf6ea, 0xf2c14e, 0xfaf6ea][i % 3])); sail.scale.set(2.8, 4.6, 0.06); sail.position.set(-0.8, 0.6, 0); b.add(sail);
    dinghies.push({ b, x0: -500 + i * 170, z: -110 - (i % 3) * 45, v: (i % 2 ? 1 : -1) * (3.5 + i * 0.4) });
  }
    const tenders = [];
  for (let x = -190; x < -30; x += 7.5) { const b = new THREE.Group(); scene.add(b); kit.box(b, [3.4, 0.7, 1.5], [0xe86a5c, 0xffffff, 0x4f8fd6, 0xf2c14e, 0x2f4f7f][tenders.length % 5], [0, -0.25, 0]); kit.box(b, [1.2, 0.5, 1.2], 0xf6f4ee, [-0.4, 0.4, 0]); kit.box(b, [0.1, 4.5, 0.1], 0xd8d8d8, [0.5, 0.4, 0]); b.position.set(x, 0, -15.2); tenders.push(b); }
  const dinX = (o, t) => -600 + ((((o.x0 + o.v * t) + 600) % 1200) + 1200) % 1200;

  // ---------------- marina (later) ----------------
  const pontoons = [];
  for (const x of [-105, -80, -55]) pontoons.push({ x, z0: 18, z1: 155 });
  for (const x of [-12, 18, 44]) pontoons.push({ x, z0: 62, z1: 155 });
  const pontIM = instBoxes(scene, kit.mat(0x9a9288), pontoons.map(o => ({ p: [o.x, 0, (o.z0 + o.z1) / 2], s: [2.2, 0.5, o.z1 - o.z0] })), false);
  const yachts = [];
  pontoons.forEach((o, pi) => { for (let z = o.z0 + 4; z < o.z1 - 3; z += 7.5) for (const sd of [-1, 1]) if (((z * 3 + pi * 5 + sd) | 0) % 3 !== 0) yachts.push({ x: o.x + sd * 3.4, z, d: yachts.length }); });
  const yHull = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 1.1, 7), new THREE.MeshStandardMaterial({ roughness: 0.6 }), yachts.length);
  const yCab = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.7, 2.6), kit.mat(0xf6f4ee), yachts.length);
  const yMast = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 9, 0.13), kit.mat(0xd8d8d8), yachts.length);
  { const c = new THREE.Color(); yachts.forEach((y, i) => yHull.setColorAt(i, c.set([0xf2efe6, 0x2f4f7f, 0xe8e2d6, 0x8a2f2f, 0xf6f4ee][i % 5]))); yHull.instanceColor.needsUpdate = true; }
  [yHull, yCab, yMast].forEach(m => { m.castShadow = true; m.frustumCulled = false; scene.add(m); });
  const smallWalls = [kit.box(scene, [SMALL[1] - SMALL[0] + 1, 1, 1.0], 0x9a948a, [(SMALL[0] + SMALL[1]) / 2, 0, SMALL[3]], { center: true }), kit.box(scene, [1.0, 1, SMALL[3] - SMALL[2]], 0x9a948a, [SMALL[0], 0, (SMALL[2] + SMALL[3]) / 2], { center: true })];

  // ---------------- town, trees, road, people ----------------
  const houses = [], rH = rng(41);
  for (let x = -420; x < 360; x += 13) for (let z = 185; z < 460; z += 15) {
    if (rH() > 0.72) continue;
    const w = 7 + rH() * 4, d = 8 + rH() * 3, h = 5 + rH() * 4, base = QY + Math.max(0, (z - 190) * 0.08);
    houses.push({ x: x + rH() * 3, z: z + rH() * 3, w, d, h, base, c: [0xf0e6d6, 0xe8d8c0, 0xf6f0e6, 0xd9c8b0, 0xe6dcd0][houses.length % 5], rc: [0xa85a42, 0x8a4a3a, 0x6f6a66][houses.length % 3], rot: rH() < 0.5 });
  }
  instBoxes(scene, kit.mat(0xffffff), houses.map(o => ({ p: [o.x, o.base - 4 + (o.h + 4) / 2, o.z], s: [o.w, o.h + 4, o.d], c: o.c, ry: o.rot ? Math.PI / 2 : 0 })));
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), houses.map(o => ({ p: [o.x, o.base + o.h, o.z], s: [o.w + 0.6, 3.2, o.d + 0.6], c: o.rc, ry: o.rot ? Math.PI / 2 : 0 })), true, prism);
  // terraced hillside ground under the houses
  for (let z = 190; z < 520; z += 15) landBox(-3000, 3000, z, z + 15.01, QY + Math.max(0, (z - 190) * 0.08), -8);
  const treeList = [], rT = rng(17);
  for (let x = -600; x < 600; x += 12) treeList.push({ x: x + rT() * 6, z: 172 + rT() * 8, h: 7 + rT() * 4 });
  for (let x = -900; x < 900; x += 14) treeList.push({ x: x + rT() * 8, z: -310 - rT() * 40, h: 8 + rT() * 5 });
  for (let n = 0; n < 40; n++) treeList.push({ x: POND[1] + 6 + rT() * 60, z: PZ + 8 + rT() * 150, h: 6 + rT() * 4 });
  {
    const trM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 1, 5).translate(0, 0.5, 0), kit.mat(0x6b4f36), treeList.length);
    const crM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), treeList.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    treeList.forEach((o, i) => {
      const y0 = o.z < -300 ? 1.2 : QY;
      d.position.set(o.x, y0, o.z); d.rotation.set(0, 0, 0); d.scale.set(1, o.h * 0.45, 1); d.updateMatrix(); trM.setMatrixAt(i, d.matrix);
      d.position.set(o.x, y0 + o.h * 0.62, o.z); d.rotation.set(0, i, 0); d.scale.set(o.h * 0.36, o.h * 0.34, o.h * 0.36); d.updateMatrix(); crM.setMatrixAt(i, d.matrix);
      crM.setColorAt(i, c.set([0x5f9a4a, 0x6faa55, 0x528c42][i % 3]));
    });
    [trM, crM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); });
  }
  { // clouds
    const rc = rng(303), list = [];
    for (let n = 0; n < 46; n++) { const a = rc() * Math.PI * 2, R = 280 + rc() * 520, cx = Math.cos(a) * R, cz = Math.sin(a) * R, cy = 80 + rc() * 110, sz = 14 + rc() * 16;
      for (let k = 0; k < 5; k++) list.push({ p: [cx + (k - 2) * sz * 0.9 + rc() * 6, cy + rc() * sz * 0.4, cz + rc() * 10], s: [sz * (0.8 + rc() * 0.6), sz * (0.5 + rc() * 0.3), sz * (0.7 + rc() * 0.4)], c: rc() > 0.4 ? 0xffffff : 0xe8eef4 }); }
    const cm = instBoxes(scene, new THREE.MeshLambertMaterial({ fog: false, flatShading: true, emissive: 0x9aa8b8, emissiveIntensity: 0.35 }), list, false, new THREE.IcosahedronGeometry(1, 0)); cm.receiveShadow = false; }
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x7f9c78, roughness: 1, flatShading: true });
  const rHl = rng(91);
  for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(300 + rHl() * 260, 50 + rHl() * 40, 160 + rHl() * 100); m.position.set(-2000 + n * 360, -10, -900 - rHl() * 200); scene.add(m); }
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(300 + rHl() * 260, 70 + rHl() * 50, 160 + rHl() * 100); m.position.set(-1800 + n * 380, 10, 900 + rHl() * 200); scene.add(m); }
  kit.box(scene, [3000, 0.06, 7], 0x5a5e64, [0, QY, 178]);
  const cars = [];
  for (let n = 0; n < 10; n++) { const w = n % 2 === 0; cars.push({ c: kit.car(scene, [0, QY, w ? 176.5 : 179.5], style.PALETTE.cars[n % 7], w ? Math.PI : 0), w, x0: n * 97, v: 11 + (n % 3) * 2 }); }
  const walkers = [], rW = rng(44);
  for (let n = 0; n < 22; n++) { const p = kit.person(scene, [0, QY, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); walkers.push({ p, d: n % 2 ? 1 : -1, z: QZ + 0.7 + rW() * 1.1, x0: rW() * 240, v: 1.0 + rW() * 0.5, ph: rW() * 6 }); }

  // ---------------- tide dial (S10) ----------------
  const DLP = V3(-27, QY, QZ + 0.9);
  const dial = new THREE.Group(); dial.position.copy(DLP); scene.add(dial);
  kit.box(dial, [0.35, 3.4, 0.35], 0x3a3f47, [0, 0, 0.3]);
  const dCan = document.createElement('canvas'); dCan.width = dCan.height = 512; const dCtx = dCan.getContext('2d');
  const dTex = new THREE.CanvasTexture(dCan); dTex.colorSpace = THREE.SRGBColorSpace;
  let dayDrawn = -1;
  const drawDial = day => {
    if (day === dayDrawn) return; dayDrawn = day; const g = dCtx;
    g.clearRect(0, 0, 512, 512); g.fillStyle = '#f6f2e8'; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2f3a46'; g.lineWidth = 14; g.stroke();
    for (let h = 0; h < 24; h++) { const a = h / 24 * Math.PI * 2; g.lineWidth = h % 6 ? 5 : 10; g.beginPath(); g.moveTo(256 + Math.sin(a) * 225, 256 - Math.cos(a) * 225); g.lineTo(256 + Math.sin(a) * (h % 6 ? 200 : 185), 256 - Math.cos(a) * (h % 6 ? 200 : 185)); g.stroke(); }
    g.fillStyle = '#2f3a46'; g.font = '800 44px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('0', 256, 140); g.fillText('6', 372, 256); g.fillText('12', 256, 372); g.fillText('18', 140, 256);
    g.font = '800 52px Poppins'; g.fillStyle = '#c96a3a'; g.fillText('DAY ' + (day + 1), 256, 300);
    dTex.needsUpdate = true;
  };
  drawDial(0);
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.7 })); face.position.set(0, 3.6, 0.05); face.rotation.y = Math.PI; dial.add(face);
  { const back = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.2, 40), kit.mat(0x3a3f47)); back.rotation.x = Math.PI / 2; back.position.set(0, 3.6, 0.2); dial.add(back); }
  const dHand = new THREE.Group(); dHand.position.set(0, 3.6, -0.08); dial.add(dHand);
  kit.box(dHand, [0.12, 1.25, 0.06], 0x2f6f8f, [0, 0, 0]);
  { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 3), kit.mat(0x4fb0e0, { emissive: 0x15405a })); tip.position.y = 1.35; dHand.add(tip); }
  const dayOf = t => Math.min(4, Math.max(0, Math.floor((t - T0(SN.later) - 0.3) / 0.62)));
  const handAng = t => { const f = (t - T0(SN.later) - 0.3) / 0.62, i = Math.max(0, Math.min(4, Math.floor(f))), fr = f < 0 ? 0 : f >= 5 ? 1 : f - i; return -(0.6 + (i + ease.back(clamp(fr / 0.35))) * 12.5 * Math.PI / 180 * (f < 0 ? 0 : 1)); };

  // ---------------- interior: millstones (S9) ----------------
  const IY = QY + 0.8;
  const inter = new THREE.Group(); scene.add(inter); inter.visible = false;
  meshBox(inter, new THREE.BoxGeometry(11.6, 3.0, 9.6), new THREE.MeshStandardMaterial({ map: boardTex, color: 0xe6dccb, side: THREE.BackSide, roughness: 0.9 }), [0, IY + 1.5, 0], false);
  meshBox(inter, new THREE.BoxGeometry(11.6, 0.1, 9.6), new THREE.MeshStandardMaterial({ map: concreteTex(9, 170), color: 0xb8a890, roughness: 0.95 }), [0, IY + 0.05, 0], false);
  for (let x = -5; x <= 5; x += 1.25) kit.box(inter, [0.22, 0.28, 9.6], 0x7a5a3a, [x, IY + 2.7, 0]);
  for (const z of [-2.4, 2.4]) kit.box(inter, [11.6, 0.4, 0.4], 0x6a4a2e, [0, IY + 2.55, z]);
  for (const [x, z, rx] of [[-3, -4.78, 0], [0.5, -4.78, 0], [3.5, -4.78, 0], [-3, 4.78, 0], [3.5, 4.78, 0], [-5.78, 0, 1]]) { const p = kit.box(inter, rx ? [0.06, 1.1, 0.9] : [0.9, 1.1, 0.06], 0xdff0ff, [x, IY + 1.2, z], { emissive: 0xbfe0ff, emissiveIntensity: 0.6 }); p.castShadow = false; }
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.0, 8), darkWood); shaft.position.set(2.2, IY + 1.5, 0); inter.add(shaft);
  const spur = new THREE.Group(); spur.position.set(2.2, IY + 2.15, 0); inter.add(spur);
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.22, 32), woodMat); spur.add(r); for (let i = 0; i < 4; i++) { const a = kit.box(spur, [3.8, 0.2, 0.2], null, [0, -0.1, 0], { material: darkWood }); a.rotation.y = i * Math.PI / 4; } for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const tth = kit.box(spur, [0.2, 0.26, 0.16], 0x4a3a2a, [Math.cos(a) * 2.0, -0.13, Math.sin(a) * 2.0]); tth.rotation.y = -a; } }
  const pairs = [];
  for (const sz of [-1, 1]) {
    const P = V3(2.2 - 2.45 * Math.cos(0.75), IY, 2.45 * Math.sin(0.75) * sz);
    const g = new THREE.Group(); g.position.copy(P); inter.add(g);
    const nut = new THREE.Group(); nut.position.y = 2.15; g.add(nut);
    nut.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 12), woodMat)); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; kit.box(nut, [0.14, 0.22, 0.12], 0x4a3a2a, [Math.cos(a) * 0.5, -0.11, Math.sin(a) * 0.5]).rotation.y = -a; }
    kit.box(g, [0.1, 1.0, 0.1], 0x3a3f47, [0, 1.2, 0]);
    kit.box(g, [1.9, 0.6, 1.9], 0x7a5a3a, [0, 0, 0]);   // hurst
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.22, 20), kit.mat(0xb9b2a6)); bed.position.y = 0.71; g.add(bed);
    const runner = new THREE.Group(); runner.position.y = 0.95; g.add(runner);
    const stTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#c8c1b4'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(80,75,68,0.6)'; c.lineWidth = 5; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; c.beginPath(); c.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); c.lineTo(64 + Math.cos(a + 0.5) * 62, 64 + Math.sin(a + 0.5) * 62); c.stroke(); } c.fillStyle = '#5a554e'; c.beginPath(); c.arc(64, 64, 12, 0, 7); c.fill(); });
    runner.add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.24, 20), [kit.mat(0xc8c1b4), new THREE.MeshStandardMaterial({ map: stTex, roughness: 0.9 }), kit.mat(0xc8c1b4)]));
    const hop = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.8, 4), woodMat); hop.rotation.x = Math.PI; hop.position.set(0, 1.75, 0); g.add(hop);
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) kit.box(g, [0.08, 1.0, 0.08], 0x6a4a2e, [x, 1.07, z]);
    const chute = kit.box(g, [0.25, 0.2, 1.0], 0x7a5a3a, [-1.2, 0.35, 0], { center: true }); chute.rotation.z = 0.5; chute.rotation.y = Math.PI / 2;
    const sack = kit.box(g, [0.6, 1, 0.5], 0xd9c8a0, [-1.6, 0, 0]);
    const grains = []; for (let i = 0; i < 10; i++) { const m = kit.box(g, [0.05, 0.05, 0.05], 0xe0b050, [0, 0, 0], { center: true }); grains.push(m); }
    pairs.push({ g, nut, runner, sack, grains });
  }
  const millerIn = kit.person(inter, [-3.2, IY, -1.0]); millerIn.children[0].material = kit.mat(0xe8e2d6);

  // ---------------- ghost mills (S14) ----------------
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, emissive: 0x9fc4e8, emissiveIntensity: 0.5, roughness: 0.6, depthWrite: false });
  const ghosts = [[5, 3.5, 4.5, 2.6], [7, 4.5, 6, 3.4], [9.5, 6.0, 8, 4.0]].map(([w, h, d, rh]) => {
    const g = new THREE.Group(); g.position.set(0, QY, 0); scene.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ghostMat); b.position.y = h / 2; g.add(b);
    const r = new THREE.Mesh(prism, ghostMat); r.scale.set(w + 0.6, rh, d + 0.4); r.position.y = h; g.add(r);
    g.visible = false; return g;
  });

  // ---------------- night extras ----------------
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf4f0dc, fog: false })); moon.position.set(-160, 170, 420); scene.add(moon); moon.visible = false;
  const miller = kit.person(scene, [14, QY, QZ + 1.2]); miller.children[0].material = kit.mat(0x3a4a5a);
  const lantern = kit.box(miller, [0.22, 0.3, 0.22], 0xffd27a, [0.35, 0.75, 0], { emissive: 0xffb040, emissiveIntensity: 0 });
  const nightSky = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0d1630'); gr.addColorStop(0.6, '#2a3a62'); gr.addColorStop(1, '#3a4a72'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

  // ---------------- flow particles ----------------
  const NP = 300;
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xeef8fa, transparent: true, opacity: 0.55, depthWrite: false });
  const flowIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.04, 1.1), dashMat, NP); flowIM.frustumCulled = false; scene.add(flowIM);
  const rP = rng(61), parts = []; for (let i = 0; i < NP; i++) parts.push({ a: rP(), b: rP(), c: rP(), ph: rP() });
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _o = new THREE.Object3D();

  // ---------------- cut-away caps (x = CX) ----------------
  const capEarthTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#9a8566'; g.fillRect(0, 0, w, h); const r = rnd(5); for (let y = 0; y < h; y += 16) { g.fillStyle = `rgba(${r() > 0.5 ? '70,55,40' : '190,170,140'},0.25)`; g.fillRect(0, y, w, 5); } for (let n = 0; n < 60; n++) { g.fillStyle = 'rgba(60,50,40,0.25)'; g.fillRect(r() * w, r() * h, 3, 3); } });
  capEarthTex.repeat.set(0.25, 0.25);
  const capEarthMat = new THREE.MeshStandardMaterial({ map: capEarthTex, side: THREE.DoubleSide, roughness: 1 });
  const capWaterMat = new THREE.MeshStandardMaterial({ color: 0x4f93b8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.3, depthWrite: false });
  const caps = new THREE.Group(); scene.add(caps); caps.visible = false;
  {
    const pts = [[-400, -40]]; for (let z = -400; z <= QZ; z += 4) pts.push([z, mudY(z)]);
    pts.push([QZ, RB], [PZ, RB], [PZ, PB], [POND[3], PB], [POND[3], QY], [400, QY], [400, -40]);
    const m = zyPoly(pts, capEarthMat, CX + 0.03); caps.add(m);
  }
  const quad = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(g, capWaterMat); m.frustumCulled = false; caps.add(m); return (zA, a0, a1, zB, b0, b1) => { const p = g.attributes.position; p.setXYZ(0, CX + 0.01, a0, zA); p.setXYZ(1, CX + 0.01, b0, zB); p.setXYZ(2, CX + 0.01, b1, zB); p.setXYZ(3, CX + 0.01, a1, zA); p.needsUpdate = true; g.computeVertexNormals(); m.visible = a1 > a0 + 0.01 || b1 > b0 + 0.01; }; };
  const qRiver = quad(), qRace = quad(), qPond = quad();
  // the drop indicator (S7)
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xffd34a });
  const dropBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1, 0.22), dropMat); dropBar.position.set(CX + 0.5, 0, QZ - 2.5); scene.add(dropBar);
  const dropTop = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 12), dropMat), dropBot = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 12), dropMat); dropBot.rotation.x = Math.PI; scene.add(dropTop, dropBot);
  const dropLine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1), dropMat); scene.add(dropLine);
  [dropBar, dropTop, dropBot, dropLine].forEach(m => { m.visible = false; m.userData.noClip = true; });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const cap = new THREE.Group(); head.add(cap); cap.position.set(0.12, 0.42, 0);
  { const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.2, 14), kit.mat(0x7a1f2f)); cap.add(c1); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.06, 14), kit.mat(0xe8b84a, { metalness: 0.4 })); band.position.y = -0.06; cap.add(band); kit.box(cap, [0.18, 0.03, 0.3], 0x1a1a1a, [0.2, -0.1, 0]); }
  const GD = V3(GX1 + 0.75, QY, PZ - 0.8);           // doorman spot on the bank beside the gate
  const bollard = new THREE.Group(); bollard.position.copy(GF); scene.add(bollard);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.85, 12), kit.mat(0x2f3338, { metalness: 0.4, roughness: 0.5 })); b.position.y = 0.425; b.castShadow = true; bollard.add(b); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.12, 12), kit.mat(0x2f3338, { metalness: 0.4, roughness: 0.5 })); t.position.y = 0.88; bollard.add(t); }
  const GFT = V3(GF.x, GF.y + 0.94, GF.z);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('NO WIND', WRM), wn.wind - 0.1, wn.sea - 0.1, 0, YA, 0.12);
  Hh(lbl('NO STREAM', WRM), wn.stream - 0.1, wn.sea - 0.1, 0, YB, 0.12);
  Hh(lbl('ONLY THE SEA', BLU), wn.sea - 0.1, T0(1), 0, YA, 0.12);
  Hh(lbl('PLAIN WHEEL?', WRM), wn.wheel1 - 0.1, T0(2), 0, YA, 0.12);
  Hh(lbl('SLACK WATER', ORG), wn.stops - 0.2, T0(3), 0, YA, 0.12);
  Hh(lbl('≈ 7 ACRES', YEL), wn.seven - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('RISING TIDE', BLU), wn.rises - 0.1, T0(5), 0, YA, 0.12);
  Hh(lbl('ONE-WAY GATE', YEL), wn.gate4 - 0.3, T0(5), 0, YB, 0.11);
  Hh(lbl('GATE SHUTS', ORG), wn.shut5 - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('STORED WATER', BLU), wn.full - 0.2, T0(7), 0, YA, 0.12);
  Hh(lbl('THE DROP', YEL), wn.drop - 0.1, T0(8), 0, YA, 0.13);
  Hh(lbl('SLUICE OPEN', BLU), wn.sluice, T0(9), 0, YA, 0.12);
  Hh(lbl('≈ 5 M WHEEL', YEL), wn.five - 0.1, T0(9), 0, YB, 0.12);
  Hh(lbl('MILLSTONES', WRM), wn.stones - 0.2, T0(10), 0, YA, 0.12);
  Hh(lbl('≈ 4 HOURS PER TIDE', YEL), wn.four - 0.1, T0(10), 0, YB, 0.1);
  Hh(lbl('+50 MIN EVERY DAY', YEL), wn.fifty - 0.1, T0(11), 0, YA, 0.1);
  Hh(lbl('NIGHT SHIFT', BLU), wn.night - 0.6, T0(12), 0, YA, 0.12);
  Hh(lbl('DOORMAN', WRM), wn.doorman - 0.1, T0(13), 0, YA, 0.12);
  Hh(kit.bubble(scene, 'Replaced by a hinge?!', [0, 0, 0], 1), wn.needed - 0.35, T0(14), -0.62, 0.78, 0.1);
  Hh(lbl('SINCE 1170', YEL), wn.n1170 - 0.1, T0(15), 0, YA, 0.13);
  Hh(lbl('BUILT 1793', YEL), wn.n1793 - 0.1, T0(16), 0, YA, 0.13);
  Hh(lbl('4TH MILL HERE', WRM), wn.fourth - 0.1, T0(16), 0, YB, 0.1);
  Hh(lbl('OLD POND → MARINA', WRM), wn.marina - 0.2, T0(17), 0, YA, 0.1);
  Hh(lbl('HALF-ACRE POND', BLU), wn.half - 0.1, T0(17), 0, YB, 0.11);
  Hh(lbl('STILL GRINDING', GRN), wn.still - 0.1, T0(18), 0, YA, 0.12);
  Hh(lbl('WOODBRIDGE TIDE MILL'), T0(18) + 0.3, END + 1, 0, 1.3, 0.085);
  Hh(lbl('Suffolk, England', WRM), T0(18) + 0.8, T0(19), 0, 0.88, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.5, -0.4, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const cutMode = t => t >= T0(SN.drain) && t < T0(SN.stones);
  const nightMode = t => t >= T0(SN.night) && t < T0(SN.gag1);
  const millScale = t => {
    if (t < T0(SN.dig)) return 0;
    if (t < T0(SN.since)) return prog(t, wn.mill3 - 0.2, 0.6, ease.back);
    if (t < T0(SN.built)) return 0;
    return 1;
  };
  const millRiseY = t => { if (t < T0(SN.built) || t >= T0(SN.marina)) return 1; const f = (t - T0(SN.built) - 0.1) / 0.6; if (f <= 0) return 0.02; const i = Math.min(3, Math.floor(f)); return Math.min(1, 0.02 + (i + ease.back(clamp((f - i) / 0.6))) * 0.245); };
  const marinaK = (t, d = 0) => t < T0(SN.marina) ? 0 : prog(t, wn.marina - 0.5 + d, 0.45, ease.back);
  let nightOn = false;
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    if (nightMode(t)) {
      if (!nightOn) { nightOn = true; scene.background = nightSky; scene.fog.color.set(0x2a3a62); hemi.intensity = 0.85; hemi.color.set(0xa8b8e8); sun.color.set(0xb0c0ff); sun.intensity = 1.2; }
    } else {
      if (nightOn) { nightOn = false; hemi.color.set(0xffffff); sun.intensity = 2.6; setGolden(gold > 0.5 ? 0 : 1); }
      setGolden(gold);
    }
    scene.fog.near = 300; scene.fog.far = 1500;
    winMat.emissiveIntensity = nightMode(t) ? 1.3 : 0; lantern.material.emissiveIntensity = nightMode(t) ? 1.6 : 0; moon.visible = nightMode(t);
    const ry = RY(t), py = PY(t), sk = sluiceK(t), cut = cutMode(t);
    CUT.constant = cut ? CX : 1e5; caps.visible = cut;
    wTex.offset.set(t * 0.012, t * 0.016); pTex.offset.set(t * 0.01, t * 0.004); smallWTex.offset.set(0, t * 0.05 * (0.2 + sk));
    if (t >= T0(SN.stones) && t < T0(SN.later)) focusSun(0, IY, 0); else if (t >= T0(SN.follow)) focusSun(GF.x, 0, GF.z); else if (t >= T0(SN.gag1) && t < T0(SN.since)) focusSun(GXC, 0, PZ); else focusSun(0, 0, 0);

    // water levels
    river.position.y = ry;
    pond.visible = t >= T0(SN.rise) && py > PB + 0.03; pond.position.y = py;
    stub.visible = pond.visible; stub.position.y = Math.max(py, RB + 0.02);
    chan.visible = ry > GB + 0.03; chan.position.y = ry;
    const base = Math.max(ry, RB + 0.02), hN = lerp(base, Math.max(base, py - 0.35), sk), hS = lerp(base, Math.max(base, RB + 0.45), sk);
    { const p = raceGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = raceZ0[i], k = clamp((SLZ - z) / (SLZ - QZ)); p.setY(i, (z < QZ ? Math.max(ry, hS - (QZ - z) * 0.15) : lerp(hN, hS, Math.pow(k, 0.7)))); } p.needsUpdate = true; raceGeo.computeVertexNormals(); }
    race.visible = ry > RB + 0.03 || sk > 0.01;
    cover.position.y = (QY + PB) / 2 - (QY - PB) * prog(t, wn.dig - 0.1, 1.6, ease.inOut); cover.visible = t < T0(SN.dig) + 2.2 || t < wn.dig + 1.5;
    // caps
    if (cut) {
      qRiver(-400, -3, ry, QZ, -3, ry);
      qRace(SLZ, RB, hN, QZ, RB, hS);
      qPond(POND[3], RB, py, SLZ + 0.12, RB, py);
    }
    // drop indicator
    const dropOn = t >= wn.drop - 0.3 && t < T0(SN.sluice); [dropBar, dropTop, dropBot, dropLine].forEach(m => m.visible = dropOn);
    if (dropOn) { const k = prog(t, wn.drop - 0.3, 0.4, ease.out), top = lerp(ry, py, k); dropBar.scale.y = Math.max(0.01, top - ry - 0.6); dropBar.position.y = (top + ry) / 2; dropTop.position.set(CX + 0.5, top - 0.3, QZ - 2.5); dropBot.position.set(CX + 0.5, ry + 0.3, QZ - 2.5); dropLine.scale.z = (PZ + 2 - (QZ - 2.5)) * k; dropLine.position.set(CX + 0.45, py, QZ - 2.5 + dropLine.scale.z / 2); }

    // gate, sluice, wheels
    gatePiv.rotation.x = -gateA(t);
    sluice.position.y = sluice.userData.y0 + 1.7 * sk; rack.position.y = rack.userData.y0 + 1.7 * sk;
    wheel.rotation.x = tab(wTab, t);
    naive.visible = t >= T0(SN.naive) - 0.01 && t < T0(SN.dig);
    naive.scale.setScalar(Math.max(0.01, prog(t, T0(SN.naive), 0.5, ease.back)));
    naive.position.y = 0; nWheel.rotation.z = tab(nTab, t);
    const flowV = t < T0(SN.slack) ? 1 : lerp(1, 0, prog(t, T0(SN.slack) + 0.2, 2.2, ease.inOut)) - 0.4 * prog(t, wn.stops - 0.1, 0.6);
    fArrows.forEach((o, i) => {
      const vis = naive.visible && Math.abs(flowV) > 0.05; o.a.visible = vis; if (!vis) return;
      const s = Math.sign(flowV), p = ((o.ph + tab(nTab, t) * 0.2) % 1 + 1) % 1;
      o.a.position.set(NW.x - 11 + p * 22 + (i % 2) * 3, ry + 0.06, o.z); o.a.rotation.set(-Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2); o.a.scale.set(1, Math.min(1, Math.abs(flowV) * 1.5), 0.25);
    });
    // mill + shed + ghosts
    const ms = millScale(t), rise = millRiseY(t);
    mill.visible = ms > 0.005 && !(t >= T0(SN.stones) && t < T0(SN.later)); mill.scale.set(Math.max(0.01, ms), Math.max(0.01, ms * rise), Math.max(0.01, ms));
    shed.visible = mill.visible;
    inter.visible = t >= T0(SN.stones) && t < T0(SN.later);
    ghostMat.opacity = 0.42;
    ghosts.forEach((g, i) => { const a = T0(SN.since) + 0.3 + i * 1.15; g.visible = t >= T0(SN.since) && t < T0(SN.built) && t >= a && (i === 2 || t < a + 1.15 + 0.15); g.scale.setScalar(Math.max(0.01, prog(t, a, 0.4, ease.back))); });
    // interior
    if (inter.visible) {
      const a = tab(wTab, t) * 4.0; spur.rotation.y = a; shaft.rotation.y = a;
      pairs.forEach((o, i) => { o.nut.rotation.y = -a * 4.4; o.runner.rotation.y = -a * 4.4; o.sack.scale.y = 0.5 + 0.5 * prog(t, T0(SN.stones) + 0.3, D(SN.stones), ease.linear); o.grains.forEach((m, k) => { const f = ((t * 1.5 + k / 10) % 1); m.position.set(0.05 * Math.sin(k * 3), 1.4 - f * 0.4, 0.05 * Math.cos(k * 2)); }); });
      millerIn.rotation.y = 0.4 * Math.sin(t * 0.9); millerIn.position.x = -3.2 + 0.3 * Math.sin(t * 0.7);
    }
    // dial
    dial.visible = t >= T0(SN.later) - 0.01 && t < T0(SN.night); drawDial(t >= T0(SN.later) && t < T0(SN.night) ? dayOf(t) : 0); dHand.rotation.z = t >= T0(SN.later) && t < T0(SN.night) ? handAng(t) : -0.6;
    // marina
    const mk = t >= T0(SN.marina);
    pontIM.visible = mk; yHull.visible = yCab.visible = yMast.visible = mk;
    if (mk) {
      const pk = marinaK(t);
      pontoons.forEach((o, i) => { _o.position.set(o.x, py + 0.15, (o.z0 + o.z1) / 2); _o.rotation.set(0, 0, 0); _o.scale.set(2.2, 0.5, Math.max(0.01, (o.z1 - o.z0) * pk)); _o.updateMatrix(); pontIM.setMatrixAt(i, _o.matrix); }); pontIM.instanceMatrix.needsUpdate = true;
      yachts.forEach((y, i) => {
        const k = marinaK(t, 0.25 + (i % 17) * 0.06), bob = 0.08 * Math.sin(t * 1.3 + i);
        if (k < 0.01) { yHull.setMatrixAt(i, ZERO); yCab.setMatrixAt(i, ZERO); yMast.setMatrixAt(i, ZERO); return; }
        _o.rotation.set(0, 0, 0.02 * Math.sin(t * 1.1 + i)); _o.scale.setScalar(k);
        _o.position.set(y.x, py + 0.3 + bob, y.z); _o.updateMatrix(); yHull.setMatrixAt(i, _o.matrix);
        _o.position.set(y.x, py + 1.15 + bob, y.z - 0.6 * k); _o.updateMatrix(); yCab.setMatrixAt(i, _o.matrix);
        _o.position.set(y.x, py + 0.85 + 4.5 * k + bob, y.z + 0.6); _o.updateMatrix(); yMast.setMatrixAt(i, _o.matrix);
      });
      [yHull, yCab, yMast].forEach(m => m.instanceMatrix.needsUpdate = true);
    }
    const wk = t < T0(SN.marina) ? 0 : prog(t, wn.half - 0.3, 0.7, ease.out);
    smallWalls.forEach(w => { w.visible = wk > 0.01; const h = (QY - PB) * wk; w.scale.y = Math.max(0.01, h); w.position.y = PB + h / 2; });
    // boats, dinghies, cars, walkers
    boatG.forEach((o, i) => { o.b.position.y = Math.max(ry, mudY(o.z) + 0.55) + 0.06 * Math.sin(t * 1.4 + i); o.b.rotation.z = 0.025 * Math.sin(t * 1.1 + i * 2); });
    tenders.forEach((b, i) => { b.position.y = Math.max(ry, mudY(-15.2) + 0.4) + 0.05 * Math.sin(t * 1.7 + i); b.rotation.z = 0.04 * Math.sin(t * 1.3 + i); });
    dinghies.forEach((o, i) => { o.b.position.set(dinX(o, t), ry + 0.3, o.z); o.b.rotation.y = o.v > 0 ? 0 : Math.PI; o.b.rotation.x = 0.06 * Math.sin(t * 1.3 + i); });
    cars.forEach(o => { o.c.position.x = -700 + (((o.x0 + (o.w ? -1 : 1) * o.v * t) % 1400) + 1400) % 1400; });
    walkers.forEach(o => {
      const x = -120 + (((o.x0 + o.d * o.v * t) % 240) + 240) % 240;
      o.p.position.set(x, QY + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI;
      o.p.visible = !(t >= T0(SN.follow) - 0.05 && Math.abs(x - GF.x) < 9) && !(t >= T0(SN.later) && t < T0(SN.night) && Math.abs(x - DLP.x) < 2.5);
    });
    miller.position.set(14 - 2.5 * Math.sin(t * 0.35), QY + Math.abs(Math.sin(t * 5)) * 0.04, QZ + 1.4); miller.rotation.y = Math.PI; miller.visible = nightMode(t);
    lantern.rotation.z = 0.25 * Math.sin(t * 5);

    // flow particles: race (sluice open) or sea gate (open)
    const ga = gateA(t);
    let mode = null; if (sk > 0.3) mode = 'race'; else if (ga > 0.3) mode = 'gate';
    flowIM.visible = !!mode;
    if (mode) {
      parts.forEach((o, i) => {
        const p = (o.ph + t * (mode === 'race' ? 0.45 : 0.3)) % 1;
        let x, y, z, sc = Math.min(clamp(p / 0.08), clamp((1 - p) / 0.15));
        if (mode === 'race') { z = lerp(SLZ - 0.3, QZ - 14, p); x = lerp(RX0 + 0.2, RX1 - 0.2, o.a) + (z < QZ ? (o.a - 0.5) * (QZ - z) * 0.6 : 0); const k = clamp((SLZ - z) / (SLZ - QZ)); y = (z < QZ ? Math.max(ry, hS - (QZ - z) * 0.15) : lerp(hN, hS, Math.pow(k, 0.7))) + 0.04; }
        else { z = lerp(QZ - 4, PZ + 14, p); x = lerp(GX0 + 0.2, GX1 - 0.2, o.a) + (z > PZ ? (o.a - 0.5) * (z - PZ) * 0.9 : 0); y = (z > PZ ? py : ry) + 0.04; if (z > PZ && !pond.visible) sc = 0; }
        if (sc <= 0.01) { flowIM.setMatrixAt(i, ZERO); return; }
        _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, sc * (0.6 + o.b)); _o.updateMatrix(); flowIM.setMatrixAt(i, _o.matrix);
      });
      flowIM.instanceMatrix.needsUpdate = true;
    }

    // ---- Gus ----
    let gOn = false; cap.visible = false;
    if (t >= T0(SN.gag1) && t < T0(SN.since)) {
      gOn = true; cap.visible = true;
      const G2 = T0(SN.gag2), shutK = prog(t, wn.shut13 - 0.4, 0.4, ease.in);
      const bow = t < G2 ? Math.max(0, Math.sin((t - T0(SN.gag1) - 0.4) * 4.2)) * 0.45 * prog(t, wn.bowing - 0.6, 0.3) : 0;
      gus.position.copy(GD); gus.rotation.set(0, -2.36, -bow);
      // wing on the lever until the gate shuts on its own
      wings.forEach(c => { c.scale.set(1, 1, 0.85); c.rotation.set(c.userData.side > 0 ? lerp(1.1, 0.75, shutK) : -0.75, 0, 0); });
      if (t < G2) head.rotation.set(0, 0.15 * Math.sin(t * 3), 0.1 * Math.sin(t * 6));
      else { const s1 = prog(t, wn.shut13 - 0.1, 0.4), s2 = prog(t, wn.needed - 0.6, 0.35); head.rotation.set(0, lerp(0.2, 0.5, s1) + 0.4 * s2, lerp(0, -0.45, s1) * (1 - s2)); }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GFT).add(V3(-1.6 * (1 - landK), 0.6 * Math.sin(landK * Math.PI), 0.4 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) - 1.13, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, 0.4 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(-0.95, -0.82, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 2.2, hk = t < T0(1) ? 1.9 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.09 * Math.sin(t * 3.4)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-175, 1.8, -9.9], [-120, 1.8, -9.9], [-58, 2.0, -10.2], [-34, 3.4, -12.5], [-22, 6, -16], [-8, 9, -20]]);
  const hookLook = cat([[-162, -1.6, -7.6], [-107, -1.6, -7.6], [-57, -0.6, -7.4], [-25, 1.5, -3], [-5, 2.2, 4], [5, 2.5, 14]]);
  dir
    // S0 hook: skim low between the moored boats toward the empty quay
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 74 })
    // S1-S2 orbit the naive wheel as the tide runs, slows, stops
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-1.0, 1.25, k), R = lerp(8.5, 5.8, k); return { pos: [NW.x + Math.sin(a) * R, RY(t) + lerp(3.0, 2.2, k), NW.z - Math.cos(a) * R], look: [NW.x, RY(t) + 1.6, NW.z] }; }, { fov: 66 })
    // S3 high over the river: the grass sinks into a basin, the mill pops up
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(48, 14, k), lerp(30, 17, k), lerp(-46, -22, k)], look: [lerp(-12, -30, k), 0, lerp(40, 48, k)] }; }, { fov: 66 })
    // S4-S5 over the pond: the sea gate swings open, water pours in, then it shuts
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5, -15.5, k), lerp(7.0, 3.6, k), lerp(22, 14.2, k)], look: [lerp(-19, -20, k), lerp(0.6, 1.2, k), lerp(6, 8.5, k)] }; }, { fov: 64 })
    // S6-S7 cut-away along the mill race: river falls, pond stays full, the drop
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [CX + lerp(13, 12, k), lerp(2.8, 2.4, k), lerp(-11, 5, k)], look: [CX - 3, 2.5, lerp(-9, 6, k)] }; }, { fov: 64 })
    // S8 cut-away close: sluice lifts, water runs under the wheel
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [CX + lerp(9, 7, k), lerp(2.4, 1.9, k), lerp(4, -2, k)], look: [WC.x, 2.0, lerp(2, -0.5, k)] }; }, { fov: 66 })
    // S9 inside: gears and millstones
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5.0, -1.6, k), IY + lerp(2.2, 1.6, k), lerp(3.9, 3.0, k)], look: [lerp(0.2, 2.0, k), IY + lerp(1.2, 1.7, k), lerp(0.6, -1.4, k)] }; }, { fov: 72 })
    // S10 the tide dial on the quay
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [DLP.x + lerp(7.5, -3.5, k), DLP.y + lerp(2.6, 3.8, k), DLP.z - lerp(7.5, 5.2, k)], look: [DLP.x + lerp(1.0, -0.4, k), DLP.y + 3.4, DLP.z] }; }, { fov: 60 })
    // S11 night: wheel turning under moonlight, windows glowing
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(22, 12.5, k), lerp(4.6, 2.4, k), lerp(-19, -11.5, k)], look: [lerp(6, 7.5, k), lerp(3, 1.6, k), lerp(0, -1, k)] }; }, { fov: 64 })
    // S12 Gus the doorman at the sea gate (from over the pond)
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-14.0, -16.6, k), lerp(4.4, 3.9, k), lerp(13.4, 12.6, k)], look: [lerp(-18.4, -18.2, k), 4.6, 9.2] }; }, { fov: 58 })
    // S13 closer: the gate shuts by itself
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-16.2, -16.7, k), lerp(4.0, 3.8, k), lerp(12.4, 11.8, k)], look: [lerp(-18.3, -18.1, k), 4.5, 9.3] }; }, { fov: 54 })
    // S14 ghosts of earlier mills
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(0.35, 1.25, k), R = lerp(24, 19, k); return { pos: [Math.sin(a) * R, lerp(10, 7, k), -Math.cos(a) * R], look: [0, QY + 3.5, 0] }; }, { fov: 62 })
    // S15 the 1793 mill rises storey by storey
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-20, -9, k), lerp(3.5, 13, k), lerp(-20, -18, k)], look: [0, lerp(QY + 4, QY + 9, k), 0] }; }, { fov: 64 })
    // S16 over the old pond: marina yachts pop in, the small pond is walled off
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(50, 18, k), lerp(32, 22, k), lerp(-20, -6, k)], look: [lerp(-25, -25, k), 0, lerp(55, 50, k)] }; }, { fov: 66 })
    // S17 rise past the turning wheel up the facade to the hoist gable
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(17, 12, k), lerp(2.0, 18, k), lerp(-12, -19, k)], look: [lerp(8, 0, k), lerp(1.5, QY + 10, k), lerp(0, -5, k)] }; }, { fov: 64 })
    // S18 golden hour sweep over the estuary and quay
    .follow(T0(18), (t, u) => { const k = ease.cruise(u), a = lerp(-1.0, 0.3, k), R = lerp(40, 30, k); return { pos: [Math.sin(a) * R + 3, lerp(13, 18, k), -Math.cos(a) * R], look: [2, 7, 0] }; }, { fov: 60 })
    // S19 Gus on the bollard, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(8.7, 8.4, clamp((t - T0(19)) / (END - T0(19)))), cy = GFT.y + 2.0;
      const [dx, dz] = camDirF(t);
      return { pos: [GFT.x + dx * d, cy, GFT.z + dz * d], look: [GFT.x, cy, GFT.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.sea, wn.stops, wn.seven, wn.gate4, wn.shut5, wn.drop, wn.five, wn.four, wn.fifty, wn.night, wn.needed, wn.n1170, wn.n1793, wn.marina, wn.still, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.shut5, type: 'thud' }, { t: wn.shut13, type: 'thud' }, { t: wn.mill3, type: 'thud' }, { t: wn.seven, type: 'ding' }, { t: wn.five, type: 'ding' }, { t: wn.n1793, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- clipping: everything except caps/overlays can be cut at x = CX ----------------
  const capSet = new Set([capEarthMat, capWaterMat, dropMat]);
  scene.traverse(o => {
    if (!o.isMesh || o.isSprite) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m || capSet.has(m) || o.userData.noClip) return; m.clippingPlanes = [CUT]; m.clipShadows = true; });
  });

  { scene.updateMatrixWorld(true); const bb = new THREE.Box3(); scene.children.forEach((o, i) => { if (o.isLight || o.isSprite) return; bb.setFromObject(o); if (bb.min.x < CX && bb.max.x > CX) console.error('SPAN', i, o.type, o.isInstancedMesh ? 'inst' : '', (o.geometry && o.geometry.type) || '', bb.min.toArray().map(v => v.toFixed(0)).join(','), bb.max.toArray().map(v => v.toFixed(0)).join(',')); }); }
  // meshes lying wholly east of the cut are simply hidden in cut-away shots
  const eastOnly = []; { scene.updateMatrixWorld(true); const bb = new THREE.Box3(); scene.children.forEach(o => { if (o === caps || o.isSprite || o.isInstancedMesh || !o.isMesh) return; bb.setFromObject(o); if (bb.min.x > CX + 0.01) eastOnly.push(o); }); }
  on(t => { const c = cutMode(t); eastOnly.forEach(o => { if (c) { if (o.visible) { o.userData.cutHid = true; o.visible = false; } } else if (o.userData.cutHid) { o.userData.cutHid = false; o.visible = true; } }); });
  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    const cut = cutMode(t);
    if (cut && p.x > CX + 0.3) return null;
    if (t >= T0(SN.stones) && t < T0(SN.later)) return (p.x > -5.6 && p.x < 5.6 && p.z > -4.6 && p.z < 4.6 && p.y > IY + 0.3 && p.y < IY + 2.7) ? null : 'interior';
    const ry = RY(t), py = PY(t);
    const inPond = p.x > POND[0] && p.x < POND[1] && p.z > PZ && p.z < POND[3] && t >= T0(SN.dig) + 1.6;
    if (p.z < QZ) { if (p.y < Math.max(ry, mudY(p.z)) + 0.5) return 'water'; }
    else if (inPond) { if (p.y < Math.max(py, PB) + 0.5) return 'pond'; }
    else if (p.y < QY + 0.4) return 'ground';
    if (mill.visible && p.x > -6.8 && p.x < 10.9 && p.z > -7.0 && p.z < 5.6 && p.y < QY + 14.5) return 'mill';
    for (const o of boatG) if (Math.abs(p.x - o.x) < 5 && Math.abs(p.z - o.z) < 2.2 && p.y < o.b.position.y + 10.5 * o.s) return 'boat';
    if (naive.visible && Math.abs(p.x - NW.x) < 2.6 && Math.abs(p.z - NW.z) < 2.6 && p.y < 5.2) return 'naive';
    if (Math.abs(p.x - DLP.x) < 2 && Math.abs(p.z - DLP.z) < 1 && p.y < DLP.y + 5.6) return 'dial';
    if (gus.visible && p.distanceTo(gus.position) < 1.2) return 'gus';
    if (t >= T0(SN.marina) && p.x > POND[0] && p.x < POND[1] && p.z > PZ && p.z < POND[3] && p.y < py + 10) return 'marina';
    for (const o of treeList) if (Math.abs(p.x - o.x) < 3.5 && Math.abs(p.z - o.z) < 3.5 && p.y < QY + o.h + 1.5) return 'tree';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`woodbridge-tide-mill: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`woodbridge-tide-mill: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`woodbridge-tide-mill: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
