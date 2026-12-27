// Bryggen (the old wharf of Bergen) — scene + shot list.
// One block per script sentence (T0(i) = start of sentence i).
// World: harbour water y = 0 at z < -6, quay deck + shore top at y = GY, gable ends face the harbour (-z).
// Building row along x (house k at x = XS[k]), passages between houses, stone storerooms behind.
// Soil cutaway diorama far inland at z ~ 2600 (S13–S15).
import { withFollow, screenPlace, toScreen, inst, setRod, unitRod } from './lib.js';

const DEBUG = false;   // logs Gus's screen box in the final shot (console.error) when true

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 1) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Color(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const setI = (m, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) => { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); m.setMatrixAt(i, _m4); };
  const mergeG = gs => { gs = gs.map(g => (g.index ? g : (() => { const n = g.attributes.position.count, ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); return g; })())); let n = 0; gs.forEach(g => (n += g.attributes.position.count)); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = []; let o = 0; gs.forEach(g => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; }); const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setIndex(idx); return m; };
  const bx = (w, h, d, x = 0, y = 0, z = 0, rz = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
  const meshOf = (parent, geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  const whiteStd = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

  const GY = 1.6;                                    // quay / shore top
  const QZ = -6;                                     // quay front edge

  // ---------------- sky tones ----------------
  const skyTex = (top, hor) => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const rainTex = skyTex('#7d8894', '#b4bcc4');
  let baseBg = scene.background;
  const fogDay = new THREE.Color(P.skyHorizon), fogGold = new THREE.Color('#ffe2b8'), fogRain = new THREE.Color('#a9b1b8');

  // ---------------- water + wavelets ----------------
  const waterM = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true });
  { const g = new THREE.PlaneGeometry(4000, 4000); g.rotateX(-Math.PI / 2); g.translate(0, 0, -2000 + QZ); const w = new THREE.Mesh(g, waterM); w.receiveShadow = true; scene.add(w); }
  const wv = [], rW = rng(5);
  for (let n = 0; n < 2600; n++) wv.push({ x: -150 + rW() * 300, z: -150 + rW() * 143, s: 0.5 + rW() * 1.0, ph: rW() * 6.28, w: 1.5 + rW() * 1.5, ry: rW() * 6.28, white: rW() < 0.3 });
  for (let n = 0; n < 1800; n++) wv.push({ x: -45 + rW() * 90, z: -94 + rW() * 46, s: 0.45 + rW() * 0.8, ph: rW() * 6.28, w: 1.8 + rW() * 1.8, ry: rW() * 6.28, white: rW() < 0.45 });
  const wvGeo = new THREE.ConeGeometry(1, 0.5, 3); wvGeo.scale(1.4, 1, 0.7);
  const wvM = inst(scene, wvGeo, whiteStd(), wv.length, false);
  wv.forEach((w, i) => wvM.setColorAt(i, _c.set(w.white ? 0xf4fbff : 0x9fd0e6)));

  // ---------------- land: quay, shore, mountain ----------------
  const grassM = kit.mat(0x8fc070), quayM = kit.mat(0x9a7a58), stoneM = kit.mat(0x9a968e), plankM = kit.mat(0x7a5a3c);
  kit.box(scene, [900, 12, 12], 0, [0, GY - 12, 0], { material: quayM }).castShadow = false;           // quay deck z -6..6
  kit.box(scene, [900, 12, 96], 0, [0, GY - 12.02, 54], { material: kit.mat(0xb8aa92) }).castShadow = false;  // shore behind
  // quay front: timber posts
  { const n = 150, pm = inst(scene, new THREE.CylinderGeometry(0.22, 0.22, 1, 6), kit.mat(0x5a4330), n, false); for (let i = 0; i < n; i++) setI(pm, i, -150 + i * 2, 0.2, QZ - 0.15, 1, 2.8, 1); }
  const bollards = []; for (let i = -7; i <= 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.7, 8), kit.mat(0x3a3f47)); b.position.set(i * 9.6 + 4.8, GY + 0.35, QZ + 0.6); b.castShadow = true; scene.add(b); bollards.push(b); }
  // mountain slope behind the town
  const slopeA = 0.42, slopeZ0 = 104;
  { const m = kit.box(scene, [1400, 8, 700], 0, [0, 0, 0], { material: grassM, center: true }); m.rotation.x = -slopeA; m.position.set(0, GY - 4 + Math.sin(slopeA) * 350, slopeZ0 + Math.cos(slopeA) * 350); m.castShadow = false; }
  const slopeY = z => GY + Math.max(0, z - slopeZ0) * Math.tan(slopeA);
  // small town houses: on the slope, along the shore beyond the wharf, and across the harbour
  const town = []; const rH = rng(19);
  for (let n = 0; n < 260; n++) { const x = -420 + rH() * 840, z = slopeZ0 + 6 + rH() * 150; town.push([x, slopeY(z), z, rH()]); }
  for (let n = 0; n < 110; n++) { const s = rH() < 0.5 ? -1 : 1, x = s * (112 + rH() * 300), z = 8 + rH() * 90; town.push([x, GY, z, rH()]); }
  for (let n = 0; n < 160; n++) { const x = -380 + rH() * 760, z = -250 - rH() * 160; town.push([x, GY, z, rH()]); }
  kit.box(scene, [1400, 12, 400], 0, [0, GY - 12, -450], { material: kit.mat(0xb8aa92) }).castShadow = false;   // far shore
  { const tb = inst(scene, new THREE.BoxGeometry(1, 1, 1), whiteStd(), town.length, true);
    const trGeo = new THREE.CylinderGeometry(0.75, 0.75, 1, 3); trGeo.rotateX(Math.PI / 2); trGeo.rotateZ(Math.PI / 2); const tr = inst(scene, trGeo, whiteStd(), town.length, false);
    const tc = [0xf2eee6, 0xe9e2d4, 0xd9a441, 0xb5452f, 0xefe9dc, 0xe8c25a, 0xf6f2ea], rc = [0x4b4f55, 0x6b4a3a, 0x3a3f47];
    town.forEach(([x, y, z, r], i) => { const w = 6 + r * 4, h = 5 + r * 4, d = 7 + r * 3, ry = (r - 0.5) * 0.3; setI(tb, i, x, y + h / 2, z, w, h, d, ry); tb.setColorAt(i, _c.set(tc[Math.floor(r * 7)])); setI(tr, i, x, y + h + w * 0.25, z, w * 0.75, w * 0.5, d + 0.4, ry); tr.setColorAt(i, _c.set(rc[Math.floor(r * 9) % 3])); }); }
  { const rT = rng(8); for (let n = 0; n < 150; n++) { const x = -400 + rT() * 800, z = slopeZ0 + 4 + rT() * 200; kit.tree(scene, [x, slopeY(z), z], 2.2 + rT() * 1.6); } }

  // ---------------- the wharf houses ----------------
  const NH = 14, PITCH = 9.6, HW = 7;
  const XS = []; for (let k = 0; k < NH; k++) XS.push((k - 6) * PITCH);       // hero house k = 6 at x = 0
  const HERO = 6;
  const COLS = [0xb5452f, 0xd9a441, 0xefe9dc, 0x8e2f25, 0xe8c25a, 0xe6d5b0, 0xc8643a, 0xefe9dc, 0xb5452f, 0xd9a441, 0x8e2f25, 0xe6d5b0, 0xe8c25a, 0xc8643a];
  const darker = c => _c.set(c).multiplyScalar(0.72).getHex();
  const winM = kit.mat(0x2d3a46, { roughness: 0.4 }), frameM = kit.mat(0xf6f2ea), timberM = kit.mat(0x5a3d26), roofM = kit.mat(0x4e4440);
  const sackM = kit.mat(0xd8c49a), fishM = kit.mat(0xb8b0a0);
  const makeHouse = (w, L, h, col, opts = {}) => {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const hr = w * 0.78, f = -L / 2;
    const bodyM = kit.mat(col, { unique: true, transparent: !!opts.glass, opacity: 1 });
    const body = meshOf(inner, bx(w, h, L, 0, h / 2, 0), bodyM);
    const sh = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, hr)]);
    const gg = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }); gg.translate(0, h, f);
    const gab = meshOf(inner, gg, bodyM);
    const ang = Math.atan2(hr, w / 2), sl = Math.hypot(w / 2 + 0.5, hr + 0.4);
    meshOf(inner, mergeG([bx(sl, 0.28, L + 0.9, -w / 4 - 0.12, h + hr / 2 + 0.05, 0, ang), bx(sl, 0.28, L + 0.9, w / 4 + 0.12, h + hr / 2 + 0.05, 0, -ang)]), roofM);
    // windows + frames on the gable front, side windows
    const wins = [], frames = [], strips = [], timb = [];
    const nf = Math.max(2, Math.round(h / 3));
    for (let fl = 0; fl < nf; fl++) {
      const y = 1.5 + fl * 3;
      for (const cx of [-w / 3, 0, w / 3]) {
        if (fl === 0 && cx === 0) { wins.push(bx(1.6, 2.3, 0.12, 0, 1.15, f - 0.06)); frames.push(bx(1.9, 2.5, 0.08, 0, 1.25, f - 0.02)); continue; }
        wins.push(bx(0.9, 1.2, 0.12, cx, y + 0.3, f - 0.06)); frames.push(bx(1.15, 1.45, 0.08, cx, y + 0.3, f - 0.02));
      }
      for (let zz = f + 2.5; zz < L / 2 - 1; zz += 3.2) for (const sx of [-1, 1]) { wins.push(bx(0.12, 1.1, 0.8, sx * (w / 2 + 0.06), y + 0.3, zz)); frames.push(bx(0.08, 1.35, 1.05, sx * (w / 2 + 0.02), y + 0.3, zz)); }
    }
    // loft door in the gable + small window above
    wins.push(bx(1.3, 1.7, 0.12, 0, h + hr * 0.28 + 0.85, f - 0.06)); frames.push(bx(1.6, 1.95, 0.08, 0, h + hr * 0.28 + 0.9, f - 0.02));
    wins.push(bx(0.6, 0.7, 0.12, 0, h + hr * 0.68, f - 0.06));
    // vertical cladding strips on the front and sides
    for (let xx = -w / 2 + 0.35; xx < w / 2; xx += 0.7) strips.push(bx(0.08, h, 0.06, xx, h / 2, f - 0.03));
    for (let zz = f + 0.6; zz < L / 2; zz += 1.2) for (const sx of [-1, 1]) strips.push(bx(0.06, h, 0.08, sx * (w / 2 + 0.03), h / 2, zz));
    strips.push(bx(w + 0.3, 0.25, 0.2, 0, h, f - 0.08));                       // eave board
    for (let fl = 1; fl < nf; fl++) strips.push(bx(w + 0.1, 0.16, 0.14, 0, fl * 3, f - 0.07));
    // hoist beam with a pulley at the apex
    const beamY = h + hr - 1.0;
    timb.push(bx(0.4, 0.4, 2.2, 0, beamY, f - 1.0));
    timb.push(bx(0.2, 0.9, 0.2, 0, beamY - 0.6, f - 1.9));
    meshOf(inner, mergeG(wins), winM, false); meshOf(inner, mergeG(frames), frameM, false);
    meshOf(inner, mergeG(strips), kit.mat(darker(col)), false); meshOf(inner, mergeG(timb), timberM);
    return { g, inner, body, gab, bodyM, w, L, h, hr, col, pulley: V3(0, beamY - 1.0, f - 1.9), loft: V3(0, h + hr * 0.28 + 0.2, f), front: f };
  };
  const rHs = rng(23);
  const houses = XS.map((x, k) => {
    const L = 28 + Math.floor(rHs() * 7), h = k === HERO ? 9 : 8 + Math.floor(rHs() * 2) * 1.5;
    const hs = makeHouse(HW, L, h, COLS[k], { glass: k === HERO });
    scene.add(hs.g); hs.x = x; hs.z = L / 2; hs.g.position.set(x, GY, hs.z); hs.g.visible = false;
    return hs;
  });
  const heroH = houses[HERO];
  // passage floors (planks) between houses
  const passFloors = []; for (let k = 0; k < NH - 1; k++) { const x = (XS[k] + XS[k + 1]) / 2, L = 34; const m = kit.box(scene, [PITCH - HW + 0.2, 0.12, L], 0x8a6a48, [x, GY, L / 2]); m.castShadow = false; m.visible = false; passFloors.push(m); }
  const plankLines = inst(scene, new THREE.BoxGeometry(PITCH - HW + 0.2, 0.05, 0.06), kit.mat(0x5a4330), (NH - 1) * 34, false);
  { let i = 0; for (let k = 0; k < NH - 1; k++) for (let j = 0; j < 34; j++) setI(plankLines, i++, (XS[k] + XS[k + 1]) / 2, GY + 0.07, j + 0.5); }
  plankLines.visible = false;

  // hoists: rope + sack per house (world space)
  const ropeM = kit.mat(0x3b2f22);
  const hoists = houses.map((hs, k) => ({ rope: unitRod(scene, 0.05, ropeM, 5), sack: kit.box(scene, [0.9, 0.7, 0.7], 0, [0, 0, 0], { material: sackM, center: true }), ph: (k * 0.37) % 1 }));
  const pulleyW = k => houses[k].g.localToWorld(houses[k].pulley.clone());

  // galleries on both walls of passages next to the hero (k = 5|6, 6|7, 4|5)
  const galleryPass = [HERO - 1, HERO, HERO + 1];
  const galleries = [];
  galleryPass.forEach(k => {
    for (const side of [-1, 1]) {                                     // -1 = on house k's +x wall, +1 = on house k+1's -x wall
      const hs = houses[side < 0 ? k : k + 1], xw = side < 0 ? XS[k] + HW / 2 : XS[k + 1] - HW / 2;
      for (const fl of [1, 2]) {
        const g = new THREE.Group(); g.position.set(xw, GY + fl * 3, 0); scene.add(g);
        const dir = side < 0 ? 1 : -1, len = hs.L - 4, z0 = 2;
        const inner = new THREE.Group(); g.add(inner);
        kit.box(inner, [0.85, 0.18, len], 0x7a5a3c, [dir * 0.42, -0.18, z0 + len / 2]);
        kit.box(inner, [0.08, 0.1, len], 0x5a3d26, [dir * 0.82, 1.0, z0 + len / 2]);
        kit.box(inner, [0.06, 0.06, len], 0x5a3d26, [dir * 0.82, 0.5, z0 + len / 2]);
        const posts = inst(inner, new THREE.BoxGeometry(0.12, 1.0, 0.12), kit.mat(0x5a3d26), Math.floor(len / 1.5), false);
        for (let i = 0; i < Math.floor(len / 1.5); i++) setI(posts, i, dir * 0.82, 0.5, z0 + 0.4 + i * 1.5);
        const cols = inst(inner, new THREE.BoxGeometry(0.16, 3.0, 0.16), kit.mat(0x5a3d26), Math.floor(len / 4), false);
        for (let i = 0; i < Math.floor(len / 4); i++) setI(cols, i, dir * 0.8, -1.5, z0 + 1 + i * 4);
        galleries.push({ g, inner, dir, k, fl, side, len, z0 });
      }
    }
  });
  // people on the hero passage galleries
  const galPeople = []; for (let n = 0; n < 6; n++) { const gl = galleries[(n * 3) % galleries.length]; const p = kit.person(gl.inner, [gl.dir * 0.4, 0, 4], 0.9); const sk = kit.box(p, [0.5, 0.4, 0.4], 0, [0, 1.75, 0], { material: sackM }); void sk; galPeople.push({ p, gl, ph: n * 5.3, v: n % 2 ? 1.3 : -1.1 }); }

  // interior of the hero-west house (k = HERO) for the cutaway (rooms behind rooms)
  const interior = new THREE.Group(); scene.add(interior); interior.visible = false;
  { const hs = heroH; for (let zz = 4; zz < hs.L; zz += 5) kit.box(interior, [HW - 0.4, hs.h - 0.2, 0.15], 0xcbb08a, [0, GY, zz]);
    for (const y of [3, 6]) kit.box(interior, [HW - 0.4, 0.15, hs.L - 0.4], 0xa8845e, [0, GY + y - 0.15, hs.L / 2]);
    const rr = rng(3); for (let n = 0; n < 40; n++) { const zz = 1 + rr() * (hs.L - 2), fl = Math.floor(rr() * 3); kit.box(interior, [0.8, 0.6, 0.6], 0, [-2 + rr() * 4, GY + fl * 3, zz], { material: rr() < 0.6 ? sackM : fishM }); }
    for (let zz = 2.5; zz < hs.L; zz += 5) for (const fl of [0, 1, 2]) kit.box(interior, [0.2, 0.25, 0.25], 0xffd27a, [HW / 2 - 0.6, GY + fl * 3 + 2.2, zz], { emissive: 0xffb040 }); }

  // stone storerooms behind each house
  const cellars = houses.map((hs, k) => {
    const g = new THREE.Group(); g.position.set(hs.x, GY, hs.L + 6.5); scene.add(g);
    kit.box(g, [5.4, 4.2, 6], 0, [0, 0, 0], { material: stoneM });
    const blocks = inst(g, new THREE.BoxGeometry(1.1, 0.5, 0.12), kit.mat(0x7f7b73), 40, false);
    for (let i = 0; i < 40; i++) { const r = Math.floor(i / 5), c = i % 5; setI(blocks, i, -2.2 + c * 1.1 + (r % 2) * 0.5, 0.4 + r * 0.55, -3.03); }
    kit.box(g, [5.8, 0.6, 6.4], 0x6f6b63, [0, 4.2, 0]);
    kit.box(g, [1.2, 2.0, 0.12], 0x3a2a1c, [0, 0, -3.05]);
    g.visible = false; return g;
  });
  const chestCarrier = kit.person(scene, [0, GY, 0], 1); const chest = kit.box(chestCarrier, [0.9, 0.55, 0.6], 0x7a4a26, [0, 1.15, 0.45]); void chest; chestCarrier.visible = false;

  // quay extension for the rebuild beat (S12) in front of houses 7..10
  const ext = new THREE.Group(); scene.add(ext); ext.visible = false;
  const extDeck = kit.box(ext, [4 * PITCH + 2, 1.2, 1], 0, [0, -0.6, 0], { material: quayM }); extDeck.geometry.translate(0, 0, -0.5);
  const cribs = []; for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 6), kit.mat(0x5a4330)); m.castShadow = true; ext.add(m); cribs.push(m); }
  const EXTX = (XS[8] + XS[9]) / 2;

  // naive warehouse
  const ware = new THREE.Group(); scene.add(ware); ware.visible = false;
  { kit.box(ware, [130, 16, 36], 0x8f969c, [0, 0, 0]); const rg = new THREE.CylinderGeometry(20, 20, 131, 3); rg.rotateZ(Math.PI / 2); rg.rotateX(Math.PI / 2); rg.scale(1, 0.4, 1); void rg;
    kit.box(ware, [131, 1, 37], 0x5c636b, [0, 16, 0]);
    kit.box(ware, [8, 10, 0.3], 0x2d3a46, [0, 0, -18.1]);
    const wi = inst(ware, new THREE.BoxGeometry(1.6, 1.4, 0.15), winM, 40, false); for (let i = 0; i < 40; i++) setI(wi, i, -60 + (i % 20) * 6.3 + (i % 20 >= 10 ? 4 : 0), 6 + Math.floor(i / 20) * 5, -18.1);
  }
  ware.position.set(0, GY, 13);

  // ---------------- ships ----------------
  const makeShip = (col, sailStripe) => {
    const g = new THREE.Group(); scene.add(g); const body = new THREE.Group(); g.add(body);
    kit.box(body, [13, 2.4, 4.6], col, [0, -1.4, 0]);
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 2.4, 3), kit.mat(col)); bow.rotation.y = Math.PI / 2; bow.position.set(7.0, -0.2, 0); bow.scale.set(1, 1, 1); bow.castShadow = true; body.add(bow);
    kit.box(body, [13.2, 0.3, 4.8], 0x5a3d26, [0, 0.95, 0]);
    kit.box(body, [3, 1.8, 4.6], col, [-5.2, 1.0, 0]);
    kit.box(body, [3.2, 0.25, 4.8], 0x5a3d26, [-5.2, 2.8, 0]);
    kit.rod(body, [0.5, 1, 0], [0.5, 13, 0], 0.16, 0x5a3d26);
    kit.box(body, [0.2, 0.2, 6.4], 0x5a3d26, [0.5, 11.6, 0], { center: true });
    const sail = new THREE.Group(); sail.position.set(0.5, 11.6, 0); body.add(sail);
    kit.box(sail, [0.12, 6.4, 6.0], 0xf1e8d4, [0, -6.4, 0]);
    kit.box(sail, [0.14, 1.2, 6.02], sailStripe, [0, -4.0, 0]);
    const cargo = [];
    for (let i = 0; i < 6; i++) cargo.push(kit.box(body, [0.9, 0.6, 0.7], 0, [2.5 + (i % 3) * 1.1, 1.1, -1 + Math.floor(i / 3) * 1.4], { material: i % 2 ? fishM : sackM }));
    const crew = [kit.person(body, [-2, 1.1, 1.2], 1), kit.person(body, [3, 1.1, -1.6], 1)];
    return { g, body, sail, cargo, crew };
  };
  const shipCols = [0x6b4a32, 0x5a3d26, 0x7a5236, 0x4e3624];
  const stripes = [0xb5452f, 0x2f5f8a, 0xd9a441, 0x2f6b4a];
  const NS = 12;
  const ships = []; for (let n = 0; n < NS; n++) ships.push(makeShip(shipCols[n % 4], stripes[n % 4]));
  const berthK = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];             // house index per ship when moored
  const hookShip = makeShip(0x7a5236, 0xb5452f);
  const rS = rng(77), queue = ships.map((s, n) => ({ x: n < 2 ? (n ? 7 : -7) : -60 + rS() * 120, z: n < 2 ? -14.5 : -42 - rS() * 40, ry: n < 2 ? -Math.PI / 2 : -Math.PI / 2 + (rS() - 0.5) * 0.8 }));
  const sailing = ships.map((s, n) => ({ cx: -50 + (n % 4) * 34, cz: -110 - Math.floor(n / 4) * 35, r: 14 + n * 1.5, w: (n % 2 ? 1 : -1) * 0.08, ph: n * 1.1 }));

  // ---------------- people, carts, cars, gulls ----------------
  const quayPeople = []; for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, GY, 0], 1); const carry = n % 3 === 0 ? kit.box(p, [0.8, 0.5, 0.5], 0, [0, 1.85, 0], { material: n % 2 ? fishM : sackM }) : null; void carry; quayPeople.push({ p, ph: n * 13.7, v: (n % 2 ? 1 : -1) * (1.0 + (n % 4) * 0.2), z: QZ + 1.2 + (n % 4) * 1.1 }); }
  const carts = []; for (let n = 0; n < 4; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [2.0, 0.6, 1.2], 0x7a5a3c, [0, 0.5, 0]); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.15, 10), kit.mat(0x3a2a1c)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.45, s * 0.7); g.add(w); } for (let i = 0; i < 3; i++) kit.box(g, [0.6, 0.45, 0.5], 0, [-0.6 + i * 0.6, 1.1, 0], { material: sackM }); const p = kit.person(g, [-1.5, 0, 0], 1); void p; carts.push({ g, ph: n * 31, v: n % 2 ? 1.4 : -1.2, z: QZ + 2.5 + (n % 2) * 1.6 }); }
  const cars = []; for (let n = 0; n < 6; n++) cars.push({ c: kit.car(scene, [0, GY, 0], P.cars[n % P.cars.length]), ph: n * 37, v: n % 2 ? 6 : -5, z: QZ + 2.2 + (n % 2) * 1.8 });
  const gulls = []; for (let n = 0; n < 12; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.7, 0.18, 0.22], 0xffffff, [0, 0, 0], { center: true }); const wl = [-1, 1].map(sd => { const w = kit.box(g, [0.3, 0.04, 0.8], 0xe8e8e8, [0, 0, 0], { center: true }); w.geometry.translate(0, 0, sd * 0.4); return w; }); gulls.push({ g, wl, ph: n * 1.7, r: 8 + n * 2.2, h: 10 + (n % 4) * 2.5 }); }

  // ---------------- soil cutaway diorama (S13–S15) ----------------
  const CX = V3(0, 0, 2600), BW = 44, BD = 18, BH = 22;
  const cut = new THREE.Group(); cut.position.copy(CX); scene.add(cut); cut.visible = false;
  { const gr = kit.box(cut, [400, 1, 300], 0, [0, -1, 150 - BD / 2 + 0.01], { material: grassM }); gr.castShadow = false;
    kit.box(cut, [BW + 2, 1.5, BD + 2], 0x3a3f47, [0, -BH - 1.5, 0]); kit.box(cut, [600, 1, 600], 0x8a7a64, [0, -BH - 4, 0]).castShadow = false; }
  const layerCols = [0x6e4f35, 0x8a6a48, 0x5d4430, 0x7d5e3e, 0x4f3a28, 0x947552];
  const LH = BH / layerCols.length;
  const layers = layerCols.map((c, i) => { const m = kit.box(cut, [BW, LH, BD], c, [0, 0, 0]); m.geometry.translate(0, -LH / 2, 0); m.userData.y0 = -i * LH; m.position.y = m.userData.y0; m.castShadow = false; return m; });
  const logs = []; { const rL = rng(41); for (let n = 0; n < 34; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35 + rL() * 0.25, 0.35 + rL() * 0.25, 3 + rL() * 5, 7), kit.mat(rL() < 0.5 ? 0x3e2b1c : 0x5a3d26)); m.rotation.z = Math.PI / 2 + (rL() - 0.5) * 0.4; m.rotation.y = (rL() - 0.5) * 0.6; m.userData.p = V3(-BW / 2 + 3 + rL() * (BW - 6), -1.5 - rL() * (BH - 3), -BD / 2 - 0.05); m.position.copy(m.userData.p); cut.add(m); logs.push(m); }
    for (let n = 0; n < 170; n++) { const m = kit.box(cut, [0.5 + rL() * 0.6, 0.3 + rL() * 0.4, 0.2], [0x9a968e, 0xc9b88f, 0x6f6b63][n % 3], [0, 0, 0], { center: true }); m.userData.p = V3(-BW / 2 + 1 + rL() * (BW - 2), -1 - rL() * (BH - 2), -BD / 2 - 0.08); m.position.copy(m.userData.p); logs.push(m); } }
  const wtM = new THREE.MeshStandardMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.2, emissive: 0x1d5f9a, emissiveIntensity: 0.6 });
  const wtPanel = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.1, 1, 0.3), wtM); wtPanel.geometry.translate(0, 0.5, 0); wtPanel.position.set(0, -BH, -BD / 2 - 0.2); cut.add(wtPanel);
  const wtLine = kit.box(cut, [BW + 0.2, 0.18, 0.35], 0x8fd0ff, [0, 0, -BD / 2 - 0.22], { center: true, emissive: 0x2a6fb0 });
  const cutHouse = makeHouse(7, 14, 7.5, 0xb5452f); cut.add(cutHouse.g); cutHouse.g.position.set(-6, 0, 2); cutHouse.g.rotation.y = 0;
  const cutHouse2 = makeHouse(7, 14, 9, 0xd9a441); cut.add(cutHouse2.g); cutHouse2.g.position.set(4, 0, 2);
  const drain = unitRod(cut, 0.6, kit.mat(0x7d838a)); setRod(drain, V3(-BW / 2 - 3, -4.5, -BD / 2 - 0.5), V3(BW / 2 + 3, -4.5, -BD / 2 - 0.5));
  drain.visible = false;
  const drips = []; for (let n = 0; n < 120; n++) { const m = kit.box(cut, [0.35, 0.35, 0.2], 0x5fb0ee, [0, 0, 0], { center: true, emissive: 0x1d5f9a }); m.castShadow = false; m.visible = false; drips.push({ m, x: -BW / 2 + 1 + (n * 7.31) % (BW - 2), ph: (n * 0.137) % 1 }); }
  const outflow = []; for (let n = 0; n < 40; n++) { const m = kit.box(cut, [0.5, 0.3, 0.3], 0x5fb0ee, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; outflow.push({ m, ph: (n * 0.173) % 1 }); }
  const gardens = new THREE.Group(); cut.add(gardens); gardens.visible = false;
  for (const gx of [-17, 13.5]) { kit.box(gardens, [7, 0.3, 8], 0x5e9a4a, [gx, 0, -4]); for (let i = 0; i < 9; i++) kit.tree(gardens, [gx - 2.5 + (i % 3) * 2.5, 0.3, -6.5 + Math.floor(i / 3) * 2.5], 0.6); }
  kit.box(gardens, [8, 0.12, 6], 0xc7c0b2, [0, 0, -6]);
  const sensors = []; for (let n = 0; n < 5; n++) { const x = -18 + n * 9; const r = unitRod(cut, 0.12, kit.mat(0xdddddd)); setRod(r, V3(x, -BH + 3 + (n % 3) * 2, -BD / 2 - 0.3), V3(x, 0.8, -BD / 2 - 0.3)); const led = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), kit.mat(0x4cff7a, { unique: true, emissive: 0x2acc55 })); led.position.set(x, 1.1, -BD / 2 - 0.3); cut.add(led); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), kit.mat(0xff5a3a, { unique: true, emissive: 0xcc2a10 })); tip.position.set(x, -BH + 3 + (n % 3) * 2, -BD / 2 - 0.3); cut.add(tip); sensors.push({ r, led, tip }); }
  sensors.forEach(s => { s.r.visible = s.led.visible = s.tip.visible = false; });

  // ---------------- rain ----------------
  const NR = 1500;
  const rain = inst(scene, new THREE.BoxGeometry(0.05, 1.6, 0.05), kit.mat(0xdde6ee, { transparent: true, opacity: 0.6 }), NR, false);
  const rRn = rng(71), rainP = []; for (let n = 0; n < NR; n++) rainP.push([rRn() * 2 - 1, rRn(), rRn() * 2 - 1, 0.7 + rRn() * 0.6]);
  const rings = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.65, 18), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.6 })); m.rotation.x = -Math.PI / 2; m.castShadow = false; m.visible = false; scene.add(m); rings.push({ m, ph: (n * 0.137) % 1, a: (n * 2.39) % 6.28, d: 3 + (n * 1.7) % 18 }); }

  // Gus
  const GS = 0.6, GF = 0.48, gus = kit.pigeon(scene, GS); gus.visible = false;
  const GB = bollards[7];                                        // bollard in front of the hero passage (x = 4.8)
  const GUS_FINAL = V3(GB.position.x, GY + 0.7, GB.position.z);

  // ---------------- overlays ----------------
  const lab = (txt, h = 2) => kit.label(scene, txt, [0, 0, 0], h);
  const L = {
    rain: lab('200+ RAIN DAYS'), ware: lab('ONE BIG WAREHOUSE'), gable: lab('GABLE TO THE HARBOUR'), slice: lab('A SLICE EACH'), hoist: lab('OWN HOIST'),
    q: kit.label(scene, '?', [0, 0, 0], 4, { color: '#ffd23a', stroke: '#222222' }), gal: lab('GALLERIES'), wood: lab('ALL WOOD'),
    stone: lab('STONE STOREROOMS'), same: lab('SAME PLOTS'), m11: lab('11 m'), sink: lab('SINKING'), sens: lab('30+ SENSORS'), b62: lab('62 BUILDINGS'),
    warn: kit.label(scene, '!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }),
    title: kit.label(scene, 'BRYGGEN', [0, 0, 0], 4),
    sub: kit.label(scene, 'Bergen, Norway', [0, 0, 0], 2, { weight: 700 }),
  };
  const B = { top: kit.bubble(scene, 'Top floor!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  Object.values(L).concat(Object.values(B)).forEach(o => (o.visible = false));
  const dimRod = unitRod(cut, 0.3, kit.mat(0xff6b3d)); dimRod.visible = false;
  const dimTicks = [-1, 1].map(() => { const m = kit.box(cut, [2.2, 0.35, 0.35], 0xff6b3d, [0, 0, 0], { center: true }); m.visible = false; return m; });
  const pk = (t, t0, d = 0.4) => (t < t0 ? 0 : prog(t, t0, d, ease.back));
  const shownL = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };

  // ---------------- timeline helpers ----------------
  const rainAt = t => (inS(t, 1) ? 1 : inS(t, 15) ? 1 : 0);
  const houseRise = (k, t) => {                         // 0..1 visible scale
    if (t < T0(4)) return 0;
    if (k === HERO) return inS(t, 4) ? prog(t, T0(4) + 0.2, 0.6, ease.back) : 1;
    if (inS(t, 4)) return 0;
    if (inS(t, 5)) { const d = Math.abs(k - HERO); return prog(t, T0(5) + 0.15 + d * 0.32, 0.5, ease.back); }
    if (inS(t, 12) && k >= 7 && k <= 10) {
      const u = t - T0(12), o = (k - 7) * 0.15;
      if (u < 0.5 + o) return 1;
      if (u < 1.3 + o) return 1 - prog(u, 0.5 + o, 0.6, ease.in);
      return prog(u, 1.5 + o, 1.6, ease.out);
    }
    return 1;
  };
  const extAmt = t => (t < T0(12) ? 0 : inS(t, 12) ? prog(t, T0(12) + 1.4, 1.8, ease.out) : 1);
  // hoist sack position for house k at time t (cycle) — deck -> pulley -> loft door
  const sackPath = (k, t, ph) => {
    const hs = houses[k], pw = pulleyW(k), u = ((t * 0.32 + ph) % 1);
    const deck = V3(hs.x + 0.6, 1.5, -13.0), top = V3(pw.x, pw.y - 1.2, pw.z), door = V3(pw.x, pw.y - 1.2, hs.front + hs.z + 0.6);
    if (u < 0.15) return deck;
    if (u < 0.7) { const k2 = ease.inOut((u - 0.15) / 0.55); const p = deck.clone().lerp(top, k2); p.x += Math.sin(k2 * 9) * 0.2 * (1 - k2); p.y = lerp(deck.y, top.y, k2); return p; }
    if (u < 0.85) return top.clone().lerp(door, ease.inOut((u - 0.7) / 0.15));
    return null;
  };
  // Gus gag (S7): sack rides from the deck to the loft door of the hero house
  const gagSack = t => {
    const u = t - T0(7), hs = heroH, pw = pulleyW(HERO);
    const deck = V3(0.6, 1.5, -13.0), top = V3(pw.x, pw.y - 1.25, pw.z), door = V3(pw.x, pw.y - 1.25, hs.front + hs.z - 0.4);
    if (u < 0.55) return deck;
    if (u < 2.35) { const k = ease.inOut((u - 0.55) / 1.8); const p = deck.clone().lerp(top, k); p.z += Math.sin(k * 7) * 0.5 * (1 - k); return p; }
    return top.clone().lerp(door, ease.out(clamp((u - 2.35) / 0.5)));
  };
  const gagGus = t => {
    const u = t - T0(7), s = gagSack(t);
    if (u < 0.55) { const k = clamp(u / 0.5); return V3(lerp(-1.4, 0.6, k), lerp(1.6, s.y + 0.35, k) + Math.sin(k * Math.PI) * 1.0, lerp(-11.5, -13.0, k)); }
    return V3(s.x, s.y + 0.35, s.z);
  };

  on(t => {
    const gk = prog(t, T0(16) - 0.3, 1.6); setGolden(gk);
    const rk = rainAt(t);
    if (scene.background !== rainTex) baseBg = scene.background;
    scene.background = rk > 0.5 ? rainTex : baseBg;
    scene.fog.color.copy(fogDay).lerp(fogGold, gk).lerp(fogRain, rk);
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.3 * rk); sun.intensity = 2.6 * (1 - 0.45 * rk);
    // wavelets
    const amp = rk || t < T0(1) ? 1.25 : 0.75;
    wv.forEach((w, i) => { const y = -0.25 + amp * (0.18 + 0.22 * Math.sin(t * w.w + w.ph)), s = w.s * (0.6 + 0.4 * amp); setI(wvM, i, w.x + Math.sin(t * 0.5 + w.ph) * 0.8, y, w.z, s, Math.max(0.05, amp), s, w.ry); });
    wvM.instanceMatrix.needsUpdate = true;

    // warehouse (S2–S4)
    ware.visible = inS(t, 2, 4);
    if (inS(t, 2)) ware.position.y = GY + lerp(40, 0, prog(t, T0(2) + 0.3, 0.7, ease.in));
    else if (inS(t, 3)) ware.position.y = GY;
    else if (inS(t, 4)) ware.position.y = GY - 18 * prog(t, T0(4) + 0.05, 0.9, ease.in);

    // houses
    houses.forEach((hs, k) => {
      const r = houseRise(k, t); hs.g.visible = r > 0.001 && !(inS(t, 13, 15));
      hs.g.scale.set(1, Math.max(0.001, r), 1);
      hs.g.rotation.y = k === HERO && inS(t, 4) ? lerp(Math.PI / 2, 0, prog(t, T0(4) + 1.4, 1.4, ease.inOut)) : 0;
      // the cutaway: hero house goes see-through in S8
      const see = k === HERO && inS(t, 8) ? prog(t, T0(8) + 0.5, 0.8) : 0;
      hs.bodyM.opacity = 1 - 0.82 * see; hs.bodyM.depthWrite = see < 0.5;
      hs.g.updateMatrixWorld(true);
    });
    interior.visible = inS(t, 8) && t > T0(8) + 0.4;
    const floorsOn = t >= T0(5) && !inS(t, 13, 15);
    passFloors.forEach(m => (m.visible = floorsOn)); plankLines.visible = floorsOn;
    // galleries slide out in S9, stay after
    galleries.forEach((gl, n) => {
      const k = t < T0(9) ? 0 : inS(t, 9) ? prog(t, T0(9) + 0.3 + n * 0.12, 0.6, ease.back) : 1;
      gl.g.visible = k > 0.01 && !inS(t, 13, 15); gl.inner.scale.set(Math.max(0.01, k), 1, 1);
      const r = houseRise(gl.side < 0 ? gl.k : gl.k + 1, t); gl.g.scale.y = r; gl.g.position.y = GY + gl.fl * 3 * r;
    });
    galPeople.forEach((q, n) => { const L0 = q.gl.len - 2; q.p.position.z = q.gl.z0 + 1 + (((q.ph + q.v * t) % L0) + L0) % L0; q.p.rotation.y = q.v > 0 ? 0 : Math.PI; q.p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.05; });
    // stone storerooms rise in S11
    cellars.forEach((g, k) => { const r = t < T0(11) ? 0 : inS(t, 11) ? prog(t, T0(11) + 0.2 + Math.abs(k - HERO) * 0.12, 0.6, ease.back) : 1; g.visible = r > 0.01 && !inS(t, 13, 15); g.scale.set(1, Math.max(0.01, r), 1); });
    chestCarrier.visible = inS(t, 11);
    if (chestCarrier.visible) { const u = clamp((t - T0(11) - 0.8) / 2.6); chestCarrier.position.set(heroH.x - 0.5, GY, lerp(heroH.L + 0.5, heroH.L + 3.2, u)); chestCarrier.rotation.y = -Math.PI / 2; }
    // quay extension S12
    const ea = extAmt(t); ext.visible = ea > 0.01 && !inS(t, 13, 15);
    ext.position.set(EXTX, GY, QZ); extDeck.scale.z = Math.max(0.01, ea * 4);
    cribs.forEach((m, i) => { const x = -4 * PITCH / 2 + (i % 10) * (4 * PITCH / 9), zr = i < 10 ? 1 : 0.45; m.position.set(x, -2, -4 * ea * zr); m.scale.y = Math.max(0.01, prog(t, T0(12) + 1.4 + (i % 10) * 0.08, 0.4, ease.back)); m.visible = ea > 0.05; });

    // hoists
    hoists.forEach((h, k) => {
      const on = houses[k].g.visible && houses[k].g.scale.y > 0.99 && t >= T0(5) && !(k === HERO && inS(t, 7));
      let p = on ? sackPath(k, t, h.ph) : null;
      if (k === HERO && inS(t, 7)) p = gagSack(t);
      h.sack.visible = !!p; const pw = pulleyW(k);
      if (p) { h.sack.position.copy(p); h.sack.rotation.set(0, Math.sin(t * 2 + k) * 0.3, Math.sin(t * 3 + k) * 0.1); }
      h.rope.visible = houses[k].g.visible && houses[k].g.scale.y > 0.99;
      if (h.rope.visible) setRod(h.rope, p ? p.clone().add(V3(0, 0.35, 0)) : V3(pw.x, pw.y - 1.2, pw.z), pw);
    });

    // ships
    ships.forEach((s, n) => {
      let x, z, ry, bob = 0.05;
      if (t < T0(2)) { const sp = sailing[n], a = sp.ph + sp.w * t; x = sp.cx + Math.cos(a) * sp.r; z = sp.cz + Math.sin(a) * sp.r * 0.5; ry = -a - Math.sign(sp.w) * Math.PI / 2; }
      else if (t < T0(5)) { const q = queue[n]; x = q.x; z = q.z; ry = q.ry; bob = 0.07; }
      else { const hk = berthK[n], bxp = XS[hk] + 0.6, bz = -14.5, q = queue[n]; const k = inS(t, 5) ? prog(t, T0(5) + 0.5 + Math.abs(hk - HERO) * 0.22, 2.0, ease.inOut) : 1; x = lerp(q.x, bxp, k); z = lerp(q.z, bz, k); ry = lerp(q.ry, -Math.PI / 2, k); if (t >= T0(12) && hk >= 7 && hk <= 10) z = bz - 4 * extAmt(t); }
      if (inS(t, 13, 15)) { s.g.visible = false; return; }
      s.g.visible = true; s.g.position.set(x, Math.sin(t * 1.2 + n) * 0.15, z); s.g.rotation.y = ry;
      s.body.rotation.x = Math.sin(t * 1.1 + n) * bob; s.body.rotation.z = Math.sin(t * 0.9 + n * 2) * 0.03;
      s.sail.rotation.y = Math.sin(t * 0.8 + n) * 0.12; s.sail.scale.x = 1 + Math.sin(t * 2.3 + n) * 0.6;
      s.cargo.forEach((c, i) => (c.visible = !(t >= T0(6) && ((t * 0.32 + i * 0.17 + n * 0.1) % 1) < (i / 12))));
    });
    { const k = clamp(t / 3.6); hookShip.g.visible = t < T0(1); const camX = lerp(-36, 36, ease.cruise(clamp(t / T0(1)))); hookShip.g.position.set(camX + lerp(10, -12, k), Math.sin(t * 2.2) * 0.25, -70); hookShip.g.rotation.y = Math.PI; hookShip.body.rotation.x = Math.sin(t * 2.6) * 0.07; hookShip.body.rotation.z = Math.sin(t * 1.7) * 0.04; hookShip.sail.scale.x = 1 + Math.sin(t * 3) * 0.8; }

    // people / carts / cars / gulls
    const town0 = inS(t, 13, 15);
    quayPeople.forEach((q, n) => { const L0 = 160, x = -80 + (((q.ph + q.v * t) % L0) + L0) % L0; q.p.position.set(x, GY + Math.abs(Math.sin(t * 6 + n)) * 0.05, q.z); q.p.rotation.y = q.v > 0 ? 0 : Math.PI; q.p.visible = !town0 && t >= T0(5) && !(inS(t, 18) && Math.abs(x - GUS_FINAL.x) < 14); });
    carts.forEach((c, n) => { const L0 = 160, x = -80 + (((c.ph + c.v * t) % L0) + L0) % L0; c.g.position.set(x, GY, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; c.g.visible = !town0 && t >= T0(5) && t < T0(15); });
    cars.forEach((c, n) => { const L0 = 200, x = -100 + (((c.ph + c.v * t) % L0) + L0) % L0; c.c.position.set(x, GY, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.visible = t >= T0(16) && !(inS(t, 18) && Math.abs(x - GUS_FINAL.x) < 6); });
    gulls.forEach((q, n) => { const a = q.ph + t * 0.5; q.g.position.set(Math.sin(a) * q.r + (n % 3 - 1) * 30, q.h + Math.sin(t * 1.3 + q.ph) * 0.6, -20 + Math.cos(a) * q.r); q.g.rotation.y = -a; q.wl.forEach(w => (w.rotation.x = Math.sin(t * 9 + q.ph) * 0.6)); q.g.visible = !town0;
      if (inS(t, 18) && n < 4) { const b = q.ph + t * (0.9 + n * 0.15); q.g.position.set(GUS_FINAL.x - 6 + Math.sin(b) * (4 + n), GUS_FINAL.y + 6 + n * 0.8, GUS_FINAL.z + 10 + Math.cos(b) * (3 + n)); } });

    // cutaway (S13–S15)
    const cOn = inS(t, 13, 15); cut.visible = cOn;
    if (cOn) {
      const dry = inS(t, 14) ? prog(t, T0(14) + 0.8, 2.6, ease.inOut) : inS(t, 15) ? 1 - 0.85 * prog(t, T0(15) + 1.0, 2.8, ease.inOut) : 0;
      const wl = lerp(-6, -15, dry);
      wtPanel.scale.y = wl + BH; wtLine.position.y = wl;
      const shrink = inS(t, 14) || inS(t, 15) ? prog(t, T0(14) + 1.2, 2.4, ease.inOut) : 0;
      const f = 1 - 0.18 * shrink, top = -2 * LH + 2 * LH * f;
      layers[1].scale.y = f; layers[1].position.y = -2 * LH + LH * f; layers[0].scale.y = f; layers[0].position.y = top;
      cutHouse.g.position.y = top; cutHouse.g.rotation.z = -0.05 * shrink; cutHouse2.g.position.y = top * 0.7; cutHouse2.g.rotation.z = 0.04 * shrink;
      logs.forEach(m => { const y = m.userData.p.y; m.position.y = y > -2 * LH ? -2 * LH + (y + 2 * LH) * f : y; });
      drain.visible = inS(t, 14);
      outflow.forEach((o, n) => { o.m.visible = inS(t, 14) && t > T0(14) + 0.6; if (!o.m.visible) return; const ph = (t * 0.9 + o.ph) % 1; o.m.position.set(-BW / 2 + ph * BW, -4.5 + Math.sin(ph * 30 + n) * 0.15, -BD / 2 - 0.5); });
      gardens.visible = inS(t, 15);
      drips.forEach((d, n) => { d.m.visible = inS(t, 15) && t > T0(15) + 0.4; if (!d.m.visible) return; const ph = (t * 0.55 + d.ph) % 1; d.m.position.set(d.x, lerp(-0.2, wl, ph), -BD / 2 - 0.35); });
      sensors.forEach((s, n) => { const v = inS(t, 15) && t > wt(/30|thirty/i, 15, 2.6) - 0.3 + n * 0.1; s.r.visible = s.led.visible = s.tip.visible = v; const bl = Math.sin(t * 8 + n * 1.7) > 0 ? 1 : 0.2; s.led.material.emissiveIntensity = bl; s.tip.material.emissiveIntensity = 1.2 - bl; });
    }

    // Gus
    let gOn = false;
    if (inS(t, 7)) {
      gOn = true; gus.scale.setScalar(GS); gus.position.copy(gagGus(t));
      const u = t - T0(7);
      gus.rotation.set(0, u < 0.55 ? -0.6 : u < 2.35 ? 0.8 + Math.sin(t * 3) * 0.2 : 1.17, 0);
      gus.userData.flap(t, u < 0.55 || (u > 2.4 && u < 2.8));
    } else if (inS(t, 18)) {
      gOn = true; gus.scale.setScalar(GF); gus.position.copy(GUS_FINAL);
      gus.position.y += Math.abs(Math.sin((t - T0(18)) * 3.2)) * 0.04;
      const uf = t - T0(18); gus.rotation.set(0, gusYawEnd + Math.sin(t * 1.6) * 0.15, 0); gus.userData.flap(t, (uf > 1.1 && uf < 1.5) || (uf > 2.5 && uf < 2.9));
    }
    gus.visible = gOn;
  });

  // final camera geometry (S18): Gus front three-quarter on the bollard, camera gliding in from the harbour side
  const finA = u => lerp(Math.PI + 0.75, Math.PI + 0.35, u), finD = u => lerp(4.6, 4.35, u);
  const gusYawEnd = (() => { const ph = finA(0.5) - 0.75; return Math.atan2(-Math.cos(ph), Math.sin(ph)); })();

  // ---------------- overlays + rain (after the camera moves) ----------------
  const post = (t, cam) => {
    const rOn = rainAt(t);
    rainP.forEach(([a, b, c, s], i) => { const y = ((b - t * 1.9 * s) % 1 + 1) % 1; setI(rain, i, cam.position.x + a * 20, cam.position.y - 10 + y * 22, cam.position.z + c * 20, rOn || 0.0001, rOn || 0.0001, rOn || 0.0001, 0, 0.12, 0.08); });
    rain.instanceMatrix.needsUpdate = true;
    rings.forEach(r => { r.m.visible = inS(t, 1); if (!r.m.visible) return; const ph = (t * 1.5 + r.ph) % 1; r.m.position.set(cam.position.x + Math.sin(r.a) * r.d, 0.05, cam.position.z - 6 + Math.cos(r.a) * r.d - r.d * 0.5); r.m.scale.setScalar(0.4 + ph * 2.2); r.m.material.opacity = 0.7 * (1 - ph); });

    shownL(L.rain, t, wt(/200|hundred/i, 1, 2), T0(2), 0, 0.72, 0.065, cam);
    shownL(L.ware, t, T0(2) + 1.0, T0(3), 0, 0.72, 0.065, cam);
    shownL(L.warn, t, wt(/wait/i, 3, 3.4), T0(4), 0, 0.62, 0.13, cam);
    shownL(L.gable, t, wt(/gable/i, 4, 3.4), T0(5), 0, 0.72, 0.06, cam);
    shownL(L.slice, t, wt(/waterfront/i, 5, 3.8), T0(6), 0, 0.72, 0.065, cam);
    shownL(L.hoist, t, wt(/hoist/i, 6, 1.4), T0(7), 0, 0.72, 0.065, cam);
    shownL(L.q, t, wt(/reach/i, 8, 2.6), T0(9), 0, 0.62, 0.14, cam);
    shownL(L.gal, t, wt(/galleries/i, 9, 1.1), T0(10), 0, 0.72, 0.065, cam);
    shownL(L.wood, t, wt(/wood/i, 10, 1.6), T0(11), 0, 0.72, 0.065, cam);
    shownL(L.stone, t, wt(/stone/i, 11, 0.6), T0(12), 0, 0.72, 0.06, cam);
    shownL(L.same, t, wt(/same/i, 12, 2.3), T0(13), 0, 0.72, 0.065, cam);
    shownL(L.m11, t, wt(/11|eleven/i, 13, 3.4), T0(14), 0, 0.72, 0.07, cam);
    shownL(L.sink, t, wt(/sinking/i, 14, 3.4), T0(15), 0, 0.72, 0.065, cam);
    if (inS(t, 14)) shownL(L.warn, t, wt(/sinking/i, 14, 3.4), T0(15), 0, -0.68, 0.12, cam);
    shownL(L.sens, t, wt(/30|thirty/i, 15, 2.6), T0(16), 0, 0.72, 0.065, cam);
    shownL(L.title, t, T0(16) + 0.4, T0(18), 0, 0.74, 0.075, cam);
    shownL(L.sub, t, T0(16) + 0.9, T0(18), 0, 0.50, 0.05, cam);
    shownL(L.b62, t, wt(/62|sixty/i, 16, 1.5), T0(17), 0, -0.72, 0.06, cam);
    if (inS(t, 7) && t >= T0(7) + 2.75) { const hp = gus.position.clone().add(V3(0, 0.9, 0)); let [x, y] = toScreen(hp, cam); x = clamp(x + 0.05, -0.8, 0.45); y = clamp(y > 0 ? Math.max(y, 0.22) : Math.min(y, -0.36), -0.9, 0.76); screenPlace(B.top, cam, x, y, 0.07, pk(t, T0(7) + 2.75)); } else B.top.visible = false;
    // 11 m dimension on the cutaway
    const dOn = inS(t, 13) && t >= wt(/11|eleven/i, 13, 3.4) - 0.2;
    dimRod.visible = dOn; dimTicks.forEach(m => (m.visible = dOn));
    if (dOn) { const k = prog(t, wt(/11|eleven/i, 13, 3.4) - 0.2, 0.6, ease.out), x = -6, a = V3(x, 0, -BD / 2 - 0.6), b = V3(x, -BH * k, -BD / 2 - 0.6); setRod(dimRod, b, a); dimTicks[0].position.copy(a); dimTicks[1].position.copy(b); }
    if (t >= T0(18) + 0.6) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.2, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.next, cam, clamp(hx + 0.12, -0.8, 0.5), Math.min(hy - 0.02, -0.33), 0.07, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
    if (DEBUG && inS(t, 18)) {
      gus.updateMatrixWorld(true);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const pv = V3();
      gus.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { pv.fromBufferAttribute(a, i); o.localToWorld(pv); pv.project(cam); x0 = Math.min(x0, pv.x); x1 = Math.max(x1, pv.x); y0 = Math.min(y0, pv.y); y1 = Math.max(y1, pv.y); } });
      const bc = gus.localToWorld(V3(0, 0.6, 0)).project(cam);
      const clear = kit.isClear(scene.children.filter(o => o.isMesh && o !== gus), cam.position.toArray(), GUS_FINAL.toArray(), 1.0);
      console.error(`GUS t=${t.toFixed(2)} width=${((x1 - x0) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - y1) / 2 * 100).toFixed(1)}% clear=${clear}`);
    }
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1) => (t, u) => { const k = K(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  // S0 hook: fast low skim over the harbour, a cargo ship cuts across close, the empty shore ahead
  dir.follow(0, (t, u) => { const x = lerp(-36, 36, u), z = -82 + Math.sin(t * 1.3) * 1.0, y = 1.0 + Math.sin(t * 2.4) * 0.2 + u * 0.8; return { pos: [x, y, z], look: [x + lerp(-12, 16, u), 3 + u * 1.5, z + 24] }; });
  // S1 rain on the harbour, low and drifting
  dir.follow(T0(1), lin([-32, 2.2, -72], [0, 2.8, -62], [-14, 3, -20], [22, 4, -10]));
  // S2–S3 warehouse slams down, then the queue of ships
  dir.follow(T0(2), (t, u) => {
    if (t < T0(3)) { const k = K(clamp((t - T0(2)) / D(2))); return { pos: [lerp(-82, -40, k), lerp(18, 12, k), lerp(-62, -45, k)], look: [lerp(-16, 0, k), 8, 0] }; }
    const k = K(clamp((t - T0(3)) / (T0(4) - T0(3)))), a = { pos: V3(-40, 12, -45), look: V3(0, 8, 0) }, b = { pos: V3(lerp(-30, 6, k), lerp(21, 18, k), lerp(-74, -68, k)), look: V3(lerp(-6, 4, k), 2, -26) };
    const bl = prog(t, T0(3), 0.9, ease.inOut);
    return { pos: a.pos.lerp(b.pos, bl).toArray(), look: a.look.lerp(b.look, bl).toArray() };
  });
  // S4 twist: orbit the hero house as it turns gable-first to the harbour
  dir.follow(T0(4), (t, u) => { const k = K(u), a = lerp(-0.9, -0.25, k), r = lerp(46, 34, k); return { pos: [Math.sin(a) * r, lerp(26, 17, k), heroH.z - Math.cos(a) * r - 10], look: [0, 6, heroH.z - 6] }; });
  // S5 the row pops up, ships glide in to each gable
  dir.follow(T0(5), (t, u) => { const k = K(u), x = lerp(-40, 30, k); return { pos: [x, lerp(22, 15, k), lerp(-46, -36, k)], look: [x + 10, 5, 4] }; });
  // S6 close along the hoists: sacks swinging up from the decks
  dir.follow(T0(6), (t, u) => { const k = K(u), x = lerp(26, 6, k); return { pos: [x, lerp(16.5, 14.5, k), lerp(-19, -14, k)], look: [x - 8, 8, 0] }; });
  // S7 Gus gag: follow the sack from the deck up to the loft door
  dir.follow(T0(7), (t, u) => {
    const g = gagGus(t), uu = t - T0(7);
    const low = { pos: V3(3.2, GY + 2.6, -17.5), look: V3(0.6, GY + 1.5, -13) };
    const ride = { pos: V3(g.x + 4.0, g.y + 0.2, g.z - 4.5), look: V3(g.x, g.y + 0.2, g.z) };
    const door = { pos: V3(2.0, g.y + 0.9, -5.2), look: V3(0, g.y + 0.2, heroH.front + heroH.z) };
    const b1 = prog(uu, 0.5, 0.6, ease.inOut), b2 = prog(uu, 2.1, 0.8, ease.inOut);
    return { pos: low.pos.lerp(ride.pos, b1).lerp(door.pos, b2).toArray(), look: low.look.lerp(ride.look, b1).lerp(door.look, b2).toArray() };
  });
  // S8–S9 down the hero passage: see-through rooms, then galleries slide out
  const PXc = (XS[HERO] + XS[HERO + 1]) / 2;
  dir.follow(T0(8), (t, u) => {
    if (t < T0(9)) { const k = K(clamp((t - T0(8)) / D(8))); return { pos: [PXc + 1.0, lerp(5.0, 5.6, k), lerp(-2, 6, k)], look: [PXc - 6, lerp(4, 4.5, k), lerp(10, 18, k)] }; }
    const k = K(clamp((t - T0(9)) / (T0(10) - T0(9)))), a = { pos: V3(PXc + 1.0, 5.6, 6), look: V3(PXc - 6, 4.5, 18) }, b = { pos: V3(PXc + lerp(0.2, -0.2, k), lerp(4.2, 6.5, k), lerp(5, 17, k)), look: V3(PXc, lerp(5, 5.5, k), lerp(20, 32, k)) };
    const bl = prog(t, T0(9), 0.7, ease.inOut);
    return { pos: a.pos.lerp(b.pos, bl).toArray(), look: a.look.lerp(b.look, bl).toArray() };
  });
  // S10–S11 behind the rows: timber backs and roofs, then the stone storerooms rise
  dir.follow(T0(10), (t, u) => { const k = K(u), x = lerp(-34, 14, k); return { pos: [x, lerp(14, 9, k), lerp(56, 50, k)], look: [x + 10, 5, 34] }; });
  // S12 rebuild on the same plots, the quay steps out
  dir.follow(T0(12), (t, u) => { const k = K(u), x = lerp(52, 30, k); return { pos: [x, lerp(22, 18, k), lerp(-34, -30, k)], look: [EXTX - 4, 4, 4] }; });
  // S13–S14 the soil cutaway, layers and water table, then it dries and sinks
  dir.follow(T0(13), (t, u) => { const k = K(u), x = lerp(-24, 22, k); return { pos: [CX.x + x, CX.y + lerp(0, -6, k), CX.z - lerp(32, 27, k)], look: [CX.x + x * 0.55, CX.y - lerp(5, 8, k), CX.z] }; });
  // S15 rain gardens on top, water soaks back in, sensors blink
  dir.follow(T0(15), (t, u) => { const k = K(u), a = lerp(0.6, 0.15, k), r = lerp(46, 38, k); return { pos: [CX.x + Math.sin(a) * r, CX.y + lerp(14, 6, k), CX.z - Math.cos(a) * r], look: [CX.x, CX.y - 4, CX.z - 4] }; });
  // S16 golden reveal: sweep along the gable row from the harbour
  dir.follow(T0(16), (t, u) => { const k = 0.3 * K(u) + 0.7 * u, x = lerp(-60, 20, k); return { pos: [x, lerp(30, 18, k), lerp(-70, -42, k)], look: [x * 0.6 + 6, 6, 10] }; });
  // S17 golden close glide along the quay, looking up at the gables
  dir.follow(T0(17), (t, u) => { const k = K(u), x = lerp(-34, -6, k); return { pos: [x, lerp(3.0, 3.6, k), -7.0], look: [x + 9, 9, 2] }; });
  // S18 final: Gus on a bollard, front three-quarter, camera gliding in; Gus low in frame
  dir.follow(T0(18), (t, u) => {
    const g = GUS_FINAL.clone(); g.y += 0.6 * GF;
    const a = finA(u), d = finD(u);
    const pos = g.clone().add(V3(Math.sin(a) * d, lerp(0.35, 0.15, u) * d, Math.cos(a) * d));
    pos.add(V3(Math.sin(t * 2.3) * 0.14, Math.sin(t * 3.1) * 0.06, Math.cos(t * 1.9) * 0.1));
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(0.52 * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([0.15, wt(/200|hundred/i, 1, 2), T0(2) + 1.0, wt(/wait/i, 3, 3.4), wt(/twist/i, 4, 0.5), wt(/waterfront/i, 5, 3.8), wt(/hoist/i, 6, 1.4), T0(7) + 2.75, wt(/reach/i, 8, 2.6), wt(/fix/i, 9, 0.3), wt(/wood/i, 10, 1.6), wt(/stone/i, 11, 0.6), wt(/same/i, 12, 2.3), wt(/11|eleven/i, 13, 3.4), wt(/sinking/i, 14, 3.4), wt(/30|thirty/i, 15, 2.6), wt(/62|sixty/i, 16, 1.5), T0(16) + 0.4].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/200|hundred/i, 1, 2), T0(2) + 1.0, wt(/wait/i, 3, 3.4), wt(/gable/i, 4, 3.4), wt(/waterfront/i, 5, 3.8), wt(/hoist/i, 6, 1.4), T0(7) + 2.75, wt(/reach/i, 8, 2.6), wt(/galleries/i, 9, 1.1), wt(/wood/i, 10, 1.6), wt(/stone/i, 11, 0.6), wt(/same/i, 12, 2.3), wt(/11|eleven/i, 13, 3.4), wt(/sinking/i, 14, 3.4), wt(/30|thirty/i, 15, 2.6), wt(/62|sixty/i, 16, 1.5), T0(16) + 0.4, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.0, type: 'thud' }, { t: T0(7) + 2.85, type: 'thud' }, { t: wt(/fix/i, 9, 0.3), type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
