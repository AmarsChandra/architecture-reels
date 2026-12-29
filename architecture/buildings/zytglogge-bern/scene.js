// Zytglogge (Bern) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Street runs along X (west = -x). The tower stands at the origin; its east face (+x) carries the dials and figures.
import { instBoxes, instGeo, withFollow, liveLabel, placeHud, local, hat, headPivot, gearGeo, roofGeo, bear, rooster, jester, knight } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xc8553d, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];

  // ---------------- ground, river, fields ----------------
  kit.plane(scene, [2600, 2600], 0xd9cfb8, [0, -0.02, 0]);
  kit.plane(scene, [760, 12], 0x8f8a80, [0, 0.02, 0]);            // main street paving (along x)
  { const cb = [], r = rng(3); for (let x = -148; x < 330; x += 2.2) for (let z = -5.2; z <= 5.2; z += 2.6) if (Math.abs(x) > 5.5) cb.push({ p: [x + r() * 0.6, 0.04, z + r() * 0.5], s: [1.6, 0.03, 0.9 + r() * 0.8] }); instBoxes(scene, kit.mat(0x7d786f), cb, false); }
  const fieldIn = kit.plane(scene, [143, 260], 0x9cc57a, [-78, 0.01, 0]);                    // fields west of the first wall (built over in S2)
  kit.plane(scene, [1300, 1600], 0x9cc57a, [-800, 0.012, 0]);                                // countryside beyond the second wall
  for (const sz of [-1, 1]) kit.water(scene, [900, 70], [180, 0.03, sz * 175]);             // the river around the old town
  kit.plane(scene, [900, 7], 0xb9a983, [-600, 0.03, 0]);            // country road west

  // ---------------- houses (arcaded street rows + back rows) ----------------
  const WOOD = [0xb58f66, 0xa8825c, 0xbf9a70], STONE = [0xcdbf98, 0xd8cba6, 0xc2b38c];
  const houseMats = [0, 1, 2].map(i => kit.mat(WOOD[i], { unique: true }));
  const roofMat = kit.mat(0x9a5a3e), winMat = kit.mat(0x3b3029), pillarMat = kit.mat(0xc9bb94, { unique: true });
  const roofG = roofGeo(1, 1, 1);
  const rh = rng(1405);
  const mkSet = () => ({ b: [[], [], []], roof: [], win: [], pil: [] });
  const sets = { east: mkSet(), west0: mkSet(), west1: mkSet(), west2: mkSet() };
  const fireSpots = [];
  const addRow = (set, x0, x1, zf, zb, arcade, sz) => {     // facade at |z|=zf, back at |z|=zb
    for (let x = x0; x < x1;) {
      const w = 7 + rh() * 4, h = 11 + rh() * 6, xc = x + w / 2;
      const d = zb - zf, zc = sz * (zf + d / 2);
      set.b[Math.floor(rh() * 3)].push({ p: [xc, h / 2, zc], s: [w - 0.25, h, d] });
      set.roof.push({ p: [xc, h, zc], s: [w - 0.1, 4 + rh() * 2, d + 0.6] });
      if (arcade) {
        for (let k = 0; k <= 2; k++) set.pil.push({ p: [x + 0.4 + k * (w - 0.8) / 2, 1.8, sz * (zf - 1.6)], s: [0.7, 3.6, 0.7] });
        set.b[Math.floor(rh() * 3)].push({ p: [xc, (h + 3.6) / 2, sz * (zf - 1.0)], s: [w - 0.25, h - 3.6, 2.0] });
        for (let k = 0; k < Math.floor(w / 2.2); k++) for (let y = 5.6; y < h - 1.2; y += 2.9) set.win.push({ p: [x + 1.3 + k * 2.2, y, sz * (zf - 2.02)], s: [1.0, 1.5, 0.1] });
        if (Math.abs(xc) < 90 && x > 0) fireSpots.push([xc, h, sz * (zf + 4)]);
      }
      x += w;
    }
  };
  for (const sz of [-1, 1]) {
    addRow(sets.east, 7.5, 330, 8.6, 20, true, sz);
    for (const zz of [26, 54, 82, 110]) addRow(sets.east, 7.5 + rh() * 4, 330, zz, zz + 14, false, sz);
    addRow(sets.west0, -40, -7.5, 8.6, 20, true, sz); for (const zz of [26, 54]) addRow(sets.west0, -40, -8, zz, zz + 14, false, sz);
    addRow(sets.west1, -95, -40, 8.6, 20, true, sz); for (const zz of [26, 54, 82]) addRow(sets.west1, -95, -40, zz, zz + 14, false, sz);
    addRow(sets.west2, -146, -95, 8.6, 20, true, sz); for (const zz of [26, 54, 82, 110]) addRow(sets.west2, -146, -95, zz, zz + 14, false, sz);
    for (const zz of [82, 110]) addRow(sets.west0, -40, -8, zz, zz + 14, false, sz);
    addRow(sets.west1, -95, -40, 110, 124, false, sz);
  }
  const groups = {};
  for (const [k, s] of Object.entries(sets)) {
    const g = new THREE.Group(); scene.add(g); groups[k] = g;
    s.b.forEach((l, i) => instBoxes(g, houseMats[i], l));
    instGeo(g, roofG, roofMat, s.roof); instBoxes(g, winMat, s.win, false); instBoxes(g, pillarMat, s.pil);
  }

  // ---------------- town walls ----------------
  const wallMat = kit.mat(0xb7a582, { unique: true });
  const mkWall = (x, h = 9) => {
    const g = new THREE.Group(); g.position.x = x; scene.add(g);
    const seg = [], mer = [];
    for (const sz of [-1, 1]) {
      seg.push({ p: [0, h / 2, sz * 72], s: [2.4, h, 133] });
      for (let z = 7; z < 138; z += 2.4) mer.push({ p: [0, h + 0.6, sz * z], s: [2.4, 1.2, 1.2] });
    }
    instBoxes(g, wallMat, seg); instBoxes(g, wallMat, mer);
    return g;
  };
  const oldWall = mkWall(0), newWall = mkWall(-150);
  // the new west gate tower (S2)
  const gate2 = new THREE.Group(); gate2.position.x = -150; scene.add(gate2);
  kit.box(gate2, [9, 20, 11], 0xbfae8a, [0, 0, 0]);
  for (const sx of [-1, 1]) { kit.box(gate2, [0.2, 5.5, 4], 0x2a2420, [sx * 4.55, 0, 0]); }
  { const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 7.4, 9, 4), roofMat); r2.rotation.y = Math.PI / 4; r2.position.y = 24.5; r2.castShadow = true; gate2.add(r2); }

  // ---------------- the Zytglogge ----------------
  const TX = 5, TZ = 5.5, H0 = 16, HU = 8;
  const stoneMat = kit.mat(0xcbb48a, { unique: true, transparent: true, opacity: 1 });
  const bandMat = kit.mat(0xa9946c, { unique: true, transparent: true, opacity: 1 });
  const tower = new THREE.Group(); scene.add(tower);
  const lower = new THREE.Group(); tower.add(lower);
  kit.box(lower, [2 * TX, H0, 2 * TZ], 0, [0, 0, 0], { material: stoneMat });
  { const bands = [], q = [];
    for (let y = 2; y < H0; y += 2.2) { bands.push({ p: [0, y, TZ + 0.04], s: [2 * TX, 0.14, 0.1] }, { p: [0, y, -TZ - 0.04], s: [2 * TX, 0.14, 0.1] }, { p: [-TX - 0.04, y, 0], s: [0.1, 0.14, 2 * TZ] }); }
    for (let y = 0.6; y < H0; y += 1.4) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = (Math.round(y / 1.4) % 2) ? 1 : 0.6; q.push({ p: [sx * (TX - a / 2 + 0.06), y, sz * (TZ + 0.06)], s: [a, 0.7, 0.14] }); }
    instBoxes(lower, bandMat, bands, false); instBoxes(lower, bandMat, q, false); }
  // gate passage (dark arched openings on east and west, tunnel inside for the x-ray)
  const darkM = kit.mat(0x221c18);
  const openings = [];
  for (const sx of [-1, 1]) {
    openings.push(kit.box(lower, [0.12, 6, 4.4], 0x221c18, [sx * (TX + 0.03), 0, 0]));
    const arc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 16, 0, Math.PI), darkM); arc.position.set(sx * (TX + 0.1), 6, 0); arc.rotation.y = sx * Math.PI / 2; lower.add(arc); openings.push(arc);
  }
  const tunnel = kit.box(lower, [2 * TX - 0.2, 6, 4.4], 0x2a2420, [0, 0, 0]); tunnel.visible = false;
  // windows (lower) + crenellation
  const winL = [];
  for (const y of [10, 13]) { for (const sz of [-1, 1]) for (const z of [-1.6, 1.6]) winL.push({ p: [z, y, sz * (TZ + 0.03)], s: [0.8, 1.6, 0.1] }); for (const z of [-2, 2]) winL.push({ p: [-TX - 0.03, y, z], s: [0.1, 1.6, 0.8] }); }
  instBoxes(lower, winMat, winL, false);
  const crenel = new THREE.Group(); crenel.position.y = H0; lower.add(crenel);
  { const m = []; for (let k = -4; k <= 4; k += 2) { m.push({ p: [k, 0.7, TZ - 0.4], s: [1.1, 1.4, 0.8] }, { p: [k, 0.7, -TZ + 0.4], s: [1.1, 1.4, 0.8] }); } for (let k = -4.5; k <= 4.5; k += 2.25) m.push({ p: [TX - 0.4, 0.7, k], s: [0.8, 1.4, 1.1] }, { p: [-TX + 0.4, 0.7, k], s: [0.8, 1.4, 1.1] }); instBoxes(crenel, stoneMat, m); }
  // jail bars + door (S3)
  const bars = new THREE.Group(); lower.add(bars);
  for (const y of [10, 13]) {
    for (const sz of [-1, 1]) for (const z of [-1.6, 1.6]) for (let k = -1; k <= 1; k++) kit.rod(bars, [z + k * 0.25, y - 0.85, sz * (TZ + 0.12)], [z + k * 0.25, y + 0.85, sz * (TZ + 0.12)], 0.05, 0x222222);
    for (const z of [-2, 2]) for (let k = -1; k <= 1; k++) kit.rod(bars, [-TX - 0.12, y - 0.85, z + k * 0.25], [-TX - 0.12, y + 0.85, z + k * 0.25], 0.05, 0x222222);
  }
  const doors = [-1, 1].map(sz => { const piv = new THREE.Group(); piv.position.set(-TX - 0.15, 0, sz * 2.2); lower.add(piv); const lf = kit.box(piv, [0.2, 7.6, 2.2], 0x5a3a22, [0, 0, -sz * 1.1]); for (let y = 1; y < 7.5; y += 1.6) kit.box(piv, [0.26, 0.18, 2.1], 0x2a2a2a, [0, y, -sz * 1.1]); return piv; });
  // upper storey (S5)
  const upper = new THREE.Group(); upper.position.y = H0; tower.add(upper);
  kit.box(upper, [2 * TX, HU, 2 * TZ], 0, [0, 0, 0], { material: stoneMat });
  { const bands = [], w = []; for (let y = 1.2; y < HU; y += 2.2) bands.push({ p: [0, y, TZ + 0.04], s: [2 * TX, 0.14, 0.1] }, { p: [0, y, -TZ - 0.04], s: [2 * TX, 0.14, 0.1] });
    for (const sz of [-1, 1]) for (const z of [-2.5, 0, 2.5]) w.push({ p: [z, 5.2, sz * (TZ + 0.03)], s: [0.9, 1.8, 0.1] });
    instBoxes(upper, bandMat, bands, false); instBoxes(upper, winMat, w, false); }
  const roof = new THREE.Group(); roof.position.y = H0 + HU; tower.add(roof);
  const roofTMat = kit.mat(0x8f4a32, { unique: true, transparent: true, opacity: 1 });
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 8.3, 10, 4), roofTMat); r.rotation.y = Math.PI / 4; r.position.y = 5; r.castShadow = true; roof.add(r);
    const eave = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.5, 12.2), kit.mat(0xe9dcc0)); eave.position.y = 0.1; roof.add(eave);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.box(roof, [0.22, 3.4, 0.22], 0x5a3a22, [sx * 1.15, 10, sz * 1.15]);
    kit.box(roof, [3.0, 0.25, 3.0], 0x5a3a22, [0, 10, 0]);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.4, 4), roofTMat); cap.rotation.y = Math.PI / 4; cap.position.y = 13.4 + 1.7; cap.castShadow = true; roof.add(cap);
    kit.rod(roof, [0, 16.5, 0], [0, 20, 0], 0.08, 0x333333);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), kit.mat(0xf0c040, { metalness: 0.6, roughness: 0.3 })); ball.position.y = 18.6; roof.add(ball); }
  const bellMat = kit.mat(0xb8862e, { metalness: 0.6, roughness: 0.35 });
  const bellPts = []; for (let k = 0; k <= 10; k++) { const v = k / 10; bellPts.push(new THREE.Vector2(0.25 + 0.65 * Math.pow(v, 1.8) + 0.08 * (v > 0.9 ? 1 : 0), 1.1 - v * 1.1)); }
  const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 16), bellMat); bell.material.side = THREE.DoubleSide; bell.position.set(0, 11.0, 0); bell.castShadow = true; roof.add(bell);
  const kn = knight(kit, roof, 1.2); kn.position.set(1.4, 10.12, 0); kn.rotation.y = Math.PI;
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
  const soundRings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 32), ringMat); m.rotation.x = Math.PI / 2; m.position.y = 11.3; roof.add(m); return m; });

  // clock faces (east + west)
  const goldM = kit.mat(0xf0c040, { metalness: 0.6, roughness: 0.3 });
  const mkClock = (sx) => {
    const g = new THREE.Group(); g.position.set(sx * (TX + 0.06), H0 + 3.6, 0); g.rotation.y = sx * Math.PI / 2; tower.add(g);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32), kit.mat(0x1d3a6b)); g.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.16, 6, 32), goldM); g.add(rim);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, m = new THREE.Mesh(new THREE.BoxGeometry(0.16, k % 3 ? 0.35 : 0.6, 0.06), goldM); m.position.set(Math.sin(a) * 2.1, Math.cos(a) * 2.1, 0.05); m.rotation.z = -a; g.add(m); }
    const hH = new THREE.Group(), hM = new THREE.Group(); hH.position.z = 0.1; hM.position.z = 0.14; g.add(hH, hM);
    const a1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.05), goldM); a1.position.y = 0.55; hH.add(a1);
    const a2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.05), goldM); a2.position.y = 0.85; hM.add(a2);
    const sunHand = new THREE.Mesh(new THREE.CircleGeometry(0.25, 12), goldM); sunHand.position.set(0, 1.25, 0.03); hH.add(sunHand);
    return { g, hH, hM };
  };
  const clocks = [mkClock(1), mkClock(-1)];

  // astronomical dial (east face, S10)
  const astro = new THREE.Group(); astro.position.set(TX + 0.08, 11.0, 0); astro.rotation.y = Math.PI / 2; tower.add(astro);
  kit.box(astro, [5.6, 5.6, 0.16], 0x1b2f5a, [0, 0, 0], { center: true });
  for (const [w, h, x, y] of [[5.9, 0.22, 0, 2.85], [5.9, 0.22, 0, -2.85], [0.22, 5.9, 2.85, 0], [0.22, 5.9, -2.85, 0]]) kit.box(astro, [w, h, 0.22], 0, [x, y, 0.04], { center: true, material: goldM });
  const zodiac = new THREE.Group(); zodiac.position.z = 0.1; astro.add(zodiac);
  const ZC = [0xe0a33a, 0x3a7fd0, 0xd8573a, 0x3a9a6a, 0xf2c14e, 0x8a4fb0];
  for (let k = 0; k < 12; k++) {
    const s = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.45, 4, 1, k / 12 * Math.PI * 2, Math.PI * 2 / 12 - 0.02), kit.mat(ZC[k % 6])); zodiac.add(s);
    const a = (k + 0.5) / 12 * Math.PI * 2, st = new THREE.Mesh(new THREE.CircleGeometry(0.16, 5), goldM); st.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0.02); zodiac.add(st);
  }
  const months = new THREE.Group(); months.position.z = 0.12; astro.add(months);
  for (let k = 0; k < 12; k++) months.add(new THREE.Mesh(new THREE.RingGeometry(1.3, 1.68, 3, 1, k / 12 * Math.PI * 2, Math.PI * 2 / 12 - 0.03), kit.mat(k % 2 ? 0xe9dcc0 : 0xc9b48c)));
  { const day = new THREE.Mesh(new THREE.CircleGeometry(1.28, 24, 0, Math.PI), kit.mat(0x5fa0e0)); day.position.z = 0.11; astro.add(day);
    const night = new THREE.Mesh(new THREE.CircleGeometry(1.28, 24, Math.PI, Math.PI), kit.mat(0x0f1c3c)); night.position.z = 0.11; astro.add(night); }
  const sunPtr = new THREE.Group(); sunPtr.position.z = 0.2; astro.add(sunPtr);
  { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.04), goldM); r.position.y = 1.2; sunPtr.add(r); const sd = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), goldM); sd.position.set(0, 1.5, 0.03); sunPtr.add(sd); }
  const moonPtr = new THREE.Group(); moonPtr.position.z = 0.26; astro.add(moonPtr);
  { const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.04), kit.mat(0xd9d9d9)); r.position.y = 0.5; moonPtr.add(r); }
  const moon = new THREE.Group(); moon.position.set(0, 1.0, 0.25); moonPtr.add(moon);
  moon.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI), kit.mat(0xf6e27a, { emissive: 0x6a5a10 })));
  { const dk = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10, Math.PI, Math.PI), kit.mat(0x1a1a24)); moon.add(dk); }
  { const hub = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), goldM); hub.position.z = 0.32; astro.add(hub); }

  // figure niche (east face, left of the dial): rooster on top, jester window, bear carousel
  const NZ = -4.25;
  const niche = new THREE.Group(); tower.add(niche);
  kit.box(niche, [1.4, 6.6, 2.4], 0, [TX + 0.7, 7.4, NZ], { material: stoneMat });
  kit.box(niche, [1.6, 0.3, 2.7], 0xe9dcc0, [TX + 0.75, 14.0, NZ]);
  kit.box(niche, [0.08, 1.6, 1.4], 0x221c18, [TX + 1.42, 11.6, NZ]);
  const ledge = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.18, 20, 1, false, 0, Math.PI), kit.mat(0xe9dcc0)); ledge.position.set(TX + 1.4, 7.82, NZ); niche.add(ledge);
  const rst = rooster(kit, niche, 0.95); rst.position.set(TX + 0.75, 14.15, NZ);
  kit.box(niche, [0.9, 0.15, 1.6], 0xe9dcc0, [TX + 1.75, 10.55, NZ]);
  const jst = jester(kit, niche, 0.72); jst.position.set(TX + 1.8, 10.7, NZ);
  const carousel = new THREE.Group(); carousel.position.set(TX + 1.4, 7.92, NZ); niche.add(carousel);
  const bears = [];
  for (let k = 0; k < 6; k++) { const b = bear(kit, carousel, 0.78, k === 2 ? 0x5a3a1e : 0x7a4a2a); bears.push(b); }
  const bearPlace = (ang) => bears.forEach((b, k) => { const a = ang + k * Math.PI * 2 / 6; b.position.set(Math.cos(a) * 0.95, Math.abs(Math.sin(ang * 6 + k)) * 0.06, -Math.sin(a) * 0.95); b.rotation.y = a - Math.PI / 2 + Math.PI; b.visible = Math.cos(a) > -0.15; });

  // inner movement + vault (only seen in the x-ray, S9)
  const xray = new THREE.Group(); tower.add(xray);
  { const fm = kit.mat(0x2a2a2e); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.box(xray, [0.25, 4.4, 0.25], 0, [sx * 1.6, 9.0, sz * 1.2], { material: fm });
    for (const y of [9.0, 13.3]) { kit.box(xray, [3.5, 0.2, 0.25], 0, [0, y, 1.2], { material: fm }); kit.box(xray, [3.5, 0.2, 0.25], 0, [0, y, -1.2], { material: fm }); }
    kit.box(xray, [3.4, 0.4, 2.8], 0x5a4a3a, [0, 8.6, 0]); }
  const xg = [[0.8, 20, -0.6, 11.0], [0.5, 14, 0.6, 12.2], [0.6, 16, 0.7, 10.2]].map(([r, n, x, y]) => { const m = new THREE.Mesh(gearGeo(r, n, 0.2), kit.mat(0x3a3a40)); m.position.set(x, y, 1.0); xray.add(m); return m; });
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2 * TX - 0.3, 18, 1, true, -Math.PI / 2, Math.PI), kit.mat(0xffd34a, { unique: true, emissive: 0xb07a00, emissiveIntensity: 0.6 }));
  vault.rotation.z = Math.PI / 2; vault.position.y = 6.0; vault.material.side = THREE.DoubleSide; xray.add(vault);
  const vaultFill = kit.box(xray, [2 * TX - 0.3, 2.2, 4.8], 0xe8c35a, [0, 8.4 - 2.2 + 0.0, 0]); vaultFill.position.y = 8.4 + 0.15;
  const gold = kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const hRod = kit.rod(scene, [-TX - 2.2, 0, -TZ - 2], [-TX - 2.2, H0, -TZ - 2], 0.22, 0, { material: gold });

  // ---------------- fountain with a bear on its column (Gus's final perch) ----------------
  const FX = 34;
  { const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.4, 1.0, 8), kit.mat(0xb9a988)); basin.position.set(FX, 0.5, 0); basin.castShadow = basin.receiveShadow = true; scene.add(basin);
    const wat = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.05, 8), kit.mat(0x6fb3d2, { roughness: 0.3 })); wat.position.set(FX, 0.92, 0); scene.add(wat);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 4.6, 10), kit.mat(0xc9bb94)); col.position.set(FX, 3.0, 0); col.castShadow = true; scene.add(col);
    kit.box(scene, [1.1, 0.4, 1.1], 0xe9dcc0, [FX, 5.3, 0]);
    const fb = bear(kit, scene, 1.5, 0x6b4426); fb.position.set(FX, 5.7, 0); fb.rotation.y = 0.4;
    const spout = kit.rod(scene, [FX + 0.3, 2.2, 0], [FX + 1.0, 2.2, 0], 0.06, 0x8a8a8a); }
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.3, 6), kit.mat(0xbfe6f5, { transparent: true, opacity: 0.7 })); jet.position.set(FX + 1.05, 1.55, 0); scene.add(jet);

  // ---------------- people, carts, tram ----------------
  const peds = [], rP = rng(11);
  for (let n = 0; n < 90; n++) { const p = local(kit, scene, [0, 0, 0], CLOTH[n % 8]); if (n % 4 === 0) hat(kit, p, n % 8 ? 0x2a2a2a : 0xf2e6cc); peds.push({ p, z: (rP() < 0.5 ? -1 : 1) * (1.5 + rP() * 6.2), v: (rP() < 0.5 ? -1 : 1) * (1.0 + rP() * 0.8), x0: rP() * 300, ph: rP() * 6 }); }
  const watchers = [];
  for (let n = 0; n < 16; n++) { const p = local(kit, scene, [9 + (n % 4) * 1.6 + rP(), 0, -4.5 + Math.floor(n / 4) * 2.4 + rP()], CLOTH[(n + 2) % 8]); p.rotation.z = 0; watchers.push(p); }
  const carts = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.4, 0.7, 1.4], 0x7a5434, [0, 0.55, 0]);
    for (const sz of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 10), kit.mat(0x4a3424)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.5, sz * 0.78); g.add(w); }
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 8), kit.mat(k % 2 ? 0xa0784c : 0xd8b04a)); b.position.set(-0.7 + k * 0.7, 1.2, 0); g.add(b); }
    kit.rod(g, [1.2, 0.8, 0.4], [2.4, 0.8, 0.4], 0.04, 0x5a3a22); kit.rod(g, [1.2, 0.8, -0.4], [2.4, 0.8, -0.4], 0.04, 0x5a3a22);
    const pu = local(kit, g, [2.8, 0, 0], CLOTH[n % 8]);
    carts.push({ g, z: n % 2 ? 2.8 : -2.8, v: n % 2 ? -3.2 : 3.0, x0: n * 43 });
  }
  const tram = new THREE.Group(); scene.add(tram);
  kit.box(tram, [22, 2.6, 2.5], 0x3f8f5a, [0, 0.5, 0]); kit.box(tram, [22.05, 0.9, 2.55], 0x1f2a30, [0, 2.0, 0]); kit.box(tram, [22.1, 0.3, 2.56], 0xf2e6cc, [0, 1.2, 0]); kit.box(tram, [21.5, 0.3, 2.3], 0x8e959c, [0, 3.1, 0]);
  kit.rod(tram, [0, 3.4, 0], [1.5, 5.2, 0], 0.05, 0x333333);
  on(t => {
    const old = t < T0(9);
    peds.forEach(o => { const x = -140 + (((o.x0 + o.v * t) % 470) + 470) % 470; o.p.position.set(x, Math.abs(Math.sin(t * 8 + o.ph)) * 0.08, o.z); o.p.visible = (x > 8 || (x < -8 && t > T0(2) + 1.5)) && !(t >= T0(17) - 0.05 && x > FX - 1 && x < FX + 18); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; });
    carts.forEach(o => { const x = 10 + (((o.x0 + o.v * t) % 300) + 300) % 300; o.g.position.set(x, 0, o.z); o.g.rotation.y = o.v > 0 ? Math.PI : 0; o.g.visible = old; });
    tram.visible = !old; tram.position.set(30 + ((260 - (t * 9) % 260) + 260) % 260, 0, -2.4);
    watchers.forEach((p, k) => { p.position.y = Math.abs(Math.sin(t * 3 + k)) * 0.05; });
    jet.scale.y = 1 + 0.15 * Math.sin(t * 13);
  });

  // ---------------- fire + smoke (S4) ----------------
  const flameM = kit.mat(0xff8a2b, { unique: true, emissive: 0xff5a00, emissiveIntensity: 1.4 });
  const flameM2 = kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 1.4 });
  const flames = [], fr = rng(77);
  const fspots = fireSpots.slice(0, 22).concat([[0, H0 + 1, 0], [2.5, H0 + 1, 2], [-2.5, H0 + 1, -2], [3, H0 + 1, -3], [-3, H0 + 1, 3]]);
  fspots.forEach(([x, y, z], i) => { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(1.0, 3.2, 6), k === 1 ? flameM2 : flameM); m.position.set(x + (fr() - 0.5) * 3, y + 1.4, z + (fr() - 0.5) * 3); scene.add(m); flames.push({ m, ph: fr() * 6, s: 0.8 + fr() * 0.9, d: i * 0.06 }); } });
  const smokeM = kit.mat(0x5a5552, { unique: true, transparent: true, opacity: 0.6 }); smokeM.depthWrite = false;
  const smoke = []; for (let k = 0; k < 34; k++) { const sp = fspots[k % fspots.length], m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), smokeM); m.castShadow = false; scene.add(m); smoke.push({ m, x: sp[0], y: sp[1], z: sp[2], d: fr() * 2 }); }

  // ---------------- hour stones along the country road (S6) ----------------
  const STONES = [-235, -335, -435, -535];
  STONES.forEach((x, i) => { kit.box(scene, [0.7, 1.9, 1.1], 0xd2c6a6, [x, 0, 3.9]); kit.box(scene, [0.06, 0.8, 0.8], 0x3a3029, [x + 0.37, 0.8, 3.9]); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 10, 1, false, 0, Math.PI), kit.mat(0xd2c6a6)); cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2; cap.position.set(x, 1.9, 3.9); scene.add(cap); });
  { const tr = [], r = rng(21); for (let x = -170; x > -700; x -= 13) for (const sz of [-1, 1]) if (r() < 0.8) tr.push({ p: [x + r() * 4, 0, sz * (7 + r() * 3)], s: [1, 1, 1].map(() => 0.9 + r() * 0.5) });
    for (let k = 0; k < 160; k++) tr.push({ p: [-180 - r() * 600, 0, (r() < 0.5 ? -1 : 1) * (20 + r() * 300)], s: [1.4, 1.4, 1.4] });
    const trunk = new THREE.CylinderGeometry(0.2, 0.3, 2, 6); trunk.translate(0, 1, 0); const crown = new THREE.IcosahedronGeometry(1.6, 0); crown.translate(0, 3.0, 0);
    instGeo(scene, trunk, kit.mat(0x8a6a4a), tr); instGeo(scene, crown, kit.mat(0x6faa55), tr);
    const farms = []; for (let k = 0; k < 26; k++) farms.push({ p: [-200 - r() * 500, 2.5, (r() < 0.5 ? -1 : 1) * (22 + r() * 120)], s: [10, 5, 8], r: r() * 3 }); instBoxes(scene, kit.mat(0xe2d4b4), farms);
    const fr2 = farms.map(f => ({ p: [f.p[0], 5, f.p[2]], s: [10.4, 4, 8.6], r: f.r })); instGeo(scene, roofG, roofMat, fr2);
    const fences = []; for (let x = -160; x > -700; x -= 3) for (const sz of [-1, 1]) fences.push({ p: [x, 0.5, sz * 5.6], s: [0.15, 1.0, 0.15] }); instBoxes(scene, kit.mat(0x8a6a4a), fences, false); }
  const wagons = [0, 1, 2].map(n => { const g = new THREE.Group(); scene.add(g); kit.box(g, [3, 1.2, 1.6], 0x7a5434, [0, 0.5, 0]); for (const sz of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 10), kit.mat(0x4a3424)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.55, sz * 0.9); g.add(w); } local(kit, g, [2.0, 0, 0], CLOTH[n + 2]); return { g, x0: -250 - n * 110 }; });
  on(t => wagons.forEach((o, n) => o.g.position.set(o.x0 + t * 1.5 * (n % 2 ? -1 : 1), 0, n % 2 ? -1.6 : 1.6)));

  // ---------------- the clock room (interior set, hidden under the ground) ----------------
  const RM = V3(0, -300, -620);
  const room = new THREE.Group(); room.position.copy(RM); scene.add(room);
  const W = (x, y, z) => [RM.x + x, RM.y + y, RM.z + z];
  { const walls = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 16), kit.mat(0xa59173, { unique: true })); walls.material.side = THREE.BackSide; walls.position.y = 5; walls.receiveShadow = true; room.add(walls);
    kit.box(room, [17.8, 0.2, 15.8], 0x7a5a3a, [0, -0.1, 0]);
    const pl = []; for (let x = -8.5; x < 9; x += 1.0) pl.push({ p: [x, 0.02, 0], s: [0.05, 0.02, 15.6] }); instBoxes(room, kit.mat(0x5a4028), pl, false);
    for (let x = -7; x <= 7; x += 3.5) kit.box(room, [0.5, 0.6, 15.8], 0x5a4028, [x, 9.2, 0]);
    const st = []; for (let y = 0.6; y < 10; y += 0.9) for (let x = -8.6; x < 9; x += 1.8) st.push({ p: [x + (Math.round(y / 0.9) % 2) * 0.9, y, -7.93], s: [1.7, 0.8, 0.06] }); instBoxes(room, kit.mat(0xb39f80), st, false);
    const st2 = st.map(o => ({ p: [o.p[0], o.p[1], 7.93], s: o.s })); instBoxes(room, kit.mat(0xb39f80), st2, false);
    const st3 = []; for (let y = 0.6; y < 10; y += 0.9) for (let z = -7.6; z < 8; z += 1.8) st3.push({ p: [8.93, y, z + (Math.round(y / 0.9) % 2) * 0.9], s: [0.06, 0.8, 1.7] }, { p: [-8.93, y, z + (Math.round(y / 0.9) % 2) * 0.9], s: [0.06, 0.8, 1.7] }); instBoxes(room, kit.mat(0xb39f80), st3, false);
    const win = kit.box(room, [2.2, 3.0, 0.1], 0, [-4.5, 4.5, -7.9], { material: kit.mat(0xfff0c8, { unique: true, emissive: 0xffe0a0, emissiveIntensity: 1.0 }) });
    kit.box(room, [0.15, 3.0, 0.15], 0x5a4028, [-4.5, 4.5, -7.82]); kit.box(room, [2.2, 0.15, 0.15], 0x5a4028, [-4.5, 6.0, -7.82]);
    const lamp = new THREE.PointLight(0xffd9a0, 40, 26, 1.3); lamp.position.set(1, 7, 3); room.add(lamp); }
  // new iron movement
  const FZ = -2;
  const ironM = kit.mat(0x34343a, { metalness: 0.4, roughness: 0.5 });
  const frameParts = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) frameParts.push(kit.box(room, [0.2, 3.6, 0.2], 0, [sx * 2.1, 0, FZ + sz * 1.15], { material: ironM }));
  for (const y of [0.3, 3.5]) for (const sz of [-1, 1]) frameParts.push(kit.box(room, [4.4, 0.18, 0.18], 0, [0, y, FZ + sz * 1.15], { material: ironM, center: true }));
  for (const sx of [-1, 1]) frameParts.push(kit.box(room, [0.18, 0.18, 2.5], 0, [sx * 2.1, 3.5, FZ], { material: ironM, center: true }));
  frameParts.forEach(m => { m.userData.p0 = m.position.clone(); });
  const GZ = FZ + 1.25;
  const gearDefs = [[-1.15, 2.3, 0.85, 24, 1], [0.25, 2.75, 0.5, 16, -1], [1.2, 1.75, 0.7, 20, 1], [-0.35, 1.15, 0.55, 18, -1], [0.95, 3.0, 0.32, 12, 1], [-1.3, 0.9, 0.4, 12, 1]];
  const gears = gearDefs.map(([x, y, r, n, d], i) => { const m = new THREE.Mesh(gearGeo(r, n, 0.16), kit.mat(i % 2 ? 0x55555c : 0x8a7a50, { metalness: 0.5, roughness: 0.4 })); m.position.set(x, y, GZ - (i % 2) * 0.12); m.castShadow = true; room.add(m); const ax = kit.rod(room, [x, y, FZ - 1.15], [x, y, FZ + 1.3], 0.05, 0x222222); return { m, ax, r, d }; });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 14), kit.mat(0x6b4d33)); drum.rotation.x = Math.PI / 2; drum.position.set(-1.0, 0.9, FZ); room.add(drum);
  const pend = new THREE.Group(); pend.position.set(0.4, 3.45, FZ + 1.5); room.add(pend);
  kit.rod(pend, [0, 0, 0], [0, -2.7, 0], 0.04, 0x3a3a40); { const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 16), kit.mat(0xc99a2e, { metalness: 0.6, roughness: 0.3 })); bob.rotation.x = Math.PI / 2; bob.position.y = -2.75; pend.add(bob); }
  // old wooden clockwork (S7)
  const oldCW = new THREE.Group(); oldCW.position.set(0, 0, FZ); room.add(oldCW);
  { const wm = kit.mat(0x8a6038); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.box(oldCW, [0.35, 3.2, 0.35], 0, [sx * 1.9, 0, sz * 1.0], { material: wm }); kit.box(oldCW, [4.2, 0.3, 2.4], 0, [0, 3.2, 0], { material: wm }); }
  const oldG = [[-0.9, 1.9, 0.9, 14], [0.7, 2.3, 0.6, 10], [0.4, 1.0, 0.5, 9]].map(([x, y, r, n]) => { const m = new THREE.Mesh(gearGeo(r, n, 0.3), kit.mat(0xa77a48)); m.position.set(x, y, 1.15); m.castShadow = true; oldCW.add(m); return m; });
  const oldDial = new THREE.Group(); oldDial.position.set(0, 4.2, 1.15); oldCW.add(oldDial);
  oldDial.add(new THREE.Mesh(new THREE.CircleGeometry(0.7, 20), kit.mat(0xe9dcc0)));
  const oldHand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.03), kit.mat(0x222222)); oldHand.geometry.translate(0, 0.28, 0.02); oldDial.add(oldHand);
  const sparkM = kit.mat(0xffd34a, { unique: true, emissive: 0xffa000, emissiveIntensity: 1.5 });
  const sparks = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), sparkM); room.add(m); sparks.push({ m, a: k * 2.4, v: 2 + (k % 5) * 0.6 }); }
  // smith + anvil (S8)
  const anvil = new THREE.Group(); anvil.position.set(5.2, 0, 2.0); room.add(anvil);
  kit.box(anvil, [0.6, 0.6, 0.6], 0x5a4028, [0, 0, 0]); kit.box(anvil, [1.2, 0.35, 0.5], 0x2a2a2e, [0, 0.6, 0]);
  const hotBar = kit.box(anvil, [0.7, 0.08, 0.12], 0, [0, 0.99, 0], { material: kit.mat(0xff7a2b, { unique: true, emissive: 0xff5000, emissiveIntensity: 1.2 }) });
  const smith = local(kit, room, [5.2, 0, 3.1], 0x4a3a2a); smith.rotation.y = Math.PI / 2 + Math.PI;
  kit.box(smith, [0.5, 0.7, 0.05], 0x6b4d33, [0, 0.5, 0.27]);
  const sArm = new THREE.Group(); sArm.position.set(0.25, 1.2, 0); smith.add(sArm);
  kit.rod(sArm, [0, 0, 0], [0, -0.1, -0.6], 0.06, 0x161616); kit.box(sArm, [0.2, 0.2, 0.32], 0x333333, [0, -0.2, -0.75], { center: true });
  // winding (S15): wheel + crank, ropes, weights, keeper
  const wheel = new THREE.Group(); wheel.position.set(3.15, 1.6, FZ + 0.6); room.add(wheel);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 6, 28), kit.mat(0x6b4d33)); wheel.add(ring);
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 0.06), kit.mat(0x6b4d33)); s.rotation.z = k * Math.PI / 6; wheel.add(s); }
    const hd = kit.rod(wheel, [0.95, 0, 0], [0.95, 0, 0.55], 0.06, 0x2a2a2e); }
  kit.rod(room, [3.15, 1.6, FZ - 1.2], [3.15, 1.6, FZ + 0.6], 0.07, 0x2a2a2e);
  const keeper = local(kit, room, [3.15, 0, FZ + 1.9], 0x2f6fb3); hat(kit, keeper, 0x2a2a2a); keeper.rotation.y = Math.PI / 2;
  const kArms = [1, -1].map(s => kit.rod(keeper, [0, 1.25, s * 0.2], [0.55, 1.0, s * 0.05], 0.06, 0x161616));
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 12), kit.mat(0x3a3a40)); pulley.rotation.x = Math.PI / 2; pulley.position.set(-2.8, 8.6, FZ); room.add(pulley);
  const weights = [-3.15, -2.45].map(x => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.0, 12), kit.mat(0x9c958a)); m.position.set(x, 1.0, FZ); m.castShadow = true; room.add(m); const rope = kit.rod(room, [x, 1.5, FZ], [x, 8.6, FZ], 0.03, 0xc9a86a); return { m, rope, x }; });
  const ropeH = kit.rod(room, [-1.0, 1.35, FZ], [-2.5, 8.6, FZ], 0.03, 0xc9a86a);
  // Gus's beam (S13)
  const BY = 1.7, BZ = 1.1;
  kit.box(room, [12, 0.35, 0.4], 0x6b4d33, [0, BY - 0.35, BZ]);
  for (const x of [-5.5, 5.5]) kit.box(room, [0.35, BY - 0.35, 0.35], 0x5a4028, [x, 0, BZ]);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const GS13 = 0.75;
  const GUSF = V3(FX + 1.8, 1.0, 1.25), GSF = 1.5;

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.02, Y2 = 0.72;
  const YEL = '#ffd34a', ORG = '#ff7a5c';
  const wn = {
    16: wAt(/^(16|sixteen)/i, 1), 1220: wAt(/^(1220|twelve)/i, 1), 1405: wAt(/^(1405|fourteen)/i, 4), wall: wAt(/^wall/i, 2), jail: wAt(/^jail/i, 3),
    bell: wAt(/^bell/i, 5), official: wAt(/^official/i, 5), y1520: wAt(/^(1520|fifteen)/i, 7), three: wAt(/^three/i, 8), y1530: wAt(/^(1530|fifteen)/i, 8),
    arch: wAt(/^arch/i, 9), solid: wAt(/^solid/i, 9), zodiac: wAt(/^zodiac/i, 10), months: wAt(/^months/i, 10), moon: wAt(/^moon/i, 10), four: wAt(/^(4|four)/i, 11),
    crows: wAt(/^crows/i, 11), jester: wAt(/^jester/i, 12), bears: wAt(/^bears/i, 12), beat: wAt(/^beat/i, 13), tick: wAt(/^tick/i, 13), strikes: wAt(/^strikes/i, 14), hammer: wAt(/^hammer/i, 14),
    y500: wAt(/^(500|five)/i, 15), hand: wAt(/^hand/i, 15), day: wAt(/^day/i, 15),
  };
  H(lbl('BERN · 1200s'), 0.3, T0(1), 0, Y1, 0.085);
  H(lbl('IT KEEPS GROWING', { color: YEL }), 2.3, T0(1), 0, Y2, 0.07);
  H(lbl('16 m', { color: YEL }), wn[16] ?? T0(1) + 2.2, T0(2), 0, Y1, 0.11);
  H(lbl('c. 1220'), wn[1220] ?? T0(1) + 3.4, T0(2), 0, Y2, 0.08);
  H(lbl('NEW WALL'), wn.wall ?? T0(2) + 2.4, T0(3), 0, Y1, 0.09);
  H(lbl('GATE?', { color: ORG }), T0(2) + 3.3, T0(3), 0, Y2, 0.1);
  H(lbl('NEW JOB: JAIL', { color: YEL }), wn.jail ?? T0(3) + 2.4, T0(4), 0, Y1, 0.08);
  H(lbl('1405', { color: YEL }), wn[1405] ?? T0(4) + 1.0, T0(5), 0, Y1, 0.12);
  H(lbl('FIRE!', { color: ORG }), T0(4) + 2.2, T0(5), 0, Y2, 0.1);
  H(lbl('BELL + CLOCK'), wn.bell ?? T0(5) + 2.2, T0(6), 0, Y1, 0.085);
  H(lbl('OFFICIAL TIME', { color: YEL }), wn.official ?? T0(5) + 3.8, T0(6), 0, Y2, 0.08);
  const hourL = H(liveLabel(scene, 1, { color: YEL, maxChars: 4 }), T0(6) + 0.6, T0(7), 0, Y1, 0.12);
  H(lbl('FROM THE TOWER'), T0(6) + 0.2, T0(7), 0, Y2 - 0.08, 0.07);
  H(lbl('1520s', { color: YEL }), wn.y1520 ?? T0(7) + 0.8, T0(8), 0, Y1, 0.11);
  H(lbl('JAMMED!', { color: ORG }), T0(7) + 1.9, T0(8), 0, Y2, 0.09);
  const yearL = H(liveLabel(scene, 1, { color: YEL, maxChars: 4 }), T0(8) + 0.4, T0(9), 0, Y1, 0.11);
  H(lbl('3 YEARS'), wn.three ?? T0(8) + 1.5, T0(9), 0, Y2, 0.085);
  H(lbl('VAULTED ARCH'), wn.arch ?? T0(9) + 0.5, T0(10), 0, Y1, 0.085);
  H(lbl('SOLID BASE', { color: YEL }), wn.solid ?? T0(9) + 2.4, T0(10), 0, Y2, 0.085);
  H(lbl('ZODIAC', { color: YEL }), wn.zodiac ?? T0(10) + 3, wn.months ?? T0(10) + 4, 0, Y1, 0.1);
  H(lbl('MONTHS', { color: YEL }), wn.months ?? T0(10) + 4, wn.moon ?? T0(10) + 4.8, 0, Y1, 0.1);
  H(lbl('MOON PHASE', { color: YEL }), wn.moon ?? T0(10) + 4.8, T0(11), 0, Y1, 0.09);
  H(lbl('4 MIN TO GO', { color: YEL }), wn.four ?? T0(11) + 0.6, T0(12), 0, Y1, 0.09);
  H(lbl('JESTER'), wn.jester ?? T0(12) + 0.3, T0(13), 0, Y1, 0.09);
  H(lbl('BEAR PARADE', { color: YEL }), wn.bears ?? T0(12) + 2.4, T0(13), 0, Y2, 0.085);
  const tickL = H(liveLabel(scene, 1, { color: YEL, maxChars: 4 }), wn.beat ?? T0(13) + 2.4, T0(14), 0, Y1, 0.11);
  H(lbl('ON THE HOUR'), T0(14) + 0.4, T0(15), 0, Y1, 0.085);
  H(lbl('BONG!', { color: YEL }), wn.strikes ?? T0(14) + 2.6, T0(15), 0, Y2, 0.11);
  H(lbl('~500 YEARS', { color: YEL }), wn.y500 ?? T0(15) + 0.6, wn.hand ?? T0(15) + 2.6, 0, Y1, 0.09);
  H(lbl('BY HAND'), wn.hand ?? T0(15) + 2.6, T0(16), 0, Y1, 0.1);
  H(lbl('EVERY DAY', { color: YEL }), wn.day ?? T0(15) + 3.6, T0(16), 0, Y2, 0.09);
  H(lbl('ZYTGLOGGE'), T0(16) + 0.3, END + 1, 0, 1.24, 0.12);
  H(lbl('Bern · clockwork 1530', { color: '#ffe9c2' }), T0(16) + 0.8, T0(17), 0, 0.96, 0.06);
  const nextB = H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.5, END + 1, 0.3, -0.5, 0.12);

  // ---------------- timeline ----------------
  const TZY = '#';
  const cStone = new THREE.Color(0xcbb48a), cBurnt = new THREE.Color(0x6a5a4a);
  on(t => {
    const gk = prog(t, T0(16) - 0.2, 1.4);
    setGolden(gk);
    camera.near = (t >= T0(7) && t < T0(9)) || (t >= T0(13) && t < T0(14)) || (t >= T0(15) && t < T0(16)) ? 0.05 : 0.3;

    // houses: wood before the fire, sandstone after it
    const reb = prog(t, T0(5), 1.2);
    houseMats.forEach((m, i) => m.color.set(WOOD[i]).lerp(new THREE.Color(STONE[i]), reb));
    // the town grows west (S2)
    [['west0', 0], ['west1', 1], ['west2', 2]].forEach(([k, i]) => { const s = t < T0(2) ? 0 : prog(t, T0(2) + 0.6 + i * 0.6, 0.9, ease.back); groups[k].visible = s > 0.01; groups[k].scale.set(1, Math.max(0.01, s), 1); });
    fieldIn.visible = t < T0(2) + 1.0;
    const nw = t < T0(2) ? 0 : prog(t, T0(2) + 1.8, 1.0, ease.out);
    newWall.visible = gate2.visible = nw > 0.01; newWall.scale.y = gate2.scale.y = Math.max(0.01, nw);
    const ow = t < T0(2) + 3.0 ? 1 : 1 - prog(t, T0(2) + 3.0, 1.2, ease.inOut);
    oldWall.visible = ow > 0.01; oldWall.scale.y = Math.max(0.01, ow);

    // the tower: rises (S1), jail (S3), burns (S4), grows a storey + roof (S5)
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.15, 1.5, ease.out);
    lower.visible = rise > 0.01; lower.scale.y = Math.max(0.01, rise);
    hRod.visible = t >= T0(1) + 1.4 && t < T0(2); if (hRod.visible) kit.growRod(hRod, prog(t, T0(1) + 1.4, 0.8, ease.out));
    const bk = t < T0(3) ? 0 : prog(t, T0(3) + 0.3, 0.7, ease.out);
    bars.visible = bk > 0.01 && t < T0(5) + 0.6; bars.position.y = 4 * (1 - bk);
    const dk = t < T0(3) ? 0 : prog(t, T0(3) + 0.9, 0.7, ease.out);
    doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * (1 - dk) * 1.5; d.visible = t >= T0(3) && t < T0(5) + 0.6; });
    const burnt = t < T0(4) ? 0 : t < T0(5) ? prog(t, T0(4) + 0.8, 1.6) : 1 - prog(t, T0(5) + 0.2, 1.0);
    const xr = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.1, 0.5) : 0;
    stoneMat.color.copy(cStone).lerp(cBurnt, burnt * 0.8); stoneMat.opacity = 1 - 0.78 * xr; bandMat.opacity = stoneMat.opacity; roofTMat.opacity = 1 - 0.8 * xr;
    stoneMat.depthWrite = bandMat.depthWrite = roofTMat.depthWrite = xr < 0.01;
    xray.visible = tunnel.visible = xr > 0.01; openings.forEach(o => o.visible = xr < 0.01);
    const vk = prog(t, T0(9) + 0.6, 1.4, ease.out);
    vault.scale.y = Math.max(0.01, vk); vaultFill.visible = vk > 0.95;
    xg.forEach((g, i) => { g.rotation.z = t * (i % 2 ? -1.2 : 0.8); });
    crenel.visible = t < T0(5) + 0.4;
    const up = t < T0(5) ? 0 : prog(t, T0(5) + 0.4, 1.4, ease.out);
    upper.visible = up > 0.01; upper.scale.y = Math.max(0.01, up);
    const rd = t < T0(5) ? 0 : prog(t, T0(5) + 1.5, 0.8, ease.out);
    roof.visible = rd > 0.01; roof.position.y = H0 + HU * up + 30 * (1 - rd);
    const ck = t < T0(5) ? 0 : prog(t, T0(5) + 2.2, 0.5, ease.back);
    clocks.forEach(c => { c.g.visible = ck > 0.01; c.g.scale.setScalar(Math.max(0.01, ck)); const ang = t < T0(6) ? -(t - T0(5)) * 6 : -t * 0.05; c.hM.rotation.z = ang; c.hH.rotation.z = ang / 12 - 1.1; });
    const ak = t < T0(10) ? 0 : prog(t, T0(10) + 0.3, 0.6, ease.back);
    astro.visible = ak > 0.01; astro.scale.setScalar(Math.max(0.01, ak));
    zodiac.rotation.z = t * 0.35; months.rotation.z = 0; sunPtr.rotation.z = -t * 0.5; moonPtr.rotation.z = -t * 0.8 + 1.0;
    moon.rotation.y = (t >= T0(10) ? prog(t, (wn.moon ?? T0(10) + 4.6) - 0.3, 1.4) : 0) * Math.PI + 0.2 * Math.sin(t);
    niche.visible = t >= T0(9);

    // fire (S4)
    const fon = t >= T0(4) && t < T0(5) + 0.4, fk = fon ? (t < T0(5) ? 1 : 1 - prog(t, T0(5), 0.4)) : 0;
    flames.forEach(o => { const k = fk * prog(t, T0(4) + 0.3 + o.d, 0.5, ease.out); o.m.visible = k > 0.01; if (o.m.visible) { const f = 1 + 0.35 * Math.sin(t * 17 + o.ph) + 0.2 * Math.sin(t * 29 + o.ph * 2); o.m.scale.set(o.s * k * (1 - 0.15 * f), o.s * k * f, o.s * k * (1 - 0.15 * f)); o.m.rotation.y = t * 3 + o.ph; } });
    smoke.forEach(o => { const ph = ((t - T0(4) - o.d) * 0.4) % 1; o.m.visible = fon && t > T0(4) + 0.6 + o.d * 0.5; if (o.m.visible) { o.m.position.set(o.x + ph * 6, o.y + 3 + ph * 22, o.z - ph * 3); o.m.scale.setScalar(1 + ph * 3.5); } });
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.25 * fk);

    // figures (S11, S12, and after)
    const show = t >= T0(11);
    const crow = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.4, 0.3) * (1 - prog(t, T1(11) - 0.3, 0.3)) : 0;
    rst.userData.wings.forEach(w => { w.rotation.x = w.userData.side * (crow > 0 ? 0.2 + 0.9 * Math.abs(Math.sin(t * 14)) * crow : 0.1); });
    rst.userData.head.rotation.z = crow > 0 ? 0.5 * crow + 0.15 * Math.sin(t * 9) : 0;
    rst.position.y = 14.15 + (crow > 0 ? Math.abs(Math.sin(t * 7)) * 0.12 : 0);
    const js = show ? 1 : 0;
    jst.userData.head.rotation.x = js * 0.35 * Math.sin(t * 6); jst.userData.arms.forEach((a, i) => { a.rotation.x = js * (i ? -1 : 1) * (0.4 + 0.5 * Math.sin(t * 9 + i * Math.PI)); });
    bearPlace(t >= T0(12) - 0.5 ? (t - T0(12)) * 0.9 : 0);
    watchers.forEach(p => p.visible = t >= T0(10));

    // knight (S14 strike + idle)
    const strikeTimes = [wn.hammer ?? T0(14) + 1.6, wn.strikes ?? T0(14) + 2.6, (wn.strikes ?? T0(14) + 2.6) + 0.9];
    let sw = 1.1, ringAge = 9;
    strikeTimes.forEach(st => { const d = t - st; if (d > -0.35 && d < 0.5) sw = Math.min(sw, d < 0 ? 1.1 * (-d / 0.35) : 0.9 * (d / 0.5)); if (d >= 0) ringAge = Math.min(ringAge, d); });
    if (t < T0(14)) sw = 1.1;
    kn.userData.arm.rotation.z = sw;
    bell.rotation.z = ringAge < 1.2 ? 0.06 * Math.sin(ringAge * 30) * (1 - ringAge / 1.2) : 0;
    soundRings.forEach((m, k) => { const a = ringAge - k * 0.18; m.visible = t >= T0(14) && t < T0(15) && a > 0 && a < 1.1; if (m.visible) { m.scale.setScalar(1 + a * 5); } });
    ringMat.opacity = 0.55;

    // clock room: old clockwork jams (S7), smith builds (S8), Gus (S13), winding (S15)
    const oldOn = t >= T0(7) && t < T0(8) + 1.0;
    oldCW.visible = oldOn;
    if (oldOn) { const jam = Math.sin(t * 23) * 0.15 * (t > T0(7) + 1.0 ? 1 : 0.3); oldG.forEach((g, i) => { g.rotation.z = (i % 2 ? -1 : 1) * (t - T0(7)) * 0.9 + jam * (i + 1); }); oldHand.rotation.z = -(t - T0(7)) * (t > T0(7) + 1.0 ? 14 : 1); oldCW.position.x = Math.sin(t * 31) * 0.04 * (t > T0(7) + 1.0 ? 1 : 0); }
    const spOn = (t >= T0(7) + 1.0 && t < T0(8)) || (t >= T0(8) && t < T0(9));
    sparks.forEach((o, k) => { const ph = ((t * 1.6 + k / 18) % 1); o.m.visible = spOn; if (spOn) { const base = t < T0(8) ? V3(-0.4, 2.1, FZ + 1.6) : V3(5.2, 1.0, 2.0); o.m.position.set(base.x + Math.cos(o.a) * ph * 1.4, base.y + Math.sin(ph * Math.PI) * o.v * 0.4, base.z + Math.sin(o.a) * ph * 1.4); } });
    const newOn = t >= T0(8);
    const partK = i => t < T0(8) ? 0 : prog(t, T0(8) + 0.6 + i * 0.22, 0.4, ease.back);
    frameParts.forEach((m, i) => { const k = partK(i); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); });
    const tickA = t2 => Math.floor(t2 / 0.6) + ease.out(clamp((t2 % 0.6) / 0.12));
    gears.forEach((g, i) => { const k = partK(frameParts.length + i * 0.6); g.m.visible = g.ax.visible = k > 0.01; g.m.scale.setScalar(Math.max(0.01, k)); g.m.rotation.z = g.d * tickA(t) * 0.26 / g.r; });
    drum.visible = newOn; pend.visible = t >= T0(8) + 3.2; pend.rotation.z = 0.32 * Math.sin(t * Math.PI / 0.6);
    hotBar.visible = smith.visible = anvil.visible = t >= T0(8) && t < T0(9);
    sArm.rotation.x = -0.9 * Math.abs(Math.sin(t * 7));
    const windK = t < T0(15) ? 0 : prog(t, T0(15) + 0.3, D(15) - 0.3, ease.linear);
    wheel.rotation.z = -windK * 14; kArms.forEach((a, i) => { a.rotation.x = 0.25 * Math.sin(-windK * 14 + i); });
    keeper.visible = t >= T0(15) && t < T0(16);
    weights.forEach(o => { const y = t < T0(15) ? 1.0 : lerp(1.0, 5.2, windK); o.m.position.y = y; o.rope.position.set(o.x, y + 0.5, FZ); o.rope.scale.y = 8.6 - y - 0.5; o.m.visible = o.rope.visible = newOn; });
    ropeH.visible = pulley.visible = newOn;

    // Gus: tick-tock gag (S13) and the ending (S17)
    let gOn = false; gus.userData.flap(t, false); gus.children.forEach(c => { if (c.userData.side) c.scale.z = 1; }); const fold = () => gus.children.forEach(c => { if (c.userData.side) { c.rotation.x = c.userData.side * 0.55; c.scale.z = 0.38; } }); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); head.position.set(0.55, 1.0, 0);
    if (t >= T0(13) && t < T0(14)) {
      gOn = true; gus.scale.setScalar(GS13);
      const lt = t - T0(13), syncT = (wn.beat ?? T0(13) + 2.4) - T0(13), walkT = (wn.tick ?? T0(13) + 4.0) - T0(13) - 0.8;
      const beat = Math.sin(t * Math.PI / 0.6);                 // pendulum phase (+-1)
      let bob;
      if (lt < syncT) { const k = lt / syncT; bob = Math.sin(lt * (9 + 6 * (1 - k))) * (1 - k) + Math.sign(beat) * Math.pow(Math.abs(beat), 0.3) * k; }
      else bob = Math.sign(beat) * Math.pow(Math.abs(beat), 0.3);
      head.position.x = 0.55 + 0.16 * bob; head.position.y = 1.0 - 0.03 * Math.abs(bob);
      head.rotation.y = lt < 0.9 ? -0.5 : lt < syncT ? lerp(-0.5, 0.1, clamp((lt - 0.9) / 0.6)) : 0.1;   // look at the gears, then forward
      const steps = lt < walkT ? 0 : Math.floor((lt - walkT) / 0.6) + ease.out(clamp(((lt - walkT) % 0.6) / 0.18));
      const x = -1.3 + 0.42 * steps;
      gus.position.set(RM.x + x, RM.y + BY, RM.z + BZ);
      gus.rotation.y = lt < walkT ? 0.35 : 0;
      gus.rotation.z = lt >= walkT ? 0.12 * beat : 0.04 * bob;
      if (lt >= walkT) gus.position.y += 0.08 * Math.abs(Math.sin((lt - walkT) * Math.PI / 0.6));
      tickL.userData.set(beat >= 0 ? 'TICK' : 'TOCK'); fold();
    } else if (t >= T0(17) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(17), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      const aC = lerp(-0.55, -0.12, clamp((t - T0(17)) / (END - T0(17)))), faceAng = Math.atan2(-Math.sin(aC), Math.cos(aC));
      gus.rotation.y = faceAng + 0.5;
      head.rotation.y = -0.3 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;

    // live counters
    if (t >= T0(6)) { const cx = camera.position.x; let n = 0; STONES.forEach((x, i) => { if (cx < x + 6) n = i + 1; }); hourL.userData.set(`${Math.max(1, n)} h`); }
    if (t >= T0(8)) yearL.userData.set(String(1527 + Math.min(3, Math.floor(3 * clamp((t - T0(8) - 0.6) / Math.max(0.5, (wn.y1530 ?? T0(8) + 4) - T0(8) - 0.6)) + 0.001))));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: low fast chase down the arcaded street, rising at the end toward the empty gap in the wall
    .follow(0, (t, u) => {
      const k = clamp(u / 0.74), r = clamp((u - 0.74) / 0.26);
      const x = lerp(170, 44, k) - 6 * ease.out(r), y = 2.2 + 12 * ease.inOut(r), z = -4.0 + 0.6 * Math.sin(u * 6);
      return { pos: [x, y, z], look: [lerp(x - 40, 0, ease.inOut(r)), lerp(2.8, 7, ease.inOut(r)), 0] };
    })
    // S1 the squat gate tower rises out of the wall: orbit outside it
    .add({ t0: T0(1), orbit: { center: [0, 7, 0], radius: 36, radius2: 27, height: 1, height2: 8, a0: -2.25, a1: -1.0, lookY: 1 }, push: 0, drift: 0 })
    // S2 the town grows past it: high orbit, new wall and gate far west
    .add({ t0: T0(2), orbit: { center: [-62, 0, 0], radius: 135, radius2: 118, height: 72, height2: 58, a0: 1.15, a1: 1.75, lookY: 0 }, push: 0, drift: 0 })
    // S3 jail: push in on the west face
    .follow(T0(3), (t, u) => ({ pos: [lerp(-27, -15, u), lerp(4, 8, u), lerp(4.6, 2.2, u)], look: [-5, lerp(7, 9, u), lerp(-1.5, 0, u)] }))
    // S4 fire: orbit above the burning roofs
    .add({ t0: T0(4), orbit: { center: [22, 10, 0], radius: 48, radius2: 38, height: 30, height2: 22, a0: 0.45, a1: 1.35, lookY: 0 }, push: 0, drift: 0 })
    // S5 rebuilt taller: low in the street, tilting up as it grows
    .follow(T0(5), (t, u) => ({ pos: [lerp(46, 26, u), lerp(2.5, 7, u), lerp(4.5, 2.0, u)], look: [0, lerp(14, 24, ease.inOut(u)), 0] }))
    // S6 hour stones: fast low run down the country road
    .follow(T0(6), (t, u) => { const x = lerp(-175, -470, u); return { pos: [x, 2.3, -0.6], look: [x - 30, 1.6, 2.2] }; })
    // S7 the old clockwork jams: close orbit in the clock room
    .follow(T0(7), (t, u) => { const a = lerp(-0.6, 0.35, u), d = lerp(5.6, 4.6, u); return { pos: W(Math.sin(a) * d, 2.9, FZ + Math.cos(a) * d), look: W(0, 2.2, FZ) }; })
    // S8 the smith forges, the iron movement assembles
    .follow(T0(8), (t, u) => { const k = ease.inOut(u); return { pos: W(lerp(8.0, 2.6, k), lerp(2.6, 3.0, k), lerp(5.6, 6.4, k)), look: W(lerp(4.8, 0, k), lerp(1.1, 2.0, k), lerp(2.0, FZ, k)) }; })
    // S9 x-ray: vault grows under the machine
    .follow(T0(9), (t, u) => ({ pos: [lerp(23, 15, u), lerp(5.5, 8.5, u), lerp(4.8, -4.2, u)], look: [0, 7.5, 0] }))
    // S10 the astronomical dial
    .follow(T0(10), (t, u) => ({ pos: [lerp(16, 10.5, u), lerp(9.5, 12.5, u), lerp(6, -2.6, u)], look: [5, 11, lerp(0.6, -0.5, u)] }))
    // S11 the rooster
    .follow(T0(11), (t, u) => { const a = lerp(1.15, -0.75, u), r = lerp(4.2, 3.4, u); return { pos: [TX + 0.9 + Math.cos(a) * r, 16.4 - 1.4 * u, NZ + Math.sin(a) * r + 0.5], look: [TX + 0.9, 14.7, NZ] }; })
    // S12 jester and bears, crowd below
    .follow(T0(12), (t, u) => ({ pos: [lerp(9.2, 12.0, u), lerp(11.4, 9.0, u), lerp(-2.6, 1.2, u)], look: [TX + 1.5, lerp(10.0, 9.3, u), NZ + 0.3] }))
    // S13 Gus on the beam by the clockwork
    .follow(T0(13), (t, u) => { const gx = gus.position.x - RM.x; return { pos: W(gx + 2.0 - 2.6 * u, 2.9 - 0.6 * u, BZ + 4.6 - 0.6 * u), look: W(gx + 0.3, BY + 0.5, BZ - 0.6) }; })
    // S14 the golden knight strikes the bell
    .add({ t0: T0(14), orbit: { center: [0.6, H0 + HU + 11.2, 0], radius: 5.8, radius2: 4.6, height: 1.8, height2: 0.3, a0: -0.75, a1: 1.1, lookY: 0 }, push: 0, drift: 0 })
    // S15 hand winding
    .follow(T0(15), (t, u) => { const k = ease.inOut(u); return { pos: W(lerp(7.0, 4.2, k), lerp(3.0, 2.4, k), lerp(4.5, 3.6, k)), look: W(lerp(2.6, -1.2, k), lerp(1.6, 3.4, k), FZ + 0.2) }; })
    // S16 golden hour hero: crane up the street to the tower
    .add({ t0: T0(16), from: { pos: [62, 2.5, 3.5], look: [0, 16, 0] }, to: { pos: [44, 20, 2.5], look: [0, 24, 0] }, ease: ease.linear, push: 0.08, drift: 0.25 })
    // S17 Gus on the fountain rim, camera gliding alongside
    .follow(T0(17), (t, u) => {
      const d = 12.5, a = lerp(-0.55, -0.12, clamp((t - T0(17)) / (END - T0(17)))), cy = GUSF.y + 0.75 * GSF;
      return { pos: [GUSF.x + Math.cos(a) * d, cy + 0.163 * d, GUSF.z + Math.sin(a) * d], look: [GUSF.x, cy + 0.163 * d, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  // punches on numbers and punchlines
  dir.punch([wn[16], wn[1220], T0(2) + 3.3, wn.jail, wn[1405], wn.official, T0(6) + 1.2, wn.y1520, wn.three, wn.y1530, wn.solid, wn.zodiac, wn.moon, wn.four, wn.bears, wn.beat, wn.strikes, wn.y500, wn.day, T0(16) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.5, type: 'thud' }, { t: T0(2) + 2.8, type: 'thud' }, { t: T0(3) + 1.5, type: 'thud' }, { t: T0(5) + 2.3, type: 'thud' }, { t: T0(10) + 0.5, type: 'ding' });
  [wn.hammer ?? T0(14) + 1.6, wn.strikes ?? T0(14) + 2.6, (wn.strikes ?? T0(14) + 2.6) + 0.9].forEach(t => sfx.push({ t, type: 'ding' }));
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(8) + 0.5 + k * 0.7, type: 'thud' });

  // framing checks for close shots
  scene.updateMatrixWorld(true);
  const occ = [];
  scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.parent === lower) occ.push(o); });
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 1.0)) console.error(`zytglogge: blocked view in ${name}`); };
  chk('dial', [15, 10.5, 5], [5.1, 11, 0]);
  chk('rooster', [TX + 0.9 + 4.2, 15.6, NZ + 0.5], [TX + 0.9, 14.8, NZ]);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
