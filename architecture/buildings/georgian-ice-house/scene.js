// Georgian country-estate ice house (generic British example): keeping winter ice until summer with no electricity.
// Hook over the frozen lake, the naive shed that melts, digging into a cool bank, the egg-shaped brick chamber,
// least surface for its volume, the double skin under earth, meltwater and the drain, warm air and the bent passage
// with three doors, straw and sawdust, shade on a north-facing slope, the winter harvest, Gus conducting the rammers,
// a year (or two) of ice, shiploads from abroad, about 1,500 in England, the golden reveal and Gus on the stone.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, lakeTex, meshBox, instBoxes, withFollow, placeHud, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, shed: 1, puddle: 2, dig: 3, egg: 4, sphere: 5, walls: 6, melt: 7, warm: 8, doors: 9, straw: 10, trees: 11, harvest: 12, gag1: 13, gag2: 14, year: 15, ships: 16, finale: 17, reveal: 18, follow: 19 };
  const wn = {};

  // ---------------- constants ----------------
  const BZ = 2, RX = 16, RY = 5, RZ = 10;             // the earth bank (half ellipsoid)
  const bankY = (x, z) => RY * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - ((z - BZ) / RZ) ** 2));
  const CZ = 2, YB = -4.0, YT = 2.6;                   // chamber axis (x=0, z=CZ), bottom and top
  const SHORE = -18, LAKEY = -0.28;
  const NX = 9, NZ = 12, NY = -8;                      // cutaway notch: x 0..NX, z -NZ..NZ, floor NY
  const PH = 2.1;                                      // passage clear height
  sun.shadow.camera.left = sun.shadow.camera.bottom = -70; sun.shadow.camera.right = sun.shadow.camera.top = 70; sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.25;

  // egg profile: s in 0..1 bottom -> top
  const NS = 240, prof = [];
  { let mx = 0; for (let i = 0; i <= NS; i++) { const s = i / NS, r = Math.pow(Math.sin(Math.PI * s), 0.8) * (0.8 + 0.4 * s); prof.push({ s, r, y: YB + (YT - YB) * (1 - Math.cos(Math.PI * s)) / 2 }); mx = Math.max(mx, r); } prof.forEach(p => p.r *= 2.0 / mx); }
  const eggAt = s => { const f = clamp(s) * NS, i = Math.min(NS - 1, Math.floor(f)), k = f - i; return { r: lerp(prof[i].r, prof[i + 1].r, k), y: lerp(prof[i].y, prof[i + 1].y, k) }; };
  const rAtY = y => { if (y <= YB || y >= YT) return 0; for (let i = 0; i < NS; i++) if (prof[i + 1].y >= y) { const k = (y - prof[i].y) / (prof[i + 1].y - prof[i].y); return lerp(prof[i].r, prof[i + 1].r, k); } return 0; };

  // ---------------- textures / materials ----------------
  const grassTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(11); g.fillStyle = '#8fbf6c'; g.fillRect(0, 0, w, h); for (let n = 0; n < 2600; n++) { const v = r(); g.fillStyle = v > 0.5 ? 'rgba(60,110,45,0.26)' : 'rgba(205,235,165,0.24)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 3 + r() * 6); } });
  grassTex.repeat.set(80, 80);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 });
  const bankTex = grassTex.clone(); bankTex.needsUpdate = true; bankTex.repeat.set(6, 4);
  const bankMat = new THREE.MeshStandardMaterial({ map: bankTex, roughness: 1, transparent: true, opacity: 1 });
  const brickTex = canvasTex(256, 256, (g, w, h) => {
    const r = rnd(5); g.fillStyle = '#a5614a'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 16, row++) for (let x = (row % 2) * -16; x < w; x += 32) { const v = r() * 26 - 13; g.fillStyle = `rgb(${172 + v},${102 + v},${78 + v})`; g.fillRect(x + 1, y + 1, 30, 14); }
  });
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.92, side: THREE.DoubleSide });
  const brickTexS = brickTex.clone(); brickTexS.needsUpdate = true; brickTexS.repeat.set(1.5, 1.5);
  const brickMatS = new THREE.MeshStandardMaterial({ map: brickTexS, roughness: 0.92 });
  const soilTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(21); g.fillStyle = '#8a6a4c'; g.fillRect(0, 0, w, h); for (let n = 0; n < 1800; n++) { g.fillStyle = r() > 0.5 ? 'rgba(60,40,25,0.24)' : 'rgba(195,165,125,0.22)'; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 3); } });
  soilTex.repeat.set(0.25, 0.25);
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1, side: THREE.DoubleSide });
  const pitMat = new THREE.MeshStandardMaterial({ map: soilTex, color: 0x9a8a7a, roughness: 1, side: THREE.DoubleSide });
  const iceTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(8); g.fillStyle = '#d9ecf4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(100,140,170,0.42)'; g.lineWidth = 1.8; for (let n = 0; n < 26; n++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } });
  iceTex.repeat.set(60, 60);
  const lakeIceMat = new THREE.MeshStandardMaterial({ map: iceTex, color: 0xb4c8d2, roughness: 0.45, metalness: 0.05 });
  const lTex = lakeTex(3); lTex.repeat.set(70, 70);
  const waterMat = new THREE.MeshStandardMaterial({ map: lTex, color: 0x9fc0c8, roughness: 0.35, metalness: 0.1 });
  const iceBlockMat = new THREE.MeshStandardMaterial({ color: 0xcfe9f5, roughness: 0.25, metalness: 0.05, emissive: 0x30505e, emissiveIntensity: 0.25, side: THREE.DoubleSide });
  const strawTex = canvasTex(128, 64, (g, w, h) => { const r = rnd(9); g.fillStyle = '#d8b65a'; g.fillRect(0, 0, w, h); for (let n = 0; n < 260; n++) { g.strokeStyle = r() > 0.5 ? 'rgba(150,110,40,0.35)' : 'rgba(250,230,150,0.4)'; g.lineWidth = 1; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 6); g.stroke(); } });
  const strawMat = new THREE.MeshStandardMaterial({ map: strawTex, roughness: 1, side: THREE.DoubleSide });
  const woodMat = kit.mat(0x8a6646), woodDark = kit.mat(0x5e4630), stoneMat = kit.mat(0xb3aca0);
  const waterBodyMat = new THREE.MeshStandardMaterial({ color: 0x5aa0d0, transparent: true, opacity: 0.75, roughness: 0.2, emissive: 0x1a4a70, emissiveIntensity: 0.4, side: THREE.DoubleSide, depthWrite: false });

  // ---------------- ground, lake, shore ----------------
  const plane = (x0, x1, z0, z1, y, m, parent = scene) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); p.receiveShadow = true; parent.add(p); return p; };
  const gMat = (x0, x1, z0, z1) => { const m = grassMat; return m; };
  plane(-400, -2.3, SHORE, 400, 0, gMat()); plane(-2.3, 0, SHORE, -0.2, 0, gMat()); plane(-2.3, 0, 4.3, 400, 0, gMat());
  plane(NX, 400, SHORE, 400, 0, gMat());
  const holeCover = plane(-2.3, 0, -0.2, 4.3, 0, grassMat); plane(0, NX, SHORE, -NZ, 0, gMat()); plane(0, NX, NZ, 400, 0, gMat());
  kit.box(scene, [800, 0.6, 0.5], 0x7d6a52, [0, -0.6, SHORE - 0.1]);
  const lakeIce = plane(-400, 400, -420, SHORE, LAKEY, lakeIceMat);
  const lakeWater = plane(-400, 400, -420, SHORE, LAKEY, waterMat);
  // reeds along the shore
  { const list = [], r = rnd(31); for (let x = -120; x < 120; x += 0.7) { if (x > -2 && x < 8) continue; if (r() < 0.35) continue; list.push({ p: [x + r() * 0.5, 0.3, SHORE - 0.3 - r() * 1.2], s: [0.06, 0.8 + r() * 0.9, 0.06], c: [0x8a9a58, 0x9aa868, 0x7a8a4a][Math.floor(r() * 3)] }); } instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), list, false); }
  // fields (low contrast patchwork) beyond the bank, and far hills
  { const list = [], r = rnd(41); for (let x = -390; x < 390; x += 38) for (let z = 30; z < 390; z += 34) { if (Math.abs(x) < 40 && z < 60) continue; list.push({ p: [x + 19, 0.02, z + 17], s: [36, 0.02, 32], c: [0x93c272, 0x8aba6a, 0x9cc67a, 0xa6c47c, 0x88b468][Math.floor(r() * 5)] }); }
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), list, false); }
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x7f9f6f, roughness: 1, flatShading: true });
  { const r = rng(91); for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(120 + r() * 120, 30 + r() * 40, 80 + r() * 60); const a = n < 8; m.position.set(-700 + (n % 8) * 200 + r() * 60, -8, a ? 480 + r() * 80 : -560 - r() * 80); scene.add(m); } }

  // ---------------- trees ----------------
  const treeList = [];
  { const r = rng(17);
    const add = (x, z, h, grp) => treeList.push({ x, z, h, grp, y: Math.max(0, bankY(x, z)) - 0.1 });
    // planted shade trees on the bank (grow in S11)
    for (const [x, z] of [[-9, 4], [-5, 8], [-11, -2], [0, 10.5], [6, 9], [10, 4], [12, -1], [-13, 6], [-4, 0.5], [4, 4.5], [-7, -4], [8, -4.5]]) add(x + r(), z + r(), 6 + r() * 3, 'bank');
    // wood behind the bank, and belts along the shore
    for (let x = -120; x < 120; x += 7) for (let z = 16; z < 60; z += 7) { if (r() > 0.4) continue; if (Math.abs(x) < 18 && z < 22) continue; add(x + r() * 4, z + r() * 4, 7 + r() * 5, 'wood'); }
    for (let x = -120; x < 120; x += 6) { if (x > -30 && x < 22) continue; if (r() > 0.6) continue; add(x + r() * 3, -12 + r() * 8, 6 + r() * 4, 'wood'); }
    // far shore across the lake
    for (let x = -300; x < 300; x += 9) add(x + r() * 6, -300 - r() * 30, 9 + r() * 7, 'far');
  }
  const crColBase = [0x5f9a4a, 0x6faa55, 0x528c42];
  const trM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 1, 5).translate(0, 0.5, 0), kit.mat(0x6b4f36), treeList.length);
  const crM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), treeList.length);
  [trM, crM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  const _o = new THREE.Object3D(), _c = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  let lastTreeKey = '';
  function setTrees(grow, season) {                    // grow: 0..1 for bank trees; season: 0 summer .. 1 autumn .. 2 winter
    const key = grow.toFixed(3) + '|' + season.toFixed(2); if (key === lastTreeKey) return; lastTreeKey = key;
    treeList.forEach((o, i) => {
      const k = o.grp === 'bank' ? clamp(grow * 1.6 - (i % 12) * 0.05) : 1, kk = k < 1 ? ease.back(k) : 1;
      if (kk < 0.01) { trM.setMatrixAt(i, ZERO); crM.setMatrixAt(i, ZERO); return; }
      _o.position.set(o.x, o.y, o.z); _o.rotation.set(0, 0, 0); _o.scale.set(1, o.h * 0.45 * kk, 1); _o.updateMatrix(); trM.setMatrixAt(i, _o.matrix);
      const bare = clamp(season - 1);
      _o.position.set(o.x, o.y + o.h * 0.62 * kk, o.z); _o.rotation.set(0, i, 0); const cs = o.h * 0.36 * kk * (1 - 0.45 * bare); _o.scale.set(cs, o.h * 0.34 * kk * (1 - 0.45 * bare), cs); _o.updateMatrix(); crM.setMatrixAt(i, _o.matrix);
      _c.set(crColBase[i % 3]); if (season > 0) _c.lerp(new THREE.Color(0xd08a3a), clamp(season)).lerp(new THREE.Color(0x9a8a78), bare);
      crM.setColorAt(i, _c);
    });
    trM.instanceMatrix.needsUpdate = crM.instanceMatrix.needsUpdate = true; crM.instanceColor.needsUpdate = true;
  }
  setTrees(0, 0);

  // ---------------- the bank (two halves) ----------------
  const backHalf = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 18, -Math.PI / 2, Math.PI, 0, Math.PI / 2), bankMat);
  backHalf.scale.set(RX, RY, RZ); backHalf.position.set(0, 0, BZ); backHalf.receiveShadow = true; backHalf.castShadow = true; scene.add(backHalf);
  const front = new THREE.Group(); scene.add(front);        // everything at x > 0 that the cutaway slides away
  const frontHalf = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 18, Math.PI / 2, Math.PI, 0, Math.PI / 2), bankMat);
  frontHalf.scale.set(RX, RY, RZ); frontHalf.position.set(0, 0, BZ); frontHalf.receiveShadow = true; frontHalf.castShadow = true; front.add(frontHalf);
  plane(0, NX, -NZ, NZ, 0, grassMat, front);

  // ---------------- cutaway section ----------------
  const cut = new THREE.Group(); scene.add(cut);
  const sectionShape = (withHole) => {
    const sh = new THREE.Shape(); const P = (z, y) => [-z, y];
    sh.moveTo(...P(-NZ, NY)); sh.lineTo(...P(NZ, NY)); sh.lineTo(...P(NZ, 0));
    for (let z = BZ + RZ; z >= BZ - RZ; z -= 0.25) sh.lineTo(...P(z, bankY(0, z)));
    sh.lineTo(...P(-NZ, 0)); sh.closePath();
    if (withHole) {
      const h = new THREE.Path(); const sTop = prof.find(p => p.y >= PH).s, sBot = prof.find(p => p.y >= 0).s;
      h.moveTo(...P(-5.0, 0)); h.lineTo(...P(-5.0, PH)); h.lineTo(...P(CZ - rAtY(PH), PH));
      for (let s = sTop; s <= 1.0001; s += 0.01) { const e = eggAt(s); h.lineTo(...P(CZ - e.r, e.y)); }
      for (let s = 1; s >= 0; s -= 0.01) { const e = eggAt(s); h.lineTo(...P(CZ + e.r + 0.001, e.y)); }
      for (let s = 0; s <= sBot; s += 0.01) { const e = eggAt(s); h.lineTo(...P(CZ - e.r, e.y)); }
      h.lineTo(...P(CZ - rAtY(0), 0)); h.closePath(); sh.holes.push(h);
    }
    const g = new THREE.ShapeGeometry(sh, 2); const m = new THREE.Mesh(g, soilMat); m.rotation.y = Math.PI / 2; m.receiveShadow = true; cut.add(m); return m;
  };
  const secSolid = sectionShape(false), secHole = sectionShape(true);
  // notch floor and walls
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(NX, 2 * NZ), soilMat); f.rotation.x = -Math.PI / 2; f.position.set(NX / 2, NY, 0); cut.add(f);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(NX, -NY), soilMat); w.position.set(NX / 2, NY / 2, s * NZ); cut.add(w); }
    const e = new THREE.Mesh(new THREE.PlaneGeometry(2 * NZ, -NY), soilMat); e.rotation.y = Math.PI / 2; e.position.set(NX, NY / 2, 0); cut.add(e);
    // grass lip along the top edges of the notch
    for (const s of [-1, 1]) kit.box(cut, [NX, 0.25, 0.25], 0x7aa85a, [NX / 2, -0.2, s * NZ]);
    kit.box(cut, [0.25, 0.25, 2 * NZ], 0x7aa85a, [NX, -0.2, 0]); }
  // temperature bands on the section (S3): warm near the surface, cool deep down
  const bandWarm = (() => { const sh = new THREE.Shape(); const P = (z, y) => [-z, y]; sh.moveTo(...P(-NZ, 0)); sh.lineTo(...P(BZ - RZ, 0)); for (let z = BZ - RZ; z <= BZ + RZ; z += 0.25) sh.lineTo(...P(z, bankY(0, z))); sh.lineTo(...P(NZ, 0)); sh.lineTo(...P(NZ, -1.3)); for (let z = BZ + RZ; z >= BZ - RZ; z -= 0.25) sh.lineTo(...P(z, bankY(0, z) - 1.3)); sh.lineTo(...P(-NZ, -1.3)); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 2), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.4, depthWrite: false })); m.rotation.y = Math.PI / 2; m.position.x = 0.03; cut.add(m); return m; })();
  const bandCool = (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * NZ, 5.4), new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.35, depthWrite: false })); m.rotation.y = Math.PI / 2; m.position.set(0.03, NY + 2.7 + 0.05, 0); cut.add(m); return m; })();
  // heat arrows hitting the surface (S3)
  const heatMat = kit.mat(0xff9a4a, { emissive: 0x803000 });
  const heatArrows = []; for (let n = 0; n < 7; n++) { const a = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 8), heatMat); c.rotation.x = Math.PI; a.add(c); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 6), heatMat); sh.position.y = 1.0; a.add(sh); scene.add(a); heatArrows.push(a); }

  // ---------------- the chamber ----------------
  const NC = 26;                                        // brick courses
  const halfLathe = (pts, mat, back = true) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 40, back ? Math.PI : 0, Math.PI); const m = new THREE.Mesh(g, mat); m.position.set(0, 0, CZ); m.castShadow = false; m.receiveShadow = true; return m; };
  const courses = [], coursesF = [];
  brickTex.repeat.set(6, 0.12);
  for (let i = 0; i < NC; i++) {
    const pts = []; for (let k = 0; k <= 4; k++) { const e = eggAt((i + k / 4) / NC); pts.push([Math.max(0.001, e.r), e.y]); }
    const inPass = pts[pts.length - 1][1] > -0.05 && pts[0][1] < PH + 0.05;
    const m = inPass ? (() => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 40, Math.PI + 0.3, Math.PI - 0.3); const mm = new THREE.Mesh(g, brickMat); mm.position.set(0, 0, CZ); mm.receiveShadow = true; return mm; })() : halfLathe(pts, brickMat, true); scene.add(m); m.visible = false; courses.push(m);
    const f = halfLathe(pts, brickMat, false); front.add(f); f.visible = false; coursesF.push(f);
  }
  const pitWall = (() => { const pts = []; for (let k = 0; k <= 40; k++) { const e = eggAt(k / 40); pts.push([e.r + 0.95, e.y + (k > 30 ? 0.7 * (k - 30) / 10 : 0) - (k < 4 ? 0.6 * (4 - k) / 4 : 0)]); } pts[0][0] = 0.6; const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 40, Math.PI + 0.3, Math.PI - 0.3); const m = new THREE.Mesh(g, pitMat); m.position.set(0, 0, CZ); scene.add(m); return m; })();
  // brick wall section bands on the cut plane (per course; inner skin and outer skin)
  const bandGeo = (i, off0, off1) => {
    const pos = [];
    const YC = (YB + YT) / 2;
    const pt = (s, side, off) => { const q = ss => { const e = eggAt(ss); return [CZ + side * e.r, e.y]; }; const P = q(s), a = q(Math.max(0, s - 0.003)), b = q(Math.min(1, s + 0.003)); const tz = b[0] - a[0], ty = b[1] - a[1]; let nz = ty, ny = -tz; if (nz * (P[0] - CZ) + ny * (P[1] - YC) < 0) { nz = -nz; ny = -ny; } const L = Math.hypot(nz, ny) || 1; return [P[0] + off * nz / L, P[1] + off * ny / L]; };
    for (const side of [-1, 1]) {
      const sa = i / NC, sb = (i + 1) / NC;
      if (side < 0) { const ya = eggAt(sa).y, yb = eggAt(sb).y; if (yb > -0.05 && ya < PH + 0.05) continue; }
      for (let k = 0; k < 4; k++) {
        const s0 = sa + (sb - sa) * k / 4, s1 = sa + (sb - sa) * (k + 1) / 4;
        const a0 = pt(s0, side, off0), a1 = pt(s0, side, off1), b0 = pt(s1, side, off0), b1 = pt(s1, side, off1);
        for (const q of [a0, a1, b1, a0, b1, b0]) pos.push(0.012, q[1], q[0]);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  };
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xb0624a, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x401810, emissiveIntensity: 0.3 });
  const bandMat2 = new THREE.MeshStandardMaterial({ color: 0xc27a5a, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x401810, emissiveIntensity: 0.3 });
  const bandsIn = [], bandsOut = [];
  for (let i = 0; i < NC; i++) {
    const a = new THREE.Mesh(bandGeo(i, 0, 0.32), bandMat); cut.add(a); a.visible = false; bandsIn.push(a);
    const b = new THREE.Mesh(bandGeo(i, 0.6, 0.92), bandMat2); cut.add(b); b.visible = false; bandsOut.push(b);
  }
  // drain + soakaway
  const drain = new THREE.Group(); scene.add(drain);
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 10, 1, true, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: 0x6e6a66, side: THREE.DoubleSide })); p.position.set(0, YB - 0.8, CZ); drain.add(p);
    const list = [], r = rnd(61); for (let n = 0; n < 70; n++) { const a = r() * Math.PI, rr = r() * 1.2; list.push({ p: [-Math.sin(a) * rr * 0.9, YB - 2.0 - r() * 0.9, CZ + Math.cos(a) * rr], s: [0.25 + r() * 0.2, 0.2 + r() * 0.15, 0.25 + r() * 0.2], ry: r() * 3, c: [0x9a948a, 0x8a847a, 0xaaa498][n % 3] }); }
    instBoxes(drain, new THREE.MeshStandardMaterial({ roughness: 1 }), list, false); }
  const grate = kit.box(scene, [0.5, 0.05, 0.5], 0x3a3a3a, [-0.25, YB + 0.02, CZ]);
  const dropIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: 0x6ab8ff }), 40); dropIM.frustumCulled = false; scene.add(dropIM);
  // half solids inside the chamber (ice fill bands, meltwater pool)
  const halfSolid = (y0, y1, mat, k = 0.97) => {
    const g = new THREE.Group();
    const pts = [[0.001, y0]]; for (let n = 0; n <= 8; n++) { const y = lerp(y0, y1, n / 8); pts.push([Math.max(0.01, rAtY(y) * k), y]); } pts.push([0.001, y1]);
    const l = halfLathe(pts, mat, true); l.position.set(0, 0, 0); g.add(l);
    const sh = new THREE.Shape(); sh.moveTo(-(CZ - rAtY(y0) * k), y0); for (let n = 0; n <= 8; n++) { const y = lerp(y0, y1, n / 8); sh.lineTo(-(CZ - rAtY(y) * k), y); } for (let n = 8; n >= 0; n--) { const y = lerp(y0, y1, n / 8); sh.lineTo(-(CZ + rAtY(y) * k), y); } sh.closePath();
    const cap = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); cap.rotation.y = Math.PI / 2; cap.position.set(0.004, 0, -CZ); g.add(cap);
    g.position.z = CZ; l.position.z = 0; cap.position.set(0.004, 0, -CZ);   // cap shape is in absolute z
    scene.add(g); return g;
  };
  // ice fill: layers of ice with straw between
  const layers = []; { let y = YB + 0.45; let n = 0; while (y < -0.35) { const ice = halfSolid(y, Math.min(-0.3, y + 0.5), iceBlockMat); ice.visible = false; const st = halfSolid(y + 0.5, y + 0.62, strawMat, 0.985); st.visible = false; layers.push({ ice, st, y, n }); y += 0.62; n++; } }
  const strawBottom = halfSolid(YB + 0.15, YB + 0.45, strawMat, 0.99); strawBottom.visible = false;
  const fillTop = layers.length ? layers[layers.length - 1].y + 0.62 : 0;
  // meltwater pool (rebuilt per level band) and a lone ice chunk
  const poolLevels = []; for (let n = 1; n <= 12; n++) { const g = halfSolid(YB + 0.01, YB + n * 0.1, waterBodyMat, 0.99); g.visible = false; poolLevels.push(g); }
  const chunk = kit.box(scene, [0.9, 0.7, 0.9], null, [-0.55, YB + 0.55, CZ], { material: iceBlockMat });

  // ---------------- passage (Z-shaped) + portal + doors ----------------
  const pass = new THREE.Group(); scene.add(pass);
  const roofs = [];
  const pb = (parent, x0, x1, y0, y1, z0, z1, isRoof = false, m = brickMatS) => { const b = meshBox(parent, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]); if (isRoof) roofs.push(b); return b; };
  // west half of seg3 (kept in the cutaway): wall, roof, floor, end wall
  pb(pass, -0.75, -0.5, 0, 2.35, -5.25, 0.0); pb(pass, -0.75, 0.015, PH, 2.35, -5.25, 0.0, true); pb(pass, -0.75, 0.015, -0.25, 0.01, -5.25, 0.1, false, stoneMat);
  pb(pass, -0.75, 0.015, 0, 2.35, -5.25, -5.0);
  // east parts (slide away in the cutaway)
  pb(front, 0.5, 0.75, 0, 2.35, -4.0, 0.0); pb(front, 0, 0.75, PH, 2.35, -5.25, 0.0, true); pb(front, 0, 0.75, -0.25, 0.01, -5.25, 0.1, false, stoneMat);
  pb(front, 0, 2.5, 0, 2.35, -5.25, -5.0); pb(front, 0.5, 3.75, 0, 2.35, -4.0, -3.75); pb(front, 0.75, 2.25, PH, 2.35, -5.25, -3.75, true); pb(front, 0, 3.75, -0.25, 0.01, -5.25, -3.75, false, stoneMat);
  pb(front, 2.25, 2.5, 0, 2.35, -8.6, -5.0); pb(front, 3.5, 3.75, 0, 2.35, -8.6, -3.75); pb(front, 2.25, 3.75, PH, 2.35, -8.6, -3.75, true); pb(front, 2.25, 3.75, -0.25, 0.01, -8.6, -3.75, false, stoneMat);
  // portal headwall facing north (-z), with a step and a stone for Gus
  pb(front, 1.5, 2.5, 0, 3.0, -8.95, -8.6); pb(front, 3.5, 4.5, 0, 3.0, -8.95, -8.6); pb(front, 2.5, 3.5, 2.0, 3.0, -8.95, -8.6);
  pb(front, 1.35, 4.65, 3.0, 3.22, -9.05, -8.5, false, stoneMat); pb(front, 2.2, 3.8, 0, 0.16, -9.7, -8.95, false, stoneMat);
  // wing walls
  pb(front, 0.6, 1.5, 0, 1.4, -8.95, -8.7); pb(front, 4.5, 5.4, 0, 1.4, -8.95, -8.7);
  const doors = [];
  const mkDoor = (parent, hx, hz, w, alongX, closedRot) => { const piv = new THREE.Group(); piv.position.set(hx, 0.01, hz); parent.add(piv); const d = kit.box(piv, alongX ? [w, 1.98, 0.08] : [0.08, 1.98, w], null, alongX ? [w / 2, 0, 0] : [0, 0, w / 2], { material: woodMat }); kit.box(piv, alongX ? [w * 0.9, 0.08, 0.1] : [0.1, 0.08, w * 0.9], null, alongX ? [w / 2, 0.5, 0] : [0, 0.5, w / 2], { material: woodDark }); kit.box(piv, alongX ? [w * 0.9, 0.08, 0.1] : [0.1, 0.08, w * 0.9], null, alongX ? [w / 2, 1.5, 0] : [0, 1.5, w / 2], { material: woodDark }); doors.push({ piv, closedRot }); return piv; };
  mkDoor(front, 2.5, -8.78, 1.0, true, 0);              // outer door (opens outward, toward -z)
  mkDoor(front, 2.5, -5.9, 1.0, true, 0);               // second door, before the bend
  mkDoor(front, -0.5, -2.2, 1.0, true, 0);              // third door, near the chamber (front group: hidden in cutaway)
  // Gus's stone by the entrance
  const GS = V3(6.8, 0, -10.8);
  kit.box(scene, [0.95, 0.42, 0.85], null, [GS.x, 0, GS.z], { material: stoneMat });
  const GFT = V3(GS.x, 0.42, GS.z);
  // gravel path to the lake
  { const list = [], r = rnd(71); for (let z = -10; z > SHORE + 0.3; z -= 0.55) list.push({ p: [3 + Math.sin(z * 0.3) * 0.6, 0.02, z], s: [1.6, 0.04, 0.5], c: [0xcfc5b0, 0xc4baa4][Math.floor(r() * 2)] }); instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), list, false); }

  // warm air puffs
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xffa860, transparent: true, opacity: 0.55, depthWrite: false });
  const puffs = []; for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), puffMat); m.visible = false; scene.add(m); puffs.push({ m, ph: n / 26, r1: Math.random(), r2: Math.random() }); }
  const r01 = rnd(99); puffs.forEach(p => { p.r1 = r01(); p.r2 = r01(); });
  const passPath = [V3(3, 1.0, -14), V3(3, 1.0, -8.8), V3(3, 1.0, -4.5), V3(0, 1.0, -4.5), V3(0, 1.0, 0.5)];
  const pathLen = []; { let L = 0; pathLen.push(0); for (let i = 1; i < passPath.length; i++) { L += passPath[i].distanceTo(passPath[i - 1]); pathLen.push(L); } }
  const alongPath = d => { for (let i = 1; i < passPath.length; i++) if (d <= pathLen[i]) return passPath[i - 1].clone().lerp(passPath[i], (d - pathLen[i - 1]) / (pathLen[i] - pathLen[i - 1])); return passPath[passPath.length - 1].clone(); };
  const doorD = [pathLen[1] + 0.2, pathLen[1] + 2.9, pathLen[3] + 2.3];   // distance along the path of each door

  // ---------------- shed (S1-S2) ----------------
  const SHX = -9, SHZ = -12.5;
  const shed = new THREE.Group(); shed.position.set(SHX, 0, SHZ); scene.add(shed);
  { kit.box(shed, [3.6, 0.12, 3.0], null, [0, 0, 0], { material: woodDark });
    for (const x of [-1.75, 1.75]) kit.box(shed, [0.1, 2.4, 3.0], null, [x, 0, 0], { material: woodMat });
    kit.box(shed, [3.6, 2.4, 0.1], null, [0, 0, 1.45], { material: woodMat });
    const rf = kit.box(shed, [4.0, 0.1, 3.5], null, [0, 2.45, 0], { material: woodDark }); rf.rotation.x = -0.12;
    for (let x = -1.6; x <= 1.6; x += 0.4) kit.box(shed, [0.04, 2.4, 0.04], 0x6a4c34, [x, 0, 1.39]); }
  const shedIce = []; { const r = rnd(5); for (let n = 0; n < 14; n++) { const b = kit.box(shed, [0.7, 0.55, 0.7], null, [-1.1 + (n % 4) * 0.72, 0.12 + Math.floor(n / 4) * 0.56, -0.2 + (r() - 0.5) * 0.3], { material: iceBlockMat }); b.rotation.y = r() * 0.3; shedIce.push({ b, y0: b.position.y }); } }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: 0x7ab0d0, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }));
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(SHX, 0.14, SHZ - 0.3); scene.add(puddle);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe27a, fog: false })); scene.add(sunDisc);
  const sunRays = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 6), new THREE.MeshBasicMaterial({ color: 0xffd060, fog: false })); sunDisc.add(m); sunRays.push(m); }

  // ---------------- lake workers + ice blocks (hook, harvest) ----------------
  const workers = [];
  const wCols = [0x6f8fb0, 0xc96a5a, 0x5f9a74, 0xd9a05a, 0x9a6fb0, 0x2f4f7f];
  const sawMat = kit.mat(0xb8bcc0, { metalness: 0.5 });
  const crew = [[-4.4, -32], [4.6, -40], [-4.8, -50], [4.4, -60], [-4.6, -71], [5.0, -82], [6.5, -26], [-7, -38], [4.6, -90], [-5, -86], [5.2, -67], [-5.2, -57], [5, -47]];
  crew.forEach(([x, z], n) => {
    const p = kit.person(scene, [x, LAKEY, z]); p.children[0].material = kit.mat(wCols[n % 6]);
    const saw = new THREE.Group(); p.add(saw); saw.position.set(0.45, 0.9, 0); kit.box(saw, [0.06, 1.3, 0.35], null, [0, -0.9, 0], { material: sawMat }); kit.box(saw, [0.1, 0.12, 0.6], 0x6b4f36, [0, 0.35, 0]);
    workers.push({ p, saw, x, z, ph: n * 1.3 });
  });
  const lakeBlocks = [], channels = [], lakeChunks = []; { const r = rnd(13); crew.forEach(([x, z], n) => { for (let k = 0; k < 5; k++) { const b = kit.box(scene, [0.75, 0.5, 0.75], null, [x + Math.sign(x) * 1.4 + (k % 2) * 0.8 * Math.sign(x), LAKEY + Math.floor(k / 2) * 0.5, z + (r() - 0.5) * 0.6], { material: iceBlockMat }); b.rotation.y = r() * 0.4; lakeBlocks.push(b); } }); }
  { const r = rnd(29); for (let z = -262; z < -24; z += 2.6) for (const sx of [-1, 1]) { if (r() < 0.25) continue; const x = sx * (2.3 + r() * 1.4), n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const b = kit.box(scene, [0.8, 0.5, 0.8], null, [x + (r() - 0.5) * 0.2, LAKEY + k * 0.5, z + (r() - 0.5) * 0.4], { material: iceBlockMat }); b.rotation.y = (r() - 0.5) * 0.5; lakeBlocks.push(b); } } }
  { const list = [], r = rnd(83); for (let n = 0; n < 2600; n++) { const z = -262 + r() * 242, x = (r() - 0.5) * 30; if (Math.abs(x) < 1.6 && z > -60) continue; const sz = 0.25 + r() * 0.6; list.push({ p: [x, LAKEY + sz * 0.25, z], s: [sz, sz * 0.5, sz * (0.7 + r() * 0.6)], ry: r() * 3, c: [0xe4f2f8, 0xcfe4ee, 0xf2f8fb, 0x9fbccc][n % 4] }); }
    const im = instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.3 }), list); lakeChunks.push(im); }
  { const r = rnd(84); for (let n = 0; n < 40; n++) { const z = -260 + n * 5.8, x = (n % 2 ? 1 : -1) * (3 + r() * 6); const c = kit.box(scene, [3 + r() * 4, 0.02, 0.35], 0x3f6f88, [x, LAKEY + 0.005, z]); c.rotation.y = (r() - 0.5) * 0.8; channels.push(c); } }
  const HC = V3(-16, LAKEY, -32);
  { const r = rnd(47);
    for (let k = 0; k < 9; k++) { const b = kit.box(scene, [0.8, 0.5, 0.8], null, [HC.x + (k % 3 - 1) * 0.82, LAKEY + Math.floor(k / 3) * 0.5 + 0, HC.z + (Math.floor(k / 3) % 2 ? 0.2 : -0.2) + (r() - 0.5) * 0.2], { material: iceBlockMat }); b.rotation.y = (r() - 0.5) * 0.3; lakeBlocks.push(b); }
    for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2 + r() * 0.2, R = 7 + r() * 4, h = 1 + Math.floor(r() * 3); for (let k = 0; k < h; k++) { const b = kit.box(scene, [0.8, 0.5, 0.8], null, [HC.x + Math.cos(a) * R + (r() - 0.5) * 0.2, LAKEY + k * 0.5, HC.z + Math.sin(a) * R], { material: iceBlockMat }); b.rotation.y = r(); lakeBlocks.push(b); } }
    for (let n = 0; n < 7; n++) { const a = n / 7 * Math.PI * 2 + 0.4, R = 6.2 + (n % 2) * 1.2; const p = kit.person(scene, [HC.x + Math.cos(a) * R, LAKEY, HC.z + Math.sin(a) * R]); p.children[0].material = kit.mat(wCols[(n + 3) % 6]); const saw = new THREE.Group(); p.add(saw); saw.position.set(0.45, 0.9, 0); kit.box(saw, [0.06, 1.3, 0.35], null, [0, -0.9, 0], { material: sawMat }); workers.push({ p, saw, x: HC.x + Math.cos(a) * R, z: HC.z + Math.sin(a) * R, ph: n * 0.9 }); const c = kit.box(scene, [2.6, 0.02, 0.3], 0x3f6f88, [HC.x + Math.cos(a) * (R + 1.2), LAKEY + 0.005, HC.z + Math.sin(a) * (R + 1.2)]); c.rotation.y = -a; channels.push(c); }
  }
  // cut channels in the lake ice (dark water strips)
  crew.forEach(([x, z]) => { const c = kit.box(scene, [3.2, 0.02, 0.3], 0x3f6f88, [x, LAKEY + 0.005, z - 1.2]); channels.push(c); });

  // ---------------- cube vs sphere (S5) ----------------
  const demo = new THREE.Group(); demo.position.set(-18, 0, -8); scene.add(demo);
  const A = 1.6, RS = A * Math.cbrt(3 / (4 * Math.PI));
  const cubeMat = new THREE.MeshStandardMaterial({ color: 0xcfe9f5, roughness: 0.25, emissive: 0xff6a20, emissiveIntensity: 0 });
  const sphMat = new THREE.MeshStandardMaterial({ color: 0xcfe9f5, roughness: 0.25, emissive: 0xff6a20, emissiveIntensity: 0 });
  const cube = new THREE.Mesh(new THREE.BoxGeometry(A, A, A), cubeMat); cube.position.set(-1.6, 1.4 + A / 2 - 0.5, 0); cube.castShadow = true; demo.add(cube);
  const sph = new THREE.Mesh(new THREE.SphereGeometry(RS, 32, 20), sphMat); sph.position.set(1.6, 1.4 + RS - 0.5, 0); sph.castShadow = true; demo.add(sph);
  for (const x of [-1.6, 1.6]) { kit.box(demo, [1.9, 0.9, 1.9], null, [x, 0, 0], { material: stoneMat }); }
  const dArrows = []; for (let n = 0; n < 22; n++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 6), heatMat); demo.add(a); dArrows.push({ a, cube: n < 14, k: n }); }
  demo.visible = false;

  // ---------------- earth clumps (S6) ----------------
  const clumpIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 1, flatShading: true }), 60); clumpIM.frustumCulled = false; scene.add(clumpIM);
  const rCl = rnd(17), clumps = []; for (let n = 0; n < 60; n++) clumps.push({ z: CZ + (rCl() - 0.5) * 7, x: -rCl() * 1.2 - 0.2, ph: rCl(), v: 0.8 + rCl() * 0.5 });

  // ---------------- rammers (S12-S14) ----------------
  const rammers = [];
  [[-1.0, CZ - 0.9], [-1.3, CZ + 0.4], [-0.6, CZ + 1.2]].forEach(([x, z], n) => {
    const p = kit.person(scene, [x, fillTop - 0.05, z], 0.95); p.children[0].material = kit.mat(wCols[(n + 2) % 6]);
    const pole = new THREE.Group(); p.add(pole); pole.position.set(0.42, 0, 0);
    kit.box(pole, [0.06, 1.9, 0.06], 0x7a5a3a, [0, 0, 0]); kit.box(pole, [0.26, 0.22, 0.26], 0x5a5a5a, [0, 0, 0]);
    p.rotation.y = [-1.9, -2.6, -2.2][n]; p.visible = false; rammers.push({ p, pole, n });
  });
  const dustIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xeef6ff, transparent: true, opacity: 0.8 }), 50); dustIM.frustumCulled = false; scene.add(dustIM);
  const rDu = rnd(23), dusts = []; for (let n = 0; n < 50; n++) dusts.push({ a: rDu() * Math.PI * 2, v: 0.8 + rDu() * 1.6, u: 0.6 + rDu() * 1.2 });

  // ---------------- ship (S16) ----------------
  const ship = new THREE.Group(); scene.add(ship);
  { const hull = kit.box(ship, [16, 2.0, 4.6], 0x5a4636, [0, -1.0, 0]); kit.box(ship, [16.4, 0.3, 4.9], 0x3a2e24, [0, 0.95, 0]);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4, 4), kit.mat(0x5a4636)); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.set(1, 1, 0.75); bow.position.set(9.9, 0, 0); ship.add(bow);
    for (const [x, h] of [[-3.5, 13], [3.5, 15]]) { kit.box(ship, [0.3, h, 0.3], 0x6b4f36, [x, 1, 0]); for (let k = 0; k < 3; k++) { const s = kit.box(ship, [0.15, h * 0.24, 4.2 - k * 0.8], 0xf2eee2, [x + 0.3, 2.6 + k * h * 0.27, 0]); s.material = kit.mat(0xf2eee2); kit.box(ship, [0.2, 0.2, 4.6 - k * 0.8], 0x6b4f36, [x, 2.6 + k * h * 0.27 + h * 0.24, 0]); } }
    const list = [], r = rnd(3); for (let n = 0; n < 60; n++) list.push({ p: [-6.5 + (n % 12) * 1.15 + r() * 0.2, 1.4 + Math.floor(n / 12) * 0.45 - Math.abs((n % 12) - 5.5) * 0.04, -1.5 + (Math.floor(n / 4) % 3) * 1.0], s: [0.9, 0.45, 0.85], ry: r() * 0.3 }); instBoxes(ship, iceBlockMat, list); }
  const SHIPZ = -64;
  const shipX = t => -30 + (t - T0(SN.ships)) * 3.2;

  // ---------------- distant ice-house mounds (S17) ----------------
  { const list = [], doorsL = [], r = rnd(57); let n = 0;
    while (list.length < 110 && n < 3000) { n++; const x = (r() - 0.5) * 760, z = -40 + r() * 420; if (z < 25 && Math.abs(x) < 60) continue; if (z < 20 && z > -330 && Math.abs(x) < 400 && z < SHORE) continue; if (z < SHORE) continue; const s = 4.5 + r() * 3; list.push({ p: [x, -0.2, z], s: [s * 1.3, s * 0.75, s] }); doorsL.push({ p: [x, 0.8, z - s * 0.9], s: [1.8, 2.0, 0.5], c: 0xa0543c }); }
    instBoxes(scene, bankMat.clone(), list, true, new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2));
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), doorsL, false); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const twig = new THREE.Group(); head.add(twig); twig.position.set(0.42, -0.02, 0);
  { const st = kit.box(twig, [0.9, 0.05, 0.05], 0x6b4a2a, [0.45, 0, 0]); st.position.set(0.45, 0, 0); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), kit.mat(0x6faa55)); lf.position.set(0.85, 0.06, 0.03); twig.add(lf); }
  twig.rotation.z = 0.35;
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const GZ = V3(0.25, 0.01, -0.75);                    // Gus at the passage mouth during the gag

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB2 = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Object.assign(wn, {
    winter: wAt(/^winter/i, 0, 0.6), elec: wAt(/^electric/i, 0, T1(0) - 1.0),
    shed: wAt(/^shed/i, 1, T0(1) + 2.0),
    bakes: wAt(/^bake/i, 2, T0(2) + 1.2), days: wAt(/^days/i, 2, T1(2) - 0.4),
    dig: wAt(/^dig/i, 3, T0(3) + 0.7), cool: wAt(/^cool/i, 3, T1(3) - 1.2),
    egg: wAt(/^egg/i, 4, T0(4) + 1.2), four: wAt(/^four/i, 4, T1(4) - 1.2),
    round: wAt(/^round/i, 5, T0(5) + 1.4), least: wAt(/^least/i, 5, T0(5) + 2.2), heat: wAt(/^heat/i, 5, T1(5) - 0.5),
    thick: wAt(/^thick/i, 6, T0(6) + 0.6), dbl: wAt(/^double/i, 6, T0(6) + 1.6), buried: wAt(/^buried/i, 6, T1(6) - 1.0),
    melt: wAt(/^meltwater/i, 7, T0(7) + 1.2), drain: wAt(/^drain/i, 7, T1(7) - 0.5), slopes: wAt(/^slope/i, 7, T1(7) - 1.4),
    fetch: wAt(/^fetch/i, 8, T0(8) + 1.0), warmA: wAt(/^warm/i, 8, T1(8) - 1.4),
    bent: wAt(/^bent/i, 9, T0(9) + 1.2), two9: wAt(/^two/i, 9, T0(9) + 2.0), air9: wAt(/^airlock/i, 9, T1(9) - 0.6),
    straw: wAt(/^straw/i, 10, T0(10) + 1.4), saw: wAt(/^sawdust/i, 10, T0(10) + 2.0),
    shade: wAt(/^shade/i, 11, T0(11) + 1.0), north: wAt(/^north/i, 11, T1(11) - 1.0),
    winter12: wAt(/^winter/i, 12, T0(12) + 1.0), lake12: wAt(/^lake/i, 12, T0(12) + 2.6), ram: wAt(/^ram/i, 12, T1(12) - 1.0),
    conducts: wAt(/^conduct/i, 13, T0(13) + 1.6), orch: wAt(/^orchestra/i, 13, T1(13) - 0.6),
    faster: wAt(/^faster/i, 14, T0(14) + 0.2), once: wAt(/^slam/i, 14, T1(14) - 1.4),
    year: wAt(/^year/i, 15, T0(15) + 2.4), two15: wAt(/^two/i, 15, T1(15) - 0.4),
    ships: wAt(/^ships/i, 16, T0(16) + 0.6), half: wAt(/^half/i, 16, T0(16) + 1.6), single: wAt(/^single/i, 16, T1(16) - 0.6),
    n1500: wAt(/^(fifteen|1)/i, 17, T0(17) + 1.6), england: wAt(/^england/i, 17, T1(17) - 0.8),
  });
  Hh(lbl('WINTER ICE → SUMMER', BLU), 0.15, T0(1), 0, YA, 0.1);
  Hh(lbl('NO ELECTRICITY', YEL), wn.elec - 0.15, T0(1), 0, YB2, 0.12);
  Hh(lbl('WOODEN SHED?', WRM), wn.shed - 0.2, T0(2), 0, YA, 0.12);
  Hh(lbl('MELTED IN DAYS', ORG), wn.days - 0.3, T0(3), 0, YA, 0.12);
  Hh(lbl('WARM SURFACE', ORG), wn.dig + 0.6, T0(4), 0, YA, 0.1);
  Hh(lbl('COOL GROUND', BLU), wn.cool - 0.2, T0(4), 0, YB2, 0.12);
  Hh(lbl('EGG-SHAPED CHAMBER', YEL), wn.egg - 0.1, T0(5), 0, YA, 0.09);
  Hh(lbl('≈ 4 M ACROSS', WRM), wn.four - 0.1, T0(5), 0, YB2, 0.12);
  Hh(lbl('LEAST SURFACE', YEL), wn.least - 0.15, T0(6), 0, YA, 0.12);
  Hh(lbl('LESS HEAT IN', GRN), wn.heat - 0.4, T0(6), 0, YB2, 0.11);
  Hh(lbl('THICK WALLS', WRM), wn.thick - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('DOUBLE SKIN', YEL), wn.dbl - 0.1, T0(7), 0, YB2, 0.12);
  Hh(lbl('MELTWATER', BLU), wn.melt - 0.15, wn.drain - 0.3, 0, YA, 0.12);
  Hh(lbl('DRAIN', GRN), wn.drain - 0.3, T0(8), 0, YA, 0.14);
  Hh(lbl('WARM AIR', ORG), wn.warmA - 0.2, T0(9), 0, YA, 0.13);
  Hh(lbl('BENT PASSAGE', WRM), wn.bent - 0.1, T0(10), 0, YA, 0.11);
  Hh(lbl('2–3 DOORS', YEL), wn.two9 - 0.1, T0(10), 0, YB2, 0.12);
  Hh(lbl('STRAW + SAWDUST', YEL), wn.straw - 0.15, T0(11), 0, YA, 0.1);
  Hh(lbl('SHADE', GRN), wn.shade - 0.2, T0(12), 0, YA, 0.13);
  Hh(lbl('NORTH-FACING', WRM), wn.north - 0.1, T0(12), 0, YB2, 0.11);
  Hh(lbl('WINTER HARVEST', BLU), wn.winter12 - 0.1, T0(13), 0, YA, 0.1);
  Hh(lbl('RAM IT DOWN', YEL), wn.ram - 0.2, T0(13), 0, YB2, 0.12);
  Hh(lbl('MAESTRO GUS', WRM), wn.orch - 0.4, T0(14), 0, YA, 0.11);
  Hh(kit.bubble(scene, 'Fortissimo!', [0, 0, 0], 1), wn.once + 0.1, T0(15), 0.12, 0.5, 0.12);
  Hh(lbl('≈ 1 YEAR', YEL), wn.year - 0.2, T0(16), 0, YA, 0.13);
  Hh(lbl('SOMETIMES 2', GRN), wn.two15 - 0.2, T0(16), 0, YB2, 0.11);
  Hh(lbl('ICE FROM ABROAD', BLU), wn.ships - 0.1, T0(17), 0, YA, 0.1);
  Hh(lbl('500,000+ TONS A YEAR', YEL), wn.half - 0.1, T0(17), 0, YB2, 0.085);
  Hh(lbl('≈ 1,500', YEL), wn.n1500 - 0.1, T0(18), 0, YA, 0.14);
  Hh(lbl('IN ENGLAND ALONE', WRM), wn.england - 0.3, T0(18), 0, YB2, 0.1);
  Hh(lbl('GEORGIAN ICE HOUSE'), T0(18) + 0.3, END + 1, 0, 1.3, 0.085);
  Hh(lbl('Country estates, Britain', WRM), T0(18) + 0.8, T0(19), 0, 0.84, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- state over time ----------------
  const inS = (t, a, b) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : END + 1);
  const cutStart = wn.dig + 0.1;
  const cutK = t => {
    if (t >= T0(SN.dig) && t < T0(SN.warm)) return prog(t, cutStart, 1.1, ease.inOut);
    if (inS(t, SN.straw, SN.straw) || inS(t, SN.gag1, SN.year)) return 1;
    return 0;
  };
  const xrayOn = t => inS(t, SN.doors, SN.doors);
  const lakeFrozen = t => t < T0(SN.puddle) || inS(t, SN.harvest, SN.gag2) || (inS(t, SN.year, SN.year) && Math.floor((t - T0(SN.year)) / D(SN.year) * 4) % 2 === 1);
  const builtCourses = t => t < T0(SN.egg) ? 0 : Math.floor(NC * prog(t, wn.egg - 0.5, Math.max(1.2, wn.four - wn.egg + 0.4), ease.inOut) + 1e-6);
  const holed = t => t >= T0(SN.egg) || (t >= T0(SN.dig) && t >= T1(SN.dig) - 0.6);
  const focusSun = (x, y, z, k = 1) => { sun.target.position.set(x, y, z); sun.position.set(x + 30 * k, y + 60, z + 45); sun.target.updateMatrixWorld(); };
  const seasonAt = t => inS(t, SN.year, SN.year) ? ((t - T0(SN.year)) / D(SN.year) * 4) % 4 : (t < T0(SN.puddle) || inS(t, SN.harvest, SN.gag2)) ? 2 : 0;
  const fillShown = t => {                               // number of ice layers visible
    if (inS(t, SN.straw, SN.straw)) return Math.floor(layers.length * prog(t, T0(SN.straw) + 0.2, D(SN.straw) - 0.8, ease.inOut) + 1e-6);
    if (t >= T0(SN.harvest)) return layers.length;
    return 0;
  };
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 160; scene.fog.far = 820;
    lTex.offset.set(t * 0.01, t * 0.015);
    const cK = cutK(t), cutOn = cK > 0;
    // sun focus per shot
    if (cutOn) focusSun(4, -2, 2); else if (inS(t, SN.ships, SN.ships)) focusSun(shipX(t), 0, SHIPZ); else if (t < T0(SN.dig)) focusSun(-4, 0, -14); else focusSun(2, 0, -4);
    if (t >= T0(SN.reveal)) { sun.position.set(sun.target.position.x + 70, sun.target.position.y + 35, sun.target.position.z - 10); }
    if (inS(t, SN.year, SN.finale)) { sun.shadow.camera.left = sun.shadow.camera.bottom = -160; sun.shadow.camera.right = sun.shadow.camera.top = 160; } else { sun.shadow.camera.left = sun.shadow.camera.bottom = -70; sun.shadow.camera.right = sun.shadow.camera.top = 70; }
    sun.shadow.camera.updateProjectionMatrix();

    // lake
    const fr = lakeFrozen(t); lakeIce.visible = fr; lakeWater.visible = !fr;
    const lakeWork = t < T0(SN.shed) || inS(t, SN.harvest, SN.harvest);
    workers.forEach((o, i) => { o.p.visible = lakeWork; o.saw.position.y = 0.9 + 0.25 * Math.sin(t * 9 + o.ph); o.p.rotation.y = 0.4 * Math.sin(o.ph); o.p.children[1].position.y = 1.5 + 0.04 * Math.sin(t * 9 + o.ph); });
    lakeBlocks.forEach(b => b.visible = lakeWork); channels.forEach(c => c.visible = lakeWork); lakeChunks.forEach(c => c.visible = lakeWork);

    // trees
    const grow = t < T0(SN.trees) ? 0 : prog(t, wn.shade - 0.6, 1.4, ease.out);
    setTrees(grow, seasonAt(t));

    // cutaway
    front.position.x = 24 * cK * cK; front.visible = cK < 0.999;
    cut.visible = cutOn; holeCover.visible = !cutOn; secSolid.visible = cutOn && !holed(t); secHole.visible = cutOn && holed(t);
    pitWall.visible = cutOn && holed(t);
    const bands = inS(t, SN.dig, SN.dig) && cutOn;
    bandWarm.visible = bandCool.visible = bands;
    if (bands) { const k = prog(t, wn.dig + 0.8, 0.6); bandWarm.material.opacity = 0.42 * k * (0.8 + 0.2 * Math.sin(t * 6)); bandCool.material.opacity = 0.38 * prog(t, wn.cool - 0.6, 0.6); }
    heatArrows.forEach((a, n) => { a.visible = bands; if (!bands) return; const z = -9 + n * 2.8, ph = ((t * 1.1 + n * 0.37) % 1); a.position.set(0.6, bankY(0, z) + 4 - 3.2 * ph, z); a.scale.setScalar(0.8 * Math.min(1, (1 - ph) * 4)); });
    const nC = cutOn ? (t >= T0(SN.walls) ? NC : builtCourses(t)) : NC;
    const chamberBuilt = t >= T0(SN.egg);
    courses.forEach((m, i) => m.visible = chamberBuilt && i < nC && (cutOn || xrayOn(t)));
    coursesF.forEach((m, i) => m.visible = xrayOn(t));
    bandsIn.forEach((m, i) => m.visible = cutOn && chamberBuilt && i < nC);
    const nO = t < T0(SN.walls) ? 0 : t < T0(SN.melt) ? Math.floor(NC * prog(t, wn.dbl - 0.4, 1.2) + 1e-6) : NC;
    bandsOut.forEach((m, i) => m.visible = cutOn && i < nO);
    // earth clumps (S6)
    const clOn = inS(t, SN.walls, SN.walls) && t > wn.buried - 0.6;
    clumpIM.visible = clOn;
    if (clOn) { clumps.forEach((c, i) => { const a = ((t - wn.buried + 0.6) * c.v + c.ph) % 1, y = 7.5 - a * (7.5 - Math.max(YT + 1, bankY(0, c.z) - 0.5)); _o.position.set(0.4 + c.x * 0.3, y, c.z); _o.rotation.set(t * 3 + i, i, 0); _o.scale.setScalar(a > 0.9 ? (1 - a) * 10 : 1); _o.updateMatrix(); clumpIM.setMatrixAt(i, _o.matrix); }); clumpIM.instanceMatrix.needsUpdate = true; }
    // meltwater + drain (S7)
    const meltOn = inS(t, SN.melt, SN.melt);
    const rise = prog(t, T0(SN.melt) + 0.1, Math.max(0.8, wn.slopes - T0(SN.melt) - 0.3)), fall = prog(t, wn.drain - 0.2, 1.0);
    const lvl = meltOn ? Math.round(11 * rise * (1 - fall)) : 0;
    poolLevels.forEach((g, i) => g.visible = meltOn && i === lvl - 1);
    chunk.visible = meltOn || inS(t, SN.dig, SN.walls) && false; if (meltOn) { const s = 1 - 0.45 * rise; chunk.scale.set(s, s, s); chunk.position.y = YB + 0.35 + 0.15 * s; }
    drain.visible = cutOn && chamberBuilt; grate.visible = cutOn && chamberBuilt && !meltOn;
    dropIM.visible = meltOn && t > wn.drain - 0.3;
    if (dropIM.visible) { for (let n = 0; n < 40; n++) { const a = ((t - wn.drain) * 1.4 + n / 40) % 1; _o.position.set(-0.05 - 0.06 * Math.sin(n), YB - a * 2.3, CZ + 0.08 * Math.cos(n * 2)); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); dropIM.setMatrixAt(n, _o.matrix); } dropIM.instanceMatrix.needsUpdate = true; }
    // ice fill + straw
    const nf = fillShown(t), strawOn = t >= T0(SN.straw) && cutOn;
    strawBottom.visible = strawOn;
    layers.forEach((L, i) => {
      const vis = cutOn && i < nf; L.ice.visible = vis; L.st.visible = vis;
      if (vis && inS(t, SN.straw, SN.straw)) { const ta = T0(SN.straw) + 0.2 + (i / layers.length) * (D(SN.straw) - 0.8), k = clamp((t - ta) / 0.35); L.ice.position.y = (1 - ease.out(k)) * 1.2; L.st.position.y = (1 - ease.out(clamp((t - ta - 0.15) / 0.3))) * 1.0; }
      else { L.ice.position.y = 0; L.st.position.y = 0; }
      if (inS(t, SN.year, SN.year)) { const sag = 0.25 * prog(t, T0(SN.year), D(SN.year)); L.ice.scale.set(1, 1, 1); L.ice.position.y = -sag * (i / layers.length); L.st.position.y = -sag * (i / layers.length); }
    });
    // passage + doors
    roofs.forEach(r => r.visible = !xrayOn(t));
    bankMat.opacity = xrayOn(t) ? 0.25 : 1; bankMat.depthWrite = !xrayOn(t);
    let doorOpen = [0, 0, 0];
    if (inS(t, SN.warm, SN.warm)) doorOpen = [prog(t, wn.fetch - 0.6, 0.6, ease.out), 0, 0];
    if (xrayOn(t)) { const tt = [wn.two9 - 0.6, wn.two9 + 0.0, wn.two9 + 0.6]; doorOpen = tt.map(x => 1 - prog(t, x, 0.35, ease.inOut)); }
    if (inS(t, SN.gag1, SN.gag2) || t >= T0(SN.reveal)) doorOpen = [0, 0, 0];
    doors.forEach((d, i) => { d.piv.rotation.y = d.closedRot - doorOpen[i] * 1.7; });
    // warm puffs
    const pOn = inS(t, SN.warm, SN.doors);
    puffs.forEach((p, n) => {
      if (!pOn) { p.m.visible = false; return; }
      let d;
      if (inS(t, SN.warm, SN.warm)) { const k = prog(t, wn.fetch - 0.3, 0.6); d = 2 + ((p.ph + t * 0.25) % 1) * 9 * k; }
      else { d = ((p.ph + (t - T0(SN.doors)) * 0.22) % 1) * (pathLen[4]); const lim = doorOpen[0] < 0.5 ? doorD[0] : doorOpen[1] < 0.5 ? doorD[1] : doorOpen[2] < 0.5 ? doorD[2] : 1e9; d = Math.min(d, lim - 0.5 - p.r1 * 1.5); }
      const P = alongPath(Math.max(0, d)); P.x += (p.r1 - 0.5) * 0.6; P.y += (p.r2 - 0.5) * 0.9 + 0.1 * Math.sin(t * 3 + n);
      p.m.position.copy(P); p.m.visible = true; p.m.scale.setScalar(0.7 + 0.4 * Math.sin(t * 2 + n));
    });
    // shed
    const shedOn = inS(t, SN.shed, SN.puddle);
    shed.visible = shedOn; puddle.visible = shedOn && t > T0(SN.puddle);
    if (shedOn) {
      const pop = ease.back(prog(t, T0(SN.shed) + 0.1, 0.6, x => x)); shed.scale.set(1, Math.max(0.01, pop), 1);
      const melt = prog(t, wn.bakes - 0.2, Math.max(1.5, wn.days - wn.bakes + 0.6), ease.inOut);
      shedIce.forEach((o, i) => { const k = clamp(1 - melt * (1.2 + (i % 4) * 0.08) + Math.floor(i / 4) * 0.0); const sk = Math.max(0.02, 1 - clamp(melt * 1.3 - Math.floor(i / 4) * 0.12 * (1 - melt))); o.b.scale.set(sk, sk, sk); o.b.position.y = o.y0 * Math.max(0.05, 1 - melt) + 0.12 * (1 - sk); o.b.visible = sk > 0.03; });
      const pr = 0.2 + 2.6 * melt; puddle.scale.set(pr, pr * 0.9, 1);
    }
    sunDisc.visible = inS(t, SN.puddle, SN.puddle);
    if (sunDisc.visible) { const k = prog(t, T0(SN.puddle), 1.4, ease.out); sunDisc.position.set(SHX - 40 + 30 * k, 30 + 45 * k, SHZ + 80); sunRays.forEach((r, n) => { const a = n / 10 * Math.PI * 2 + t * 0.8; r.position.set(Math.cos(a) * 9, Math.sin(a) * 9, 0); r.rotation.z = a; r.lookAt(sunDisc.position.clone().add(V3(Math.cos(a) * 20, Math.sin(a) * 20, 0))); }); }
    // cube vs sphere
    demo.visible = inS(t, SN.sphere, SN.sphere);
    if (demo.visible) {
      const k = prog(t, wn.least - 0.4, 0.8); cubeMat.emissiveIntensity = (0.15 + 0.35 * k) * (0.75 + 0.25 * Math.sin(t * 7)); sphMat.emissiveIntensity = 0.08 + 0.05 * Math.sin(t * 7);
      cube.rotation.y = t * 0.6; sph.rotation.y = t * 0.6;
      dArrows.forEach(o => { const c = o.cube ? cube : sph, n = o.cube ? o.k : o.k - 14, N = o.cube ? 14 : 8; const a = n / N * Math.PI * 2 + 0.3, el = (n % 3 - 1) * 0.6, ph = (t * 1.3 + n * 0.29) % 1, R = (o.cube ? A * 0.75 : RS) + 1.4 * (1 - ph); o.a.position.set(c.position.x + Math.cos(a) * Math.cos(el) * R, c.position.y + Math.sin(el) * R, Math.sin(a) * Math.cos(el) * R); o.a.lookAt(demo.localToWorld(c.position.clone())); o.a.rotateX(Math.PI / 2); o.a.scale.setScalar(Math.min(1, (1 - ph) * 5)); });
    }
    // rammers
    const ramOn = cutOn && inS(t, SN.gag1, SN.gag2);
    let phi = 0, sync = 0, slam = false;
    if (ramOn) {
      const tS = wn.once, u = t - GG;
      const f = tt => 1.1 * tt + 0.28 * tt * tt;  // cycles, accelerating
      phi = 2 * Math.PI * f(Math.min(u, tS - GG)); sync = prog(t, wn.conducts - 0.3, 1.4); slam = t >= tS;
    }
    rammers.forEach(o => {
      o.p.visible = ramOn || (cutOn && inS(t, SN.year, SN.year) && false);
      if (!o.p.visible) return;
      const ph = phi + o.n * 2.1 * (1 - sync);
      const lift = slam ? Math.max(0, 0.9 * (1 - prog(t, wn.once, 0.08))) * 0 : 0.45 * (1 - Math.cos(ph));
      o.pole.position.y = 0.05 + lift; o.p.children[1].position.y = 1.5 + 0.08 * Math.sin(ph);
      o.p.position.y = fillTop - 0.05;
    });
    dustIM.visible = ramOn && slam;
    if (dustIM.visible) { const a = t - wn.once; dusts.forEach((d, i) => { const rr = d.v * a * 1.6; _o.position.set(-0.9 + Math.cos(d.a) * rr * 0.5, fillTop + d.u * a * 1.4 - a * a * 0.8, CZ + Math.sin(d.a) * rr); _o.rotation.set(0, 0, 0); _o.scale.setScalar(Math.max(0.01, 1 - a * 0.5)); _o.updateMatrix(); dustIM.setMatrixAt(i, _o.matrix); }); dustIM.instanceMatrix.needsUpdate = true; }
    // ship
    ship.visible = inS(t, SN.ships, SN.ships);
    if (ship.visible) { ship.position.set(shipX(t), LAKEY + 0.1 + 0.08 * Math.sin(t * 1.7), SHIPZ); ship.rotation.set(0.02 * Math.sin(t * 1.3), 0, 0.015 * Math.sin(t * 1.1)); }

    // Gus
    let gOn = false; twig.visible = false;
    if (ramOn) {
      gOn = true; gus.scale.setScalar(0.45); fold(); twig.visible = true;
      gus.position.copy(GZ); gus.rotation.set(0, -Math.PI / 2 + 0.75, 0);
      const amp = slam ? 0 : 0.35 + 0.25 * prog(t, G2, 1.0);
      head.rotation.set(0.15 * Math.sin(phi * 0.5), 0.1 * Math.sin(phi), amp * Math.sin(phi) + (slam ? 0.5 * prog(t, wn.once, 0.2) : 0));
      gus.position.y = GZ.y + 0.04 * Math.abs(Math.sin(phi));
      wings.forEach(c => { if (!slam) c.rotation.x = (0.75 + 0.25 * Math.sin(phi + c.userData.side)) * c.userData.side; else c.rotation.x = 1.4 * c.userData.side; });
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GFT).add(V3(1.6 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), -0.4 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(-1.25, -0.85, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const cr = u => 0.55 * u + 0.45 * ease.cruise(u);
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.55 : 1, hk = t < T0(1) ? 2.6 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.09 * Math.sin(t * 3.4)); if (t >= G2 && t < T0(SN.year)) { const sl = t - wn.once; cam.rotateX(sl > 0 && sl < 0.5 ? 0.05 * Math.sin(sl * 40) * (1 - sl * 2) : 0.012 * Math.sin(t * 18)); } cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: skim the frozen lake past the ice cutters toward the wooded bank
    .follow(T0(0), (t, u) => { const z = lerp(-245, -24, 1 - Math.pow(1 - u, 1.4)), x = 1.6 * Math.sin(u * 7) - 2.0 * u; return { pos: [x, 2.6 + 0.25 * Math.sin(u * 13) + 3.6 * Math.pow(u, 3), z], look: [x * 0.5 + 0.5 + 4.6 * Math.sin(u * 9.5) * (1 - 0.8 * u), lerp(-2.6, 1.8, Math.pow(u, 2.5)), z + 13] }; }, { fov: 58 })
    // S1-S2 around the wooden shed as the ice melts away
    .follow(T0(1), (t, u) => { const k = cr(u), a = lerp(-1.5, 1.1, k), R = lerp(7.5, 5.0, k); return { pos: [SHX + Math.sin(a) * R, lerp(3.6, 2.2, k), SHZ - Math.cos(a) * R], look: [SHX, lerp(0.4, 0.2, k), SHZ] }; }, { fov: 64 })
    // S3-S4 the bank slices open: down into the section as the egg chamber rises
    .follow(T0(3), (t, u) => { const k = cr(u), a = lerp(-1.1, 0.1, k); return { pos: [lerp(14, 8.0, k) * Math.cos(a * 0.6) + 0.5, lerp(6.5, 1.0, k), lerp(-14, -2.5, k) + 2 * Math.sin(k * 3)], look: [0, lerp(0.5, -0.8, k), lerp(-3, 0.5, k)] }; }, { fov: 64 })
    // S4 close in the section as the courses rise
    .follow(T0(4), (t, u) => { const k = cr(u); return { pos: [lerp(5.2, 4.2, k), lerp(-3.0, 0.6, k), lerp(-1.8, 5.2, k)], look: [0, lerp(-2.0, 0.2, k), lerp(1.4, 2.4, k)] }; }, { fov: 64 })
    // S5 cube vs sphere by the lake
    .follow(T0(5), (t, u) => { const k = cr(u), a = lerp(-1.1, 1.0, k), R = lerp(6.4, 5.2, k); return { pos: [-18 + Math.sin(a) * R, lerp(3.8, 2.6, k), -8 - Math.cos(a) * R], look: [-18, 1.2, -8] }; }, { fov: 60 })
    // S6 close along the wall section: double skin, earth on top
    .follow(T0(6), (t, u) => { const tp = wn.buried + 0.4, v = (t - T0(6)) / (T0(8) - T0(6)), sm = x => { x = clamp(x); return x * x * (3 - 2 * x); }; const y = t < tp ? lerp(-3.2, 3.2, sm((t - T0(6)) / (tp - T0(6)))) : lerp(3.2, -4.7, sm((t - tp) / (T0(8) - tp))); return { pos: [lerp(3.8, 2.7, v), y, lerp(7.4, 2.6, v) - 3.2 * Math.sin(v * Math.PI)], look: [0, Math.max(-5.0, y - 0.6), lerp(4.0, CZ, v)] }; }, { fov: 62 })
    // S8 at the entrance: the door opens and warm air rolls in
    .follow(T0(8), (t, u) => { const k = cr(u), a = lerp(-1.0, 0.5, k), R = lerp(6.2, 4.2, k); return { pos: [3 + Math.sin(a) * R, lerp(2.8, 1.8, k), -8.9 - Math.cos(a) * R], look: [3, 1.0, -8.6] }; }, { fov: 60 })
    // S9 x-ray from above: the bent passage, three doors shutting in turn
    .follow(T0(9), (t, u) => { const k = cr(u), a = lerp(-1.1, 0.9, k); return { pos: [1.5 + Math.sin(a) * 6, lerp(14, 11.5, k), -3.5 - Math.cos(a) * 6], look: [1.6, 0.3, -3.4] }; }, { fov: 62 })
    // S10 back in the section: ice and straw layers drop in
    .follow(T0(10), (t, u) => { const k = cr(u); return { pos: [lerp(4.6, 3.6, k), lerp(-3.6, 0.6, k), lerp(6.5, -1.5, k)], look: [0, lerp(-2.8, -1.2, k), CZ] }; }, { fov: 64 })
    // S11 trees sprout over the bank; north-facing door in the shade
    .follow(T0(11), (t, u) => { const k = cr(u), a = lerp(-0.7, 0.8, k), R = lerp(22, 17, k); return { pos: [2 + Math.sin(a) * R, lerp(10, 5.5, k), -3 - Math.cos(a) * R], look: [2, 1.5, -2] }; }, { fov: 62 })
    // S12 winter: low along the ice cutters on the frozen lake
    .follow(T0(12), (t, u) => { const k = cr(u); return { pos: [lerp(8.0, 7.0, k), lerp(2.6, 2.0, k), lerp(-90, -40, k)], look: [lerp(1, 0, k), 0.2, lerp(-80, -30, k)] }; }, { fov: 64 })
    // S13-S14 the gag: Gus conducting at the passage mouth, rammers behind
    .follow(T0(13), (t, u) => { const k = u, a = lerp(-0.95, 0.75, k), R = lerp(3.6, 2.6, k); return { pos: [0.25 + Math.cos(a) * R, lerp(1.4, 0.8, k), 0.2 + Math.sin(a) * R], look: [-0.1, 0.45, lerp(-0.1, 0.2, k)] }; }, { fov: 62 })
    // S15 wide section + the seasons wheeling above
    .follow(T0(15), (t, u) => { const k = cr(u), a = lerp(-0.7, 0.5, k), R = lerp(16, 13, k); return { pos: [Math.cos(a) * R + 2, lerp(4.5, 7.5, k), 1.5 + Math.sin(a) * R], look: [0, lerp(0.0, 1.5, k), 1.5] }; }, { fov: 60 })
    // S16 alongside the ice ship on the lake
    .follow(T0(16), (t, u) => { const k = cr(u), x = shipX(t), a = lerp(0.3, 1.5, k); return { pos: [x + Math.cos(a) * 15, lerp(3.0, 5.5, k), SHIPZ + Math.sin(a) * 15], look: [x, 3.0, SHIPZ] }; }, { fov: 62 })
    // S17 rise high over the landscape dotted with ice-house mounds
    .follow(T0(17), (t, u) => { const k = cr(u); return { pos: [lerp(14, 40, k), lerp(5, 120, k), lerp(-16, -110, k)], look: [lerp(2, 0, k), 0, lerp(-2, 90, k)] }; }, { fov: 64 })
    // S18 golden-hour orbit: mound, doorway, lake
    .follow(T0(18), (t, u) => { const k = cr(u), a = lerp(-1.1, 0.4, k), R = lerp(26, 20, k); return { pos: [2 + Math.sin(a) * R, lerp(9, 5.5, k), -2 - Math.cos(a) * R], look: [2, 1.8, -3] }; }, { fov: 58 })
    // S19 Gus on his stone by the entrance, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(19)) / (END - T0(19)))), cy = GFT.y + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GFT.x + dx * d, cy, GFT.z + dz * d], look: [GFT.x, cy, GFT.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.elec, wn.days, wn.cool, wn.four, wn.least, wn.dbl, wn.drain, wn.two9, wn.straw, wn.north, wn.ram, wn.once, wn.two15, wn.half, wn.n1500, T0(SN.reveal) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.dig + 0.1, type: 'thud' }, { t: wn.drain, type: 'ding' }, { t: wn.two9 + 0.6, type: 'thud' }, { t: wn.once, type: 'thud' }, { t: wn.n1500, type: 'ding' }, { t: T0(SN.reveal) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const passBoxes = [[2.25, 3.75, -8.95, -3.75], [0, 3.75, -5.25, -3.75], [-0.75, 0.75, -5.25, 0.1], [0.6, 5.4, -8.95, -8.6]];
  const blocked = (p, t) => {
    const cK = cutK(t);
    const inNotch = p.x > 0 && p.x < NX && Math.abs(p.z) < NZ;
    if (cK > 0.99 && inNotch) {
      if (p.y < NY + 0.4) return 'notch floor';
      if (p.x < 0.3) return 'section';
      if (p.y < 0.2 && (p.x > NX - 0.3 || Math.abs(p.z) > NZ - 0.3)) return 'notch wall';
    } else {
      let gy = p.z < SHORE ? LAKEY : 0;
      if (p.x < 0 || cK < 0.01) gy = Math.max(gy, bankY(p.x, p.z));
      if (cK > 0 && cK < 0.99 && inNotch && p.y < 0.4) return 'cut-sliding';
      if (p.y < gy + 0.4) return 'ground';
      if (cK < 0.01) for (const b of passBoxes) if (p.x > b[0] - 0.3 && p.x < b[1] + 0.3 && p.z > b[2] - 0.3 && p.z < b[3] + 0.3 && p.y < 3.4) return 'passage';
    }
    if (cK > 0.99 && p.x < 0.3 && p.x > -3 && Math.abs(p.z - CZ) < 3 && p.y < 3) return 'chamber';
    if (shed.visible && Math.abs(p.x - SHX) < 2.4 && Math.abs(p.z - SHZ) < 2.2 && p.y < 3) return 'shed';
    if (demo.visible && Math.abs(p.x + 18) < 3.6 && Math.abs(p.z + 8) < 1.6 && p.y < 3.2) return 'demo';
    if (ship.visible && Math.abs(p.x - ship.position.x) < 10 && Math.abs(p.z - SHIPZ) < 3.2 && p.y < 17) return 'ship';
    if (gus.visible && p.distanceTo(gus.position) < 0.9 * gus.scale.x) return 'gus';
    if (Math.abs(p.x - GS.x) < 0.8 && Math.abs(p.z - GS.z) < 0.8 && p.y < 0.9) return 'stone';
    for (const o of workers) if (o.p.visible && Math.hypot(p.x - o.x, p.z - o.z) < 0.8 && p.y < 2.2) return 'worker';
    const grow = t < T0(SN.trees) ? 0 : 1;
    for (const o of treeList) { if (o.grp === 'bank' && !grow) continue; if (Math.hypot(p.x - o.x, p.z - o.z) < o.h * 0.36 + 0.6 && p.y < o.y + o.h * 0.98 + 0.6) return 'tree'; }
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`georgian-ice-house: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`georgian-ice-house: camera check done, ${nBlk} blocked samples`);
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
      console.error(`georgian-ice-house: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
