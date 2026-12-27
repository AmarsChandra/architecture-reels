// Old Town of Ghadames — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { fm, mergeParts, arrow, V, pathLen, alongPath, flow, particles, dustCloud, donkey, withFollow, bandGuard, palmParts, palm } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const NX = i => (i + 1 < N ? T0(i + 1) : END);
  const inS = (t, i) => t >= T0(i) && t < NX(i);
  const W = words || [];
  const at = (re, a = 0) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  // ---------------- palette ----------------
  const MUD = [0xd4b086, 0xcba57a, 0xdcbb92, 0xc79f72, 0xd8b58c], WHITE = 0xf4f0e6, DARK = 0x4a3426, SAND = 0xe6cfa3, WOOD = 0x6b4a30;
  const waterM = kit.mat(0x4fb0d4, { unique: true, roughness: 0.2, metalness: 0.1, emissive: 0x0c3a52, emissiveIntensity: 0.45 });

  // ---------------- geometry helpers ----------------
  const UB = new THREE.BoxGeometry(1, 1, 1), HORN = new THREE.ConeGeometry(0.32, 0.95, 4);
  HORN.rotateY(Math.PI / 4);
  const Mx = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
  const pb = (L, [w, h, d], [x, y, z], c) => L.push({ g: UB, m: Mx(x, y + h / 2, z, w, h, d), c });   // y = bottom
  const horn = (L, x, y, z) => L.push({ g: HORN, m: Mx(x, y + 0.47, z), c: WHITE });

  // a Ghadames house block: mud walls, whitewashed top band, low parapet with corner "horns"
  function houseParts(L, cx, cz, w, d, h, R, { door = null, kitchen = true, parapet = 0.35, mud = null } = {}) {
    const col = mud ?? MUD[Math.floor(R() * MUD.length)];
    pb(L, [w, h, d], [cx, 0, cz], col);
    pb(L, [w + 0.06, 1.0, d + 0.06], [cx, h - 1.0, cz], WHITE);
    for (const s of [1, -1]) {
      pb(L, [w + 0.06, parapet, 0.3], [cx, h, cz + s * (d / 2 - 0.12)], WHITE);
      pb(L, [0.3, parapet, d + 0.06], [cx + s * (w / 2 - 0.12), h, cz], WHITE);
    }
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) horn(L, cx + sx * (w / 2 - 0.2), h + parapet, cz + sz * (d / 2 - 0.2));
    if (R() < 0.6) { horn(L, cx, h + parapet, cz + d / 2 - 0.2); horn(L, cx, h + parapet, cz - d / 2 + 0.2); }
    // doors / windows on the faces
    const faces = door ? [door] : ['+z', '-z', '+x', '-x'];
    for (const f of faces) {
      const off = (R() - 0.5) * (Math.min(w, d) - 2.4);
      if (f === '+z') { pb(L, [1.1, 2.1, 0.12], [cx + off, 0, cz + d / 2 + 0.04], WOOD); pb(L, [0.5, 0.5, 0.1], [cx - off * 0.6, h * 0.62, cz + d / 2 + 0.04], DARK); }
      if (f === '-z') { pb(L, [1.1, 2.1, 0.12], [cx + off, 0, cz - d / 2 - 0.04], WOOD); pb(L, [0.5, 0.5, 0.1], [cx - off * 0.6, h * 0.62, cz - d / 2 - 0.04], DARK); }
      if (f === '+x') pb(L, [0.1, 0.5, 0.5], [cx + w / 2 + 0.04, h * 0.62, cz + off], DARK);
      if (f === '-x') pb(L, [0.1, 0.5, 0.5], [cx - w / 2 - 0.04, h * 0.62, cz + off], DARK);
    }
    if (kitchen && R() < 0.45) { const kx = cx + (R() < 0.5 ? -1 : 1) * (w / 2 - 1.6), kz = cz + (R() < 0.5 ? -1 : 1) * (d / 2 - 1.6); pb(L, [2.4, 2.0, 2.4], [kx, h, kz], col); pb(L, [2.46, 0.6, 2.46], [kx, h + 1.4, kz], WHITE); pb(L, [0.8, 1.4, 0.1], [kx, h, kz + 1.24], WOOD); }
    if (R() < 0.35) pb(L, [2.2, 0.06, 1.4], [cx + (R() - 0.5) * 2, h + 0.01, cz + (R() - 0.5) * 2], [0xa8382c, 0x3f6fa8, 0xd9a23a, 0x2f6f4f][Math.floor(R() * 4)]);
  }

  // ---------------- key places ----------------
  const HW = 7, ROWZ = 4.7, AWH = 1.2, HH = 7.2, AX = 24.5;   // hero houses 7 m, rows at z = ±4.7, alley |z| < 1.2, roofs 7.2 m
  const HX = [-21, -14, -7, 0, 7, 14, 21];
  const SPR = [0, 30], CUP = [8.5, 27];                         // spring pool centre, copper cup
  const NEWT = [-250, -230];                                      // new town centre (north-west)

  // ---------------- ground, dunes ----------------
  const gMat = fm(kit, SAND);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), gMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  {
    const rD = rng(5), L = [], sph = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let n = 0; n < 70; n++) {
      const a = rD() * Math.PI * 2, r = 260 + rD() * 500, s = 40 + rD() * 90;
      L.push({ g: sph, m: Mx(Math.cos(a) * r, -1, Math.sin(a) * r, s, 8 + rD() * 22, s * (0.5 + rD() * 0.6), rD() * 3), c: [0xe3c391, 0xd9b47e, 0xebcd9d][n % 3] });
    }
    mergeParts(scene, L, { cast: false });
  }

  // ---------------- the old town (filler, merged in three rings so it can rise in waves) ----------------
  const R = rng(1986), rings = [[], [], []];
  const ROWS = [ROWZ]; for (let z = -ROWZ; z > -78; z -= HW) ROWS.push(z);
  for (let cx = -70; cx <= 70.01; cx += HW) for (const cz of ROWS) {
    const hero = Math.abs(cx) < AX && Math.abs(cz) < 8.3;
    if (hero) continue;
    if (R() < 0.05) continue;                       // the odd little square
    const edge = Math.abs(cx) > 55 || cz < -64;
    if (edge && R() < 0.35) continue;               // ragged outer edge
    const h = 6.2 + R() * 3.2 - (R() < 0.12 ? 2.4 : 0);
    const L = rings[Math.hypot(cx, cz) < 40 ? 0 : Math.hypot(cx, cz) < 62 ? 1 : 2];
    if (cz === ROWZ) pb(L, [HW + 0.02, h - 0.3, 2 * AWH + 0.04], [cx, 0, 0], MUD[Math.floor(R() * 5)]);   // alley continues covered beyond the hero stretch
    houseParts(L, cx, cz, HW + 0.02, HW + 0.02, h, R, { door: cz > 4 ? '+z' : null });
    if (R() < 0.06) palmParts(L, cx + 1, cz + 1, 9 + R() * 3, R() * 6, 0, h);   // palms poking out of small courts
  }
  const ringMeshes = rings.map(L => mergeParts(scene, L));
  // the outer town wall line of palms around the town (merged grove)
  const groveL = [];
  {
    const rP = rng(77);
    const okP = (x, z) => {
      if (x > -76 && x < 76 && z > -84 && z < 12) return false;     // town
      if (Math.hypot(x - SPR[0], z - SPR[1]) < 14) return false;     // spring plaza
      if (Math.abs(x) < 4 && z > 36 && z < 150) return false;        // main canal
      if (z > 10 && z < 24 && Math.abs(x) < 40) return false;        // south plaza
      if (Math.abs(x - z * 0.62 - 6) < 7 && z > 16 && z < 160) return false; // hook flight corridor
      return true;
    };
    for (let n = 0; n < 900 && groveL.length < 330 * 12; n++) {
      const a = rP() * Math.PI * 2, r = 70 + Math.pow(rP(), 1.4) * 140;
      const x = Math.cos(a) * r * 1.15, z = Math.sin(a) * r * 0.95 + 20;
      if (!okP(x, z)) continue;
      if (z < -40 && rP() < 0.6) continue;                            // thinner on the desert side
      palmParts(groveL, x, z, 7 + rP() * 6, rP() * 6, (rP() - 0.5) * 0.15);
    }
    mergeParts(scene, groveL);
  }
  // gardens south of the spring: low mud walls + crop patches
  {
    const L = [], rG = rng(9);
    for (let gx = -60; gx < 60; gx += 15) for (let gz = 44; gz < 140; gz += 14) {
      if (Math.abs(gx + 7.5) < 6) continue;
      const cx = gx + 7.5, cz = gz + 7;
      for (const s of [1, -1]) { pb(L, [14, 0.9, 0.4], [cx, 0, cz + s * 6.8], 0xc9a273); pb(L, [0.4, 0.9, 14], [cx + s * 7.3, 0, cz], 0xc9a273); }
      for (let k = 0; k < 3; k++) pb(L, [3.6, 0.35, 10], [cx - 4.5 + k * 4.5, 0, cz], [0x7fae4a, 0x96bf55, 0x6a9a3e][(k + Math.floor(rG() * 3)) % 3]);
    }
    mergeParts(scene, L);
  }

  // ---------------- hero houses (individual groups so they can slide) ----------------
  const heroes = [];
  const RH = rng(67);
  HX.forEach((x, i) => [-1, 1].forEach(row => {
    const g = new THREE.Group(); scene.add(g);
    const final = new THREE.Vector3(x, 0, row * ROWZ);
    const spread = new THREE.Vector3(x * 2.5 + (RH() - 0.5) * 6, 0, row * (13 + RH() * 6) + (RH() - 0.5) * 4);
    const rec = { g, final, spread, row, i, cut: x === 0 && row === 1 };
    if (!rec.cut) {
      const L = []; houseParts(L, 0, 0, HW + 0.02, HW + 0.02, HH, RH, { door: row < 0 ? '+z' : '-z', kitchen: false });
      // spread-out phase: every house needs a door on its outside face too
      pb(L, [1.1, 2.1, 0.12], [1.5, 0, row * -1 * -(HW / 2 + 0.04)], WOOD);
      rec.mesh = mergeParts(g, L); rec.mesh.material = rec.mesh.material.clone();
    }
    heroes.push(rec);
  }));
  const CH = heroes.find(h => h.cut).g;
  // desert scrub between the spread-out houses (only before the town is packed)
  const scrub = (() => { const rr = rng(54), L = [], rock = new THREE.IcosahedronGeometry(0.6, 0), bush = new THREE.IcosahedronGeometry(0.8, 0);
    for (let k = 0; k < 700; k++) { const x = (rr() - 0.5) * 130, z = (rr() - 0.5) * 70 + 4; if (heroes.some(h => Math.abs(h.spread.x - x) < 5 && Math.abs(h.spread.z - z) < 5)) continue; if (Math.hypot(x - SPR[0], z - SPR[1]) < 8) continue; const b = rr() < 0.6;
      L.push({ g: b ? bush : rock, m: Mx(x, 0.2, z, 0.5 + rr() * 1.1, 0.4 + rr() * 0.7, 0.5 + rr() * 1.1, rr() * 6), c: b ? [0x6f9a45, 0x88ad55, 0x5d8a3a][k % 3] : [0xc9a87e, 0xb8956a][k % 2] }); }
    return mergeParts(scene, L); })();     // the cutaway house group (row +z, x = 0); its front faces +z

  // ---------------- the cutaway house ----------------
  const mudM = fm(kit, 0xd0ab80), whiteM = fm(kit, WHITE), woodM = fm(kit, WOOD), darkM = fm(kit, DARK);
  const T = 0.8, IN = HW / 2 - T;   // wall thickness, inner half-width 2.7
  kit.box(CH, [HW, HH, T], 0, [0, 0, -HW / 2 + T / 2], { material: mudM });                 // back (alley) wall
  kit.box(CH, [T, HH, HW], 0, [-HW / 2 + T / 2, 0, 0], { material: mudM });                 // left
  kit.box(CH, [T, HH, HW], 0, [HW / 2 - T / 2, 0, 0], { material: mudM });                  // right
  kit.box(CH, [HW + 0.06, 1.0, HW + 0.06], 0, [0, HH - 1, -0.0], { material: whiteM }).visible = false;
  kit.box(CH, [2 * IN, 0.1, 2 * IN], 0, [0, 0, 0], { material: fm(kit, 0xb8946a) });                     // ground floor
  kit.box(CH, [HW - 0.02, 0.4, HW - 0.02], 0, [0, 3.2, 0], { material: fm(kit, 0xa8835c) });            // first floor slab
  const roofM = fm(kit, 0xd8b88e);
  kit.box(CH, [3, 0.4, HW], 0, [-2, 6.8, 0], { material: roofM }); kit.box(CH, [3, 0.4, HW], 0, [2, 6.8, 0], { material: roofM });
  kit.box(CH, [1, 0.4, 3], 0, [0, 6.8, 2], { material: roofM }); kit.box(CH, [1, 0.4, 3], 0, [0, 6.8, -2], { material: roofM });
  const holeCover = kit.box(CH, [1.3, 0.12, 1.3], 0, [0, HH, 0], { material: woodM });
  // white band + parapet + horns
  for (const s of [1, -1]) {
    kit.box(CH, [HW + 0.06, 0.35, 0.3], 0, [0, HH, s * (HW / 2 - 0.12)], { material: whiteM });
    kit.box(CH, [0.3, 0.35, HW + 0.06], 0, [s * (HW / 2 - 0.12), HH, 0], { material: whiteM });
    kit.box(CH, [0.06, 1.0, HW], 0, [s * (HW / 2 + 0.01), HH - 1, 0], { material: whiteM });
  }
  kit.box(CH, [HW, 1.0, 0.06], 0, [0, HH - 1, -HW / 2 - 0.01], { material: whiteM });
  { const L = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) horn(L, sx * (HW / 2 - 0.2), HH + 0.35, sz * (HW / 2 - 0.2)); horn(L, 0, HH + 0.35, -HW / 2 + 0.2); mergeParts(CH, L); }
  // front wall (removable for the doll-house cut)
  const frontWall = new THREE.Group(); CH.add(frontWall);
  kit.box(frontWall, [HW, HH, T], 0, [0, 0, HW / 2 - T / 2], { material: mudM });
  kit.box(frontWall, [HW + 0.06, 1.0, 0.06], 0, [0, HH - 1, HW / 2 + 0.01], { material: whiteM });
  kit.box(frontWall, [1.2, 2.2, 0.12], 0, [-1.4, 0, HW / 2 + 0.03], { material: woodM });
  kit.box(frontWall, [0.5, 0.5, 0.1], 0, [1.6, 4.6, HW / 2 + 0.03], { material: darkM });
  // brick courses on the cut ends of the side walls (thickness reads in close-up)
  for (const s of [1, -1]) for (let y = 0.45; y < HH; y += 0.45) kit.box(CH, [T + 0.02, 0.05, 0.03], 0, [s * (HW / 2 - T / 2), y, HW / 2 + 0.005], { material: fm(kit, 0x9c7a55) });
  // stairs in the ground floor corner
  for (let k = 0; k < 8; k++) kit.box(CH, [1.0, 0.4 * (k + 1), 0.45], 0, [IN - 0.5, 0, -IN + 0.2 + k * 0.45], { material: fm(kit, 0xc29a6c) });
  // storeroom: jars, sacks, baskets of dates
  const jarM = fm(kit, 0xa8643c), sackM = fm(kit, 0xd9c49a), dateM = fm(kit, 0x6a2e1c);
  for (const [x, z, s] of [[-2.0, -2.0, 1], [-1.0, -2.1, 0.85], [-2.1, -0.9, 0.9], [-0.1, -2.1, 0.75], [-2.1, 0.3, 0.8]]) {
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), jarM); j.scale.set(s, s * 1.3, s); j.position.set(x, 0.55 * s + 0.1, z); j.castShadow = true; CH.add(j);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.2 * s, 0.25, 8), jarM); nk.position.set(x, 1.15 * s + 0.12, z); CH.add(nk);
  }
  for (const [x, z] of [[0.8, -2.2], [1.5, -2.1], [-2.2, 1.4]]) { const sk = kit.box(CH, [0.6, 0.7, 0.5], 0, [x, 0.1, z], { material: sackM }); sk.rotation.y = x; }
  for (const [x, z] of [[-0.6, 1.0], [0.3, 1.2]]) { kit.box(CH, [0.7, 0.35, 0.7], 0, [x, 0.1, z], { material: fm(kit, 0x9a7a4a) }); kit.box(CH, [0.6, 0.12, 0.6], 0, [x, 0.45, z], { material: dateM }); }
  kit.box(CH, [0.15, 3.0, 0.15], 0, [-1.0, 0.1, -1.0], { material: woodM });   // palm-trunk post
  // family room: rugs, cushions, low table, wall niches, mirrors, copper pots
  kit.box(CH, [3.6, 0.04, 3.0], 0, [0, 3.6, -0.3], { material: fm(kit, 0xa8382c) });
  kit.box(CH, [2.8, 0.05, 2.2], 0, [0, 3.61, -0.3], { material: fm(kit, 0xe0a83a) });
  for (const [x, z, r] of [[-2.2, -1.2, 0], [-2.2, 0.6, 0], [2.2, -1.2, 0], [-0.6, -2.3, 1.57], [0.8, -2.3, 1.57]]) { const c = kit.box(CH, [0.55, 0.35, 1.3], 0, [x, 3.6, z], { material: fm(kit, [0x3f6fa8, 0x2f6f4f, 0xd9a23a][Math.abs(Math.round(x + z)) % 3]) }); c.rotation.y = r; }
  kit.box(CH, [0.9, 0.3, 0.9], 0, [-1.2, 3.6, -1.9], { material: woodM });
  const potM = kit.mat(0xd97a3a, { unique: true, metalness: 0.6, roughness: 0.35 });
  for (const [x, y, z] of [[-1.6, 5.6, -IN + 0.15], [-0.9, 5.4, -IN + 0.15], [1.2, 5.6, -IN + 0.15]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), potM); p.position.set(x, y, z); CH.add(p); }
  const mirrorM = kit.mat(0xcfe8f5, { unique: true, metalness: 0.7, roughness: 0.1, emissive: 0x334455, emissiveIntensity: 0.3 });
  const mirrors = [];
  for (const [x, z, ry] of [[-IN + 0.08, -0.8, Math.PI / 2], [IN - 0.08, 0.4, -Math.PI / 2], [0.3, -IN + 0.08, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.05), mirrorM); m.position.set(x, 5.2, z); m.rotation.y = ry; CH.add(m); mirrors.push(m); }
  for (const [x, z, ry] of [[-IN + 0.07, 1.5, Math.PI / 2], [IN - 0.07, -1.4, -Math.PI / 2]]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.05), darkM); n.position.set(x, 4.4, z); n.rotation.y = ry; CH.add(n); }
  // interior wall finish: a dark "gloomy" layer and the white lime plaster that rises over it
  const gloomM = fm(kit, 0x5a3e2c), plasterM = kit.mat(0xfbf8f0, { unique: true, roughness: 0.75, emissive: 0xfff4dc, emissiveIntensity: 0 });
  const plasters = [];
  const panel = (y0, h, k) => {
    const defs = [[0, -IN + 0.02, 0, 2 * IN], [-IN + 0.02, 0, Math.PI / 2, 2 * IN], [IN - 0.02, 0, -Math.PI / 2, 2 * IN]];
    defs.forEach(([x, z, ry, w], j) => {
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gloomM); gl.position.set(x, y0 + h / 2, z); gl.rotation.y = ry; gl.receiveShadow = true; CH.add(gl);
      const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
      const pm = new THREE.Mesh(geo, plasterM); pm.receiveShadow = true;
      const off = 0.015; pm.position.set(x + (j === 1 ? off : j === 2 ? -off : 0), y0, z + (j === 0 ? off : 0)); pm.rotation.y = ry; CH.add(pm);
      plasters.push({ m: pm, k: k + j * 0.12 });
    });
  };
  panel(0.1, 3.1, 0.3); panel(3.6, 3.2, 0);
  // the people at home
  const family = [kit.person(CH, [-1.6, 3.6, -0.6], 0.85), kit.person(CH, [1.6, 3.6, -1.0], 0.85)];
  family.forEach(p => { p.children[0].scale.y = 0.7; p.children[0].position.y = 0.45; p.children[1].position.y = 1.1; });
  // roof-hole sunbeam + bright patch + bounce light
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1, 3.2, 1), beamM); beam.position.set(0.25, 5.2, 0.15); beam.rotation.set(0.08, 0, -0.12); CH.add(beam);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false })); patch.rotation.x = -Math.PI / 2; patch.position.set(0.45, 3.67, 0.3); CH.add(patch);
  const bounce = new THREE.PointLight(0xfff0d0, 0, 12, 1.4); bounce.position.set(0, 5.0, 0.6); CH.add(bounce);

  // ---------------- covered alley: rooms built over it ----------------
  const alleyFloorM = kit.mat(0xdcc196, { unique: true, emissive: 0xff6a20, emissiveIntensity: 0 });
  const alleyFloor = new THREE.Mesh(new THREE.PlaneGeometry(2 * AX, 2 * AWH + 0.2), alleyFloorM); alleyFloor.rotation.x = -Math.PI / 2; alleyFloor.position.y = 0.02; alleyFloor.receiveShadow = true; scene.add(alleyFloor);
  // alley ends closed by filler; benches along the walls (built-in mud seats)
  const alleyBits = new THREE.Group(); scene.add(alleyBits);
  for (const s of [1, -1]) for (let x = -22; x < 22; x += 9.5) kit.box(alleyBits, [3.2, 0.45, 0.45], 0, [x + (s > 0 ? 3 : 0), 0, s * (AWH - 0.22)], { material: fm(kit, 0xc9a273) });
  const SEGS = [[-24.5, -15.5], [-14.3, -6.3], [-5.3, 4.7], [5.7, 13.7], [14.9, 24.5]];
  const GAPS = [-14.9, -5.8, 5.2, 14.3];
  const bridges = SEGS.map(([a, b], k) => {
    const g = new THREE.Group(); scene.add(g);
    const w = b - a, cx = (a + b) / 2, L = [];
    pb(L, [w, HH - 3.4, 2 * AWH + 0.3], [0, 3.4, 0], MUD[k % MUD.length]);
    pb(L, [w + 0.04, 1.0, 2 * AWH + 0.36], [0, HH - 1.0, 0], WHITE);
    for (let x = -w / 2 + 0.4; x < w / 2; x += 0.75) L.push({ g: UB, m: Mx(x, 3.3, 0, 0.22, 0.22, 2 * AWH + 0.3), c: 0x5b3f28 });   // palm-trunk beams underneath
    const m = mergeParts(g, L); g.position.set(cx, 0, 0); g.userData.k = k; return g;
  });
  const shaftM = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const shafts = GAPS.map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, HH, 2.2), shaftM); m.position.set(x - 0.6, HH / 2, -0.3); m.rotation.set(0.12, 0, 0.18); scene.add(m); return m; });

  // ---------------- spring, canals, the copper cup ----------------
  const springG = new THREE.Group(); scene.add(springG);
  { const rim = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.8, 0.7, 24), fm(kit, 0xcdb48c)); rim.position.set(SPR[0], 0.35, SPR[1]); rim.castShadow = rim.receiveShadow = true; springG.add(rim);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(5.7, 5.7, 0.1, 24), waterM); w.position.set(SPR[0], 0.68, SPR[1]); springG.add(w); }
  const ripples = [0, 1, 2].map(k => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 24), new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.6, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.set(SPR[0], 0.75, SPR[1]); springG.add(r); return r; });
  // canal network: main canal south, three pairs of branches; each branch gets a turn
  const CAN = [[[0, 36], [0, 140]]];
  const BR = [55, 80, 105].flatMap(z => [[[0, z], [-48, z]], [[0, z], [48, z]]]);
  const canalStrips = [];
  const canalLine = ([a, b], wide) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, ry = Math.atan2(dx, dz);
    const t = new THREE.Mesh(new THREE.BoxGeometry(wide + 0.8, 0.5, len), fm(kit, 0xbfa07a)); t.position.set(cx, 0.25, cz); t.rotation.y = ry; t.receiveShadow = true; springG.add(t);
    const m = kit.mat(0x4fb0d4, { unique: true, roughness: 0.2, emissive: 0x0c3a52, emissiveIntensity: 0.45 });
    const w = new THREE.Mesh(new THREE.BoxGeometry(wide, 0.1, len), m); w.position.set(cx, 0.52, cz); w.rotation.y = ry; springG.add(w);
    return { w, m };
  };
  CAN.forEach(c => canalLine(c, 1.4));
  BR.forEach(c => canalStrips.push(canalLine(c, 0.9)));
  const flowPaths = [[V(0, 0.7, 36), V(0, 0.7, 140)], ...BR.map(([a, b]) => [V(a[0], 0.65, a[1]), V(b[0], 0.65, b[1])])];
  const canalFlow = flow(kit, scene, [flowPaths[0]], 140, { speed: 7, size: 0.22, jitter: 0.35, seed: 3 });
  const branchFlows = BR.map((b, k) => flow(kit, scene, [flowPaths[k + 1]], 70, { speed: 6, size: 0.2, jitter: 0.25, seed: 10 + k }));
  // gates at each branch mouth
  const gates = BR.map(([a, b]) => { const g = kit.box(springG, [0.12, 1.0, 1.4], 0, [a[0] + Math.sign(b[0]) * 1.4, 0.4, a[1]], { material: woodM }); return g; });
  // the copper cup on its stand + basin + knot frond + attendant
  const cupG = new THREE.Group(); cupG.position.set(CUP[0], 0, CUP[1]); scene.add(cupG);
  kit.box(cupG, [1.8, 0.5, 1.8], 0, [0, 0, 0], { material: fm(kit, 0xc9a273) });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.35, 18), fm(kit, 0xbfa07a)); basin.position.set(0, 0.67, 0); cupG.add(basin);
  const basinW = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.05, 18), waterM); basinW.position.set(0, 0.83, 0); cupG.add(basinW);
  for (const s of [1, -1]) kit.box(cupG, [0.12, 2.6, 0.12], 0, [s * 0.75, 0.5, 0], { material: woodM });
  kit.box(cupG, [1.7, 0.12, 0.12], 0, [0, 3.0, 0], { material: woodM });
  const cupHang = new THREE.Group(); cupHang.position.set(0, 2.1, 0); cupG.add(cupHang);
  const cupMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kit.mat(0xc96a2c, { unique: true, metalness: 0.75, roughness: 0.3, side: THREE.DoubleSide }));
  cupMesh.material.side = THREE.DoubleSide; cupMesh.castShadow = true; cupHang.add(cupMesh);
  const cupW = new THREE.Mesh(new THREE.CircleGeometry(0.46, 18), waterM); cupW.rotation.x = -Math.PI / 2; cupHang.add(cupW);
  for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 4), darkM); r.position.set(s * 0.45, 0.42, 0); r.rotation.z = s * 0.45; cupHang.add(r); }
  const drops = particles(kit, scene, s => rng(s), 120, 0x7fd0f0, { gravity: -9.8 });
  for (let tt = T0(12) - 0.2; tt < T1(12) + 1; tt += 0.13) drops.userData.add({ t0: tt, p: [CUP[0], 1.55, CUP[1]], dir: [0, -1, 0], n: 1, speed: 0.4, spread: 0.02, life: 0.6, size: 0.12, floor: 0.8 });
  const frond = new THREE.Group(); frond.position.set(CUP[0] + 1.3, 0, CUP[1] + 0.4); scene.add(frond);
  kit.box(frond, [0.08, 2.4, 0.08], 0, [0, 0, 0], { material: fm(kit, 0x7a8a3a) });
  const knots = []; for (let k = 0; k < 8; k++) { const kn = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), fm(kit, 0x5a4a20)); kn.position.set(0, 0.7 + k * 0.2, 0); kn.visible = false; frond.add(kn); knots.push(kn); }
  const keeper = kit.person(scene, [CUP[0] + 1.7, 0, CUP[1] - 0.6]);
  keeper.rotation.y = -0.6;

  // ---------------- new town on the horizon + road + cars ----------------
  {
    const L = [], rN = rng(44);
    for (let x = -60; x <= 60; x += 14) for (let z = -50; z <= 50; z += 14) {
      if (rN() < 0.2) continue;
      const h = 10 + rN() * 22;
      pb(L, [10, h, 9], [NEWT[0] + x, 0, NEWT[1] + z], [0xe8e2d6, 0xd9d2c4, 0xefe9dd][Math.floor(rN() * 3)]);
      for (let y = 2; y < h - 1; y += 3) pb(L, [10.05, 0.8, 4], [NEWT[0] + x, y, NEWT[1] + z], 0x7d8ea0);
    }
    pb(L, [10, 0.05, 2000], [NEWT[0] + 80, 0.02, 0], 0x6a6a6a);   // highway north-south past the new town
    mergeParts(scene, L);
    const ax = -70, az = -20, bx = NEWT[0] + 80, bz = NEWT[1], dx = bx - ax, dz = bz - az;
    const road = new THREE.Mesh(new THREE.BoxGeometry(9, 0.06, Math.hypot(dx, dz)), fm(kit, 0x707070));
    road.rotation.y = Math.atan2(dx, dz); road.position.set((ax + bx) / 2, 0.03, (az + bz) / 2); road.receiveShadow = true; scene.add(road);
  }
  const cars = [0, 1, 2, 3, 4].map(k => kit.car(scene, [0, 0, 0], style.PALETTE.cars[k], 0));
  const camels = [0, 1, 2].map(k => donkey(kit, scene, k));

  // ---------------- hook props: thermometer, hero palms ----------------
  const therm = new THREE.Group(); therm.position.set(6, 0, 15); scene.add(therm);
  { const glass = kit.mat(0xffffff, { unique: true, roughness: 0.2, transparent: true, opacity: 0.55 });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 10, 16), glass); tube.position.y = 6.2; therm.add(tube);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), fm(kit, 0xe8402f)); bulb.position.y = 1.3; therm.add(bulb);
    for (let k = 0; k < 9; k++) kit.box(therm, [0.6, 0.08, 0.1], 0, [0.75, 2.5 + k * 1.05, 0], { material: darkM });
    kit.box(therm, [3.2, 0.5, 3.2], 0, [0, 0, 0], { material: fm(kit, 0xc9a273) }); }
  const thermFill = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1, 12), fm(kit, 0xe8402f)); thermFill.geometry.translate(0, 0.5, 0); thermFill.position.y = 2.2; therm.add(thermFill);
  const heroPalms = [];
  { const rr = rng(31); for (let k = 0; k < 34; k++) { const z = 34 + k * 5.2 + rr() * 2, x = z * 0.62 + 6 + (k % 2 ? 1 : -1) * (4.2 + rr() * 2.5); heroPalms.push(palm(scene, x, z, 5.5 + rr() * 5, k)); } }
  { const rr = rng(32), L = [], rock = new THREE.IcosahedronGeometry(0.6, 0), bush = new THREE.IcosahedronGeometry(0.8, 0);
    for (let k = 0; k < 420; k++) { const z = 26 + rr() * 200, x = z * 0.62 + 6 + (rr() - 0.5) * 22; if (Math.abs(x - z * 0.62 - 6) < 1.6) continue; const b = rr() < 0.55;
      L.push({ g: b ? bush : rock, m: Mx(x, 0.2, z, 0.6 + rr(), 0.4 + rr() * 0.6, 0.6 + rr(), rr() * 6), c: b ? [0x6f9a45, 0x88ad55, 0x5d8a3a][k % 3] : [0xc9a87e, 0xb8956a][k % 2] }); }
    mergeParts(scene, L); }
  [[-9, 18], [-16, 24], [-26, 15], [-34, 28]].forEach(([x, z], k) => heroPalms.push(palm(scene, x, z, 8 + k % 3, 20 + k)));

  // ---------------- people ----------------
  const walkers = [];
  const walker = (path, speed, phase, opts = {}) => {
    const p = opts.woman ? woman(opts.color) : kit.person(scene, [0, 0, 0]);
    const len = pathLen(path); walkers.push({ p, path, len, speed, phase, when: opts.when || (() => true) }); return p;
  };
  function woman(color) {
    const p = kit.person(scene, [0, 0, 0]);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 8), fm(kit, color)); sh.position.y = 0.8; sh.castShadow = true; p.add(sh);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), fm(kit, color)); hd.position.y = 1.55; p.add(hd);
    return p;
  }
  // naive phase: people trudging across the hot sand
  const naiveT = t => t >= T0(1) && t < T0(3);
  walker([V(-30, 0, 4), V(30, 0, 2)], 1.3, 0, { when: naiveT });
  walker([V(25, 0, -3), V(-25, 0, -6)], 1.1, 4, { when: naiveT });
  walker([V(8, 0, 20), V(14, 0, -20)], 1.2, 9, { when: naiveT });
  // alley walkers
  const alleyT = t => t >= T0(4) && t < T0(7);
  walker([V(24, 0, 0.75), V(-24, 0, 0.75)], 1.3, 18, { when: alleyT });
  walker([V(-24, 0, -0.75), V(24, 0, -0.75)], 1.2, 25, { when: alleyT });
  walker([V(24, 0, -0.7), V(-24, 0, -0.7)], 1.0, 6, { when: alleyT });
  walker([V(-24, 0, 0.7), V(24, 0, 0.7)], 1.4, 31, { when: alleyT });
  // rooftop network walkers (women)
  const ROUTE = [V(-24, HH + 0.02, 4.7), V(-10.5, HH + 0.02, 4.7), V(-10.5, HH + 0.02, -4.7), V(10.5, HH + 0.02, -4.7), V(10.5, HH + 0.02, 4.7), V(24, HH + 0.02, 4.7)];
  const roofT = t => t >= T0(10) && t < T0(11) || inS(t, 14);
  [[0xffffff, 0], [0xc0392b, 11], [0xf2c14e, 22], [0x3f6fa8, 33], [0xffffff, 44]].forEach(([c, ph]) => walker(ROUTE, 1.6, ph, { woman: true, color: c, when: roofT }));
  // plaza / gardens folk
  walker([V(-20, 0, 18), V(20, 0, 20)], 1.1, 3, { when: t => inS(t, 12) || inS(t, 0) });
  walker([V(12, 0, 40), V(12, 0, 70)], 1.0, 7, { when: t => inS(t, 12) });
  const _p = new THREE.Vector3(), _tan = new THREE.Vector3();
  function updWalkers(t) {
    for (const w of walkers) {
      const v = w.when(t); w.p.visible = v; if (!v) continue;
      const d = (w.phase + t * w.speed) % (2 * w.len), fw = d < w.len;
      alongPath(w.path, fw ? d : 2 * w.len - d, _p, _tan);
      w.p.position.copy(_p); w.p.position.y += Math.abs(Math.sin(t * 7 + w.phase)) * 0.06;
      w.p.rotation.y = Math.atan2(_tan.x, _tan.z) + (fw ? 0 : Math.PI);
    }
  }

  // ---------------- rooftop route tiles ----------------
  const tileM = kit.mat(0xffd36a, { unique: true, emissive: 0xffb02e, emissiveIntensity: 0.9 });
  const tiles = []; { const len = pathLen(ROUTE); for (let d = 0.5; d < len; d += 1.3) { const p = alongPath(ROUTE, d, new THREE.Vector3()); const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.85), tileM); m.position.copy(p); m.position.y += 0.02; m.visible = false; scene.add(m); tiles.push({ m, u: d / len }); } }
  const ladders = [];   // little steps over the low parapets
  // ---------------- sun arrows (naive phase) + heat arrows (mud brick) ----------------
  const sunArrows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => arrow(kit, scene, 0xffb020, 0.75));
  const heatArrows = [0, 1, 2].map(() => arrow(kit, scene, 0xff5a2a, 0.2));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const GUSF = V(-5.2, HH + 0.35, -ROWZ + HW / 2 - 0.12);   // finale perch: south parapet of the row-A house at x = -7

  // ---------------- particles: heat shimmer + dust ----------------
  const shimmer = dustCloud(scene, 1500, 24, 0.15, 0xfff2d6); shimmer.material.opacity = 0.55;
  const dust = dustCloud(scene, 900, 34, 0.2, 0xe8c99a);
  const motes = dustCloud(scene, 300, 6, 0.05, 0xfff6d8); motes.material.opacity = 0.9;

  // ---------------- HUD labels (pinned to the frame, clear of the caption band) ----------------
  const HUD = [];
  const hud = (o, fx, fy, frac) => { HUD.push({ o, fx, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const L = (txt, fy, frac, opt = {}) => hud(kit.label(scene, txt, [0, 0, 0], 4, opt), 0, fy, frac);
  const TOP = 0.72, BOT = -0.68, HOT = { color: '#ffd2c0' }, COOL = { color: '#d2f0ff' }, GOLD = { color: '#ffe6a8' };
  const lSahara = L('SAHARA OASIS', TOP, 0.075), l40 = L('40 °C +', BOT, 0.11, HOT);
  const lPlanA = L('PLAN A: SPREAD OUT', TOP, 0.065);
  const lBake = L('SUN ON EVERY WALL', TOP, 0.065, HOT);
  const lPack = L('WALL TO WALL', TOP, 0.08), lShade = L('HOUSES SHADE EACH OTHER', BOT, 0.055, COOL);
  const lHotAlley = L('BLAZING ALLEY', TOP, 0.08, HOT);
  const lCovered = L('COVERED STREETS', TOP, 0.075, COOL);
  const lShafts = L('LIGHT SHAFTS', TOP, 0.085, GOLD);
  const lGloom = L('HOT + GLOOMY', TOP, 0.085, HOT);
  const lMud = L('THICK MUD BRICK', TOP, 0.075), lLime = L('WHITE LIME PLASTER', BOT, 0.065);
  const lStore = L('STOREROOMS BELOW', BOT, 0.065), lHole = L('ROOF HOLE, MAX 1 M²', TOP, 0.075, GOLD);
  const lRoofs = L('ROOFTOP STREETS', TOP, 0.08, GOLD);
  const lSpring = L('ONE SPRING, MANY TURNS', TOP, 0.06, COOL), lCup = L('1 CUP ≈ 3 MIN', BOT, 0.09, COOL);
  const lHeritage = L('WORLD HERITAGE', TOP, 0.08), l1986 = L('1986', BOT, 0.11);
  const title = L('GHADAMES OLD TOWN', 0.74, 0.07), sub = L('Pearl of the Desert · Libya', -0.7, 0.055, GOLD);
  const showHud = (o, t, a, b) => { const v = a != null && t >= a && t < b; o.visible = v; o.userData.k = v ? Math.max(0.001, prog(t, a, 0.45, ease.back)) : 0; };
  const pop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };
  const bPhew = kit.bubble(scene, 'Phew!', [0, 0, 0], 1.0);
  const bDark = kit.bubble(scene, 'Who turned off the sun?', [0, 0, 0], 0.85);
  const bThanks = kit.bubble(scene, 'Thank you, thank you!', [0, 0, 0], 0.45);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.75);
  const BUBS = [bPhew, bDark, bThanks, bNext]; BUBS.forEach(b => (b.visible = false));

  const focusSun = (x, z, k) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * k, 200 - 140 * k, z + 140); };
  const iWord = (re, i, d = 1.0) => at(re, T0(i)) ?? T0(i) + d;
  const t40 = at(/^(40|forty)/i) ?? 3.2, t3min = iWord(/^(3|three)$/i, 12, 6), t1986 = iWord(/^(1986|nineteen)/i, 13, 4), t1m = iWord(/^(1|one)$/i, 9, 5.5);

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(14) - 0.3, 1.6);
    setGolden(gk);
    const fx = inS(t, 12) ? 0 : inS(t, 13) ? -60 : 0, fz = inS(t, 12) ? 50 : inS(t, 13) ? -80 : 0;
    focusSun(fx, fz, gk);

    // S0 town site empty, S1 spread houses pop in, S3 they slide together and the town rises around them
    const packK = prog(t, T0(3) + 0.2, Math.min(2.6, D(3) - 0.6), ease.inOut);
    heroes.forEach((h, n) => {
      const ap = T0(1) + 0.25 + (n % 7) * 0.12 + (n > 6 ? 0.06 : 0);
      const k = t < T0(1) ? 0 : prog(t, ap, 0.5, ease.back);
      const kk = clamp((packK - (n % 7) * 0.03) / 0.82);
      h.g.position.copy(h.spread).lerp(h.final, ease.inOut(kk));
      h.g.scale.set(1, Math.max(0.001, k), 1); h.g.visible = k > 0.001;
      if (h.mesh) { const glow = (t >= T0(2) && t < T0(3)) ? prog(t, T0(2) + 0.4, 1.8) : (t >= T0(3) ? Math.max(0, 1 - prog(t, T0(3), 1.2)) * 1 : 0); h.mesh.material.emissive.setHex(0xff4a10); h.mesh.material.emissiveIntensity = glow * (0.35 + 0.08 * Math.sin(t * 9 + n)); }
    });
    ringMeshes.forEach((m, k) => { const r = t < T0(3) ? 0 : prog(t, T0(3) + 0.9 + k * 0.45, 1.1, ease.out); m.scale.y = Math.max(0.001, r); m.visible = r > 0.001; });
    const packed = t >= T0(3) + 0.2 + Math.min(2.6, D(3) - 0.6);
    alleyFloor.visible = packed; alleyBits.visible = packed; scrub.visible = t < T0(3) + 1.0;

    // S5 rooms drop over the alley, floor cools; S6 shafts
    bridges.forEach((b, k) => {
      const ap = T0(5) + 1.2 + k * 0.35, kk = t < T0(5) ? 0 : prog(t, ap, 0.55, ease.in);
      b.visible = kk > 0.001; b.position.y = lerp(14, 0, kk);
      if (Math.abs(t - (ap + 0.55)) < 0.02) {} // landing moment (sfx added below)
    });
    const covered = prog(t, T0(5) + 1.5, 2.2);
    alleyFloorM.emissive.setHex(covered < 0.5 ? 0xff6a20 : 0x2b6a9a);
    const hotK = t < T0(4) ? 0 : prog(t, T0(4) + 0.2, 1.2);
    alleyFloorM.emissiveIntensity = covered < 0.5 ? hotK * (0.45 + 0.08 * Math.sin(t * 8)) * (1 - covered * 2) : (covered - 0.5) * 0.35;
    shaftM.opacity = t >= T0(5) + 3.0 ? 0.28 * prog(t, T0(5) + 3.0, 1.0) * (1 + 0.15 * Math.sin(t * 3)) : 0;
    shafts.forEach(s => (s.visible = shaftM.opacity > 0.005 && t < T0(7)));

    // doll-house cut for the interior beats + Gus gag
    const doll = (t >= T0(7) && t < T0(10)) || inS(t, 11);
    frontWall.visible = !doll;
    const holeOpen = prog(t, T0(9) + 0.5, 1.0);
    holeCover.position.x = t < T0(9) ? 0 : lerp(0, 1.6, holeOpen);
    const beamK = (t >= T0(9) && t < T0(10)) ? holeOpen : inS(t, 11) ? 1 : 0;
    const spot = inS(t, 11) ? 1 + 0.6 * prog(t, T0(11) + 1.0, 0.8) : 1;
    beamM.opacity = 0.32 * beamK * spot; patch.material.opacity = 0.75 * beamK; beam.visible = patch.visible = beamK > 0.01;
    const plasterK = t < T0(8) ? 0 : 1;
    plasters.forEach(p => { const k = t < T0(8) ? 0 : (t >= NX(8) ? 1 : prog(t, T0(8) + 2.3 + p.k * 2.2, 1.6, ease.inOut)); p.m.scale.y = Math.max(0.001, k); p.m.visible = k > 0.001; });
    plasterM.emissiveIntensity = t >= T0(8) ? 0.12 * prog(t, T0(8) + 3.0, 1.5) : 0;
    bounce.intensity = t >= T0(8) ? 9 * prog(t, T0(8) + 3.0, 1.5) + 8 * beamK : 0;
    family.forEach(p => (p.visible = !inS(t, 11)));

    // S0 hook: thermometer climbs
    therm.visible = t < T0(1);
    thermFill.scale.y = lerp(0.6, 9.2, prog(t, 0.6, 2.8, ease.out)) + 0.12 * Math.sin(t * 18) * (t > 3.4);
    therm.rotation.z = t > 3.3 ? Math.sin(t * 30) * 0.03 * Math.max(0, 1 - (t - 3.3)) : 0;

    // S2 sun arrows strike the spread-out houses
    sunArrows.forEach((a, k) => {
      const v = inS(t, 2); a.visible = v; if (!v) return;
      const h = heroes[[9, 10, 2, 3, 11, 8, 7, 12, 1, 4][k]], u = ((t - T0(2)) * 0.9 + k * 0.137) % 1;
      const tgt = h.g.position.clone().add(V(0, 4 + (k % 2) * 1.5, 0));
      const dirv = V(-0.25, 0.92, 0.3).normalize();
      a.position.copy(tgt).addScaledVector(dirv, lerp(16, 6.5, ease.in(u)));
      a.quaternion.setFromUnitVectors(V(1, 0, 0), dirv.clone().negate()); a.scale.setScalar(0.75 * Math.min(1, u * 5));
    });
    // S8 heat arrows bounce off the thick wall (first half)
    heatArrows.forEach((a, k) => {
      const v = inS(t, 8) && t < T0(8) + 2.6; a.visible = v; if (!v) return;
      const u = ((t - T0(8)) * 0.9 + k * 0.33) % 1, wall = V(-HW / 2 + T / 2, 1.8 + k * 1.7, ROWZ + HW / 2 + 0.15);
      const inDir = V(0.25, -0.45, -1).normalize(), outDir = V(-0.5, 0.45, 1).normalize();
      if (u < 0.5) { a.position.copy(wall).addScaledVector(inDir, -lerp(4, 0.2, u * 2)); a.quaternion.setFromUnitVectors(V(1, 0, 0), inDir); }
      else { a.position.copy(wall).addScaledVector(outDir, lerp(0.2, 4, (u - 0.5) * 2)); a.quaternion.setFromUnitVectors(V(1, 0, 0), outDir); }
    });
    // the wall under study is the left neighbour's gap: show the cut-house left wall end in close-up — the arrows hit its outer face
    // rooftop route tiles
    const routeK = inS(t, 10) ? prog(t, T0(10) + 1.2, 3.4, ease.linear) : (t >= NX(10) && t < T0(12)) ? 1 : t >= T0(14) ? 1 : 0;
    tiles.forEach(q => { const v = q.u <= routeK; q.m.visible = v; if (v) q.m.scale.setScalar(Math.min(1, (routeK - q.u) * 25 + 0.2)); });
    tileM.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 6);

    // spring, canals, turns
    ripples.forEach((r, k) => { const u = ((t * 0.5 + k / 3) % 1); r.scale.setScalar(0.5 + u * 4.5); r.material.opacity = 0.6 * (1 - u); });
    const turn = inS(t, 12) ? Math.floor(clamp((t - T0(12) - 1.4) / ((D(12) - 1.6) / 6), 0, 5.999)) : -1;
    canalFlow.userData.update(t, inS(t, 12) || inS(t, 13) ? 1 : 0, 0xbfeaff, 0xbfeaff);
    branchFlows.forEach((f, k) => f.userData.update(t, k === turn ? 1 : 0, 0xbfeaff, 0xbfeaff));
    canalStrips.forEach((c, k) => { c.m.emissiveIntensity = k === turn ? 0.9 + 0.2 * Math.sin(t * 8) : 0.3; c.m.emissive.setHex(k === turn ? 0x2aa8e0 : 0x0c3a52); });
    gates.forEach((g, k) => (g.position.y = k === turn ? 1.3 : 0.4));
    const cycle = inS(t, 12) ? ((t - T0(12)) % 2.2) / 2.2 : 0.3;
    cupW.position.y = lerp(-0.08, -0.42, cycle); cupW.scale.setScalar(lerp(0.95, 0.45, cycle));
    cupHang.rotation.z = Math.sin(t * 1.7) * 0.04;
    knots.forEach((kn, k) => (kn.visible = inS(t, 12) && t > T0(12) + 1.0 + k * 0.85));
    drops.userData.update(t);

    // cars on the road to the new town, camels/donkeys along the gardens
    cars.forEach((c, k) => { const u = ((t * 0.05 + k * 0.2) % 1); const a = V(-70, 0, -20), b = V(NEWT[0] + 80, 0, NEWT[1]); const p = k % 2 ? a.clone().lerp(b, u) : b.clone().lerp(a, u); c.position.copy(p); c.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x) + (k % 2 ? 0 : Math.PI); });
    camels.forEach((c, k) => { const x = -60 + ((t * 1.4 + k * 4) % 120); c.position.set(x, 0, 42 + k * 0.2); c.rotation.y = 0; c.userData.walk(t); });
    heroPalms.forEach(p => p.userData.sway(t));
    updWalkers(t);

    // Gus: the spotlight gag (S11) and the finale perch (S15)
    let gOn = false;
    if (inS(t, 11)) {
      gOn = true; const u = t - T0(11);
      const wx = lerp(-1.9, 0.45, ease.out(clamp((u - 0.2) / 1.3)));
      gus.position.set(wx, 3.62, ROWZ + 0.3); gus.scale.setScalar(0.7);
      const bow = u > 1.9 ? Math.max(0, Math.sin((u - 1.9) * 3.4)) : 0;
      gus.rotation.set(0, u > 1.6 ? -1.1 : -0.3, -bow * 0.65);
      gus.position.x += Math.abs(Math.sin(u * 9)) * 0.03 * (u < 1.5);
      gus.userData.flap(t, u > 1.5 && u < 1.9);
      if (u > 1.9) { for (const w of gus.children) if (w.userData.side) w.rotation.x = 0.15 * w.userData.side + bow * 0.6 * w.userData.side; }
    } else if (inS(t, 15)) {
      gOn = true; const u = t - T0(15), k = prog(t, T0(15), 0.7, ease.out);
      gus.scale.setScalar(0.9);
      gus.position.set(GUSF.x + lerp(-3, 0, k), GUSF.y + lerp(2.5, 0, k), GUSF.z);
      gus.rotation.set(0, -0.55 + Math.sin(t * 2.2) * 0.12 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;

    // labels
    showHud(lSahara, t, 0.4, T0(1)); showHud(l40, t, t40 - 0.1, T0(1));
    showHud(lPlanA, t, T0(1) + 0.9, T0(2));
    showHud(lBake, t, T0(2) + 0.5, T0(3));
    showHud(lPack, t, T0(3) + 0.4, T0(4)); showHud(lShade, t, T0(3) + 2.4, T0(4));
    showHud(lHotAlley, t, T0(4) + 0.6, T0(5));
    showHud(lCovered, t, T0(5) + 2.6, T0(6));
    showHud(lShafts, t, T0(6) + 0.6, T0(7));
    showHud(lGloom, t, T0(7) + 0.5, T0(8));
    showHud(lMud, t, T0(8) + 0.9, T0(9)); showHud(lLime, t, T0(8) + 2.8, T0(9));
    showHud(lStore, t, T0(9) + 0.8, T0(9) + 3.2); showHud(lHole, t, t1m - 0.2, T0(10));
    showHud(lRoofs, t, T0(10) + 1.6, T0(11));
    showHud(lSpring, t, T0(12) + 0.5, T0(13)); showHud(lCup, t, t3min - 0.2, T0(13));
    showHud(lHeritage, t, T0(13) + 1.6, T0(14)); showHud(l1986, t, t1986 - 0.1, T0(14));
    showHud(title, t, T0(14) + 0.5, END + 1); showHud(sub, t, T0(14) + 1.0, T0(15));

    // bubbles
    pop(bPhew, t, T0(4) + 1.0, T0(5)); if (bPhew.visible) { const w = walkers[3].p.position; bPhew.position.set(w.x + 0.2, 2.2, w.z); }
    pop(bDark, t, T0(7) + 0.7, T0(8)); bDark.position.set(-1.3, 3.6 + 1.65, ROWZ - 0.2);
    pop(bThanks, t, T0(11) + 2.1, T0(12)); bThanks.position.set(0.9, 3.62 + 1.3, ROWZ + 0.4);
    pop(bNext, t, T0(15) + 0.6, END + 1); bNext.position.set(GUSF.x + 1.15, GUSF.y + 0.95, GUSF.z + 0.15);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const fol = (t0, a, b, e = ease.cruise) => dir.follow(t0, (t, u) => { const k = e(u); return { pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) }; });
  const cz = ROWZ;   // cut house centre z
  // A · S0 hook: skim low over the palm grove toward the thermometer on the empty plot
  fol(0, { pos: [128, 2.4, 196], look: [96, 3.4, 144] }, { pos: [14, 5.5, 30], look: [5, 7.5, 13] }, k => 0.45 * k + 0.55 * (1 - Math.pow(1 - k, 2)));
  // B · S1 houses pop up spread across the sand (high, swinging)
  dir.add({ t0: T0(1), orbit: { center: [4, 0, 4], radius: 44, radius2: 30, height: 22, height2: 13, a0: 0.95, a1: -0.15, lookY: 2 }, push: 0, drift: 0 });
  // C · S2 sun beats down on a lone wall
  { const c = heroes[9].spread; fol(T0(2), { pos: [c.x + 38, 1.5, c.z + 26], look: [c.x + 6, 3.2, c.z + 3] }, { pos: [c.x + 6, 2.4, c.z + 9.5], look: [c.x - 4, 4.4, c.z - 1] }, ease.linear); }
  // D · S3 packing wall to wall, town rises
  dir.add({ t0: T0(3), orbit: { center: [0, 0, -6], radius: 58, radius2: 44, height: 46, height2: 34, a0: -0.25, a1: 0.45, lookY: 2 }, push: 0, drift: 0 });
  // E · S4 drop into the blazing alley
  fol(T0(4), { pos: [20, 16, 2], look: [6, 2, 0] }, { pos: [16, 1.9, 0], look: [0, 1.8, 0] }, ease.inOut);
  // F · S5 rooms drop over the alley (outside, above roofs), then sink to the covered alley
  dir.follow(T0(5), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [lerp(36, 27, k), lerp(17, 9.5, k), lerp(5, 2.5, k)], look: [lerp(4, -6, k), lerp(2, 3.5, k), 0] };
  });
  // G · S6 glide down the shaded tunnel
  fol(T0(6), { pos: [22, 1.75, 0], look: [10, 2.6, 0] }, { pos: [-12, 1.75, 0], look: [-24, 2.8, 0] }, ease.linear);
  // H · S7 doll-house: gloomy room
  fol(T0(7), { pos: [7.5, 7.0, cz + 13], look: [0, 4.4, cz - 1] }, { pos: [0.8, 5.0, cz + 7.6], look: [-0.8, 4.6, cz - 1] });
  // I · S8 close on the thick wall, then pull into the whitening room
  dir.follow(T0(8), (t, u) => {
    const k1 = ease.cruise(clamp((t - T0(8)) / 2.6)), k2 = ease.inOut(clamp((t - T0(8) - 2.4) / (NX(8) - T0(8) - 2.4)));
    const a = { pos: [lerp(-6.5, -4.6, k1), lerp(3.2, 4.2, k1), cz + lerp(6.0, 5.0, k1)], look: [-3.1, 3.8, cz + 3.4] };
    const b = { pos: [lerp(-2.0, 1.2, k2), lerp(5.0, 5.2, k2), cz + lerp(9.0, 8.2, k2)], look: [0, 4.6, cz - 1.5] };
    const kk = ease.inOut(clamp((t - T0(8) - 2.4) / 0.9));
    return { pos: a.pos.map((v, i) => lerp(v, b.pos[i], kk)), look: a.look.map((v, i) => lerp(v, b.look[i], kk)) };
  });
  // J · S9 rise from the storeroom to the family room and the roof hole
  fol(T0(9), { pos: [3.8, 1.3, cz + 6.8], look: [-0.8, 1.2, cz - 1] }, { pos: [-1.8, 6.4, cz + 6.2], look: [0.2, 5.6, cz - 1] });
  // K · S10 rise out onto the rooftops and fly along the women's route
  dir.follow(T0(10), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [lerp(6, -17, k), lerp(11.5, 11, k), lerp(cz + 9, 11, k)], look: [lerp(-2, -10.5, k), HH + 0.6, lerp(cz - 3, -2, k)] };
  });
  // L · S11 Gus in the spotlight
  fol(T0(11), { pos: [-3.0, 5.6, cz + 6.4], look: [-0.4, 4.3, cz + 0.2] }, { pos: [2.0, 4.9, cz + 4.0], look: [0.4, 4.25, cz + 0.2] });
  // M · S12 the cup, then rise over the spring and canals
  dir.follow(T0(12), (t, u) => {
    const k1 = ease.cruise(clamp((t - T0(12)) / 3.6)), k2 = ease.inOut(clamp((t - T0(12) - 3.4) / (NX(12) - T0(12) - 3.4)));
    const a = { pos: [CUP[0] + lerp(3.8, 2.6, k1), lerp(2.6, 2.4, k1), CUP[1] + lerp(4.2, 3.0, k1)], look: [CUP[0], 1.8, CUP[1]] };
    const b = { pos: [lerp(CUP[0] + 2.6, 26, k2), lerp(2.4, 34, k2), lerp(CUP[1] + 3.0, 52, k2)], look: [lerp(CUP[0], 0, k2), lerp(1.8, 0, k2), lerp(CUP[1], 72, k2)] };
    return k2 > 0 ? b : a;
  });
  // N · S13 aerial over the old town, new town on the horizon
  dir.add({ t0: T0(13), orbit: { center: [-10, 0, -30], radius: 115, radius2: 90, height: 50, height2: 62, a0: 1.15, a1: 0.65, lookY: 0 }, push: 0, drift: 0 });
  // O · S14 golden hour sweep over the rooftops
  fol(T0(14), { pos: [40, 22, 30], look: [-5, 6, -20] }, { pos: [8, 14, 18], look: [-12, 6, -12] });
  // P · S15 Gus on the parapet, camera moving in alongside him
  dir.follow(T0(15), (t, u) => {
    const k = ease.cruise(u), d = lerp(9.0, 7.6, k), a = lerp(0.35, 0.05, k);
    const gc = V(GUSF.x, GUSF.y + 0.55, GUSF.z);
    return { pos: [gc.x + Math.sin(a) * d, gc.y + 1.2, gc.z + Math.cos(a) * d], look: [gc.x + Math.sin(a) * 0.5, gc.y + 0.27 * d + 0.25, gc.z] };
  });

  // HUD placement + caption-band guard for bubbles + particles around the camera
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fx, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, fx * half).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, want = frac * 2 * half * o.userData.k;
      o.scale.set(want * bs.x / bs.y, want, 1);
    }
    BUBS.forEach(b => { if (b.visible) bandGuard(camera, b); });
    const hot = t < T0(5) || inS(t, 12);
    shimmer.visible = hot; dust.visible = t < T0(4) || inS(t, 13);
    motes.visible = inS(t, 6) || inS(t, 9) || inS(t, 11);
    if (shimmer.visible) shimmer.userData.update(t, camera.position, 2.5);
    if (dust.visible) dust.userData.update(t, camera.position, 5);
    if (motes.visible) motes.userData.update(t, camera.position, 0.4);
    return i;
  };

  // punch-zooms on punchlines and numbers
  dir.punch([t40, T0(2) + 0.3, T0(4) + 0.4, T0(5) + 0.3, T0(8) + 0.2, t1m, T0(10) + 0.2, T0(11) + 2.1, t3min, t1986, T0(14) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.4, T0(1) + 0.3, T0(1) + 0.9, T0(3) + 0.4, T0(6) + 0.6, T0(9) + 0.8, T0(10) + 1.6, T0(12) + 0.5, T0(14) + 0.5, T0(15) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  bridges.forEach((b, k) => sfx.push({ t: T0(5) + 1.2 + k * 0.35 + 0.55, type: 'thud' }));
  sfx.push({ t: t40, type: 'ding' }, { t: T0(3) + 2.4, type: 'thud' }, { t: T0(9) + 1.4, type: 'ding' }, { t: T0(11) + 2.1, type: 'ding' }, { t: t3min, type: 'ding' }, { t: t1986, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
