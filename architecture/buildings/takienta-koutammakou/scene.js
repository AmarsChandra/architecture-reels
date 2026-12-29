// Takienta tower houses of Koutammakou — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { withFollow, screenPlace, toScreen, inst, baobab, shea, folk, goat, cow, courseTexture, plasterTexture, thatchTexture, groundTexture, towerGeo, wallGeo, granary, turret, takienta } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  stage.renderer.localClippingEnabled = true;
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
  const shadowed = m => { m.castShadow = m.receiveShadow = true; return m; };

  // ---------------- materials ----------------
  const cTex = courseTexture(6, [176, 112, 72], 3);
  const wallMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.95 });
  const thatchMat = new THREE.MeshStandardMaterial({ map: thatchTexture(), roughness: 0.95 });
  const mats = { wall: wallMat, thatch: thatchMat, thatchDark: kit.mat(0x7a5f30), roof: kit.mat(0x9a6a44), dark: kit.mat(0x1c120d) };
  const pTex = plasterTexture('#d39a70');

  // ---------------- world: savanna with hills ----------------
  const gTex = groundTexture(); gTex.repeat.set(3000 / 10, 3000 / 10);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const hillMat = kit.mat(0x7f8a4c);
  for (const [x, z, sx, sy, sz] of [[-60, -260, 140, 46, 70], [140, -220, 120, 36, 80], [-240, -120, 90, 40, 110], [260, 40, 80, 30, 120], [-200, 200, 120, 34, 60], [80, 280, 150, 30, 60]]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillMat); h.scale.set(sx, sy, sz); h.position.set(x, 0, z); scene.add(h);
  }

  // key sites
  const HERO = V3(0, 0, 0), NV = V3(-34, 0, 36), BP = V3(30, 0, 32), TL = V3(-30, 0, -34);
  const ST = { z: 80, x0: -118, x1: -40 };        // hook street
  const keep = (x, z) => Math.hypot(x - HERO.x, z - HERO.z) > 17 && Math.hypot(x - NV.x, z - NV.z) > 12 && Math.hypot(x - BP.x, z - BP.z) > 12 && Math.hypot(x - TL.x, z - TL.z) > 13 && !(x > ST.x0 - 10 && x < ST.x1 + 10 && Math.abs(z - ST.z) < 13);

  // ---------------- the village (merged per material) ----------------
  const village = new THREE.Group(); scene.add(village);
  const rv = rng(23);
  for (let x = -170; x < 170; x += 25) for (let z = -170; z < 170; z += 25) {
    const px = x + (rv() - 0.5) * 12, pz = z + (rv() - 0.5) * 12;
    if (rv() < 0.55 && keep(px, pz)) takienta(kit, village, [px, pz], mats, rv, 0.9 + rv() * 0.25);
  }
  // hook street: houses lining both sides
  for (let x = ST.x0; x < ST.x1; x += 13) for (const sd of [1, -1]) takienta(kit, village, [x + rv() * 3, ST.z + sd * (7.0 + rv() * 0.8)], mats, rv, 0.85 + rv() * 0.15);
  const trs = rng(5);
  for (let i = 0; i < 30; i++) { const x = -200 + trs() * 400, z = -200 + trs() * 400; if (keep(x, z)) baobab(kit, village, [x, z], 0.8 + trs() * 0.5); }
  for (let i = 0; i < 90; i++) { const x = -200 + trs() * 400, z = -200 + trs() * 400; if (keep(x, z)) shea(kit, village, [x, z], 0.9 + trs() * 0.6); }
  baobab(kit, village, [-14, -20], 1.2); shea(kit, village, [18, -14], 1.2); shea(kit, village, [-20, 16], 1.0); baobab(kit, village, [ST.x0 + 30, ST.z - 13], 1.1);
  {
    village.updateMatrixWorld(true);
    const buckets = new Map();
    village.traverse(o => { if (o.isMesh) { const g = o.geometry.index ? o.geometry.clone() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!buckets.has(o.material)) buckets.set(o.material, []); buckets.get(o.material).push(g); } });
    village.clear();
    for (const [m, list] of buckets) village.add(shadowed(new THREE.Mesh(mergeGeometries(list), m)));
  }
  // ground detail: grass tufts, pebbles and millet patches near the action (instanced)
  {
    const gr = rng(41), NT = 4200;
    const tuft = inst(scene, new THREE.ConeGeometry(0.08, 0.34, 5).translate(0, 0.17, 0), kit.mat(0x8f9244), NT, false);
    const peb = inst(scene, new THREE.DodecahedronGeometry(0.12, 0), kit.mat(0x8e6a4c), NT, false);
    const zones = [[ST.x0 - 6, ST.z - 6, ST.x1 + 6, ST.z + 6], [HERO.x - 16, HERO.z - 16, HERO.x + 16, HERO.z + 16], [NV.x - 10, NV.z - 10, NV.x + 10, NV.z + 10], [BP.x - 10, BP.z - 10, BP.x + 10, BP.z + 10], [TL.x - 11, TL.z - 11, TL.x + 11, TL.z + 11]];
    for (let i = 0; i < NT; i++) {
      const [x0, z0, x1, z1] = zones[i % zones.length], x = x0 + gr() * (x1 - x0), z = z0 + gr() * (z1 - z0);
      const inside = [[HERO, 6.2], [NV, 2.4], [BP, 2.0], [TL, 5.4]].some(([c, r]) => Math.hypot(x - c.x, z - c.z) < r);
      if (inside) { dm.scale.setScalar(1e-4); dm.updateMatrix(); tuft.setMatrixAt(i, dm.matrix); peb.setMatrixAt(i, dm.matrix); continue; }
      dm.position.set(x, 0, z); dm.rotation.set(0, gr() * 6, 0); dm.scale.setScalar(0.5 + gr() * 0.9); dm.updateMatrix(); tuft.setMatrixAt(i, dm.matrix);
      dm.position.set(x + (gr() - 0.5) * 2, 0.04, z + (gr() - 0.5) * 2); dm.scale.set(1 + gr(), 0.6, 1 + gr()); dm.updateMatrix(); peb.setMatrixAt(i, dm.matrix);
    }
    const NM = 2600, stalk = inst(scene, new THREE.CylinderGeometry(0.025, 0.035, 2.2, 4).translate(0, 1.1, 0), kit.mat(0x9a8a4a), NM, false), headM = inst(scene, new THREE.ConeGeometry(0.09, 0.4, 5).translate(0, 2.35, 0), kit.mat(0xa0562e), NM, false);
    const fields = [[22, -30, 18, 12], [-48, 10, 10, 16], [ST.x0 + 4, ST.z + 22, 30, 7], [ST.x0 + 40, ST.z - 22, 28, 7], [52, 8, 12, 20]];
    for (let i = 0; i < NM; i++) {
      const [cx, cz, hx, hz] = fields[i % fields.length], x = cx + (gr() - 0.5) * 2 * hx, z = cz + (gr() - 0.5) * 2 * hz;
      dm.position.set(x, 0, z); dm.rotation.set((gr() - 0.5) * 0.15, gr() * 6, (gr() - 0.5) * 0.15); dm.scale.setScalar(0.8 + gr() * 0.4); dm.updateMatrix(); stalk.setMatrixAt(i, dm.matrix); headM.setMatrixAt(i, dm.matrix);
    }
  }

  // ---------------- hook street life ----------------
  const street = [];
  const tunics = [0x3f6fa8, 0xc9572e, 0xe2b13c, 0x5a8a4a, 0x8a3e6e, 0xe8e0d0];
  for (let n = 0; n < 16; n++) { const kid = n % 4 === 0; const p = folk(kit, scene, tunics[n % 6], n, { wrap: n % 3 === 1 ? tunics[(n + 2) % 6] : null }); p.scale.setScalar(kid ? 0.62 : 1); street.push({ p, x0: ST.x0 + n * 5.2, z: ST.z + (n % 2 ? 2.2 : -2.4) + (n % 3) * 0.4, v: kid ? 2.8 : (n % 2 ? 1.2 : -1.1) }); }
  const herd = [];
  for (let n = 0; n < 9; n++) { const g = goat(kit, scene, n, n % 3 ? 0xece4d4 : 0x5a4636); herd.push({ g, x: ST.x0 + 26 + (n % 3) * 1.3 + Math.floor(n / 3) * 9, z0: ST.z - 6 - (n % 2) * 1.2, ph: n * 0.7 }); }
  on(t => {
    const vis = t < T0(1) + 0.01;
    street.forEach(s => { s.p.visible = vis; if (!vis) return; s.p.position.set(s.x0 + s.v * t, 0, s.z); s.p.rotation.y = s.v > 0 ? 0 : Math.PI; s.p.userData.walk(t, true, s.v > 2 ? 11 : 7); });
    herd.forEach(h => { h.g.visible = vis; if (!vis) return; const z = h.z0 + t * 3.2; h.g.position.set(h.x + Math.sin(t * 2 + h.ph) * 0.3, Math.abs(Math.sin(t * 9 + h.ph)) * 0.05, z); h.g.rotation.y = -Math.PI / 2; h.g.userData.walk(t); });
  });

  // ---------------- S1-S6: the naive hut that grows a storey ----------------
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), NV.z + 50);
  const nvWall = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.95, side: THREE.DoubleSide, clippingPlanes: [cutPlane] });
  const nvSlabMat = new THREE.MeshStandardMaterial({ color: 0x8e5e3c, roughness: 0.95, clippingPlanes: [cutPlane] });
  const nv = new THREE.Group(); nv.position.copy(NV); scene.add(nv);
  const NR = 1.8, NH = 2.4, NH2 = 2.2;
  const nvLow = shadowed(new THREE.Mesh(towerGeo(NR, NH, 28, NR * 0.97), nvWall)); nv.add(nvLow);
  const nvUp = shadowed(new THREE.Mesh(towerGeo(NR * 0.97, NH2, 28, NR * 0.94, true), nvWall)); nvUp.position.y = NH; nv.add(nvUp);
  const nvDoor = kit.box(nv, [0.8, 1.3, 0.12], 0, [0, 0, NR - 0.02], { material: mats.dark });
  const nvCap = new THREE.Group(); nv.add(nvCap);
  { const c = shadowed(new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.7, 20), thatchMat)); c.position.y = 0.85; nvCap.add(c); }
  // inside: livestock + family
  const nvGoats = [0, 1, 2].map(k => { const g = goat(kit, nv, k + 3, k === 1 ? 0x5a4636 : 0xece4d4); g.visible = false; return g; });
  const nvKids = [0, 1].map(k => { const p = folk(kit, nv, tunics[k + 1], k); p.scale.setScalar(0.6); p.visible = false; return p; });
  const nvSacks = [0, 1, 2].map(k => { const s = kit.box(nv, [0.5, 0.6, 0.4], 0xd8c69a, [0, 0, 0]); s.visible = false; return s; });
  const nvFam = [0, 1].map(k => { const p = folk(kit, nv, tunics[k * 3], k + 5, { wrap: k ? 0xe2b13c : null }); p.visible = false; return p; });
  // the failing mud slab (two halves hinging down)
  const slabHalves = [1, -1].map(s => { const piv = new THREE.Group(); piv.position.set(s * NR * 0.95, NH, 0); nv.add(piv); const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(NR * 0.95, NR * 0.95, 0.22, 20, 1, false, s > 0 ? Math.PI : 0, Math.PI), nvSlabMat)); m.position.set(-s * NR * 0.95, 0.11, 0); piv.add(m); return piv; });
  // beams, branches, tamped earth
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9, clippingPlanes: [cutPlane] });
  const beams = []; for (let k = 0; k < 6; k++) { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, NR * 2.05, 7), beamMat)); b.rotation.z = Math.PI / 2; b.position.set(0, NH + 0.08, -1.25 + k * 0.5); nv.add(b); beams.push(b); }
  const NB = 34, branchMesh = inst(nv, new THREE.CylinderGeometry(0.03, 0.04, NR * 1.9, 5), new THREE.MeshStandardMaterial({ color: 0x8a6a40, roughness: 0.9, clippingPlanes: [cutPlane] }), NB);
  const earthLayer = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(NR * 0.97, NR * 0.97, 0.26, 24), nvSlabMat)); earthLayer.position.y = NH + 0.2; nv.add(earthLayer);
  const tamper = folk(kit, nv, 0xc9572e, 9); tamper.visible = false;
  // terrace life
  const millet = []; for (let k = 0; k < 14; k++) { const m = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 5), kit.mat(0xb04e2a))); m.rotation.z = Math.PI / 2; m.position.set(-0.9 + (k % 5) * 0.35, NH + 0.4, 0.3 + Math.floor(k / 5) * 0.3); m.rotation.y = k; nv.add(m); millet.push(m); }
  const mat = kit.box(nv, [1.6, 0.04, 0.8], 0xd8c08a, [0.2, NH + 0.33, -0.75]);
  const sleeper = folk(kit, nv, 0x3f6fa8, 2); sleeper.rotation.z = Math.PI / 2; sleeper.visible = false;

  // ---------------- the hero takienta ----------------
  const hero = new THREE.Group(); hero.position.copy(HERO); scene.add(hero);
  const HR = 4.6, TR = 1.3, HH = 2.6, NT = 8;
  const ang = k => (k + 0.5) / NT * Math.PI * 2;
  const tp = k => V3(Math.cos(ang(k)) * HR, 0, Math.sin(ang(k)) * HR);
  const wetMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.95 });      // tower 6: rain + plaster
  const xrMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.95, transparent: true, opacity: 1 });  // tower 0 + its walls: x-ray
  const towers = [], walls = [];
  for (let k = 0; k < NT; k++) {
    const m = shadowed(new THREE.Mesh(towerGeo(TR, HH + 0.3, 22), k === 6 ? wetMat : k === 0 ? xrMat : wallMat)); m.position.copy(tp(k)); hero.add(m); towers.push(m);
  }
  const WL = 2 * HR * Math.sin(Math.PI / NT);
  for (let k = 0; k < NT; k++) {
    const a = (ang(k) + ang(k + 1)) / 2, r = HR * Math.cos(Math.PI / NT);
    const m = shadowed(new THREE.Mesh(wallGeo(WL, HH - 0.1, 0.42), (k === 0 || k === 7) ? xrMat : wallMat)); m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.y = -a + Math.PI / 2; hero.add(m); walls.push(m);
  }
  const doorX = -HR * Math.cos(Math.PI / NT) - 0.22;
  const heroDoor = kit.box(hero, [0.08, 1.35, 0.8], 0, [doorX, 0, 0], { material: mats.dark });
  const deck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(HR * Math.cos(Math.PI / NT) + 0.05, HR * Math.cos(Math.PI / NT) + 0.05, 0.24, NT, 1, false, Math.PI / 2 - Math.PI / NT * 0 ), mats.roof)); deck.position.y = HH - 0.05; deck.rotation.y = Math.PI / NT; hero.add(deck);
  const beamEnds = new THREE.Group(); hero.add(beamEnds);
  for (let k = 0; k < NT; k++) { const a = (ang(k) + ang(k + 1)) / 2, r = HR * Math.cos(Math.PI / NT); for (const o of [-0.7, 0, 0.7]) { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 6), kit.mat(0x6b4a2e))); const px = Math.cos(a) * (r + 0.2) - Math.sin(a) * o, pz = Math.sin(a) * (r + 0.2) + Math.cos(a) * o; b.position.set(px, HH - 0.18, pz); b.rotation.set(0, 0, 0); b.lookAt(V3(px * 2, HH - 0.18, pz * 2)); b.rotateX(Math.PI / 2); beamEnds.add(b); } }
  // upper level: granaries and sleeping rooms on tower tops, drying millet + mats on the deck
  const grans = [1, 2, 5].map(k => { const g = granary(kit, hero, mats, 1.0); g.g.position.copy(tp(k)).setY(HH + 0.3); return g; });
  const turrets = [7, 0].map(k => { const tu = turret(kit, hero, mats, 1.0); tu.position.copy(tp(k)).setY(HH + 0.3); tu.rotation.y = -ang(k) + Math.PI; return tu; });
  const tw6Top = new THREE.Group(); hero.add(tw6Top);
  { const g = granary(kit, tw6Top, mats, 0.9); g.g.position.copy(tp(6)).setY(HH + 0.3); }
  const deckProps = new THREE.Group(); hero.add(deckProps);
  for (let k = 0; k < 24; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 5), kit.mat(0xb04e2a)); m.rotation.z = Math.PI / 2; m.rotation.y = k * 1.7; m.position.set(0.6 + (k % 6) * 0.32, HH + 0.14, -1.2 + Math.floor(k / 6) * 0.3); deckProps.add(m); }
  kit.box(deckProps, [1.7, 0.04, 0.9], 0xd8c08a, [-1.2, HH + 0.07, 1.2]);
  kit.box(deckProps, [1.7, 0.04, 0.9], 0xc9a870, [-1.6, HH + 0.07, -0.3]);
  { const ld = new THREE.Group(); ld.position.set(-0.8, 0, -1.8); hero.add(ld); const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.2, 6), kit.mat(0x6b4a2e))); pole.position.y = 1.6; pole.rotation.z = 0.25; ld.add(pole); }
  const heroUpper = [...grans.map(g => g.g), ...turrets, tw6Top, deckProps];
  // tower-6 plaster skin, rain, runnels
  const plasterClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const plasterMat = new THREE.MeshStandardMaterial({ map: pTex, color: 0xffffff, roughness: 0.3, metalness: 0.05, clippingPlanes: [plasterClip] });
  const pSkin = shadowed(new THREE.Mesh(towerGeo(TR + 0.035, HH + 0.3, 22), plasterMat)); pSkin.position.copy(tp(6)); hero.add(pSkin);
  const runnels = []; for (let k = 0; k < 7; k++) { const a = ang(6) + Math.PI + (k - 3) * 0.22 + Math.PI; const r = kit.box(hero, [0.06, 1, 0.06], 0x4a3020, [0, 0, 0]); r.geometry.translate(0, -0.5, 0); r.position.set(tp(6).x + Math.cos(ang(6) + (k - 3) * 0.2) * (TR + 0.04), HH + 0.25, tp(6).z + Math.sin(ang(6) + (k - 3) * 0.2) * (TR + 0.04)); r.visible = false; runnels.push(r); }
  const NRain = 700, rainMesh = inst(scene, new THREE.BoxGeometry(0.02, 0.6, 0.02), new THREE.MeshBasicMaterial({ color: 0xcfe0f0, transparent: true, opacity: 0.6 }), NRain, false); rainMesh.visible = false;
  const rainSeed = []; { const r = rng(77); for (let i = 0; i < NRain; i++) rainSeed.push([r() * 2 - 1, r(), r() * 2 - 1]); }
  const rainSky = new THREE.Color(0x8d939a);
  const plasterers = [0, 1].map(k => folk(kit, scene, k ? 0x8a3e6e : 0xe2b13c, k * 3, { wrap: k ? 0x3f6fa8 : 0xc9572e }));
  const pots = [0, 1].map(k => { const p = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(0x7a4a2e))); p.scale.y = 0.8; scene.add(p); return p; });
  // family stepping out of the west door
  const doorFam = [0, 1, 2].map(k => { const p = folk(kit, scene, tunics[(k + 3) % 6], k + 11, { wrap: k === 1 ? 0xe2b13c : null }); if (k === 2) p.scale.setScalar(0.62); return p; });
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4, 24), new THREE.MeshBasicMaterial({ color: 0xffd68a, fog: false })); sunDisc.visible = false; scene.add(sunDisc);
  // dimension line across the compound
  const dimMat = kit.mat(0xffd36b, { emissive: 0xffb020, emissiveIntensity: 0.6 });
  const dimY = HH + 3.6, dimL = HR + TR;
  const dimRod = kit.rod(scene, [0, dimY, -dimL], [0, dimY, dimL], 0.07, 0, { material: dimMat });
  const dimTicks = [-1, 1].map(s => { const t = kit.box(scene, [0.12, 1.0, 0.12], 0, [0, dimY - 0.5, s * dimL], { material: dimMat, center: false }); return t; });
  // x-ray goat + heart inside, behind tower 0
  const GU = V3(Math.cos(ang(0)), 0, Math.sin(ang(0)));
  const xGoat = goat(kit, hero, 4, 0xece4d4); xGoat.position.copy(GU.clone().multiplyScalar(HR - TR - 0.7)); xGoat.rotation.y = -ang(0) - Math.PI / 2;
  xGoat.userData.legs.forEach(l => l.scale.set(1, 0.3, 1)); xGoat.position.y = -0.2;
  const xLight = new THREE.PointLight(0xffd9a0, 0, 6); xLight.position.copy(xGoat.position).setY(1.6); hero.add(xLight);
  const heart = new THREE.Group(); scene.add(heart); heart.visible = false;
  { const hm = new THREE.MeshBasicMaterial({ color: 0xff3b5c, depthTest: false, transparent: true, fog: false }); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), hm); b.position.set(s * 0.13, 0.1, 0); heart.add(b); } const c = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.42, 16), hm); c.rotation.z = Math.PI; c.position.y = -0.17; heart.add(c); heart.traverse(o => (o.renderOrder = 9)); }

  // ---------------- S11: building a tower course by course ----------------
  const NCo = 7, CO_H = 0.42, BR = 1.25;
  const courses = []; for (let k = 0; k < NCo; k++) { const m = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.6, color: 0x8a6a5a }); const c = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(BR * (0.97 - k * 0.006), BR * (1.0 - k * 0.006), CO_H, 22, 1, true), m)); c.material.side = THREE.DoubleSide; c.geometry.translate(0, CO_H / 2, 0); c.position.set(BP.x, k * CO_H, BP.z); scene.add(c); courses.push(c); }
  const bpWall = shadowed(new THREE.Mesh(wallGeo(3, 1.26, 0.4), wallMat)); bpWall.position.set(BP.x + BR + 1.3, 0, BP.z - 0.6); bpWall.rotation.y = 0.4; scene.add(bpWall);
  const pile = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x6e4228))); pile.scale.y = 0.6; pile.position.set(BP.x - 2.6, 0, BP.z + 1.6); scene.add(pile);
  const waterPot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), kit.mat(0x7a4a2e))); waterPot.position.set(BP.x - 2.0, 0.3, BP.z + 2.7); scene.add(waterPot);
  const builders = [0, 1].map(k => folk(kit, scene, k ? 0x5a8a4a : 0xe8e0d0, k * 2 + 1));
  const carrier = folk(kit, scene, 0xc9572e, 7);
  const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), kit.mat(0x6e4228))); scene.add(ball);

  // ---------------- S14: time-lapse house ----------------
  const tlMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.9 });
  const tlG = new THREE.Group(); tlG.position.copy(TL); scene.add(tlG);
  const tlParts = [];
  { const n = 8, R = 4.0, H = 2.5; const pts = [];
    for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2, px = Math.cos(a) * R, pz = Math.sin(a) * R; pts.push([px, pz]); const t = shadowed(new THREE.Mesh(towerGeo(1.15, H + 0.25, 18), tlMat)); t.position.set(px, 0, pz); tlG.add(t); tlParts.push({ o: t, k }); if (k % 3 === 1) { const g = granary(kit, tlG, { ...mats, wall: tlMat }, 0.85); g.g.position.set(px, H + 0.25, pz); tlParts.push({ o: g.g, k, top: H + 0.25 }); } else if (k % 3 === 2) { const tu = turret(kit, tlG, { ...mats, wall: tlMat }, 0.85); tu.position.set(px, H + 0.25, pz); tlParts.push({ o: tu, k, top: H + 0.25 }); } }
    for (let k = 0; k < n; k++) { const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % n], len = Math.hypot(bx - ax, bz - az); const w = shadowed(new THREE.Mesh(wallGeo(len, H - 0.1, 0.38), tlMat)); w.position.set((ax + bx) / 2, 0, (az + bz) / 2); w.rotation.y = -Math.atan2(bz - az, bx - ax); tlG.add(w); tlParts.push({ o: w, k: k + 0.5 }); }
    const dk = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.22, 24), mats.roof)); dk.position.y = H - 0.05; tlG.add(dk); tlParts.push({ o: dk, k: 8 });
    kit.box(tlG, [0.1, 1.2, 0.8], 0, [-R * Math.cos(Math.PI / n) - 0.2, 0, 0], { material: mats.dark });
  }
  tlParts.forEach(p => (p.base = p.o.position.y));
  const tlCrew = [0, 1, 2].map(k => folk(kit, scene, tunics[k + 2], k + 20));

  // ---------------- Gus ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const fold = (on = true) => gus.children.forEach(c => { if (c.userData.side) { c.rotation.x = on ? 0.75 * c.userData.side : 0.15 * c.userData.side; c.scale.set(1, 1, on ? 0.5 : 1); } });
  const steth = new THREE.Group(); gus.add(steth);
  { const sm = kit.mat(0x2d5fb8); for (const s of [1, -1]) kit.rod(steth, [0.66, 1.25, 0.29 * s], [0.6, 0.8, 0.06 * s], 0.045, 0, { material: sm }); kit.rod(steth, [0.6, 0.8, 0], [1.16, 1.0, 0], 0.05, 0, { material: sm });
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 14), kit.mat(0xc9ced6, { metalness: 0.6, roughness: 0.3 })); cp.rotation.z = Math.PI / 2; cp.position.set(1.2, 0.98, 0); steth.add(cp); }
  const G15 = tp(0).clone().addScaledVector(GU, TR + 0.62);       // Gus at the foot of tower 0, facing it
  const G15_YAW = Math.atan2(GU.z, -GU.x);
  const GFU = V3(Math.cos(ang(4)), 0, Math.sin(ang(4)));          // finale: on top of tower 4, near its outer edge
  const GP = tp(4).clone().addScaledVector(GFU, 0.55).setY(HH + 0.3);

  // ---------------- labels ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    earth: lab('MADE OF EARTH', { color: '#ffd9a0' }), hut: lab('ONE ROUND HUT'), room: lab('ONE ROOM', { color: '#ff9a7a' }),
    lv2: lab('2 LEVELS', { color: '#fff2c8' }), fam: lab('FAMILY ABOVE', { color: '#ffe08a' }), ani: lab('ANIMALS BELOW', { color: '#c8ff8a' }),
    sag: lab('SAGS!', { color: '#ff7a6a' }), beams: lab('WOOD BEAMS', { color: '#ffd9a0' }), branch: lab('BRANCHES', { color: '#c8ff8a' }), tamp: lab('TAMPED EARTH', { color: '#ffd9a0' }),
    terr: lab('ROOF TERRACE', { color: '#fff2c8' }), eight: lab('~8 TOWERS', { color: '#ffe08a' }), twelve: lab('~12 M ACROSS', { color: '#ffcf7a' }),
    gran: lab('GRANARIES', { color: '#fff2c8' }), west: lab('WEST DOOR', { color: '#ffcf7a' }),
    hand: lab('BY HAND', { color: '#ffd9a0' }), wet: lab('WET EARTH', { color: '#c8ff8a' }), rain: lab('RAINY SEASON', { color: '#bfe3ff' }),
    nere: lab('NÉRÉ + SHEA', { color: '#ffe08a' }), two: lab('EVERY 2 YEARS', { color: '#fff2c8' }), fifteen: lab('~15 YEARS', { color: '#ffcf7a' }),
    check: lab('CHECK-UP', { color: '#bfe3ff' }), ha: lab('50,000 HA', { color: '#fff2c8' }), wh: lab('HERITAGE 2004', { color: '#ffe08a' }),
    title: lab('TAKIENTA'), sub: lab('Koutammakou'), sub2: lab('Togo · Benin', { color: '#fff2c8' }),
  };
  const B = { baa: kit.bubble(scene, 'Baa-dum!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), B.baa, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const earthT = wt(/earth/i, 0, 2.0);
  const hutT = wt(/round/i, 1, 1.6);
  const roomT = wt(/room/i, 2, 2.6);
  const twoT = wt(/two/i, 3, 2.4), stackT = wt(/stack/i, 3, 0.8);
  const famT = wt(/family/i, 4, 2.0), aniT = wt(/livestock/i, 4, 0.2);
  const spanT = wt(/span/i, 5, 0.8), beamT = wt(/beams/i, 5, 2.2), branchT = wt(/branches/i, 5, 3.2), tampT = wt(/tamp/i, 5, 4.0);
  const terrT = wt(/terrace/i, 6, 1.8), sleepT = wt(/sleeping/i, 6, 3.2);
  const twistT = wt(/twist/i, 7, 0.6), eightT = wt(/eight/i, 7, 2.4), wallT = wt(/wall/i, 7, 4.0);
  const castleT = wt(/castle/i, 8, 1.6), twelveT = wt(/twelve/i, 8, 2.4);
  const granT = wt(/granaries/i, 9, 0.6), capT = wt(/caps/i, 9, 2.4);
  const westT = wt(/west/i, 10, 1.2), meanT = wt(/meaning/i, 10, 2.4);
  const handT = wt(/hand/i, 11, 2.4), wetT = wt(/wet/i, 11, 3.2);
  const rainT = wt(/rainy/i, 12, 1.2), washT = wt(/wash/i, 12, 2.2);
  const plasT = wt(/plaster/i, 13, 1.4), nereT = wt(/pods|neh|n[eé]r/i, 13, 2.8);
  const twoyT = wt(/two/i, 14, 1.0), rebT = wt(/rebuild/i, 14, 2.0), fifT = wt(/fifteen/i, 14, 2.8);
  const gusT = wt(/gus/i, 15, 1.2), stT = wt(/stethoscope/i, 15, 2.4);
  const beatT = wt(/heartbeat/i, 16, 1.0), goatT = wt(/goat/i, 16, 3.0);
  const haT = wt(/fifty/i, 17, 1.4), whT = wt(/heritage/i, 17, 3.2);
  const GOLD0 = T0(17);

  // ---------------- update ----------------
  let skyTex = scene.background;
  on(t => {
    // light
    const gold = prog(t, GOLD0 - 0.2, 1.2);
    if (scene.background && scene.background.isColor) scene.background = skyTex;
    setGolden(gold); skyTex = scene.background;
    sun.intensity = 2.6; hemi.intensity = 1.5 - 0.5 * gold;
    const wet = t >= T0(12) && t < plasT - 0.2;
    if (wet) { scene.background = rainSky; scene.fog.color.copy(rainSky); sun.intensity = 0.9; hemi.intensity = 1.25; }
    else if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon);
    const focus = t < T0(1) ? V3(lerp(ST.x0, ST.x1, clamp(t / T0(1))), 0, ST.z) : t < T0(7) ? NV : IN(t, 11) ? BP : IN(t, 14) ? TL : HERO;
    sun.target.position.copy(focus);
    if (IN(t, 14)) { const a = lerp(-0.9, 2.6, prog(t, T0(14), T1(14) - T0(14), ease.linear)); sun.position.set(focus.x + Math.cos(a) * 150, 40 + Math.sin(Math.min(Math.PI, a + 0.9)) * 150, focus.z + 60); }
    else sun.position.set(focus.x + lerp(90, -150, gold), lerp(170, 55, gold), focus.z + lerp(120, 70, gold));

    // ---- naive hut ----
    const nvOn = t >= T0(1) && t < T0(7);
    nv.visible = nvOn;
    if (nvOn) {
      const up = pk(t, T0(1) + 0.15, 0.6);
      nvLow.scale.set(1, Math.max(0.01, up), 1); nvDoor.visible = up > 0.6 && t < T0(4);
      const capK = prog(t, T0(1) + 0.7, 0.5, ease.out);
      const storey = t < stackT ? 0 : pk(t, stackT, 0.9);
      nvUp.visible = storey > 0.01; nvUp.scale.set(1, Math.max(0.01, storey), 1);
      // crowded: goats, kids, sacks crowd in, hut bulges, cap jiggles
      const crowd = IN(t, 2) ? prog(t, T0(2) - 0.1, 2.8, ease.linear) : 0;
      const bulge = IN(t, 2) ? Math.max(0, Math.sin((t - T0(2)) * 9)) * 0.08 * prog(t, T0(2) + 1.2, 0.6) : 0;
      nvLow.scale.x = nvLow.scale.z = 1 + bulge;
      // roof terrace: upper storey drops to a parapet, cap flies off
      const terr = t >= T0(6) ? prog(t, T0(6) + 0.1, 0.8) : 0;
      if (terr > 0) nvUp.scale.y = lerp(1, 0.22, terr);
      const capY = NH + NH2 * storey * (t >= T0(6) ? 1 : 1) + (1 - capK) * 5 + (IN(t, 2) ? Math.max(0, Math.sin((t - T0(2)) * 9)) * 0.3 * prog(t, T0(2) + 1.2, 0.6) : 0);
      const fly = t >= T0(6) ? prog(t, T0(6), 1.0, ease.in) : 0;
      nvCap.position.set(fly * 6, (t < stackT ? NH : capY) + fly * 14 + (t < stackT && t < T0(1) + 1.2 ? (1 - capK) * 5 : 0), fly * -2); nvCap.rotation.z = fly * 1.2;
      nvCap.visible = capK > 0.01 && fly < 0.99;
      // goats / kids / sacks walking in (S2), then goats on ground floor (S4-S5)
      nvGoats.forEach((g, k) => {
        const a0 = 0.6 + k * 0.9;
        if (IN(t, 2)) { const r = lerp(6, 0.6, clamp(crowd * 1.3 - k * 0.15)); g.visible = r > NR - 0.1 || true; g.position.set(Math.sin(a0) * r, 0, Math.cos(a0) * r + (r > NR ? 0 : 0)); g.rotation.y = Math.atan2(Math.cos(a0), -Math.sin(a0)) + Math.PI; g.userData.walk(t, r > 0.7 ? 1 : 0); g.visible = r > NR + 0.15; }
        else if (IN(t, 1)) { const r = 4.5 + k * 0.8; g.visible = true; g.position.set(Math.sin(a0) * r, 0, Math.cos(a0) * r); g.rotation.y = k; g.userData.walk(t, 0); }
        else if (t >= T0(4) && t < T0(6)) { const fallen = t > spanT + 0.6 && t < beamT; const ax = -0.8 + k * 0.75 + (fallen ? Math.sin(t * 6 + k) * 0.3 : 0); g.visible = true; g.position.set(ax, 0, -0.5 + (k % 2) * 0.6); g.rotation.y = fallen ? t * 3 + k : 0.3 * k; g.userData.walk(t, fallen ? 1 : 0); }
        else g.visible = false;
      });
      nvKids.forEach((p, k) => { const a0 = -0.5 - k * 0.8; if (IN(t, 2)) { const r = lerp(5.5, 0.8, clamp(crowd * 1.2 - 0.1 - k * 0.2)); p.position.set(Math.sin(a0) * r, 0, Math.cos(a0) * r); p.rotation.y = Math.atan2(Math.cos(a0), -Math.sin(a0)) + Math.PI; p.userData.walk(t, r > 0.9, 10); p.visible = r > NR + 0.15; } else p.visible = false; });
      nvSacks.forEach((s, k) => { const a0 = 2.6 + k * 0.5; if (IN(t, 2)) { const r = lerp(4.5, 0.8, clamp(crowd * 1.4 - 0.25 - k * 0.12)); s.position.set(Math.sin(a0) * r, Math.abs(Math.sin(t * 8 + k)) * 0.25, Math.cos(a0) * r); s.visible = r > NR + 0.1; } else s.visible = false; });
      // cutaway
      const cut = t >= T0(4) && t < T0(6) ? prog(t, T0(4), 0.6) : 0;
      cutPlane.constant = lerp(NV.z + 50, NV.z + 0.05, cut);
      // family up on the slab
      nvFam.forEach((p, k) => { p.visible = t >= famT - 0.3 && t < T0(5) + 0.25; p.position.set(-0.5 + k * 0.9, NH + 0.22, -0.3); p.rotation.y = Math.PI / 2 + (k ? 0.6 : -0.4); p.userData.walk(t, false); p.userData.arms[0].rotation.z = Math.sin(t * 5 + k) * 0.6; });
      // slab: present S4; sags + drops in S5; gone after
      const sag = t >= T0(5) ? prog(t, T0(5) + 0.35, 0.9, ease.in) : 0;
      slabHalves.forEach((p, k) => { const s = k ? -1 : 1; p.visible = (t >= T0(4) && t < beamT - 0.2) || (t >= T0(3) && t < T0(4) && false); p.rotation.z = s * -lerp(0, 1.1, sag); p.position.y = NH - (sag > 0.85 ? (sag - 0.85) * 12 : 0); });
      // beams, branches, earth
      beams.forEach((b, k) => { const kk = pk(t, beamT + k * 0.18, 0.4); b.visible = t >= beamT && t < T0(7); b.position.y = NH + 0.08 + (1 - kk) * 2.5; });
      for (let i = 0; i < NB; i++) { const kk = t < branchT ? 0 : prog(t, branchT + i * 0.03, 0.25, ease.out); dm.position.set(-1.5 + i * (3.0 / NB), NH + 0.2 + (1 - kk) * 1.5, 0); dm.rotation.set(Math.PI / 2, 0, (i % 3 - 1) * 0.06); dm.scale.setScalar(kk > 0.001 ? 1 : 1e-4); dm.updateMatrix(); branchMesh.setMatrixAt(i, dm.matrix); }
      branchMesh.instanceMatrix.needsUpdate = true; branchMesh.visible = t >= branchT;
      const ek = t < tampT ? 0 : prog(t, tampT, 0.5, ease.out);
      earthLayer.visible = ek > 0.01; earthLayer.scale.set(1, Math.max(0.01, ek * (1 + (t < T0(6) ? Math.abs(Math.sin((t - tampT) * 10)) * 0.25 * (1 - prog(t, tampT + 0.6, 0.8)) : 0))), 1);
      tamper.visible = t >= tampT - 0.2 && t < T0(6); tamper.position.set(0.4, NH + 0.33, 0.1); tamper.rotation.y = -Math.PI / 2; tamper.userData.arms.forEach(a => (a.rotation.z = 2.2 + Math.abs(Math.sin((t - tampT) * 10)) * -0.8));
      // terrace life
      millet.forEach((m, k) => { m.visible = t >= T0(6) && t > terrT - 0.3 + k * 0.05; m.scale.setScalar(Math.max(0.01, pk(t, terrT - 0.3 + k * 0.05, 0.3))); });
      mat.visible = t >= sleepT - 0.3; sleeper.visible = t >= sleepT; sleeper.position.set(1.0, NH + 0.5, -0.75); sleeper.rotation.set(0, Math.PI, Math.PI / 2 * pk(t, sleepT, 0.6));
    }

    // ---- hero ----
    const built = t >= twistT - 0.05;
    hero.visible = built || t < T0(1);   // hidden during the naive section
    hero.visible = built;
    for (let k = 0; k < NT; k++) { const kk = built ? pk(t, twistT + 0.2 + k * 0.22, 0.45) : 0; towers[k].scale.set(1, Math.max(0.01, kk), 1); towers[k].visible = kk > 0.01; }
    walls.forEach((w, k) => { const kk = built ? prog(t, wallT - 0.4 + k * 0.08, 0.5, ease.out) : 0; w.scale.set(1, Math.max(0.01, kk), 1); w.visible = kk > 0.01; });
    const dk = built ? prog(t, wallT + 0.5, 0.5, ease.out) : 0;
    deck.visible = dk > 0.01; deck.scale.set(Math.max(0.01, dk), 1, Math.max(0.01, dk)); beamEnds.visible = dk > 0.9; heroDoor.visible = dk > 0.5;
    turrets.forEach((tu, k) => { const kk = pk(t, wallT + 0.6 + k * 0.2, 0.4); tu.visible = kk > 0.01; tu.scale.setScalar(Math.max(0.01, kk)); });
    deckProps.visible = t >= castleT;
    grans.forEach((g, k) => { const sw = pk(t, granT + k * 0.3, 0.6); g.g.visible = t >= granT; g.belly.scale.set(Math.max(0.01, sw), Math.max(0.01, sw * 1.08), Math.max(0.01, sw)); const cp = t < capT - 0.5 ? 0 : prog(t, capT - 0.5 + k * 0.2, 0.45, ease.out); g.cap.position.y = 1.95 + (1 - cp) * 4; g.cap.visible = cp > 0.001; });
    tw6Top.visible = t >= granT + 1.0;
    // tower 6: rain darkening + plaster
    const wetK = t >= T0(12) && t < T0(14) ? prog(t, T0(12) + 0.3, 1.6) * (1 - prog(t, plasT, 1.0)) : 0;
    wetMat.color.setRGB(lerp(1, 0.55, wetK), lerp(1, 0.5, wetK), lerp(1, 0.48, wetK));
    runnels.forEach((r, k) => { const kk = t >= T0(12) && t < plasT + 0.6 ? prog(t, washT - 0.6 + k * 0.12, 1.2) : 0; r.visible = kk > 0.01; r.scale.y = Math.max(0.01, kk * (1.6 + (k % 3) * 0.4)); });
    const pl = t < plasT ? -0.01 : t < T0(14) ? prog(t, plasT, T0(14) - plasT - 0.3, ease.linear) * (HH + 0.35) : HH + 0.4;
    plasterClip.constant = pl; pSkin.visible = pl > 0;
    rainMesh.visible = wet;
    if (wet) { const c = tp(6); for (let i = 0; i < NRain; i++) { const [rx, ry, rz] = rainSeed[i]; const y = ((ry * 9 - t * 15) % 9 + 9) % 9; dm.position.set(c.x + rx * 7 + 3, y, c.z + rz * 7 - 2); dm.rotation.set(0.12, 0, 0.08); dm.scale.setScalar(1); dm.updateMatrix(); rainMesh.setMatrixAt(i, dm.matrix); } rainMesh.instanceMatrix.needsUpdate = true; }
    plasterers.forEach((p, k) => { const on = t >= plasT - 0.6 && t < T0(14); p.visible = on; if (!on) return; const a = ang(6) + (k ? 0.75 : -0.75); const c = tp(6); p.position.set(c.x + Math.cos(a) * (TR + 0.55), 0, c.z + Math.sin(a) * (TR + 0.55)); p.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a)); p.userData.work(t, 5 + k); p.userData.arms.forEach((ar, i) => (ar.rotation.z = 1.0 + 0.7 * clamp(pl / 2.8) + Math.sin(t * 5 + i + k) * 0.3)); });
    pots.forEach((p, k) => { const a = ang(6) + (k ? 1.15 : -1.15); const c = tp(6); p.visible = IN(t, 13); p.position.set(c.x + Math.cos(a) * (TR + 0.9), 0.22, c.z + Math.sin(a) * (TR + 0.9)); });
    // west door: family steps out, low sun disc
    doorFam.forEach((p, k) => { const on = IN(t, 10); p.visible = on; if (!on) return; const s = clamp((t - (westT - 0.4) - k * 0.55) * 1.1, -1, 6); p.visible = s > 0; p.position.set(doorX + 0.3 - s, 0, (k - 1) * 0.55 * clamp(s / 2)); p.rotation.y = Math.PI; p.userData.walk(t, true, k === 2 ? 10 : 7); });
    sunDisc.visible = IN(t, 10); if (sunDisc.visible) { sunDisc.position.set(-120, 14 + (t - T0(10)) * -1.2, 4); sunDisc.lookAt(camera.position); }
    // dimension line
    const dimK = IN(t, 8) ? prog(t, twelveT - 0.6, 0.6, ease.out) : 0;
    dimRod.position.z = -dimL * dimK; dimRod.userData.len = 2 * dimL; kit.growRod(dimRod, dimK); dimTicks.forEach(tk => (tk.visible = dimK > 0.95));
    // x-ray + heart
    const xr = t >= beatT - 0.3 && t < T0(17) ? prog(t, beatT - 0.3, 0.5) : 0;
    xrMat.opacity = 1 - 0.78 * xr; xrMat.depthWrite = xr < 0.05; xrMat.color.setRGB(1 - 0.3 * xr, 1 - 0.1 * xr, 1 + 0.0 * xr);
    xLight.intensity = 3 * xr; xGoat.visible = t >= T0(15);
    xGoat.userData.head.rotation.z = -0.6 + Math.sin(t * 1.5) * 0.08;
    heart.visible = xr > 0.5; if (heart.visible) { heart.position.copy(xGoat.position).setY(1.25); const b = (t * 1.4) % 1; heart.scale.setScalar(0.9 + (b < 0.12 ? b / 0.12 : b < 0.3 ? 1 - (b - 0.12) / 0.18 : 0) * 0.45 + (b > 0.3 && b < 0.42 ? (1 - Math.abs(b - 0.36) / 0.06) * 0.25 : 0)); heart.quaternion.copy(camera.quaternion); }

    // ---- builders (S11) ----
    const bOn = IN(t, 11);
    [...courses, bpWall, pile, waterPot, ...builders, carrier, ball].forEach(o => (o.visible = bOn));
    if (bOn) {
      const d = T1(11) - T0(11);
      courses.forEach((c, k) => { const tk = T0(11) + 0.15 + k * (d - 0.6) / NCo; const kk = k < 2 ? 1 : pk(t, tk, 0.35); c.visible = kk > 0.01; c.scale.set(1 + (1 - Math.min(1, kk)) * 0.1, Math.max(0.01, kk), 1 + (1 - Math.min(1, kk)) * 0.1); const dry = clamp((t - tk) / 2.2); c.material.color.setRGB(lerp(0.62, 1, dry), lerp(0.5, 1, dry), lerp(0.45, 1, dry)); c.material.roughness = lerp(0.35, 0.95, dry); });
      const curK = clamp(Math.floor((t - T0(11) - 0.15) / ((d - 0.6) / NCo)), 1, NCo - 1), topY = (curK + 1) * CO_H;
      builders.forEach((p, k) => { const a = k ? 2.3 : 0.7; p.position.set(BP.x + Math.cos(a) * (BR + 0.45), 0, BP.z + Math.sin(a) * (BR + 0.45)); p.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a)); p.userData.work(t, 7 + k); p.userData.arms.forEach((ar, i) => (ar.rotation.z = 1.2 + clamp(topY / 3) * 0.9 + Math.sin(t * 8 + i * 1.7 + k) * 0.3)); });
      const cyc = ((t - T0(11)) * 0.7) % 1, out = cyc < 0.5, s = out ? cyc * 2 : (1 - cyc) * 2;
      const A = V3(BP.x - 2.3, 0, BP.z + 1.3), Bp = V3(BP.x - BR - 0.7, 0, BP.z + 0.6);
      carrier.position.lerpVectors(A, Bp, ease.smooth(s)); carrier.rotation.y = Math.atan2(-(Bp.z - A.z) * (out ? 1 : -1), (Bp.x - A.x) * (out ? 1 : -1)); carrier.userData.walk(t, true, 9); carrier.userData.arms.forEach(a => (a.rotation.z = 1.4));
      ball.visible = out; ball.position.copy(carrier.position).add(V3(0, 1.15, 0));
    }

    // ---- time-lapse house (S14) ----
    {
      const tlOn = IN(t, 14);
      tlCrew.forEach(p => (p.visible = tlOn));
      tlMat.color.set(0xffffff);
      if (tlOn) {
        const flash = t < rebT ? Math.max(0, Math.sin((t - T0(14)) * 7)) : 0;
        tlMat.color.setRGB(1 + 0.25 * flash, 1 + 0.12 * flash, 1 - 0.05 * flash);
        const down = t < rebT - 0.2 ? 0 : prog(t, rebT - 0.2, 0.6, ease.in), upT = rebT + 0.5;
        tlParts.forEach(p => { const kk = t < upT ? 1 - down : pk(t, upT + p.k * 0.12, 0.35); p.o.scale.setScalar(Math.max(0.01, kk)); if (p.top) p.o.position.y = p.top * Math.max(0.01, t < upT ? 1 - down : clamp((t - upT - p.k * 0.12) / 0.35)); p.o.visible = kk > 0.01; });
        tlCrew.forEach((p, k) => { const a = 3.6 + k * 0.6 + (t - T0(14)) * 0.5; p.position.set(TL.x + Math.cos(a) * 6.3, 0, TL.z + Math.sin(a) * 6.3); p.rotation.y = -a - Math.PI / 2 + Math.PI; p.userData.walk(t, true, 12); });
      } else tlParts.forEach(p => { p.o.scale.setScalar(1); if (p.top) p.o.position.y = p.top; p.o.visible = true; });
    }

    // ---- Gus ----
    let gOn = false; steth.visible = false; fold(false); gus.rotation.set(0, 0, 0);
    if (IN(t, 15, 16)) {
      gOn = true; steth.visible = t >= stT - 0.4;
      const land = prog(t, T0(15) - 0.05, 0.7, ease.out);
      gus.position.copy(G15).add(V3(GU.x * (1 - land) * 3, (1 - land) * 2.5, GU.z * (1 - land) * 3));
      gus.rotation.y = G15_YAW;
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      const listen = t >= stT ? Math.sin((t - stT) * 2.4) * 0.12 : 0;
      gus.rotation.z = -0.12 + listen * 0.5;
      if (t >= goatT + 0.3) { gus.rotation.z = -0.05 + Math.sin((t - goatT) * 9) * 0.12 * (1 - prog(t, goatT + 1.2, 0.4)); }
    }
    if (t >= T0(19)) {
      gOn = true;
      const k = prog(t, T0(19), 0.7, ease.out);
      gus.position.set(GP.x + lerp(-2.0, 0, k) * GFU.x, GP.y + lerp(2.0, 0, k), GP.z + lerp(-2.0, 0, k) * GFU.z);
      const ca = lerp(FIN_A0, FIN_A1, clamp((t - T0(19)) / (T1(19) - T0(19) + 0.8)));
      const bob = t > T0(19) + 1.0 && t < T1(19) - 0.5 ? Math.sin((t - T0(19) - 1.0) * 6) * 0.12 : 0;
      gus.rotation.set(0, Math.atan2(-Math.cos(ca + 0.5), Math.sin(ca + 0.5)) + bob, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) fold();
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TOP = 1.08, T2 = TOP - 0.42;
    shown(Lb.earth, t, earthT - 0.1, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.hut, t, hutT - 0.2, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.room, t, roomT - 0.2, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.lv2, t, twoT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.ani, t, aniT, T0(5), 0, T2, 0.1, cam);
    shown(Lb.fam, t, famT - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.sag, t, spanT, beamT - 0.15, 0, TOP, 0.1, cam);
    shown(Lb.beams, t, beamT - 0.1, branchT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.branch, t, branchT - 0.1, tampT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.tamp, t, tampT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.terr, t, terrT - 0.2, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.eight, t, eightT - 0.2, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.twelve, t, twelveT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.gran, t, granT - 0.1, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.west, t, westT - 0.1, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.hand, t, handT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.wet, t, wetT - 0.1, T0(12), 0, T2, 0.1, cam);
    shown(Lb.rain, t, rainT - 0.2, plasT - 0.2, 0, TOP, 0.1, cam);
    shown(Lb.nere, t, nereT - 0.3, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.two, t, twoyT - 0.1, T0(15), 0, TOP, 0.1, cam);
    shown(Lb.fifteen, t, fifT - 0.1, T0(15), 0, T2, 0.1, cam);
    shown(Lb.check, t, stT - 0.2, T0(16), 0, TOP, 0.1, cam);
    if (t >= goatT - 0.2 && t < T0(17)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.9, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.baa, cam, clamp(hx * ASP - 0.1, -0.75, 0.2), clamp(hy * 1.78 + 0.15, 0.4, 1.2), fit(B.baa, 0.09), pk(t, goatT - 0.2)); } else B.baa.visible = false;
    shown(Lb.ha, t, haT - 0.1, T0(18), 0, TOP, 0.1, cam);
    shown(Lb.wh, t, whT - 0.1, T0(18), 0, T2, 0.09, cam);
    shown(Lb.title, t, T0(18) + 0.1, T0(19), 0, 1.28, 0.1, cam);
    shown(Lb.sub, t, T0(18) + 0.6, T0(19), 0, 0.9, 0.065, cam);
    shown(Lb.sub2, t, T0(18) + 1.1, T0(19), 0, 0.62, 0.055, cam);
    if (t >= T0(19) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(19) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const span = (i, j) => T0(j) - T0(i);
  const orb = (c, a, r, y, ly) => ({ pos: [c.x + Math.sin(a) * r, y, c.z + Math.cos(a) * r], look: [c.x, ly, c.z] });
  // S0 hook: fast low skim down the village street, past goats and people, rising at the end
  dir.follow(0, (t, u) => { const x = lerp(ST.x0 + 2, ST.x0 + 44, ease.cruise(u)); return { pos: [x, 1.5 + u * u * 2.6 + Math.sin(t * 3.1) * 0.12, ST.z + 2.6 + Math.sin(t * 1.7) * 0.5], look: [x + 7, 2.0 + u * 1.6, ST.z - 3.2] }; });
  // S1 naive hut pops: low close orbit
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return orb(NV, lerp(0.2, 1.0, k), lerp(9, 7, k), lerp(1.4, 2.6, k), 1.8); });
  // S2 crowding in: tight low arc
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return orb(NV, lerp(-0.6, 0.4, k), lerp(8.5, 6.8, k), lerp(1.0, 2.0, k), 1.6); });
  // S3-S4 storey rises, then cutaway: rise with it, end in front of the cut
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(clamp((t - T0(3)) / span(3, 5))); return orb(NV, lerp(-1.0, 0.45, k), lerp(9.5, 6.8, k), lerp(1.3, 4.4, k), lerp(2.0, 2.7, k)); });
  // S5 slab sags, beams, branches, earth: close, just under floor level, rising above it
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [NV.x + lerp(-2.2, 1.6, k), lerp(1.8, 4.6, k), NV.z + lerp(6.2, 5.0, k)], look: [NV.x, lerp(2.2, 2.5, k), NV.z - 0.3] }; });
  // S6 terrace: crane up over the roof
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return orb(NV, lerp(1.0, 2.0, k), lerp(4.6, 3.6, k), lerp(3.6, 6.2, k), NH + 0.3); });
  // S7 eight towers pop around the ring
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return orb(HERO, lerp(0.4, 1.3, k), lerp(20, 15, k), lerp(9, 7, k), 1.5); });
  // S8 castle orbit + dimension line
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return orb(HERO, lerp(1.7, 2.6, k), lerp(17, 14.5, k), lerp(2.2, 4.0, k), 3.2); });
  // S9 granaries: on the terrace level, close
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-6.0, 5.0, k), lerp(4.0, 5.2, k), lerp(11.0, 9.2, k)], look: [lerp(-1.0, 1.0, k), 3.9, 4.0] }; });
  // S10 push toward the west door
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-16, -8.5, k), lerp(1.2, 2.0, k), lerp(6.5, -1.0, k)], look: [doorX, 1.5, 0] }; });
  // S11 builders: start at the base, rise up the striped tower
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return orb(BP, lerp(0.0, 0.9, k), lerp(4.4, 4.0, k), lerp(0.8, 4.4, k), lerp(0.7, 2.4, k)); });
  // S12-S13 rain then plaster on tower 6
  const T6 = tp(6), U6 = V3(Math.cos(ang(6)), 0, Math.sin(ang(6))), P6 = V3(-U6.z, 0, U6.x);
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(clamp((t - T0(12)) / span(12, 14))); const p = T6.clone().addScaledVector(U6, lerp(6.5, 4.6, k)).addScaledVector(P6, lerp(-2.6, 2.2, k)); return { pos: [p.x, lerp(1.2, 2.2, k), p.z], look: [T6.x, lerp(2.0, 1.5, k), T6.z] }; });
  // S14 time-lapse house: fast orbit
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return orb(TL, lerp(-1.4, -0.2, k), lerp(16, 13, k), lerp(5, 7, k), 1.6); });
  // S15 Gus lands at the foot of tower 0 with a stethoscope: side view
  const S0p = V3(-GU.z, 0, GU.x);
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.2, 0.7, k), r = lerp(1.9, 1.45, k); const p = G15.clone().addScaledVector(S0p, Math.cos(a) * r).addScaledVector(GU, Math.sin(a) * r); return { pos: [p.x, lerp(1.0, 0.6, k), p.z], look: [G15.x - GU.x * 0.35, 0.45, G15.z - GU.z * 0.35] }; });
  // S16 x-ray: pull up and around to see the goat through the wall
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); const a = lerp(0.1, 0.75, k), r = lerp(2.8, 2.2, k); const p = G15.clone().addScaledVector(S0p, Math.cos(a) * r).addScaledVector(GU, Math.sin(a) * r); const lk = G15.clone().lerp(xGoat.position, 0.22); return { pos: [p.x, lerp(0.8, 1.6, k), p.z], look: [lk.x, 0.6, lk.z] }; });
  // S17 golden aerial over the valley
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(62, 18, k), lerp(6, 17, k), lerp(-56, -18, k)], look: [lerp(36, 0, k), 2.5, lerp(-34, 0, k)] }; });
  // S18 golden hero orbit
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); return orb(HERO, lerp(-0.5, -2.3, k), lerp(15, 12.5, k), lerp(4.5, 6.5, k), 3.0); });
  // S19 Gus on tower 4; camera moves toward and around him (never away)
  const aOut = Math.atan2(GFU.x, GFU.z);
  const FIN_A0 = aOut - 1.5, FIN_A1 = aOut - 0.1, FIN_E = 0.12;
  dir.follow(T0(19), (t, u) => {
    const G = GP.clone(); G.y += 0.3;
    const k = ease.linear(u), d = lerp(3.05, 2.75, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 0.27 * d, 0)).toArray() };
  });

  const punchT = [earthT, roomT, twoT, spanT, tampT, twistT, eightT, twelveT, capT, westT, handT, rainT, nereT, twoyT, fifT, stT, goatT, haT, whT, T0(18) + 0.1];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [earthT, hutT, roomT, twoT, famT, aniT, spanT, beamT, branchT, tampT, terrT, eightT, twelveT, granT, westT, handT, wetT, rainT, nereT, twoyT, fifT, stT, goatT - 0.2, haT, whT, T0(18) + 0.1, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < NT; k++) sfx.push({ t: twistT + 0.2 + k * 0.22 + 0.2, type: 'thud' });
  sfx.push({ t: T0(1) + 0.8, type: 'thud' }, { t: spanT + 0.9, type: 'thud' }, { t: tampT + 0.1, type: 'thud' }, { t: rebT + 0.6, type: 'thud' }, { t: twelveT + 0.1, type: 'ding' }, { t: beatT, type: 'ding' }, { t: T0(18) + 0.1, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; hero.traverse(o => o.isMesh && occ.push(o));
  { const G = GP.clone(); G.y += 0.3; const p = G.clone().add(V3(Math.sin(FIN_A1) * 2.7, 0.3, Math.cos(FIN_A1) * 2.7)); if (!kit.isClear(occ, p.toArray(), G.toArray(), 0.4)) console.error('takienta: finale shot blocked'); }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
