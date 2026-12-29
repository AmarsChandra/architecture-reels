// Mudhif reed guest house — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, matTexture, bundleTexture, latticeTexture, mudTexture, waterTexture, reliefTexture, archGeo, matPanelGeo, parabolaShape, folk, canoe, buffalo, reedHut } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const IN = (t, i, j = i) => t >= T0(i) && t < (S[j + 1] ? T0(j + 1) : 1e9);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const sh = m => { m.castShadow = m.receiveShadow = true; return m; };
  const UP = V3(0, 1, 0);

  // ---------------- materials ----------------
  const bTex = bundleTexture(); bTex.repeat.set(2, 3);
  const bundleMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.95 });
  const aTex = bundleTexture(true); aTex.repeat.set(10, 1);
  const archMat = new THREE.MeshStandardMaterial({ map: aTex, roughness: 0.95 });
  const mTex = matTexture();
  const matMat = new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.95, side: THREE.DoubleSide });
  const hutMat = new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.95, side: THREE.DoubleSide, color: 0xd8c8a8 });
  const CS = 0.24;
  const lTex = latticeTexture(); lTex.repeat.set(1 / CS, 1 / CS);
  const latMat = new THREE.MeshStandardMaterial({ map: lTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  const ropeMat = kit.mat(0x9c7a3e);
  const mudTex = mudTexture(); mudTex.repeat.set(12, 12);
  const mudMat = new THREE.MeshStandardMaterial({ map: mudTex, roughness: 0.97 });

  // ---------------- world: water, islands, reed beds ----------------
  const wTex = waterTexture(); wTex.repeat.set(160, 160);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.3, metalness: 0.1 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -0.18; water.receiveShadow = true; scene.add(water);
  const islands = [];
  const island = (x, z, rx, rz) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.12, 0.6, 40), mudMat); m.scale.set(rx, 1, rz); m.position.set(x, -0.3, z); m.receiveShadow = true; scene.add(m); islands.push([x, z, rx, rz]); return m; };
  const HERO = V3(0, 0, 0), BP = V3(-5, 0, 9), RB = V3(17.5, 0, -12.5), RS = V3(-46, 0, -30);
  const CH = { z: 40, x0: -110, x1: -26 };   // hook channel
  island(0, 0, 21, 16);
  island(-58, 54, 11, 8); island(-66, 24, 9, 7); island(34, 32, 12, 9); island(38, -34, 10, 8); island(-14, -44, 12, 8); island(RS.x, RS.z, 9, 7); island(-92, 54, 8, 6); island(70, 0, 12, 10);
  const onIsland = (x, z, pad = 0) => islands.some(([ix, iz, rx, rz]) => ((x - ix) / (rx + pad)) ** 2 + ((z - iz) / (rz + pad)) ** 2 < 1);
  // reed huts and grass on the outer islands
  const village = new THREE.Group(); scene.add(village);
  for (const [x, z, ry, l] of [[-58, 54, 0.3, 6], [-61, 50, 1.9, 4.5], [-66, 24, 0.9, 5], [34, 32, 2.2, 6], [37, 28, 0.4, 4.5], [38, -34, 1.2, 5.5], [-14, -44, 0.1, 6], [-10, -41, 1.7, 4.5], [-92, 54, 0.6, 5], [70, 0, 1.3, 7], [66, -4, 0.2, 4.5]]) { const h = reedHut(kit, village, hutMat, bundleMat, l, 1.5, 2.3); h.position.set(x, 0, z); h.rotation.y = ry; }
  // reeds: instanced stalks + plumes, swaying
  const NR = 11000, rr = rng(31), reeds = [];
  const keepReed = (x, z) => !onIsland(x, z, 0.6) && !(x < CH.x1 + 6 && x > CH.x0 - 20 && Math.abs(z - CH.z) < 2.6) && Math.hypot(x - RB.x, z - RB.z) > 1.2 && Math.hypot(x - (RB.x - 3), z - (RB.z + 4)) > 4.6;
  const patchy = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.08 - x * 0.03);
  let tries = 0;
  while (reeds.length < NR && tries < 200000) {
    tries++;
    let x, z;
    const m = rr();
    if (m < 0.35) { x = CH.x0 - 10 + rr() * (CH.x1 - CH.x0 + 16); z = CH.z + (rr() < 0.5 ? 1 : -1) * (2.6 + rr() * 14); }      // channel walls
    else if (m < 0.55) { const a = rr() * 6.283, r = 1 + rr() * 0.45; x = Math.cos(a) * 21 * r; z = Math.sin(a) * 16 * r; }              // hero island fringe
    else if (m < 0.62) { x = RB.x + (rr() - 0.5) * 12; z = RB.z + (rr() - 0.5) * 10; }
    else { x = (rr() - 0.5) * 300; z = (rr() - 0.5) * 300; if (rr() > patchy(x, z)) continue; }
    if (!keepReed(x, z)) continue;
    reeds.push({ x, z, h: 3.6 + rr() * 2.6, ph: rr() * 6, lean: (rr() - 0.5) * 0.12, ry: rr() * 6 });
  }
  const stalkG = new THREE.CylinderGeometry(0.012, 0.03, 1, 4).translate(0, 0.5, 0);
  const plumeG = new THREE.ConeGeometry(0.07, 0.09, 5).translate(0, 1.0, 0).rotateZ(Math.PI); plumeG.translate(0, 2.0, 0);
  const leafG = new THREE.BoxGeometry(0.5, 0.012, 0.05).translate(0.25, 0.55, 0);
  const stalkM = inst(scene, stalkG, kit.mat(0x9aa452), reeds.length, false);
  const plumeM = inst(scene, new THREE.ConeGeometry(0.035, 0.13, 5).translate(0, 1.0, 0), kit.mat(0xa58a5a), reeds.length, false);
  const leafM = inst(scene, leafG, kit.mat(0x7f9a44), reeds.length, false);
  const setReeds = t => {
    for (let i = 0; i < reeds.length; i++) {
      const r = reeds[i], sw = r.lean + Math.sin(t * 1.6 + r.ph + r.x * 0.07) * 0.06 + Math.sin(t * 3.1 + r.z * 0.2) * 0.02;
      dm.position.set(r.x, -0.18, r.z); dm.rotation.set(sw * 0.6, r.ry, sw); dm.scale.set(1, r.h, 1); dm.updateMatrix();
      stalkM.setMatrixAt(i, dm.matrix); plumeM.setMatrixAt(i, dm.matrix);
      dm.scale.set(1, r.h * 0.6, 1); dm.updateMatrix(); leafM.setMatrixAt(i, dm.matrix);
    }
    stalkM.instanceMatrix.needsUpdate = plumeM.instanceMatrix.needsUpdate = leafM.instanceMatrix.needsUpdate = true;
  };
  // grass tufts on the hero island
  {
    const gr = rng(41), NT = 1600;
    const tuft = inst(scene, new THREE.ConeGeometry(0.06, 0.3, 4).translate(0, 0.15, 0), kit.mat(0x8f9a48), NT, false);
    for (let i = 0; i < NT; i++) {
      const a = gr() * 6.283, r = Math.sqrt(gr()), x = Math.cos(a) * 20 * r, z = Math.sin(a) * 15 * r;
      const inside = Math.abs(x) < 9.5 && Math.abs(z) < 3.6;
      dm.position.set(x, 0, z); dm.rotation.set(0, gr() * 6, 0); dm.scale.setScalar(inside ? 1e-4 : 0.6 + gr() * 0.9); dm.updateMatrix(); tuft.setMatrixAt(i, dm.matrix);
    }
  }

  // ---------------- hook life: canoes, buffalo, villagers ----------------
  const robes = [0xe8e4da, 0xd9d2c0, 0x2a2a2e, 0x6a7a8a, 0xb8a888, 0x3a4a6a];
  const heads = [0xf2f0ea, 0x2a2a2e, 0xe8e4da, 0x3a3030];
  const canoes = [[CH.x0 + 30, CH.z + 0.3, 3.2, 0], [CH.x0 + 4, CH.z - 0.4, 2.4, 2], [-40, -60, 1.5, 4], [60, 24, -1.2, 6]].map(([x, z, v, s]) => ({ c: canoe(kit, scene, robes[s % 6], s), x, z, v }));
  const herd = [[-75, 33], [-71, 31.5], [-80, 47], [50, 40]].map(([x, z], k) => { const b = buffalo(kit, scene, k); b.position.set(x, -0.45, z); b.rotation.y = k * 1.3; return b; });
  const villagers = [];
  for (let n = 0; n < 7; n++) { const p = folk(kit, scene, robes[n % 6], n, { head: n % 3 === 2 ? 0x2a2a2e : heads[n % 4] }); if (n === 3) p.scale.setScalar(0.62); villagers.push({ p, a0: n * 0.9, r: 10 + (n % 3) * 2.5, v: (n % 2 ? 1 : -1) * (0.11 + (n % 3) * 0.02) }); }

  // ---------------- naive hall (S1-S2): timber, nails, stone ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const posts = [], stones = [];
  for (let k = 0; k < 6; k++) { const p = kit.box(naive, [0.28, 3.2, 0.28], 0x7a5434, [-4 + (k % 3) * 4, 0, k < 3 ? -2.5 : 2.5]); posts.push(p); }
  const beamsN = [-2.5, 2.5].map(z => { const b = kit.box(naive, [8.6, 0.3, 0.3], 0x7a5434, [0, 3.2, z]); posts.push(b); return b; });
  for (let k = 0; k < 14; k++) { const s = kit.box(naive, [0.9, 0.45, 0.5], k % 2 ? 0x9a948a : 0xaaa49a, [-3.6 + (k % 7) * 1.0 + (Math.floor(k / 7) ? 0.5 : 0), Math.floor(k / 7) * 0.47, -3.4]); stones.push(s); }
  const nailBox = new THREE.Group(); naive.add(nailBox); nailBox.position.set(2.6, 0, 0.6);
  kit.box(nailBox, [0.9, 0.35, 0.6], 0x8a5a34, [0, 0, 0]);
  const steel = kit.mat(0xb9c0c8, { metalness: 0.7, roughness: 0.35 });
  for (let k = 0; k < 9; k++) { const n = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), steel)); n.position.set(-0.3 + (k % 3) * 0.3, 0.45, -0.18 + Math.floor(k / 3) * 0.18); n.rotation.z = (k % 3 - 1) * 0.3; nailBox.add(n); }
  const naiveParts = [...posts, ...stones, nailBox].map((o, k) => ({ o, y0: o.position.y, k }));
  const bubbles = []; for (let k = 0; k < 10; k++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 6, 20), kit.mat(0x6b5a3a)); b.rotation.x = -Math.PI / 2; scene.add(b); b.visible = false; bubbles.push(b); }

  // ---------------- S3: the giant reed + person for scale ----------------
  const bigReed = new THREE.Group(); bigReed.position.set(RB.x, -0.18, RB.z); scene.add(bigReed);
  { const s = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 7.6, 6).translate(0, 3.8, 0), kit.mat(0x9aa452))); bigReed.add(s);
    for (let k = 0; k < 9; k++) { const l = sh(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.015, 0.09).translate(0.55, 0, 0), kit.mat(0x7f9a44))); l.position.y = 1.2 + k * 0.62; l.rotation.set(0, k * 2.1, -0.35); bigReed.add(l); }
    const pl = sh(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 7), kit.mat(0xa58a5a))); pl.position.y = 7.9; pl.rotation.z = 0.2; bigReed.add(pl); }
  const scaleMan = folk(kit, scene, 0xe8e4da, 3, { head: 0xf2f0ea });
  const measure = kit.rod(scene, [0, 0, 0], [0, 7.4, 0], 0.045, 0, { material: kit.mat(0xffd36b, { emissive: 0xffb020, emissiveIntensity: 0.6 }) });

  // ---------------- S4: binding a bundle ----------------
  const NLo = 46, loose = inst(scene, new THREE.CylinderGeometry(0.025, 0.035, 6, 5), bundleMat, NLo);
  const looseSeed = []; { const r = rng(9); for (let i = 0; i < NLo; i++) looseSeed.push([(r() - 0.5) * 2.4, r() * 0.5, (r() - 0.5) * 2.2, r() * 6.28, r()]); }
  const bundle = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 6, 12), bundleMat)); bundle.rotation.z = Math.PI / 2; bundle.position.set(BP.x, 0.36, BP.z); scene.add(bundle);
  const bRings = []; for (let k = 0; k < 6; k++) { const r = sh(new THREE.Mesh(new THREE.TorusGeometry(0.3 - k * 0.02, 0.045, 6, 18), ropeMat)); r.rotation.y = Math.PI / 2; r.position.set(BP.x - 2.4 + k * 0.95, 0.36, BP.z); scene.add(r); bRings.push(r); }
  const flimsy = new THREE.Group(); flimsy.position.set(BP.x + 3.6, 0, BP.z + 1.4); scene.add(flimsy);
  { const s = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 3.2, 5).translate(0, 1.6, 0), kit.mat(0xb9a866))); flimsy.add(s); }
  const binders = [0, 1, 2].map(k => folk(kit, scene, robes[k], k + 4, { head: heads[k] }));

  // ---------------- the mudhif ----------------
  const NA = 11, SP = 1.4, L = (NA - 1) * SP, AW = 2.5, AH = 5, AR = 0.3, MID = 5;
  const ax = k => -L / 2 + k * SP;
  const hero = new THREE.Group(); scene.add(hero);
  const aG = archGeo(AW, AH, AR, 44);
  const arches = []; for (let k = 0; k < NA; k++) { const a = sh(new THREE.Mesh(aG, archMat)); a.position.x = ax(k); hero.add(a); arches.push(a); }
  // rope rings on every arch
  const ringG = new THREE.TorusGeometry(AR + 0.03, 0.045, 6, 16);
  const archRings = arches.map((a, k) => { const g = new THREE.Group(); a.add(g); for (let q = 1; q < 9; q++) { const s = q / 9, z = (s * 2 - 1) * AW, y = AH * (1 - (z / AW) ** 2); const r = sh(new THREE.Mesh(ringG, ropeMat)); r.position.set(0, y, z); const tz = -2 * AH * z / (AW * AW); r.lookAt(r.position.clone().add(V3(0, tz, 1).normalize().add(V3(0, 0, 0)))); r.position.set(0, y, z); const d = V3(0, -2 * AH * z / (AW * AW), 1).normalize(); r.quaternion.setFromUnitVectors(V3(0, 0, 1), d); g.add(r); } return g; });
  // mats between arches + overhanging end panels
  const MP = 28;
  const panels = []; for (let j = 0; j < NA - 1; j++) { const p = sh(new THREE.Mesh(matPanelGeo(AW, AH, ax(j), ax(j + 1), AR * 0.9, MP), matMat)); hero.add(p); panels.push(p); }
  // end lattice screens (front +X has the door)
  const DOOR = [1.2, 2.1];
  const screens = [1, -1].map(s => { const g = new THREE.Group(); g.position.x = s * (L / 2 + 0.05); g.rotation.y = s * Math.PI / 2; hero.add(g); const m = sh(new THREE.Mesh(new THREE.ShapeGeometry(parabolaShape(AW - 0.05, AH - 0.05, s > 0 ? DOOR : null, 40)), latMat)); g.add(m); return g; });
  const front = screens[0], back = screens[1];
  // façade columns with flared tops at both ends
  const cols = [];
  for (const s of [1, -1]) for (const z of (s > 0 ? [-2.75, -0.92, 0.92, 2.75] : [-2.75, 2.75])) {
    const g = new THREE.Group(); g.position.set(s * (L / 2 + 0.38), 0, z); hero.add(g);
    const hgt = Math.abs(z) > 2 ? 5.6 : 6.6;
    const c = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, hgt, 12).translate(0, hgt / 2, 0), bundleMat)); g.add(c);
    const fl = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.26, 0.9, 12, 1, true).translate(0, hgt + 0.45, 0), bundleMat)); fl.material = bundleMat; g.add(fl);
    for (let q = 0; q < 5; q++) { const r = sh(new THREE.Mesh(new THREE.TorusGeometry(0.36 - q * 0.02, 0.045, 6, 16), ropeMat)); r.rotation.x = Math.PI / 2; r.position.y = 0.6 + q * (hgt - 1) / 5; g.add(r); }
    cols.push(g);
  }
  // door lintel bundle across the front
  const lintel = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.1, 10), bundleMat)); lintel.rotation.x = Math.PI / 2; lintel.position.set(L / 2 + 0.38, DOOR[1] + 0.1, 0); hero.add(lintel);
  // interior: rugs, cushions, seated guests, lamp light
  const interior = new THREE.Group(); hero.add(interior);
  kit.box(interior, [L - 0.6, 0.03, 2.6], 0x9a2e2a, [0, 0, 0]);
  kit.box(interior, [L - 1.2, 0.035, 1.6], 0xc9a040, [0, 0, 0]);
  for (const s of [1, -1]) for (let k = 0; k < 9; k++) kit.box(interior, [0.9, 0.22, 0.5], [0x3a5a8a, 0x8a3a3a, 0x4a7a4a][k % 3], [-5.6 + k * 1.4, 0, s * 1.75]);
  const seated = [];
  for (let k = 0; k < 6; k++) { const p = folk(kit, interior, robes[k % 6], k + 30, { head: heads[k % 4] }); const s = k % 2 ? 1 : -1; p.position.set(-4.5 + k * 1.6, -0.35, s * 1.6); p.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; p.userData.legs.forEach(l => (l.rotation.z = 1.5)); seated.push(p); }
  { const pot = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.4, 10), kit.mat(0xb08a3a, { metalness: 0.5, roughness: 0.4 }))); pot.position.set(-5.8, 0.2, 0); interior.add(pot); }
  const inLight = new THREE.PointLight(0xffd9a0, 0, 12); inLight.position.set(4.5, 2.5, 0); hero.add(inLight);

  // ---------------- S5: the bending pair of bundles (becomes arch MID) ----------------
  const NSg = 14;
  const parab = []; { // arc-length samples from base (z = AW) to apex
    const tmp = []; let acc = 0, prev = null;
    for (let i = 0; i <= 400; i++) { const z = AW * (1 - i / 400), p = V3(0, AH * (1 - (z / AW) ** 2), z); if (prev) acc += p.distanceTo(prev); tmp.push([acc, p]); prev = p; }
    for (let i = 0; i <= NSg; i++) { const target = acc * i / NSg; const e = tmp.find(x => x[0] >= target) || tmp[tmp.length - 1]; parab.push(e[1]); }
    parab.Lh = acc;
  }
  const segG = new THREE.CylinderGeometry(AR, AR, 1, 10);
  const rig = new THREE.Group(); rig.position.x = ax(MID); scene.add(rig);
  const segs = [1, -1].map(() => Array.from({ length: NSg }, () => { const m = sh(new THREE.Mesh(segG, bundleMat)); rig.add(m); return m; }));
  const rigRings = [1, -1].map(() => [3, 6, 9, 12].map(() => { const r = sh(new THREE.Mesh(ringG, ropeMat)); rig.add(r); return r; }));
  const knot = sh(new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), ropeMat)); knot.scale.set(0.8, 0.7, 1.2); rig.add(knot);
  const pullers = [0, 1, 2, 3].map(k => folk(kit, scene, robes[(k + 1) % 6], k + 12, { head: heads[(k + 1) % 4] }));
  const arrows = []; { const am = kit.mat(0xffd36b, { emissive: 0xffa020, emissiveIntensity: 0.8 }); for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 8), am); scene.add(c); c.visible = false; arrows.push(c); } }
  const glowRing = [1, -1].map(s => { const r = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 24), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.set(ax(MID), 0.03, s * AW); scene.add(r); r.visible = false; return r; });
  const setRig = (grow, bend) => {
    [1, -1].forEach((s, si) => {
      const P = i => { const a = i / NSg; const st = V3(0, a * parab.Lh * grow, s * AW); const bp = parab[i].clone(); bp.z *= s; bp.y *= grow; return st.lerp(bp, bend); };
      for (let i = 0; i < NSg; i++) { const a = P(i), b = P(i + 1), m = segs[si][i], d = b.clone().sub(a), len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(1, Math.max(1e-3, len + 0.04), 1); }
      rigRings[si].forEach((r, q) => { const i = [3, 6, 9, 12][q], a = P(i), b = P(i + 1); r.position.copy(a); r.quaternion.setFromUnitVectors(V3(0, 0, 1), b.clone().sub(a).normalize()); r.visible = grow > 0.5; });
    });
  };

  // ---------------- dimension lines (S8) ----------------
  const dimMat = kit.mat(0xffd36b, { emissive: 0xffb020, emissiveIntensity: 0.6 });
  const dimL = kit.rod(scene, [-L / 2 - 0.3, 0.25, AW + 1.2], [L / 2 + 0.3, 0.25, AW + 1.2], 0.08, 0, { material: dimMat });
  const dimH = kit.rod(scene, [L / 2 + 1.5, 0, AW + 1.2], [L / 2 + 1.5, AH, AW + 1.2], 0.08, 0, { material: dimMat });
  const dimTicks = [[-L / 2 - 0.3, 0.25, AW + 1.2], [L / 2 + 0.3, 0.25, AW + 1.2], [L / 2 + 1.5, AH, AW + 1.2]].map(p => { const b = kit.box(scene, [0.14, 0.8, 0.14], 0, p, { material: dimMat, center: true }); return b; });

  // ---------------- S9: sun rays ----------------
  const rays = []; { const rm = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }); for (let k = 0; k < 9; k++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 9), rm); r.position.set(ax(k) + 0.7, 3.2, 0.6); r.rotation.set(0, 0, 0.45); scene.add(r); r.visible = false; rays.push(r); } }
  // S10: breeze streaks
  const NBz = 26, breeze = inst(scene, new THREE.BoxGeometry(1.4, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }), NBz, false);
  const bzSeed = []; { const r = rng(13); for (let i = 0; i < NBz; i++) bzSeed.push([r(), 0.5 + r() * 3.2, (r() - 0.5) * 3.4, r()]); }
  // S11: banned materials floating away
  const banned = new THREE.Group(); scene.add(banned);
  const plank = kit.box(banned, [1.4, 0.12, 0.3], 0x8a5a34, [0, 0, 0], { center: true });
  const bigNail = new THREE.Group(); banned.add(bigNail); { const s = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), steel)); bigNail.add(s); const hd = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12), steel)); hd.position.y = 0.45; bigNail.add(hd); const tp = sh(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 8), steel)); tp.rotation.z = Math.PI; tp.position.y = -0.5; bigNail.add(tp); }
  const rock = sh(new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), kit.mat(0x9a948a))); banned.add(rock);
  const bannedItems = [plank, bigNail, rock];
  const xMat = new THREE.MeshBasicMaterial({ color: 0xff5a3a, depthTest: false, transparent: true });
  const xMarks = bannedItems.map(() => { const g = new THREE.Group(); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.02), xMat); b.rotation.z = s * Math.PI / 4; b.renderOrder = 9; g.add(b); } banned.add(g); return g; });
  // S12: volunteers carrying bundles
  const carriers = [0, 1, 2, 3, 4, 5].map(k => { const p = folk(kit, scene, robes[k], k + 40, { head: heads[k % 4] }); const b = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 3.6, 8), bundleMat)); b.rotation.set(0.5, 0, Math.PI / 2 - 0.35); b.position.set(0, 1.7, 0.26); p.add(b); return p; });

  // ---------------- Gus + the game (S13-S14) ----------------
  const GS = 0.65;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const fold = (on = true) => gus.children.forEach(c => { if (c.userData.side) { c.rotation.x = on ? 0.75 * c.userData.side : 0.15 * c.userData.side; c.scale.set(1, 1, on ? 0.5 : 1); } });
  // board cells on the front lattice (screen-local coords: x along the screen, y up; +z = outside)
  const cell = (i, j) => V3((-2 + i + 0.578) * CS, (2 + j + 0.422) * CS, 0);
  const fMat = kit.mat(0x8d95a3), fMat2 = kit.mat(0x5f6876);
  const mkX = () => { const g = new THREE.Group(); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.03), kit.mat(0xf4f6fa, { emissive: 0x8090a0, emissiveIntensity: 0.4 })); b.rotation.z = s * Math.PI / 4; g.add(b); } back.add(g); g.visible = false; return g; };
  const mkO = () => { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 6, 16), kit.mat(0xffa11e, { emissive: 0xff7a00, emissiveIntensity: 0.35 })); g.add(r); const c = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), kit.mat(0xffe14a)); g.add(c); back.add(g); g.visible = false; return g; };
  const Xs = Array.from({ length: 5 }, mkX), Os = Array.from({ length: 5 }, mkO);
  const hashM = kit.mat(0xffe9a0, { emissive: 0xffc040, emissiveIntensity: 0.7 });
  const hash = new THREE.Group(); back.add(hash); { const c0 = cell(0, 0), c2 = cell(2, 2), mx = (c0.x + c2.x) / 2, my = (c0.y + c2.y) / 2; for (const d of [-0.5, 0.5]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.035, CS * 3, 0.03), hashM); v.position.set(mx + d * CS, my, 0.02); hash.add(v); const h = new THREE.Mesh(new THREE.BoxGeometry(CS * 3, 0.035, 0.03), hashM); h.position.set(mx, my + d * CS, 0.02); hash.add(h); } }
  const winLine = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 0.03), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.95 })); back.add(winLine); winLine.visible = false;
  const kid = folk(kit, scene, 0x3f7fc8, 50, { head: null }); kid.scale.setScalar(0.62);
  // world positions: back screen local (x, y, z) -> world (-(L/2 + 0.05) - z, y, x)
  const fw = p => V3(-(L / 2 + 0.05) - p.z, p.y, p.x);
  const BC = cell(1, 1), GPOS = fw(V3(BC.x - 0.55, 0, 0.55));
  // finale perch: rolled mat beside the door
  const roll = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 14), matMat)); roll.rotation.x = Math.PI / 2; roll.position.set(L / 2 + 1.35, 0.22, 1.55); scene.add(roll);
  const GF = V3(L / 2 + 1.35, 0.42, 1.55);

  // ---------------- S15: carved relief ----------------
  const relief = new THREE.Group(); relief.position.copy(RS); relief.rotation.y = 0.5; scene.add(relief);
  const stoneM = kit.mat(0xc9b89a), stoneTexM = new THREE.MeshStandardMaterial({ map: reliefTexture(), roughness: 0.9 });
  { const base = sh(new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.8, 1.6), kit.mat(0x8a7a62))); base.position.y = 0.4; relief.add(base);
    const slab = sh(new THREE.Mesh(new THREE.BoxGeometry(7, 3.5, 0.5), [stoneM, stoneM, stoneM, stoneM, stoneTexM, stoneM])); slab.position.set(0, 0.8 + 1.75, 0); relief.add(slab); }
  const rel = new THREE.Group(); rel.position.set(0, 0.8, 0.25); relief.add(rel);
  { // arched reed hut in relief
    const hutArch = new THREE.Mesh(archGeo(1.05, 1.7, 0.07, 24), stoneM);
    for (let k = 0; k < 4; k++) { const a = sh(hutArch.clone()); a.rotation.y = Math.PI / 2; a.position.set(0, 0.55, 0.03 + k * 0.0); a.scale.set(1, 1 - k * 0.18, 1 - k * 0.18); rel.add(a); }
    const body = sh(new THREE.Mesh(new THREE.ShapeGeometry(parabolaShape(1.05, 1.7, [0.4, 0.6], 20)), stoneM)); body.position.set(0, 0.55, 0.0); rel.add(body);
    for (const s of [1, -1]) { const p = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.5, 8), stoneM)); p.position.set(s * 1.25, 1.8, 0.05); rel.add(p);
      const v = sh(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 14, Math.PI * 1.3), stoneM)); v.position.set(s * 1.25 + s * 0.2, 3.1, 0.05); v.rotation.z = s > 0 ? 0.3 : Math.PI - 0.3; rel.add(v); }
    for (let k = 0; k < 4; k++) { const sx = (k < 2 ? -1 : 1) * (1.9 + (k % 2) * 1.1); const g = new THREE.Group(); g.position.set(sx, 0.55, 0.05); rel.add(g);
      const bd = sh(new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), stoneM)); bd.scale.set(1, 0.6, 0.3); bd.position.y = 0.5; g.add(bd); const hd = sh(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), stoneM)); hd.scale.set(1.3, 0.9, 0.6); hd.position.set(k < 2 ? 0.5 : -0.5, 0.72, 0); g.add(hd);
      for (const lx of [-0.25, 0.25]) kit.box(g, [0.08, 0.3, 0.1], 0, [lx, 0, 0], { material: stoneM }); }
  }

  // ---------------- golden guests (S16-S17) ----------------
  const guests = [0, 1, 2, 3, 4].map(k => folk(kit, scene, robes[(k + 2) % 6], k + 60, { head: heads[(k + 1) % 4] }));

  // ---------------- labels ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    plant: lab('ONE PLANT', { color: '#c8ff8a' }), wood: lab('WOOD + NAILS', { color: '#ffd9a0' }),
    trees: lab('NO TREES', { color: '#ff9a7a' }), stone: lab('NO STONE', { color: '#ff9a7a' }),
    qasab: lab('QASAB REED', { color: '#c8ff8a' }), seven: lab('7 M+ TALL', { color: '#ffe08a' }),
    flimsy: lab('FLIMSY', { color: '#ff9a7a' }), bundle: lab('BUNDLE', { color: '#ffd9a0' }),
    tie: lab('BEND + TIE', { color: '#ffe08a' }), parab: lab('PARABOLIC ARCH', { color: '#fff2c8' }),
    odd: lab('ODD NUMBER', { color: '#c8ff8a' }), eleven: lab('11 ARCHES', { color: '#ffe08a' }),
    len: lab('~15 M LONG', { color: '#ffcf7a' }), high: lab('~5 M HIGH', { color: '#fff2c8' }),
    sun: lab('NO SHADE', { color: '#ff9a7a' }), mats: lab('WOVEN MATS', { color: '#ffd9a0' }),
    lattice: lab('LATTICE', { color: '#fff2c8' }), breeze: lab('BREEZE', { color: '#bfe3ff' }),
    reed: lab('ALL REED', { color: '#c8ff8a' }), days: lab('SEVERAL DAYS', { color: '#ffe08a' }),
    game: lab('GAME ON', { color: '#bfe3ff' }), undef: lab('UNDEFEATED', { color: '#ffe08a' }),
    ancient: lab('5,000+ YEARS', { color: '#ffe08a' }), wh: lab('WORLD HERITAGE', { color: '#fff2c8' }), y16: lab('SINCE 2016', { color: '#ffe08a' }),
    title: lab('MUDHIF'), sub: lab('Southern Iraq'), sub2: lab('Reed guest house', { color: '#fff2c8' }),
  };
  const B = { rematch: kit.bubble(scene, 'Rematch!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), B.rematch, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const plantT = wt(/plant/i, 0, 3.2);
  const woodT = wt(/timber/i, 1, 1.6), nailT = wt(/nails/i, 1, 2.3), stoneT = wt(/stone/i, 1, 3.0);
  const forT = wt(/forests/i, 2, 2.6), quarT = wt(/quarries/i, 2, 3.4);
  const qasT = wt(/grass/i, 3, 1.4), sevenT = wt(/seven/i, 3, 3.0);
  const flimT = wt(/flimsy/i, 4, 1.0), armT = wt(/armfuls|bind/i, 4, 2.0), bunT = wt(/bundle/i, 4, 2.8);
  const twistT = wt(/twist/i, 5, 0.4), plantT2 = wt(/plant|plan/i, 5, 1.0), bendT = wt(/bend/i, 5, 2.2), tieT = wt(/tie/i, 5, 3.4);
  const parT = wt(/parabolic/i, 6, 1.2), wgtT = wt(/weight/i, 6, 2.2), grT = wt(/ground/i, 6, 3.0);
  const repT = wt(/repeat/i, 7, 0.4), oddT = wt(/odd/i, 7, 1.8), elevT = wt(/11|eleven/i, 7, 2.8);
  const lenT = wt(/15|fifteen/i, 8, 1.4), highT = wt(/^5|five|high/i, 8, 2.4);
  const sunT = wt(/sun/i, 9, 1.6), matT = wt(/mats/i, 9, 3.4), unrT = wt(/unroll/i, 9, 2.6);
  const latT = wt(/lattice/i, 10, 1.4), bzT = wt(/breeze/i, 10, 2.4);
  const plkT = wt(/plank/i, 11, 0.5), ropeT = wt(/ropes/i, 11, 2.2);
  const neighT = wt(/neighb/i, 12, 0.5), daysT = wt(/days/i, 12, 2.8);
  const gusT = wt(/gus/i, 13, 1.0), nouT = wt(/noughts/i, 13, 3.0);
  const undT = wt(/undefeated/i, 14, 1.8), remT = wt(/rematch/i, 14, 3.4);
  const ancT = wt(/ancient/i, 15, 1.0), thouT = wt(/thousand|000/i, 15, 2.2);
  const whT = wt(/heritage/i, 16, 2.2), y16T = wt(/2016|sixteen/i, 16, 3.2);
  const GOLD0 = T0(16);

  // game script: [time, type, i, j]
  const G0 = T0(13);
  const game1 = [[gusT + 0.5, 'x', 1, 1], [gusT + 1.1, 'o', 0, 2], [nouT - 0.2, 'x', 2, 0], [nouT + 0.5, 'o', 0, 1]];
  const g14 = T0(14);
  const gamesFast = [
    [[g14 + 0.0, 'o', 0, 0]],   // completes column 0 (win 1)
  ];
  const resetA = g14 + 0.75;
  const game2 = [[resetA + 0.1, 'x', 1, 1], [resetA + 0.3, 'o', 0, 0], [resetA + 0.5, 'x', 2, 2], [resetA + 0.7, 'o', 1, 0], [resetA + 0.9, 'x', 0, 2], [resetA + 1.1, 'o', 2, 0]];  // row j=0 win
  const resetB = resetA + 1.6;
  const game3 = [[resetB + 0.1, 'x', 0, 0], [resetB + 0.3, 'o', 1, 1], [resetB + 0.5, 'x', 2, 0], [resetB + 0.7, 'o', 1, 0], [resetB + 0.9, 'x', 0, 2], [resetB + 1.1, 'o', 1, 2]]; // column i=1 win
  const wins = [[g14 + 0.1, [0, 0], [0, 2]], [resetA + 1.2, [0, 0], [2, 0]], [resetB + 1.2, [1, 0], [1, 2]]];
  const boardAt = t => {
    let moves = [], win = null;
    if (t < g14) moves = game1.filter(m => t >= m[0]);
    else if (t < resetA) { moves = [...game1, ...gamesFast[0]].filter(m => t >= m[0]); if (t >= wins[0][0]) win = wins[0]; }
    else if (t < resetB) { moves = game2.filter(m => t >= m[0]); if (t >= wins[1][0]) win = wins[1]; }
    else { moves = game3.filter(m => t >= m[0]); if (t >= wins[2][0]) win = wins[2]; }
    return { moves, win };
  };

  // ---------------- hero state ----------------
  const heroState = t => {
    // returns per-part progress 0..1
    const st = { arch: Array(NA).fill(0), panel: Array(NA - 1).fill(0), screen: 0, cols: 0, inside: 0 };
    if (t < T0(7)) return st;
    if (IN(t, 12)) {     // time-lapse rebuild
      const d = T1(12) - T0(12), u = (t - T0(12)) / d;
      for (let k = 0; k < NA; k++) st.arch[k] = clamp((u - 0.05 - k * 0.025) / 0.06);
      for (let j = 0; j < NA - 1; j++) st.panel[j] = clamp((u - 0.38 - j * 0.03) / 0.08);
      st.cols = clamp((u - 0.72) / 0.1); st.screen = clamp((u - 0.8) / 0.1); st.inside = u > 0.92 ? 1 : 0;
      return st;
    }
    let order = 0;
    for (let k = 0; k < NA; k++) { if (k === MID) { st.arch[k] = 1; continue; } st.arch[k] = clamp((t - (repT + 0.25 + order * 0.2)) / 0.4); order++; }
    for (let j = 0; j < NA - 1; j++) st.panel[j] = t < unrT - 0.2 ? 0 : clamp((t - (unrT - 0.2 + j * 0.22)) / 0.55);
    st.cols = clamp((t - (elevT + 0.3)) / 0.6);
    st.screen = t < latT - 0.3 ? 0 : clamp((t - (latT - 0.3)) / 0.6);
    st.inside = t >= T0(13) ? 1 : 0;
    return st;
  };

  // ---------------- update ----------------
  let skyTex = scene.background;
  on(t => {
    const gold = prog(t, GOLD0 - 0.2, 1.2);
    if (scene.background && scene.background.isColor) scene.background = skyTex;
    setGolden(gold); skyTex = scene.background;
    sun.intensity = 2.6; hemi.intensity = 1.5 - 0.5 * gold;
    scene.fog.color.set(gold > 0.001 ? scene.fog.color : style.PALETTE.skyHorizon);
    const focus = t < T0(1) ? V3(lerp(CH.x0 + 20, CH.x1, clamp(t / T0(1))), 0, CH.z * (1 - clamp(t / T0(1)) * 0.6)) : IN(t, 3) ? RB : IN(t, 15) ? RS : HERO;
    sun.target.position.copy(focus);
    if (IN(t, 12)) { const a = lerp(-0.8, 2.4, prog(t, T0(12), T1(12) - T0(12), ease.linear)); sun.position.set(focus.x + Math.cos(a) * 150, 40 + Math.sin(Math.min(Math.PI, a + 0.9)) * 150, focus.z + 60); }
    else sun.position.set(focus.x + lerp(90, 150, gold), lerp(170, 60, gold), focus.z + lerp(120, 90, gold));

    setReeds(t);
    wTex.offset.set(t * 0.01, t * 0.004);

    // hook life
    canoes.forEach((c, k) => { c.c.position.set(c.x + c.v * t, -0.12, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.userData.pole(t); });
    herd.forEach((b, k) => { b.userData.head.rotation.z = -0.3 + Math.sin(t * 0.8 + k) * 0.25; });
    villagers.forEach(v => { const vis = t < T0(1) + 0.01 || IN(t, 16); v.p.visible = vis; if (!vis) return; const a = v.a0 + v.v * t; v.p.position.set(Math.cos(a) * v.r * 1.15, 0, Math.sin(a) * v.r * 0.8 + 0.5); v.p.rotation.y = -a + (v.v > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.PI; v.p.userData.walk(t, true, 7); });

    // naive hall
    const nvOn = IN(t, 1, 2);
    naive.visible = nvOn;
    if (nvOn) {
      naiveParts.forEach(p => {
        const tp = p.o === nailBox ? nailT - 0.2 : stones.includes(p.o) ? stoneT - 0.3 + (p.k % 7) * 0.04 : woodT - 0.3 + (p.k % 8) * 0.06;
        const kk = pk(t, tp, 0.45);
        const sinkT = stones.includes(p.o) ? quarT - 0.2 : p.o === nailBox ? forT + 0.3 : forT - 0.3;
        const sink = t < sinkT ? 0 : prog(t, sinkT + (p.k % 5) * 0.08, 1.1, ease.in);
        const wob = t > sinkT - 0.8 && t < sinkT + 1.2 ? Math.sin(t * 18 + p.k) * 0.06 : 0;
        p.o.scale.setScalar(Math.max(0.01, kk)); p.o.visible = kk > 0.01;
        p.o.position.y = p.y0 - sink * 4.2; p.o.rotation.x = wob; p.o.rotation.z = wob * 0.7 + sink * 0.3 * ((p.k % 2) * 2 - 1);
      });
      bubbles.forEach((b, k) => { const t0 = forT + k * 0.25; const u = (t - t0) / 0.8; b.visible = IN(t, 2) && u > 0 && u < 1; if (b.visible) { b.position.set(-4 + (k % 5) * 2, 0.04, k % 2 ? -2.5 : 2.5); b.scale.setScalar(0.4 + u * 2); b.material.opacity = 1 - u; } });
    } else bubbles.forEach(b => (b.visible = false));

    // giant reed + person
    const s3 = IN(t, 3);
    bigReed.visible = true; scaleMan.visible = s3; measure.visible = s3;
    if (s3) {
      bigReed.rotation.z = Math.sin(t * 1.4) * 0.03;
      scaleMan.position.set(15, 0, -9.8); scaleMan.rotation.y = 2.4; scaleMan.userData.walk(t, false);
      scaleMan.userData.arms[0].rotation.z = 2.6 + Math.sin(t * 3) * 0.15;
      measure.position.set(RB.x + 0.6, -0.1, RB.z + 0.5); kit.growRod(measure, prog(t, sevenT - 0.7, 0.8, ease.out));
    }

    // bundle binding
    const s4 = IN(t, 4);
    [loose, bundle, ...bRings, flimsy, ...binders].forEach(o => (o.visible = s4));
    if (s4) {
      const gat = prog(t, armT - 0.2, 1.0);
      for (let i = 0; i < NLo; i++) { const [lx, ly, lz, ph, rr2] = looseSeed[i]; const a = ph, rad = 0.22 * Math.sqrt(rr2);
        dm.position.set(BP.x + lerp(lx * 0.4, 0, gat), lerp(0.05 + ly * 0.4, 0.36 + Math.sin(a) * rad, gat), BP.z + lerp(lz, Math.cos(a) * rad, gat));
        dm.rotation.set(0, 0, Math.PI / 2 + lerp((lx) * 0.1, 0, gat)); dm.scale.setScalar(1); dm.updateMatrix(); loose.setMatrixAt(i, dm.matrix); }
      loose.instanceMatrix.needsUpdate = true;
      const bk = prog(t, bunT - 0.3, 0.4);
      bundle.visible = bk > 0.01; bundle.scale.set(Math.max(0.01, bk), 1, Math.max(0.01, bk));
      loose.visible = bk < 0.99;
      bRings.forEach((r, k) => { const kk = pk(t, bunT + k * 0.14, 0.3); r.visible = kk > 0.01; r.scale.setScalar(Math.max(0.01, kk)); r.rotation.x = t * 3; });
      const droop = prog(t, flimT - 0.2, 0.7, ease.out);
      flimsy.rotation.z = -droop * 1.25 + Math.sin(t * 5) * 0.05 * droop; flimsy.visible = t < bunT + 0.8;
      binders.forEach((p, k) => { const a = 0.6 + k * 2.1; p.position.set(BP.x - 1.8 + k * 1.8, 0, BP.z + (k % 2 ? 1.0 : -1.0)); p.rotation.y = k % 2 ? Math.PI / 2 : -Math.PI / 2; p.userData.work(t, 7 + k); p.userData.body.rotation.z = -0.35; });
    }

    // rig: S5-S6 (and a hold until arches pop)
    const rigOn = t >= T0(5) && t < T0(7) + 0.05;
    rig.visible = rigOn; pullers.forEach(p => (p.visible = IN(t, 5)));
    if (rigOn) {
      const grow = prog(t, plantT2 - 0.4, 0.7, ease.out), bend = t < bendT ? 0 : prog(t, bendT, Math.max(0.6, tieT - bendT), ease.inOut);
      setRig(Math.max(0.01, grow), bend);
      knot.visible = t >= tieT; knot.position.set(0, AH, 0); knot.scale.setScalar(0.5 * Math.max(0.01, pk(t, tieT, 0.35)));
      pullers.forEach((p, k) => { const s = k < 2 ? 1 : -1; p.position.set(ax(MID) + (k % 2 ? 0.9 : -0.9), 0, s * (AW + 0.9)); p.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; p.userData.walk(t, false); p.userData.arms.forEach((a, i) => (a.rotation.z = 2.4 + Math.sin(t * 6 + k + i) * 0.2 - bend * 0.6)); p.userData.body.rotation.z = -0.25 * bend; });
    }
    // arrows on the arch (S6)
    const s6 = IN(t, 6);
    arrows.forEach((c, k) => {
      c.visible = s6 && t > wgtT - 0.4; if (!c.visible) return;
      const s = k % 2 ? 1 : -1, u = ((t - wgtT + 0.4) * 0.55 + Math.floor(k / 2) * 0.2) % 1;
      const i = Math.min(NSg - 1, Math.floor(u * NSg)), f = u * NSg - i;
      const A = parab[NSg - i].clone(), Bq = parab[Math.max(0, NSg - i - 1)].clone(); A.z *= s; Bq.z *= s;
      const p = A.clone().lerp(Bq, f); c.position.set(ax(MID) + 0.0, p.y + 0.02, p.z); c.position.addScaledVector(V3(0, 1, 0), 0);
      const d = Bq.clone().sub(A).normalize(); c.quaternion.setFromUnitVectors(UP, d); c.position.add(V3(0.45, 0, 0));
    });
    glowRing.forEach(r => { const u = s6 && t > grT - 0.2 ? ((t - grT + 0.2) * 1.3) % 1 : -1; r.visible = u >= 0; if (u >= 0) { r.scale.setScalar(1 + u * 3); r.material.opacity = 1 - u; } });
    // glow on the arch for "parabolic"
    bundleMat.emissive.setRGB(0, 0, 0);

    // hero
    const stt = heroState(t);
    hero.visible = t >= T0(7);
    arches.forEach((a, k) => { const kk = k === MID && !IN(t, 12) ? 1 : pk(0, 0) + (stt.arch[k] > 0 ? ease.back(stt.arch[k]) : 0); a.visible = stt.arch[k] > 0.01; a.scale.set(1, Math.max(0.01, kk), Math.max(0.01, Math.min(1.1, kk))); });
    panels.forEach((p, j) => { const u = stt.panel[j]; p.visible = u > 0.001; p.geometry.setDrawRange(0, Math.max(0, Math.round(u * MP)) * 6); });
    screens.forEach(s => { s.visible = stt.screen > 0.01; s.scale.set(1, Math.max(0.01, stt.screen), 1); });
    cols.forEach((c, k) => { const kk = clamp(stt.cols * 1.6 - (k % 4) * 0.15); c.visible = kk > 0.01; c.scale.set(1, Math.max(0.01, ease.back(kk)), 1); });
    lintel.visible = stt.cols > 0.9;
    interior.visible = stt.inside > 0; inLight.intensity = interior.visible ? 6 : 0;

    // dimension lines
    const s8 = IN(t, 8);
    const dl = s8 ? prog(t, lenT - 0.5, 0.6, ease.out) : 0, dh = s8 ? prog(t, highT - 0.5, 0.6, ease.out) : 0;
    dimL.position.set(-L / 2 - 0.3, 0.25, AW + 1.2); dimL.rotation.set(0, 0, -Math.PI / 2); dimL.userData.len = L + 0.6; kit.growRod(dimL, dl);
    dimH.position.set(L / 2 + 1.5, 0, AW + 1.2); dimH.userData.len = AH; kit.growRod(dimH, dh);
    dimTicks[0].visible = dimTicks[1].visible = dl > 0.95; dimTicks[2].visible = dh > 0.95;

    // rays (S9)
    const s9 = IN(t, 9);
    rays.forEach((r, k) => { r.visible = s9 && t > sunT - 0.3 && stt.panel[Math.min(k, NA - 2)] < 0.9; r.material.opacity = 0.18 + Math.sin(t * 4 + k) * 0.05; });
    // breeze (S10)
    const s10 = IN(t, 10) && t > bzT - 0.6;
    breeze.visible = s10;
    if (s10) { for (let i = 0; i < NBz; i++) { const [o, y, z, sp] = bzSeed[i]; const x = -12 + (((t - bzT) * (6 + sp * 4) + o * 26) % 26); dm.position.set(x, y + Math.sin(t * 3 + i) * 0.1, z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); breeze.setMatrixAt(i, dm.matrix); } breeze.instanceMatrix.needsUpdate = true; }
    // banned items (S11) next to the front-left corner arch base
    const s11 = IN(t, 11);
    banned.visible = s11;
    if (s11) {
      const C = V3(ax(NA - 1) + 0.4, 0, AW - 0.2);
      bannedItems.forEach((o, k) => {
        const t0 = plkT - 0.2 + k * 0.3, kk = pk(t, t0, 0.35), go = t < ropeT - 0.3 ? 0 : prog(t, ropeT - 0.3 + k * 0.1, 0.7, ease.in);
        o.visible = kk > 0.01 && go < 0.98; o.scale.setScalar(Math.max(0.01, kk * (1 - go)));
        o.position.set(C.x + 1.6 + go * 2, 1.2 + k * 0.62 + go * 1.5, C.z + 1.2 - k * 0.05); o.rotation.set(t * 0.8 + k, t * 1.1, go * 4 + k * 0.4);
        const x = xMarks[k]; x.visible = o.visible && t > t0 + 0.35; x.position.copy(o.position).add(V3(0.0, 0, 0)); x.quaternion.copy(camera.quaternion); x.scale.setScalar(Math.max(0.01, (1 - go) * pk(t, t0 + 0.35, 0.3) * 0.7));
      });
      archRings[NA - 1].children.forEach((r, q) => r.scale.setScalar(1 + (t > ropeT - 0.2 ? Math.max(0, Math.sin((t - ropeT) * 10 - q)) * 0.25 : 0)));
    } else archRings[NA - 1].children.forEach(r => r.scale.setScalar(1));
    // carriers (S12)
    const s12 = IN(t, 12);
    carriers.forEach((p, k) => { p.visible = s12; if (!s12) return; const a = k * 1.05 + (t - T0(12)) * 0.55; p.position.set(Math.cos(a) * 11, 0, Math.sin(a) * 7.5); p.rotation.y = -a - Math.PI / 2 + Math.PI; p.userData.walk(t, true, 10); p.userData.arms.forEach(ar => (ar.rotation.z = 2.8)); });

    // Gus game (S13-S14)
    const gOn13 = IN(t, 13, 14);
    kid.visible = gOn13 || t >= T0(16);
    [...Xs, ...Os].forEach(o => (o.visible = false)); winLine.visible = false; hash.visible = gOn13 && t > gusT; if (hash.visible) hash.scale.setScalar(Math.max(0.01, pk(t, gusT, 0.4)));
    if (gOn13) {
      const { moves, win } = boardAt(t);
      let xi = 0, oi = 0, last = null;
      moves.forEach(m => { const o = m[1] === 'x' ? Xs[xi++] : Os[oi++]; if (!o) return; const c = cell(m[2], m[3]); o.visible = true; o.position.set(c.x, c.y, m[1] === 'x' ? 0.03 : -0.03); o.scale.setScalar(Math.max(0.01, pk(t, m[0], 0.25))); last = m; });
      if (win) { const a = cell(...win[1]), b = cell(...win[2]); const k = prog(t, win[0], 0.25, ease.out); winLine.visible = true; winLine.position.copy(a).lerp(b, 0.5 * k).setZ(-0.05); winLine.scale.set(Math.max(0.01, a.distanceTo(b) * k + 0.1), 1, 1); winLine.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); }
      // kid inside, behind the board, reaching on O moves
      const kp = fw(V3(BC.x, 0, -0.45)); kid.position.copy(kp); kid.rotation.y = Math.PI;
      const lastO = moves.filter(m => m[1] === 'o').pop();
      const reach = lastO ? Math.max(0, 1 - (t - lastO[0]) / 0.45) : 0;
      kid.userData.walk(t, false); kid.userData.arms[0].rotation.z = 1.4 * reach + 0.1;
      if (win && t > win[0]) { const c = (t - win[0]); if (c < 0.6) kid.userData.arms.forEach(a => (a.rotation.z = 2.8)); kid.userData.body.position.y = Math.abs(Math.sin(c * 9)) * 0.12 * (c < 0.6 ? 1 : 0); }
      if (t > undT - 0.2) { kid.userData.arms.forEach((a, i) => (a.rotation.z = 2.8 + Math.sin(t * 8 + i) * 0.2)); kid.userData.body.position.y = Math.abs(Math.sin(t * 7)) * 0.1; }
    } else if (t >= T0(16)) { kid.position.set(L / 2 + 2.6, 0, -1.4); kid.rotation.y = Math.PI; kid.userData.walk(t, false); }

    let gOn = false; fold(false); gus.rotation.set(0, 0, 0);
    if (gOn13) {
      gOn = true;
      const land = prog(t, T0(13) - 0.05, 0.7, ease.out);
      gus.position.copy(GPOS).add(V3(-(1 - land) * 3, (1 - land) * 2.5, (1 - land) * 1.5));
      gus.rotation.y = 0;
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      // poke on X moves: lean in
      const { moves } = boardAt(t);
      const lastX = moves.filter(m => m[1] === 'x').pop();
      if (lastX) { const d = t - lastX[0] + 0.25; if (d > 0 && d < 0.5) { gus.rotation.z = -Math.sin(d / 0.5 * Math.PI) * 0.35; const c = cell(lastX[2], lastX[3]); gus.position.y += Math.max(0, (c.y - 0.6)) * Math.sin(d / 0.5 * Math.PI); } }
      // after losing: stamping and flapping
      if (t > undT - 0.1) { const c = t - undT; gus.position.y = Math.abs(Math.sin(c * 9)) * 0.22; gus.userData.flap(t, Math.sin(c * 9) > 0.3); if (!(Math.sin(c * 9) > 0.3)) fold(); gus.rotation.y = -1.6 * prog(t, undT - 0.1, 0.45) + Math.sin(c * 6) * 0.12; }
    }
    if (t >= T0(18)) {
      gOn = true;
      const k = prog(t, T0(18), 0.6, ease.out);
      gus.position.set(GF.x + (1 - k) * 1.2, GF.y + (1 - k) * 1.8, GF.z + (1 - k) * 0.8);
      gus.rotation.set(0, Math.atan2(-(camera.position.z - GF.z), camera.position.x - GF.x) - 0.7, 0);
      const bob = t > T0(18) + 0.8 && t < T1(18) - 0.6 ? Math.sin((t - T0(18)) * 6) * 0.1 : 0;
      gus.rotation.y += bob;
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) fold();
    }
    gus.visible = gOn;

    // golden guests walking into the door
    guests.forEach((p, k) => { const vis = t >= T0(16) && t < T0(18); p.visible = vis; if (!vis) return; const s = ((t - T0(16)) * 0.9 + k * 1.6) % 9; p.position.set(L / 2 + 9 - s, 0, (k % 2 ? 0.3 : -0.3)); p.rotation.y = Math.PI; p.userData.walk(t, true, 7); p.visible = p.position.x > L / 2 + 0.6; });
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TOP = 1.08, T2 = TOP - 0.42;
    shown(Lb.plant, t, plantT - 0.1, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.wood, t, woodT - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.trees, t, forT - 0.1, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.stone, t, quarT - 0.1, T0(3), 0, T2, 0.1, cam);
    shown(Lb.qasab, t, qasT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.seven, t, sevenT - 0.1, T0(4), 0, T2, 0.1, cam);
    shown(Lb.flimsy, t, flimT - 0.1, bunT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.bundle, t, bunT - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.tie, t, bendT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.parab, t, parT - 0.1, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.odd, t, oddT - 0.1, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.eleven, t, elevT - 0.1, T0(8), 0, T2, 0.1, cam);
    shown(Lb.len, t, lenT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.high, t, highT - 0.1, T0(9), 0, T2, 0.1, cam);
    shown(Lb.sun, t, sunT - 0.1, matT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.mats, t, matT - 0.1, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.lattice, t, latT - 0.1, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.breeze, t, bzT - 0.1, T0(11), 0, T2, 0.1, cam);
    shown(Lb.reed, t, ropeT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.days, t, daysT - 0.2, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.game, t, nouT - 0.2, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.undef, t, undT - 0.1, T0(15), 0, TOP, 0.1, cam);
    if (t >= remT - 0.2 && t < T0(15)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.6, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.rematch, cam, clamp(hx * ASP + 0.05, -0.6, 0.3), 0.5, fit(B.rematch, 0.12), pk(t, remT - 0.2)); } else B.rematch.visible = false;
    shown(Lb.ancient, t, thouT - 0.2, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.wh, t, whT - 0.1, T0(17), 0, TOP, 0.09, cam);
    shown(Lb.y16, t, y16T - 0.1, T0(17), 0, T2, 0.09, cam);
    shown(Lb.title, t, T0(17) + 0.1, T0(18), 0, 1.28, 0.11, cam);
    shown(Lb.sub, t, T0(17) + 0.6, T0(18), 0, 0.9, 0.065, cam);
    shown(Lb.sub2, t, T0(17) + 1.1, T0(18), 0, 0.62, 0.055, cam);
    if (t >= T0(18) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.02, -0.37), 0.09, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const span = (i, j) => T0(j) - T0(i);
  const orb = (c, a, r, y, ly) => ({ pos: [c.x + Math.sin(a) * r, y, c.z + Math.cos(a) * r], look: [c.x, ly, c.z] });
  // S0 hook: fast low skim down the reed channel behind a canoe, rising toward the island
  dir.follow(0, (t, u) => { const k = ease.cruise(u); const x = lerp(CH.x0 + 8, CH.x1 + 4, k); return { pos: [x, 1.1 + k * k * 5.5 + Math.sin(t * 3.3) * 0.08, CH.z + Math.sin(t * 1.3) * 0.5 - k * k * 6], look: [x + 12, 1.4 + k * 0.6, CH.z - 2 - k * 16] }; });
  // S1-S2 naive hall pops, then sinks: low orbit
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(clamp((t - T0(1)) / span(1, 3))); return orb(HERO, lerp(0.5, 1.6, k), lerp(13, 9.5, k), lerp(3.2, 1.6, k), lerp(1.8, 0.8, k)); });
  // S3 crane up the giant reed
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [RB.x - 4.2 + k * 1.2, lerp(1.0, 7.6, k), RB.z + 5.4 - k * 0.8], look: [RB.x, lerp(1.6, 7.2, k), RB.z] }; });
  // S4 bundle binding: close arc along the bundle
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [BP.x + lerp(4.5, -1.5, k), lerp(1.6, 2.6, k), BP.z + lerp(4.2, 4.8, k)], look: [BP.x + lerp(2.0, -0.5, k), 0.6, BP.z] }; });
  // S5-S6 bundles rise and bend: rise with them, then follow the load down
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(clamp((t - T0(5)) / span(5, 7))); return { pos: [ax(MID) + lerp(9.5, 7.0, k), lerp(1.6, 3.4, k) - Math.max(0, k - 0.6) * 2.0, lerp(5.5, -4.0, k)], look: [ax(MID), lerp(2.4, 2.8, k), 0] }; });
  // S7-S8 arches pop down the line, then dimensions: diagonal glide
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(clamp((t - T0(7)) / span(7, 9))); return { pos: [lerp(-14, 13, k), lerp(4.2, 3.0, k), lerp(9.5, 11.0, k)], look: [lerp(-4, 2.5, k), 2.4, 0] }; });
  // S9 inside the hall looking up as mats unroll
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5.0, -1.2, k), lerp(1.3, 1.7, k), 0.9], look: [lerp(-1.0, 4.5, k), 3.6, -0.3] }; });
  // S10 end-on 3/4 as lattices rise and the breeze passes through
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return orb(V3(L / 2, 0, 0), lerp(1.1, 0.55, k), lerp(9.5, 7.5, k), lerp(2.0, 2.8, k), 2.2); });
  // S11 close on the rope rings at the front corner arch base
  const C11 = V3(ax(NA - 1), 0, AW);
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [C11.x + lerp(4.0, 3.2, k), lerp(0.9, 2.6, k), C11.z + lerp(3.4, 4.6, k)], look: [C11.x + 0.9, lerp(1.0, 1.8, k), C11.z + 0.4] }; });
  // S12 time-lapse: wide fast orbit
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); return orb(HERO, lerp(-0.6, 0.7, k), lerp(22, 19, k), lerp(9, 7, k), 1.8); });
  // S13-S14 the game at the front lattice: Gus in profile, kid behind
  const BW = fw(BC);
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(clamp((t - T0(13)) / span(13, 15))); const a = lerp(1.1, 0.8, k), d = lerp(2.6, 1.9, k); return { pos: [BW.x - Math.cos(a) * d, lerp(1.15, 0.85, k), BW.z - 0.2 + Math.sin(a) * d], look: [BW.x - 0.25, 0.42, BW.z - 0.25] }; });
  // S15 glide across the relief
  const RN = V3(Math.sin(0.5), 0, Math.cos(0.5)), RT = V3(Math.cos(0.5), 0, -Math.sin(0.5));
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); const c = RS.clone().add(V3(0, 2.3, 0)); const p = c.clone().addScaledVector(RN, lerp(4.6, 3.6, k)).addScaledVector(RT, lerp(-3.6, 3.4, k)); return { pos: [p.x, lerp(1.6, 3.0, k), p.z], look: c.clone().addScaledVector(RT, lerp(-1.0, 0.8, k)).toArray() }; });
  // S16 golden aerial pull-up over the marsh
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(22, 30, k), lerp(5, 15, k), lerp(12, 22, k)], look: [lerp(4, 0, k), lerp(2.6, 2.0, k), 0] }; });
  // S17 golden orbit
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); return orb(HERO, lerp(0.7, 1.5, k), lerp(17, 14.5, k), lerp(4.0, 5.5, k), 3.2); });
  // S18 Gus on the mat roll by the door: camera moves toward and around him
  const FA0 = Math.PI / 2 + 0.75, FA1 = Math.PI / 2 + 0.35, FE = 0.1;
  dir.follow(T0(18), (t, u) => {
    const G = GF.clone(); G.y += 0.45;
    const k = ease.linear(u), d = lerp(3.1, 2.9, k), a = lerp(FA0, FA1, k);
    const f = V3(Math.sin(a) * Math.cos(FE), Math.sin(FE), Math.cos(a) * Math.cos(FE));
    return { pos: G.clone().addScaledVector(f, d).toArray(), look: G.clone().add(V3(0, 0.305 * d, 0)).toArray() };
  });

  const punchT = [plantT, nailT, forT, sevenT, bunT, tieT, parT, elevT, lenT, matT, latT, ropeT, daysT, nouT, undT, thouT, whT, T0(17) + 0.1];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [plantT, woodT, forT, quarT, qasT, sevenT, flimT, bunT, bendT, parT, oddT, elevT, lenT, highT, sunT, matT, latT, bzT, ropeT, daysT, nouT, undT, remT - 0.2, thouT, whT, y16T, T0(17) + 0.1, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tieT, type: 'thud' }, { t: forT + 0.4, type: 'thud' }, { t: quarT, type: 'thud' }, { t: lenT, type: 'ding' }, { t: wins[0][0], type: 'ding' }, { t: wins[1][0], type: 'ding' }, { t: wins[2][0], type: 'ding' }, { t: T0(17) + 0.1, type: 'ding' });
  for (let k = 0; k < NA - 1; k++) sfx.push({ t: repT + 0.25 + k * 0.2 + 0.2, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  scene.updateMatrixWorld(true);
  const occ = []; hero.traverse(o => o.isMesh && occ.push(o));
  { const G = GF.clone(); G.y += 0.45; const p = G.clone().add(V3(Math.sin(FA1) * 3, 0.3, Math.cos(FA1) * 3)); if (!kit.isClear(occ, p.toArray(), G.toArray(), 0.3)) console.error('mudhif: finale shot blocked'); }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
