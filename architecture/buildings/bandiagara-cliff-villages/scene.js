// Dogon cliff villages of the Bandiagara Escarpment — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, baobab, acacia, earthTexture, thatchTexture, groundTexture, cliffTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  stage.renderer.localClippingEnabled = true;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();

  // ---------------- materials ----------------
  const freshTex = earthTexture('#b57a4c'), oldTex = earthTexture('#86593b');
  const mudMat = new THREE.MeshStandardMaterial({ map: freshTex, roughness: 0.95 });
  const oldMat = new THREE.MeshStandardMaterial({ map: oldTex, roughness: 0.95 });
  const thatchMat = new THREE.MeshStandardMaterial({ map: thatchTexture(), roughness: 0.95 });
  const stoneMat = kit.mat(0x8e8172, { roughness: 0.95 });
  const darkMat = kit.mat(0x1f140e);
  const woodMat = kit.mat(0x6b4a2e);

  // ---------------- world: sand plain ----------------
  const gTex = groundTexture(); gTex.repeat.set(3000 / 9, 3000 / 9);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // ---------------- the escarpment ----------------
  const CZ = -40, CW = 7.4, NC = 150, X0 = -555;
  const cliffMats = [1, 2, 3, 4].map(s => new THREE.MeshStandardMaterial({ map: cliffTexture(s), roughness: 0.95 }));
  const sideMats = [1, 2, 3, 4].map(s => new THREE.MeshStandardMaterial({ map: cliffTexture(s, false), roughness: 0.95 }));
  const capMat = kit.mat(0xa8774e);
  const faceSet = k => [sideMats[k], sideMats[k], capMat, capMat, cliffMats[k], sideMats[k]];
  const fronts = [], tops = [];
  { const r = rng(3);
    for (let i = 0; i < NC; i++) {
      const x = X0 + i * CW, h = 104 + 10 * Math.sin(x / 61) + r() * 12, f = CZ + (r() - 0.5) * 4 + 2.6 * Math.sin(x / 37);
      const m = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.3, h, 80), faceSet(i % 4)); m.position.set(x, h / 2, f - 40); m.castShadow = m.receiveShadow = true; scene.add(m);
      fronts.push(f); tops.push(h);
      // weathered buttress at the foot of some columns, and a caprock lip on top
      if (r() < 0.45) { const bh = 8 + r() * 16; const b = new THREE.Mesh(new THREE.BoxGeometry(CW * 0.9, bh, 4), faceSet((i + 2) % 4)); b.position.set(x + (r() - 0.5), bh / 2, f + 1.2); b.castShadow = b.receiveShadow = true; scene.add(b); }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.6, 3, 6), kit.mat(0x9c6a45)); cap.position.set(x, h + 0.5, f - 1); scene.add(cap);
    } }
  const colAt = x => clamp(Math.round((x - X0) / CW), 0, NC - 1);
  const frontAt = x => fronts[colAt(x)];
  // scree slope at the foot
  const SL = 34, SH = 14;
  const sh = z => (z <= CZ ? SH : SH * Math.pow(Math.max(0, 1 - (z - CZ) / SL), 1.4));
  { const g = new THREE.PlaneGeometry(1110, SL + 6, 220, 16); g.rotateX(-Math.PI / 2); const p = g.attributes.position, r = rng(8);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + CZ - 6 + (SL + 6) / 2; p.setZ(i, z); p.setY(i, sh(z) + (z > CZ + SL - 1 ? -0.2 : (r() - 0.5) * 1.2)); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xb08260, roughness: 1, flatShading: true })); m.position.x = X0 + NC * CW / 2 - CW / 2; m.receiveShadow = true; scene.add(m); }
  { const NB = 1400, r = rng(12), bm = inst(scene, new THREE.DodecahedronGeometry(1, 0), kit.mat(0x9b7356, { roughness: 1 }), NB);
    for (let i = 0; i < NB; i++) { const x = X0 + r() * NC * CW, z = CZ + Math.pow(r(), 1.3) * (SL + 2), s = 0.4 + Math.pow(r(), 2) * 3.2; dm.position.set(x, sh(z) - s * 0.3, z); dm.rotation.set(r() * 3, r() * 3, r() * 3); dm.scale.set(s, s * (0.6 + r() * 0.5), s); dm.updateMatrix(); bm.setMatrixAt(i, dm.matrix); }
    bm.instanceMatrix.needsUpdate = true; }

  // ---------------- builders ----------------
  const allHouseBodies = [];
  const house = (parent, x, z, r, { w = 2.8 + r() * 1.2, h = 2.4 + r() * 0.7, d = 2.8 + r() * 0.9, ry = (r() - 0.5) * 0.3 } = {}) => {
    const y0 = sh(z);
    const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = ry; parent.add(g);
    kit.box(g, [w + 0.7, 1.2, d + 0.7], 0, [0, -0.8, 0], { material: stoneMat });
    const b = kit.box(g, [w, h, d], 0, [0, 0.4, 0], { material: mudMat }); allHouseBodies.push(b);
    kit.box(g, [w + 0.25, 0.22, d + 0.25], 0, [0, 0.4 + h, 0], { material: oldMat });
    kit.box(g, [0.7, 1.1, 0.08], 0, [w * 0.18, 0.4, d / 2 + 0.02], { material: darkMat });
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 5), woodMat); s.rotation.x = Math.PI / 2; s.position.set(-w / 2 + 0.5 + k * (w - 1) / 2, 0.4 + h - 0.15, d / 2 + 0.3); g.add(s); }
    return g;
  };
  const granaries = [];
  const granary = (parent, x, z, s = 1, y0 = sh(z)) => {
    const g = new THREE.Group(); g.position.set(x, y0, z); g.scale.setScalar(s); parent.add(g);
    const feet = [];
    for (const [dx, dz] of [[0.75, 0.75], [-0.75, 0.75], [0.75, -0.75], [-0.75, -0.75], [0, 0]]) { const f = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), stoneMat); f.scale.set(1, 1.0, 1); f.position.set(dx, 0.36, dz); f.castShadow = true; g.add(f); feet.push(f); }
    const body = new THREE.Group(); body.position.y = 0.72; g.add(body);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.4, 2.6, 4, 1), mudMat); tw.rotation.y = Math.PI / 4; tw.position.y = 1.3; tw.castShadow = tw.receiveShadow = true; body.add(tw);
    kit.box(body, [1.7, 0.18, 1.7], 0, [0, 2.6, 0], { material: oldMat });
    const hatch = kit.box(body, [0.55, 0.55, 0.06], 0, [0, 1.75, 0.92], { material: darkMat }); hatch.rotation.x = -0.1;
    kit.box(body, [0.62, 0.08, 0.2], 0, [0, 1.72, 0.98], { material: woodMat });
    const hat = new THREE.Group(); hat.position.y = 0.72 + 2.6; g.add(hat);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.9, 12), thatchMat); c.position.y = 0.95; c.castShadow = true; hat.add(c);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 6), thatchMat); knot.position.y = 2.05; hat.add(knot);
    const o = { g, feet, body, hat, y0, s, delay: 0 }; granaries.push(o); return o;
  };

  // ---------------- the cliff-foot village (rises in S5) ----------------
  const village = new THREE.Group(); scene.add(village);
  const vItems = [];
  { const r = rng(21);
    for (let z = CZ + 8; z < CZ + 31; z += 4.6) for (let x = -52; x < 52; x += 5.4) {
      const px = x + (r() - 0.5) * 2.2, pz = z + (r() - 0.5) * 1.6;
      if (Math.hypot(px - 6, pz - (CZ + 19)) < 3) continue;
      if (r() < 0.68) vItems.push({ o: house(village, px, pz, r), z: pz, x: px });
      else if (r() < 0.85) { const gr = granary(village, px, pz, 0.85 + r() * 0.2); vItems.push({ o: gr.g, z: pz, x: px, gran: gr }); }
    } }
  // hop targets for the naive houses (S3): first eight front-row items that are houses
  const hopSlots = vItems.filter(v => !v.gran && v.z > CZ + 22 && Math.abs(v.x) < 30).slice(0, 8);
  // distant villages along the cliff (instanced)
  const farV = new THREE.Group(); scene.add(farV);
  { const r = rng(31), N = 900, hb = inst(farV, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mudMat, N), gc = inst(farV, new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0), thatchMat, N);
    let n = 0, m = 0;
    for (let cx = -520; cx < 520; cx += 38 + r() * 30) {
      if (Math.abs(cx) < 70) continue;
      for (let k = 0; k < 26 && n < N; k++) {
        const x = cx + (r() - 0.5) * 26, z = CZ + 5 + r() * 26, y = sh(z), w = 2.4 + r() * 1.4;
        if (r() < 0.75) { dm.position.set(x, y - 0.5, z); dm.rotation.set(0, (r() - 0.5) * 0.4, 0); dm.scale.set(w, 3 + r() * 0.8, w * 0.9); dm.updateMatrix(); hb.setMatrixAt(n++, dm.matrix); }
        else { dm.position.set(x, y - 0.3, z); dm.rotation.set(0, Math.PI / 4, 0); dm.scale.set(1.7, 3.4, 1.7); dm.updateMatrix(); hb.setMatrixAt(n++, dm.matrix); dm.position.y = y + 3.1; dm.rotation.set(0, 0, 0); dm.scale.set(1.5, 1.8, 1.5); dm.updateMatrix(); gc.setMatrixAt(m++, dm.matrix); }
      }
    }
    hb.count = n; gc.count = m; hb.instanceMatrix.needsUpdate = gc.instanceMatrix.needsUpdate = true; }

  // ---------------- Tellem ledge buildings high on the face (S6) ----------------
  const tellem = [];
  const alcove = (x0, y, s = 1) => {
    const i = colAt(x0), x = X0 + i * CW, f = fronts[i];
    const w = CW * 0.82 * s, h = 4.6 * s;
    kit.box(scene, [w, h, 0.3], 0, [x, y, f + 0.15], { material: darkMat });
    kit.box(scene, [w + 1.2, 0.7, 2.6], 0, [x, y - 0.7, f + 1.3], { material: cliffMats[2] });
    const lip = kit.box(scene, [w + 1.6, 1.6, 3.4], 0, [x, y + h - 0.2, f + 1.4], { material: cliffMats[1] }); lip.castShadow = true;
    const r = rng(Math.round(x0 * 7 + y));
    for (let k = 0; k < 4; k++) {
      const px = x - w / 2 + 0.9 + k * (w - 1.8) / 3 + (r() - 0.5) * 0.4, pz = f + 0.9 + r() * 0.7;
      if (k % 2) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 0.65 * s, 1.9 * s, 10), mudMat); c.position.set(px, y + 0.95 * s, pz); c.castShadow = true; scene.add(c); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62 * s, 0.4 * s, 10), oldMat); cap.position.set(px, y + 2.1 * s, pz); scene.add(cap); }
      else { kit.box(scene, [1.2 * s, 1.5 * s, 1.0 * s], 0, [px, y, pz], { material: mudMat }); kit.box(scene, [0.35, 0.4, 0.05], 0, [px, y + 0.4, pz + 0.52 * s], { material: darkMat }); }
    }
    tellem.push({ x, y, f });
    return { x, y, f };
  };
  const A1 = alcove(6, 46, 1.1);
  [[-14, 34], [22, 58], [-4, 66], [36, 40], [-28, 52], [50, 62], [-44, 38], [14, 78], [-20, 82], [64, 48], [-60, 60]].forEach(([x, y]) => alcove(x, y, 0.9));
  // rope + basket from A1
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 4).translate(0, -0.5, 0), kit.mat(0xd9c49a)); scene.add(rope);
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.6, 10), kit.mat(0xb08a4a)); scene.add(basket);
  const ledgeMan = kit.person(scene, [A1.x + 2.2, A1.y - 0.35, A1.f + 1.6], 1);

  // ---------------- plain: millet, trees, naive village ----------------
  const stalkG = new THREE.CylinderGeometry(0.03, 0.045, 2.0, 4).translate(0, 1.0, 0), headG = new THREE.CapsuleGeometry(0.08, 0.36, 2, 5).translate(0, 2.15, 0);
  const stalkM = kit.mat(0x9a9a4a), headM = kit.mat(0xc9a24a);
  const NV = V3(40, 0, 70);
  { const r = rng(44), N = 9000, s1 = inst(scene, stalkG, stalkM, N, false), h1 = inst(scene, headG, headM, N, false); let n = 0;
    for (let k = 0; k < 40 && n < N; k++) {
      const cx = -300 + r() * 600, cz = 22 + r() * 160, wx = 14 + r() * 22, wz = 10 + r() * 16;
      if (Math.hypot(cx - NV.x, cz - NV.z) < 32) continue;
      for (let j = 0; j < 260 && n < N; j++) { dm.position.set(cx + (r() - 0.5) * wx, 0, cz + (r() - 0.5) * wz); dm.rotation.set((r() - 0.5) * 0.2, r() * 6, (r() - 0.5) * 0.2); dm.scale.setScalar(0.8 + r() * 0.4); dm.updateMatrix(); s1.setMatrixAt(n, dm.matrix); h1.setMatrixAt(n, dm.matrix); n++; }
    }
    s1.count = h1.count = n; s1.instanceMatrix.needsUpdate = h1.instanceMatrix.needsUpdate = true; }
  // hook strip: dense swaying millet along the camera path
  const HOOK = { x0: -250, x1: -110, z: 16 };
  const hookN = 2600, hs = inst(scene, stalkG, stalkM, hookN, false), hh = inst(scene, headG, headM, hookN, false), hookP = [];
  { const r = rng(45); for (let i = 0; i < hookN; i++) { let z; do { z = HOOK.z - 10 + r() * 22; } while (Math.abs(z - HOOK.z) < 1.0); hookP.push([HOOK.x0 + r() * (HOOK.x1 - HOOK.x0), z, r() * 6, 0.8 + r() * 0.45]); } }
  const swayHook = t => { for (let i = 0; i < hookN; i++) { const [x, z, a, s] = hookP[i]; dm.position.set(x, 0, z); dm.rotation.set(Math.sin(t * 2.2 + x * 0.21) * 0.12, a, Math.sin(t * 2.7 + x * 0.17 + z) * 0.16); dm.scale.setScalar(s); dm.updateMatrix(); hs.setMatrixAt(i, dm.matrix); hh.setMatrixAt(i, dm.matrix); } hs.instanceMatrix.needsUpdate = hh.instanceMatrix.needsUpdate = true; };
  swayHook(0);
  const tr = rng(5);
  for (let i = 0; i < 40; i++) { const x = -400 + tr() * 800, z = 20 + tr() * 220; if (Math.hypot(x - NV.x, z - NV.z) > 30 && Math.abs(z - HOOK.z) > 12) baobab(kit, scene, [x, z], 0.9 + tr() * 0.6); }
  for (let i = 0; i < 90; i++) { const x = -400 + tr() * 800, z = 16 + tr() * 240; if (Math.hypot(x - NV.x, z - NV.z) > 30 && Math.abs(z - HOOK.z) > 8) acacia(kit, scene, [x, z], 0.9 + tr() * 0.6); }
  baobab(kit, scene, [-34, 14], 1.2); acacia(kit, scene, [44, 10], 1.1);

  // naive plain village (S1-S3)
  const naive = [];
  { const r = rng(61);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + 0.3, rr = 7 + (k % 2) * 4;
      const g = new THREE.Group(); g.position.set(NV.x + Math.cos(a) * rr, 0, NV.z + Math.sin(a) * rr); g.rotation.y = -a; scene.add(g);
      const w = 2.8 + r() * 0.8, h = 2.5 + r() * 0.4;
      kit.box(g, [w, h, w * 0.9], 0, [0, 0, 0], { material: mudMat }); kit.box(g, [w + 0.25, 0.22, w * 0.9 + 0.25], 0, [0, h, 0], { material: oldMat });
      kit.box(g, [0.7, 1.1, 0.08], 0, [0, 0, w * 0.45 + 0.02], { material: darkMat });
      const heapMat = kit.mat(0xe0b44a, { unique: true });
      const heap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.1, 10), heapMat); heap.position.set(NV.x + Math.cos(a) * (rr + 3.2), 0.55, NV.z + Math.sin(a) * (rr + 3.2)); heap.castShadow = true; scene.add(heap);
      naive.push({ g, heap, heapMat, home: g.position.clone(), slot: hopSlots[k] });
    } }
  const flood = new THREE.Mesh(new THREE.CircleGeometry(34, 40), kit.mat(0x7f8f8a, { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 })); flood.rotation.x = -Math.PI / 2; flood.position.set(NV.x, -0.3, NV.z); scene.add(flood);

  // ---------------- hero granary, hero house, toguna (front of the village, flat ground) ----------------
  const HG = V3(14, 0, 1);
  const hero = granary(scene, HG.x, HG.z, 1.25, 0);
  const groundHeap = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.1, 12), kit.mat(0xe0b44a)); groundHeap.position.set(HG.x, 0.55, HG.z); groundHeap.castShadow = true; scene.add(groundHeap);
  const puddles = [[-1.6, 1.2, 1.1], [1.8, -0.6, 0.8], [0.6, 2.4, 0.7]].map(([dx, dz, s]) => { const p = new THREE.Mesh(new THREE.CircleGeometry(s, 20), kit.mat(0x6d7f86, { roughness: 0.15 })); p.rotation.x = -Math.PI / 2; p.position.set(HG.x + dx, 0.04, HG.z + dz); scene.add(p); return p; });
  // flowing water sheet under the granary (S9)
  const flowC = document.createElement('canvas'); flowC.width = 64; flowC.height = 64; { const g = flowC.getContext('2d'); g.fillStyle = '#6e9fb5'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(230,245,255,0.8)'; for (let k = 0; k < 6; k++) g.fillRect(k * 11, (k * 23) % 64, 6, 2); }
  const flowTex = new THREE.CanvasTexture(flowC); flowTex.wrapS = flowTex.wrapT = THREE.RepeatWrapping; flowTex.repeat.set(4, 3); flowTex.colorSpace = THREE.SRGBColorSpace;
  const flowSheet = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ map: flowTex, roughness: 0.15, transparent: true, opacity: 0.85 })); flowSheet.rotation.x = -Math.PI / 2; flowSheet.position.set(HG.x - 1, 0.08, HG.z); scene.add(flowSheet);
  // pests
  const rats = [0, 1, 2].map(() => { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.55, 0.26, 0.26], 0x6f6a66, [0, 0.02, 0]); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 6), kit.mat(0x6f6a66)); hd.rotation.z = -Math.PI / 2; hd.position.set(0.4, 0.16, 0); g.add(hd); for (const s of [1, -1]) kit.box(g, [0.06, 0.12, 0.1], 0xd99a9a, [0.3, 0.26, 0.09 * s]); const tl = kit.box(g, [0.6, 0.04, 0.04], 0xd99a9a, [-0.55, 0.1, 0]); tl.rotation.z = 0.2; return g; });
  const NT = 70, termM = inst(scene, new THREE.SphereGeometry(0.07, 6, 4), kit.mat(0x4a2a18), NT, false);
  // agama lizard (S11)
  const lizard = new THREE.Group(); scene.add(lizard);
  { kit.box(lizard, [0.62, 0.16, 0.22], 0x2f4f9e, [0, 0, 0]); const hd = kit.box(lizard, [0.26, 0.2, 0.22], 0xe8742a, [0.42, 0.02, 0]); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.9, 6), kit.mat(0xe8742a)); tl.rotation.z = Math.PI / 2; tl.position.set(-0.72, 0.08, 0); lizard.add(tl); for (const [dx, s] of [[0.2, 1], [0.2, -1], [-0.2, 1], [-0.2, -1]]) kit.box(lizard, [0.06, 0.16, 0.06], 0x2f4f9e, [dx, -0.1, 0.13 * s]); for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), kit.mat(0x111111)); e.position.set(0.5, 0.17, 0.1 * s); lizard.add(e); } }
  lizard.visible = false;

  const HH = V3(27, 0, -1), HW = 4.6, HHt = 3.0, HD = 3.8;
  const heroHouse = new THREE.Group(); heroHouse.position.copy(HH); scene.add(heroHouse);
  kit.box(heroHouse, [HW + 0.7, 0.4, HD + 0.7], 0, [0, 0, 0], { material: stoneMat });
  const hhBody = kit.box(heroHouse, [HW, HHt, HD], 0, [0, 0.4, 0], { material: mudMat }); allHouseBodies.push(hhBody);
  kit.box(heroHouse, [HW + 0.3, 0.25, HD + 0.3], 0, [0, 0.4 + HHt, 0], { material: oldMat });
  for (const [w, d, x, z] of [[HW + 0.3, 0.2, 0, HD / 2 + 0.05], [HW + 0.3, 0.2, 0, -HD / 2 - 0.05], [0.2, HD + 0.3, HW / 2 + 0.05, 0], [0.2, HD + 0.3, -HW / 2 - 0.05, 0]]) kit.box(heroHouse, [w, 0.45, d], 0, [x, 0.65 + HHt, z], { material: oldMat });
  kit.box(heroHouse, [0.8, 1.3, 0.08], 0, [1.1, 0.4, HD / 2 + 0.02], { material: darkMat });
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 5), woodMat); s.rotation.x = Math.PI / 2; s.position.set(-1.8 + k * 1.2, 0.4 + HHt - 0.15, HD / 2 + 0.35); heroHouse.add(s); }
  const FZ = HH.z + HD / 2;          // front face of the hero house
  const scars = []; { const r = rng(71); for (let k = 0; k < 14; k++) { const s = kit.box(scene, [0.14 + r() * 0.12, 1, 0.07], 0x5a3a26, [HH.x - HW / 2 + 0.3 + r() * (HW - 0.6), 0, FZ + 0.03]); s.geometry.translate(0, -0.5, 0); s.userData.top = 0.4 + HHt - r() * 0.4; s.userData.len = 0.8 + r() * 1.6; s.userData.d = r() * 0.8; s.position.x = s.position.x; scars.push(s); } }
  const plasterClip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -100);
  const plaster = new THREE.Mesh(new THREE.BoxGeometry(HW + 0.06, HHt, 0.1), new THREE.MeshStandardMaterial({ map: earthTexture('#c58a58'), roughness: 0.75, clippingPlanes: [plasterClip] })); plaster.position.set(HH.x, 0.4 + HHt / 2, FZ + 0.08); scene.add(plaster);
  const blobs = []; for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), kit.mat(0xb07a4c)); scene.add(b); blobs.push(b); }
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.6, 0.5, 14), kit.mat(0x6b4630)); basin.position.set(HH.x - 3.2, 0.25, FZ + 2.4); scene.add(basin);
  const basinMud = new THREE.Mesh(new THREE.CircleGeometry(0.72, 14), kit.mat(0x8f5f3c)); basinMud.rotation.x = -Math.PI / 2; basinMud.position.set(HH.x - 3.2, 0.48, FZ + 2.4); scene.add(basinMud);

  const T = V3(-9, 0, 5);
  const toguna = new THREE.Group(); toguna.position.copy(T); scene.add(toguna);
  const posts = [];
  for (const [dx, dz] of [[-2.4, -1.8], [0, -1.8], [2.4, -1.8], [-2.4, 0], [2.4, 0], [-2.4, 1.8], [0, 1.8], [2.4, 1.8]]) {
    const p = new THREE.Group(); p.position.set(dx, 0, dz); toguna.add(p);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.25, 7), woodMat); c.position.y = 0.62; c.castShadow = true; p.add(c);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.3), woodMat); f.position.y = 1.25; p.add(f);
    posts.push(p);
  }
  const layers = []; { const r = rng(81); for (let k = 0; k < 8; k++) { const sc = 1 - k * 0.035; const m = new THREE.Mesh(new THREE.BoxGeometry((6.9 + (r() - 0.5) * 0.6) * sc, 0.27, (5.5 + (r() - 0.5) * 0.5) * sc), thatchMat); m.rotation.y = (r() - 0.5) * 0.16; m.castShadow = m.receiveShadow = true; m.userData.y = 1.38 + k * 0.26; toguna.add(m); layers.push(m); } }
  const men = []; { for (let k = 0; k < 6; k++) { const p = kit.person(scene, [0, 0, 0], 1); p.children[1].visible = false; const hd = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8), new THREE.MeshStandardMaterial({ color: 0x161616, emissive: 0xff3010, emissiveIntensity: 0 })); hd.position.y = 1.5; p.add(hd); const arm = new THREE.Group(); arm.position.set(0, 1.12, 0.15); p.add(arm); kit.box(arm, [0.09, 0.09, 0.55], 0x161616, [0, 0, 0.26]); p.userData.hd = hd; p.userData.arm = arm; men.push(p); } }
  const seatPos = [[-1.5, -0.9], [0, -1.0], [1.5, -0.9], [-1.5, 0.9], [0.2, 1.0], [1.5, 0.8]];
  const puffs = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a3a, transparent: true, opacity: 0.7, depthWrite: false, fog: false })); scene.add(m); puffs.push(m); }

  // ---------------- village life ----------------
  const wrapCols = [0x2f5fa8, 0xd9a23a, 0x3f8f6a, 0xb8462e, 0x6a4f9a];
  const dressed = (s = 1, n = 0) => { const p = kit.person(scene, [0, 0, 0], s); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, 0.8, 8), kit.mat(wrapCols[n % 5])); w.position.y = 0.42; p.add(w); const arm = new THREE.Group(); arm.position.set(0, 1.15, 0.18); p.add(arm); kit.box(arm, [0.09, 0.09, 0.6], 0x161616, [0, 0, 0.28]); p.userData.arm = arm; return p; };
  const walkers = []; for (let n = 0; n < 16; n++) walkers.push({ p: dressed(n % 5 === 0 ? 0.62 : 1, n), x0: -60 + n * 8, z: n % 2 ? 9 + (n % 3) * 1.5 : -6.5 + (n % 3) * 1.2, v: (n % 2 ? 1 : -1) * (1.0 + (n % 3) * 0.3) });
  const pounders = [[4, 10], [20, 8], [-20, 9]].map(([x, z], n) => { const p = dressed(1, n + 2); p.position.set(x, 0, z); const mo = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.7, 10), woodMat); mo.position.set(x + 0.7, 0.35, z); mo.castShadow = true; scene.add(mo); const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), kit.mat(0x8a6a44)); scene.add(pe); p.rotation.y = Math.PI / 2; return { p, pe, x: x + 0.7, z }; });
  const plasterers = [dressed(1, 1), dressed(1, 3)];
  const goats = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.8, 0.4, 0.3], n % 2 ? 0xeae2d2 : 0x5a4232, [0, 0.4, 0]); kit.box(g, [0.25, 0.25, 0.22], 0x3a2e24, [0.48, 0.75, 0]); for (const [dx, dz] of [[0.3, 0.1], [0.3, -0.1], [-0.3, 0.1], [-0.3, -0.1]]) kit.box(g, [0.07, 0.4, 0.07], 0x3a2e24, [dx, 0, dz]); goats.push({ g, x: -30 + n * 11, z: 12 + (n % 2) * 3 }); }

  // ---------------- rain + clouds + measure rod ----------------
  const NR = 1600, rainMesh = inst(scene, new THREE.BoxGeometry(0.03, 0.9, 0.03), new THREE.MeshBasicMaterial({ color: 0xc8dcf0, transparent: true, opacity: 0.75, fog: false }), NR, false);
  const RR = []; { const r = rng(77); for (let i = 0; i < NR; i++) RR.push([r(), r(), r()]); }
  const setRain = (t, cx, cy, cz, sx, sz, h) => { for (let i = 0; i < NR; i++) { const [a, b, c] = RR[i]; dm.position.set(cx + (a - 0.5) * sx, cy + h - ((t * 1.3 + c) % 1) * h, cz + (b - 0.5) * sz); dm.rotation.set(0, 0, 0.12); dm.scale.set(1, 1, 1); dm.updateMatrix(); rainMesh.setMatrixAt(i, dm.matrix); } rainMesh.instanceMatrix.needsUpdate = true; };
  const clouds = new THREE.Group(); scene.add(clouds);
  { const r = rng(9); for (let k = 0; k < 40; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(7 + r() * 7, 0), kit.mat(0x8c949e)); c.position.set((r() - 0.5) * 100, 30 + r() * 10, (r() - 0.5) * 70); c.scale.y = 0.45; clouds.add(c); } }
  const capDrops = []; for (let k = 0; k < 24; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, transparent: true, opacity: 0.9 })); d.scale.set(1, 1.6, 1); scene.add(d); capDrops.push(d); }
  const RODX = -14, rodF = frontAt(RODX) + 0.5;
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1, 0.7).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xff5a3a, fog: false })); rod.position.set(RODX, 0, rodF); scene.add(rod);
  const rodTop = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 0.6), rod.material); scene.add(rodTop);
  const lenBar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.7, 0.7).translate(0.5, 0, 0), rod.material); scene.add(lenBar);
  // hero boulders dropping in S5
  const dropB = []; { const r = rng(91); for (let k = 0; k < 9; k++) { const s = 1.6 + r() * 1.6; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), kit.mat(0x9b7356)); const x = -24 + k * 6 + (r() - 0.5) * 2, z = CZ + 12 + r() * 14; m.userData.p = V3(x, sh(z) + s * 0.2, z); m.castShadow = true; scene.add(m); dropB.push(m); } }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    cliff: lab('SANDSTONE CLIFF'), mud: lab('MUD', { color: '#ffcf9a' }), millet: lab('MILLET', { color: '#ffe08a' }),
    plain: lab('OPEN PLAIN'), rot: lab('ROT!', { color: '#c6ff7a' }), km: lab('≈150 KM LONG'), m: lab('UP TO 500 M', { color: '#ffcf7a' }),
    scree: lab('SCREE SLOPE'), rock: lab('BUILT ON BOULDERS'), tellem: lab('TELLEM (EARLIER)'), storage: lab('LATER: STORAGE', { color: '#ffe08a' }),
    pests: lab('RATS · TERMITES · RAIN', { color: '#ff9a7a' }), feet: lab('STONE FEET'), gap: lab('AIR GAP', { color: '#bfe3ff' }), hat: lab('THATCHED HAT', { color: '#ffe08a' }),
    toguna: lab('TOGUNA'), layers: lab('LAYERS OF MILLET STALKS'), low: lab('TOO LOW TO STAND', { color: '#ffcf7a' }), calm: lab('COOL HEADS', { color: '#9fdcff' }), shade: lab('DEEP SHADE'),
    scars: lab('RAIN SCARS', { color: '#ff9a7a' }), fresh: lab('FRESH MUD', { color: '#ffcf9a' }),
    title: lab('BANDIAGARA'), sub: lab('Dogon cliff villages · Mali'), unesco: lab('World Heritage since 1989', { color: '#fff2c8' }),
  };
  const B = { liz: kit.bubble(scene, 'Reserved.', [0, 0, 0], 3), rude: kit.bubble(scene, '…Rude.', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const station = t => t < T0(1) ? [-180, 0] : t < T0(3) ? [NV.x, NV.z] : t < T0(4) ? [20, 20] : [0, -10];
  const hopT0 = T0(3) + 0.5, hopT1 = T1(3) - 0.2;
  const villT0 = T0(5) + 0.3;
  vItems.forEach(v => { v.delay = villT0 + 0.15 + (CZ + 31 - v.z) / 23 * 2.2 + (v.x + 52) / 104 * 0.5; });
  const feetT = wt(/stone|feet/i, 8, 1.8), towerT = feetT + 0.5;
  const hatT = wt(/hat/i, 10, 1.4);
  const gusT = T0(11), lizT = wt(/lizard/i, 11, 2.6);
  const togT = T0(12) + 0.3, layerT0 = T0(12) + 1.2, sitT = T0(13) + 1.5;
  const scarT = T0(15) + 0.4, plT0 = wt(/slap|fresh/i, 16, 2.0), plT1 = T1(16) - 0.8;
  let skyTex = null; const stormCol = new THREE.Color(), skyCol = new THREE.Color(P.skyHorizon), stormDark = new THREE.Color(0x6a7480);
  let villMat = null;
  on(t => {
    const [sx, sz] = station(t); sun.target.position.set(sx, 0, sz);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(prog(t, T0(17) - 0.3, 1.4));
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    sun.position.set(sx + 120 + 120 * prog(t, T0(17) - 0.3, 1.4), sun.position.y, sz + 140);
    const storm = (t >= T0(2) && t < T0(3)) ? prog(t, T0(2), 0.8) : (t >= hatT - 0.4 && t < T0(11)) ? 0.5 : (t >= T0(15) && t < plT0) ? 0.55 : 0;
    if (t < T0(17) - 0.3) {
      if (storm > 0.01) { scene.background = stormCol.copy(skyCol).lerp(stormDark, storm); scene.fog.color.copy(scene.background); }
      else { scene.background = skyTex; scene.fog.color.set(P.skyHorizon); }
    }
    const flash = (t > T0(2) + 1.2 && t < T0(2) + 1.4) ? 1 : 0;
    hemi.intensity = (1.5 - 0.5 * prog(t, T0(17) - 0.3, 1.4)) * (1 - 0.45 * storm) + flash * 1.5;
    sun.intensity = 2.6 * (1 - 0.6 * storm) + flash * 2;

    if (t < T0(1) + 0.1) swayHook(t);

    // S1-S3 naive village, flood, hop to the cliff
    naive.forEach((n, k) => {
      const ap = pk(t, T0(1) + 0.2 + k * 0.12, 0.5);
      const hk = clamp((t - hopT0 - k * 0.08) / (hopT1 - hopT0 - 0.6));
      const target = n.slot ? n.slot.o.position.clone() : n.home;
      if (t < hopT0) { n.g.position.copy(n.home); n.g.scale.set(1, Math.max(0.01, ap), 1); }
      else { const hops = 3, ph = hk * hops, arc = Math.abs(Math.sin(ph * Math.PI)) * 7; n.g.position.lerpVectors(n.home, target, ease.inOut(hk)); n.g.position.y += arc; n.g.scale.set(1, 1 - 0.25 * Math.abs(Math.sin(ph * Math.PI * 2)) * (hk < 1), 1); }
      n.g.visible = t >= T0(1) && (n.slot ? t < hopT1 : t < T0(4));
      const rot = t >= T0(2) ? prog(t, T0(2) + 1.0, 2.2) : 0;
      n.heapMat.color.setHex(0xe0b44a).lerp(new THREE.Color(0x5d6b3a), rot);
      n.heap.visible = t >= T0(1) + 0.4 && t < T0(3);
      n.heap.scale.set(1 + 0.4 * rot, Math.max(0.01, pk(t, T0(1) + 0.4 + k * 0.12) * (1 - 0.6 * rot)), 1 + 0.4 * rot);
    });
    flood.visible = t >= T0(2) && t < T0(3) + 0.8; flood.position.y = lerp(-0.3, 0.45, prog(t, T0(2) + 0.6, 2.0));
    clouds.visible = (t >= T0(2) && t < T0(3)) || (t >= T0(15) && t < plT0);
    if (t < T0(4)) clouds.position.set(NV.x + lerp(40, 0, prog(t, T0(2), 1.8, ease.out)), 0, NV.z - 10);
    else clouds.position.set(HH.x - 4 + lerp(30, 0, prog(t, T0(15), 1.5, ease.out)), 0, HH.z - 20);
    clouds.children.forEach((c, n) => (c.rotation.y = t * 0.1 + n));
    const rainA = t >= T0(2) + 0.6 && t < T0(3), rainB = t >= hatT && t < T0(11), rainC = t >= T0(15) + 0.2 && t < plT0;
    rainMesh.visible = rainA || rainB || rainC;
    if (rainA) setRain(t, NV.x, 0, NV.z, 40, 40, 16); else if (rainB) setRain(t, HG.x, 0, HG.z, 26, 20, 14); else if (rainC) setRain(t, HH.x, 0, HH.z + 0.5, 18, 9, 12);

    // S4 measure rod + length bar
    const rk = prog(t, wt(/500|meters|metres/i, 4, 3.4) - 0.6, 1.4, ease.out);
    rod.visible = t >= T0(4) && t < T0(5); rod.scale.y = Math.max(0.01, rk * (tops[colAt(RODX)] + 1));
    rodTop.visible = rod.visible && rk > 0.95; rodTop.position.set(RODX, rod.scale.y, rodF);
    const lk = prog(t, wt(/150|kilomet/i, 4, 1.8) - 0.5, 1.8, ease.out);
    lenBar.visible = t >= T0(4) && t < T0(5); lenBar.position.set(-60, 2.5, CZ + 16); lenBar.scale.x = Math.max(0.01, lk * 560);

    // S5 boulders + the village rises in tiers
    dropB.forEach((b, k) => { const tk = villT0 + k * 0.12, f = clamp((t - tk) / 0.55); b.visible = t >= tk; b.position.copy(b.userData.p); b.position.y += 30 * (1 - f * f); b.rotation.set(f * 3 + k, k, 0); });
    vItems.forEach(v => { const k = pk(t, v.delay, 0.5); const landed = hopSlots.includes(v) && t >= hopT1; v.o.visible = t >= v.delay || landed || t >= T0(6); v.o.scale.y = Math.max(0.01, landed ? 1 : t >= T0(6) ? 1 : k) * (v.gran ? v.gran.s : 1); if (v.gran) { v.o.scale.x = v.o.scale.z = v.gran.s; } });
    farV.visible = t >= T0(5);
    const vm = (t >= scarT && t < plT1) ? oldMat : mudMat;
    if (vm !== villMat) { villMat = vm; allHouseBodies.forEach(b => (b.material = vm)); }

    // S6 rope + basket at the Tellem ledge
    { const k = prog(t, T0(6) + 0.6, D(6) - 0.8, ease.inOut), y = A1.y - 0.4 - k * 13; rope.visible = basket.visible = ledgeMan.visible = t >= T0(5) && t < T0(7) + 0.1;
      rope.position.set(A1.x + 1.0, A1.y - 0.35, A1.f + 2.4); rope.scale.y = Math.max(0.01, A1.y - 0.35 - y); basket.position.set(A1.x + 1.0 + Math.sin(t * 1.7) * 0.15, y - 0.3, A1.f + 2.4); basket.rotation.y = t; ledgeMan.rotation.y = Math.PI * 0.85; }

    // S7 pests, S8 granary rises, S9 gap, S10 hat drop
    const pestOn = t >= T0(7) && t < T0(10);
    groundHeap.visible = t >= T0(7) - 0.05 && t < feetT; groundHeap.scale.setScalar(t < feetT - 0.4 ? 1 : Math.max(0.01, 1 - (t - feetT + 0.4) / 0.4));
    puddles.forEach(p => (p.visible = t >= T0(7) && t < T0(9)));
    rats.forEach((g, k) => {
      g.visible = pestOn;
      if (t < T0(9)) { const a = k * 2.1 + t * 1.5, rr = lerp(4.5, 1.6, prog(t, T0(7), 2.5)) + Math.sin(t * 3 + k) * 0.2; g.position.set(HG.x + Math.cos(a) * rr, 0.15, HG.z + Math.sin(a) * rr); g.rotation.set(0, -a - Math.PI / 2, 0); }
      else { // S9: one rat tries the stone foot and slides back
        const c = ((t - T0(9)) * 0.7 + k * 0.33) % 1, up = c < 0.5 ? c * 2 : 1 - (c - 0.5) * 2;
        g.position.set(HG.x + 1.4 + k * 0.6 + up * 0.0, 0.15 + up * 0.7 * (k === 0), HG.z + 1.6 - up * 0.5 + k * 0.5); g.rotation.set(0, Math.PI * 0.75, k === 0 ? up * 0.9 : 0);
      }
    });
    termM.visible = t >= T0(7) && t < feetT;
    if (termM.visible) { for (let i = 0; i < NT; i++) { const a = i * 0.37, c = ((t * 0.35 + i / NT) % 1), rr = lerp(5, 0.9, c); dm.position.set(HG.x + Math.cos(a) * rr, 0.06, HG.z + Math.sin(a) * rr + Math.sin(t * 6 + i) * 0.05); dm.rotation.set(0, 0, 0); dm.scale.set(1.4, 1, 0.8); dm.updateMatrix(); termM.setMatrixAt(i, dm.matrix); } termM.instanceMatrix.needsUpdate = true; }
    hero.g.visible = t >= feetT - 0.1;
    hero.feet.forEach((f, k) => f.scale.setScalar(Math.max(0.01, pk(t, feetT + k * 0.07))));
    const twk = prog(t, towerT, 1.0, ease.out); hero.body.scale.set(1, Math.max(0.01, twk), 1); hero.body.position.y = 0.72 + 4 * (1 - twk) * 0;
    flowSheet.visible = t >= T0(9) && t < T0(10); flowTex.offset.x = -t * 0.8;
    // hats: hero first, then the whole village
    granaries.forEach((g, k) => { const tk = g === hero ? hatT : hatT + 0.3 + (k % 23) * 0.05; const f = clamp((t - tk) / 0.45); g.hat.visible = t >= tk; g.hat.position.y = 0.72 + 2.6 + 6 * (1 - f * f); g.hat.rotation.y = (1 - f) * 2; });
    capDrops.forEach((d, k) => { const c = (t * 0.9 + k / 24) % 1, a = k / 24 * Math.PI * 2, s = hero.s; d.visible = t >= hatT + 0.5 && t < T0(11); const rr = c < 0.6 ? lerp(0.25, 1.55, c / 0.6) : 1.6 + (c - 0.6) * 0.6, y = c < 0.6 ? lerp(2.0, 0.05, c / 0.6) : 0.05 - (c - 0.6) * 9; d.position.set(HG.x + Math.cos(a) * rr * s, (0.72 + 2.6 + y) * s, HG.z + Math.sin(a) * rr * s); });

    // S11 lizard at the hatch
    { const hz = HG.z + 0.98 * hero.s + 0.15, hy = (0.72 + 1.75) * hero.s, liz = t >= lizT - 0.2 && t < T0(12);
      lizard.visible = liz; const lk = pk(t, lizT - 0.2, 0.4);
      lizard.position.set(HG.x + 0.15, hy - 0.2 + 0.3 * lk + (t > lizT + 0.4 ? Math.abs(Math.sin((t - lizT) * 7)) * 0.14 : 0), hz - 0.3 + 0.45 * lk); lizard.rotation.set(0, -0.35, 0); lizard.scale.setScalar(Math.max(0.01, lk) * 1.35); }

    // S12-S14 toguna
    toguna.visible = t >= togT - 0.1;
    posts.forEach((p, k) => p.scale.set(1, Math.max(0.01, pk(t, togT + k * 0.1)), 1));
    layers.forEach((m, k) => { const tk = k < 3 ? layerT0 + k * 0.45 : T0(13) + 0.2 + (k - 3) * 0.32; const f = clamp((t - tk) / 0.35); m.visible = t >= tk; m.position.y = m.userData.y + 5 * (1 - f * f); });
    men.forEach((p, k) => {
      const [dx, dz] = seatPos[k], seat = V3(T.x + dx, 0, T.z + dz), start = V3(T.x + dx * 3 + 4, 0, T.z + 7 + k);
      p.visible = t >= T0(13) && t < T0(15);
      const wk = prog(t, T0(13) + 0.2 + k * 0.1, sitT - T0(13) - 0.3, ease.inOut), sit = prog(t, sitT + k * 0.08, 0.4);
      p.position.lerpVectors(start, seat, wk); const sy = lerp(1, 0.6, sit); p.scale.set(1, sy, 1); p.userData.hd.scale.set(1, 1 / sy, 1);
      p.rotation.y = wk < 1 ? Math.atan2(seat.x - start.x, seat.z - start.z) : Math.atan2(-dx, -dz);
      p.userData.arm.rotation.x = t >= T0(14) ? -0.6 + Math.sin(t * (6 - 3 * prog(t, T0(14) + 1.5, 1.5)) + k) * 0.7 * (1 - 0.6 * prog(t, T0(14) + 1.5, 1.5)) : 0;
      const heat = t >= T0(14) ? 1 - prog(t, T0(14) + 1.3, 1.6) : 0; p.userData.hd.material.emissiveIntensity = 0.9 * heat; p.userData.hd.material.emissive.setHex(heat > 0.05 ? 0xff3010 : 0x2aa0ff); if (t >= T0(14) + 2.9) p.userData.hd.material.emissiveIntensity = 0.35;
    });
    puffs.forEach((m, k) => { const on14 = t >= T0(14) && t < T0(15); m.visible = on14; if (!on14) return; const c = (t * 0.8 + k / 14) % 1, man = men[k % 6]; const cool = prog(t, T0(14) + 1.3, 1.6); m.material.color.setHex(cool > 0.5 ? 0x8fd4ff : 0xff5a3a); m.position.set(man.position.x + Math.sin(k * 2) * 0.4 * c, 1.0 + c * 0.15, man.position.z + (man.position.z > T.z ? 1 : -1) * c * 1.6 + Math.cos(k) * 0.2); m.scale.setScalar(0.6 + c * 1.6); m.material.opacity = 0.7 * (1 - c); });

    // S15-S16 scars and replastering
    scars.forEach(s => { const k = prog(t, scarT + s.userData.d, 1.6, ease.out); s.visible = t >= scarT && t < plT1 + 0.3; s.position.y = s.userData.top; s.scale.y = Math.max(0.01, k * s.userData.len); });
    const plk = prog(t, plT0, plT1 - plT0, ease.inOut);
    plasterClip.constant = t >= plT0 ? HH.x - HW / 2 - 0.1 + plk * (HW + 0.2) : -100; plaster.visible = t >= plT0 && t < T0(17);
    plasterers.forEach((p, k) => { p.visible = t >= T0(15) + 1.2 && t < T0(17); const px = t >= plT0 ? HH.x - HW / 2 + plk * HW - 0.6 + k * 1.1 : HH.x - 2 + k * 2.2; p.position.set(px, 0, FZ + 0.65 + k * 0.3); p.rotation.y = Math.PI; p.userData.arm.rotation.x = -1.0 - 0.6 * Math.abs(Math.sin(t * 6 + k)); });
    blobs.forEach((b, k) => { const c = (t * 1.4 + k / 6) % 1; b.visible = t >= plT0 - 0.4 && t < plT1; const px = HH.x - HW / 2 + plk * HW; b.position.set(lerp(HH.x - 3.2, px, c), 0.6 + Math.sin(c * Math.PI) * 1.8 + c * 0.6, lerp(FZ + 2.4, FZ + 0.15, c)); b.rotation.set(t * 4, k, 0); });

    // village life
    const life = t >= T0(5) && !(t >= T0(15) && t < plT0);
    walkers.forEach((w, n) => { w.p.visible = life; if (!life) return; const x = -60 + (((w.x0 + 60 + w.v * t) % 120) + 120) % 120; w.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.05, w.z); w.p.rotation.y = w.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    pounders.forEach((p, n) => { const y = 0.9 + Math.abs(Math.sin(t * 4 + n * 1.3)) * 1.0; p.pe.position.set(p.x, y + 0.6, p.z); p.p.userData.arm.rotation.x = -0.4 - (y - 0.9) * 0.6; p.p.visible = p.pe.visible = t >= T0(5); });
    goats.forEach((g, n) => { g.g.visible = t >= T0(5); g.g.position.set(g.x + Math.sin(t * 0.7 + n) * 1.5, 0, g.z); g.g.rotation.y = Math.cos(t * 0.7 + n) > 0 ? 0 : Math.PI; });

    // Gus: the hatch gag (S11) and the finale (S18)
    let gOn = false; gus.scale.setScalar(0.55);
    if (t >= gusT && t < T0(12)) {
      gOn = true;
      const hz = HG.z + 0.98 * hero.s + 0.75, hy = (0.72 + 1.6) * hero.s;
      const up = prog(t, gusT + 0.1, lizT - gusT - 0.4, ease.out), back = prog(t, lizT + 0.5, 0.9, ease.inOut);
      const x = lerp(HG.x + 4.5, HG.x + 1.75, up) + back * 0.9, y = lerp(0, hy - 0.35, up) - back * (hy - 0.35), z = lerp(HG.z + 4, hz - 0.2, up) + back * 0.7;
      gus.position.set(x, Math.max(0, y), z);
      gus.rotation.set(0, Math.PI * 1.05 + (back > 0 ? 0.9 * Math.min(1, back * 3) : 0), up < 1 && up > 0 ? 0.25 : back >= 1 ? -0.1 : 0);
      gus.userData.flap(t, (up > 0 && up < 1) || (back > 0 && back < 1) || (up >= 1 && back <= 0));
    }
    if (t >= T0(18)) {
      gOn = true;
      const k = prog(t, T0(18), 0.75, ease.out);
      gus.position.set(GP.x + lerp(-2.5, 0, k), GP.y + lerp(1.6, 0, k), GP.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, FIN_YAW + Math.sin(t * 2.1) * 0.12 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(18) + 1.2 && ((t - T0(18) - 1.2) % 1.4) < 0.45;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const nearHead = (o, cam, obj, local, t, t0, dx = 0.08, frac = 0.085, ymin = 0.32) => {
    const hd = V3(); obj.updateMatrixWorld(); obj.localToWorld(hd.copy(local));
    const [hx, hy] = toScreen(hd, cam);
    screenPlace(o, cam, clamp(hx * ASP + dx, -0.75, 0.35), clamp(hy * 1.78 + 0.15, ymin, 1.2), frac, pk(t, t0));
  };
  const post = (t, cam) => {
    const TOP = 1.05, TOP2 = 0.62;
    shown(Lb.cliff, t, wt(/cliff/i, 0, 2.2) - 0.1, wt(/mud/i, 0, 3.0) - 0.1, 0, TOP, 0.11, cam);
    shown(Lb.mud, t, wt(/mud/i, 0, 3.0) - 0.1, wt(/millet/i, 0, 3.6) - 0.1, 0, TOP, 0.12, cam);
    shown(Lb.millet, t, wt(/millet/i, 0, 3.6) - 0.1, T0(1), 0, TOP, 0.12, cam);
    shown(Lb.plain, t, wt(/plain/i, 1, 2.6) - 0.2, T0(2), 0, TOP, 0.11, cam);
    shown(Lb.rot, t, wt(/rot/i, 2, 3.4) - 0.1, T0(3), 0, TOP, 0.13, cam);
    shown(Lb.km, t, wt(/150|kilomet/i, 4, 1.8) - 0.1, T0(5), 0, TOP, 0.11, cam);
    shown(Lb.m, t, wt(/500|meters|metres/i, 4, 3.4) - 0.1, T0(5), 0, TOP - 0.42, 0.11, cam);
    shown(Lb.scree, t, wt(/scree/i, 5, 0.8) - 0.1, wt(/boulders/i, 5, 2.4) - 0.1, 0, TOP, 0.11, cam);
    shown(Lb.rock, t, wt(/boulders/i, 5, 2.4) - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.tellem, t, wt(/telem|tellem/i, 6, 2.4) - 0.2, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.storage, t, wt(/storage/i, 6, 3.8) - 0.1, T0(7), 0, TOP - 0.4, 0.1, cam);
    shown(Lb.pests, t, wt(/rats/i, 7, 2.2) - 0.1, T0(8), 0, TOP, 0.085, cam);
    shown(Lb.feet, t, feetT - 0.1, T0(9), 0, TOP, 0.11, cam);
    shown(Lb.gap, t, wt(/gap/i, 9, 0.6) - 0.1, T0(10), 0, TOP, 0.12, cam);
    shown(Lb.hat, t, hatT, T0(11), 0, TOP, 0.11, cam);
    if (t >= lizT + 0.2 && t < lizT + 1.6) nearHead(B.liz, cam, lizard, V3(0.4, 0.3, 0), t, lizT + 0.2, 0.0, 0.08, 0.45); else B.liz.visible = false;
    if (t >= lizT + 1.6 && t < T0(12)) nearHead(B.rude, cam, gus, V3(0.68, 1.4, 0), t, lizT + 1.6, -0.1, 0.08, 0.45); else B.rude.visible = false;
    shown(Lb.toguna, t, wt(/toguna/i, 12, 1.2) - 0.1, T0(13), 0, TOP, 0.12, cam);
    shown(Lb.layers, t, wt(/layers/i, 13, 1.4) - 0.1, T0(14), 0, TOP, 0.075, cam);
    shown(Lb.low, t, wt(/short|nobody/i, 13, 3.0) - 0.1, T0(14), 0, TOP - 0.36, 0.085, cam);
    shown(Lb.calm, t, wt(/calm/i, 14, 1.8) - 0.1, T0(15), 0, TOP, 0.11, cam);
    shown(Lb.shade, t, wt(/shaded/i, 14, 3.4) - 0.1, T0(15), 0, TOP - 0.42, 0.1, cam);
    shown(Lb.scars, t, wt(/scars/i, 15, 1.6) - 0.1, T0(16), 0, TOP, 0.11, cam);
    shown(Lb.fresh, t, plT0, T0(17), 0, TOP, 0.11, cam);
    shown(Lb.title, t, T0(17) + 0.5, T0(18), 0, 1.28, 0.11, cam);
    shown(Lb.sub, t, T0(17) + 1.0, T0(18), 0, 0.86, 0.06, cam);
    shown(Lb.unesco, t, T0(17) + 1.5, T0(18), 0, 0.55, 0.05, cam);
    if (t >= T0(18) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => { const k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const span = (i, j) => T0(j) - T0(i);
  // S0 hook: fast low run through the millet along the cliff
  dir.follow(0, (t, u) => { const x = lerp(-240, -150, u); return { pos: [x, 2.0 + Math.sin(t * 2.6) * 0.25, HOOK.z + Math.sin(t * 1.7) * 0.4], look: [x + 10, 7 + 3 * u, HOOK.z - 9] }; });
  // S1 naive village pops up
  dir.follow(T0(1), orbitF(NV.x, 0, NV.z, 24, 16, 10, 6, -0.4, 0.7, 1.5));
  // S2 storm floods the plain
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [NV.x + lerp(18, 9, k), lerp(5, 2.4, k), NV.z + lerp(20, 12, k)], look: [NV.x + lerp(3, 7, k), lerp(2, 0.8, k), NV.z + lerp(0, 8, k)] }; });
  // S3 the twist: rise behind the village, tilt up to the cliff while houses hop toward it
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [NV.x + lerp(6, -8, k), lerp(4, 26, k), NV.z + lerp(24, 4, k)], look: [lerp(NV.x - 4, 6, k), lerp(3, 62, k), lerp(NV.z - 14, CZ, k)] }; });
  // S4 climb the full height of the face, looking along its length
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u), y = lerp(4, 122, k); return { pos: [-48, y, CZ + 26], look: [-4, y + lerp(10, -14, k), CZ + 2] }; });
  // S5 the village rises on the scree
  dir.follow(T0(5), orbitF(2, 6, CZ + 20, 40, 30, 18, 11, 0.55, -0.15, 2));
  // S6 up the face to the Tellem ledges
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [A1.x + lerp(-9, 7, k), lerp(36, 52, k), A1.f + lerp(16, 12, k)], look: [A1.x + lerp(-2, 1, k), lerp(44, 48, k), A1.f] }; });
  // S7-S8 low on the ground heap, rise as the granary grows
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(clamp((t - T0(7)) / span(7, 9))), m = ease.inOut(clamp((t - T0(8)) / D(8))); const a = lerp(-0.9, 1.3, k), r = lerp(3.6, 4.2, k) + m * 3.5; return { pos: [HG.x + Math.sin(a) * r, 0.55 + m * 3.4 + Math.sin(t * 3) * 0.05, HG.z + Math.cos(a) * r], look: [HG.x, 0.45 + m * 2.4, HG.z] }; });
  // S9 low under the granary, water flowing under, rat sliding off a foot
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(1.25, 0.35, k), r = lerp(5.0, 3.6, k); return { pos: [HG.x + Math.sin(a) * r, lerp(0.6, 0.45, k), HG.z + Math.cos(a) * r], look: [HG.x - 0.4, 0.65, HG.z - 0.2] }; });
  // S10 orbit the granary as the hats drop, rain sheds off
  dir.follow(T0(10), orbitF(HG.x, 0, HG.z, 10, 7.5, 2.4, 4.0, 0.2, 1.3, 3.6));
  // S11 Gus at the hatch
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [HG.x + lerp(4.4, 3.0, k), lerp(3.6, 3.3, k), HG.z + lerp(5.6, 4.4, k)], look: [HG.x + lerp(1.2, 0.7, k), lerp(2.6, 3.0, k), HG.z + 1.4] }; });
  // S12-S13 toguna assembles, men sit
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(clamp((t - T0(12)) / span(12, 14))); const a = lerp(-0.7, 0.6, k), r = lerp(13, 8.5, k); return { pos: [T.x + Math.sin(a) * r, lerp(5.5, 2.4, k), T.z + Math.cos(a) * r], look: [T.x, lerp(1.6, 1.2, k), T.z] }; });
  // S14 low peek under the roof
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [T.x + lerp(4.2, 2.2, k), lerp(0.95, 0.85, k), T.z + lerp(6.2, 4.6, k)], look: [T.x - 0.3, 0.8, T.z] }; });
  // S15-S16 hero house: scars, then the plaster sweep
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(clamp((t - T0(15)) / span(15, 17))); return { pos: [HH.x + lerp(-4.5, 3.0, k), lerp(2.4, 1.9, k), FZ + lerp(7.5, 5.2, k)], look: [HH.x + lerp(-0.6, 0.4, k), 1.6, FZ] }; });
  // S17 golden hero rise up the escarpment over the village
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(30, 0, k), lerp(5, 34, k), lerp(26, 62, k)], look: [lerp(10, 2, k), lerp(6, 40, k), CZ] }; });
  // S18 Gus on the hero house parapet, camera pushes toward him
  const GP = V3(HH.x - HW / 2 + 0.6, 0.65 + HHt + 0.45, FZ + 0.05);
  const FIN_A0 = 0.75, FIN_A1 = 0.3, FIN_E = 0.33;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.55; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(18), (t, u) => {
    const G = GP.clone(); G.y += 0.33;
    const k = ease.linear(u), d = lerp(5.6, 4.6, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    const pos = G.clone().addScaledVector(fw, d);
    const toG = G.clone().sub(pos).normalize();
    const right = toG.clone().cross(V3(0, 1, 0)).normalize();
    const look = G.clone().add(V3(0, 1.0, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  const punchT = [wt(/cliff/i, 0, 2.2), wt(/rot/i, 2, 3.4), T0(3) + 0.2, wt(/150|kilomet/i, 4, 1.8), wt(/500|meters|metres/i, 4, 3.4), wt(/boulders/i, 5, 2.4), wt(/telem|tellem/i, 6, 2.4), wt(/rats/i, 7, 2.2), feetT, wt(/gap/i, 9, 0.6), hatT, lizT + 0.2, wt(/toguna/i, 12, 1.2), wt(/nobody/i, 13, 3.0), wt(/calm/i, 14, 1.8), wt(/scars/i, 15, 1.6), plT0, T0(17) + 0.5];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/cliff/i, 0, 2.2), wt(/mud/i, 0, 3.0), wt(/millet/i, 0, 3.6), wt(/rot/i, 2, 3.4), wt(/150|kilomet/i, 4, 1.8), wt(/500|meters|metres/i, 4, 3.4), wt(/scree/i, 5, 0.8), wt(/telem|tellem/i, 6, 2.4), wt(/rats/i, 7, 2.2), feetT, wt(/gap/i, 9, 0.6), lizT + 0.2, wt(/toguna/i, 12, 1.2), wt(/layers/i, 13, 1.4), wt(/calm/i, 14, 1.8), wt(/scars/i, 15, 1.6), plT0, T0(17) + 0.5, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.2, type: 'thud' }, { t: towerT + 0.9, type: 'thud' }, { t: hatT + 0.45, type: 'thud' }, { t: villT0 + 0.5, type: 'thud' }, { t: T0(13) + 0.6, type: 'thud' }, { t: plT1, type: 'ding' }, { t: lizT + 0.2, type: 'ding' });
  for (let i = 0; i < 4; i++) sfx.push({ t: hopT0 + 0.4 + i * 0.7, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; [toguna, heroHouse, village].forEach(g => g.traverse(o => o.isMesh && occ.push(o)));
  if (!kit.isClear(occ, [HG.x + 3.0, 3.3, HG.z + 4.4], [HG.x + 0.7, 3.0, HG.z + 1.4], 0.3)) console.error('bandiagara: Gus hatch shot blocked');
  if (!kit.isClear(occ, [GP.x + 4, GP.y + 2, GP.z + 4], [GP.x, GP.y + 0.4, GP.z], 0.3)) console.error('bandiagara: finale shot blocked');
  console.error(`bandiagara: ${vItems.length} village items, ${granaries.length} granaries, ${hopSlots.length} hop slots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
