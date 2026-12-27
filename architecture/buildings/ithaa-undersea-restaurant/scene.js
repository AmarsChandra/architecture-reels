// Ithaa Undersea Restaurant — scene + shot list. One block of actions per script sentence (T0(i) = start of sentence i).
// Places:  SITE  = the reef at the origin (sea surface y = 0, seabed y = -6.6, room floor y = -5).
//          Q     = the shipyard quay in Singapore (x = 420).
//          VOY   = open ocean for the barge voyage (x ≈ -300, z = 420).
import { fm, withFollow, bandGuard, particles, seaPatch, fishGeo, ray, shark, diver, liveLabel, pinToFrame, setRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const inS = (t, i) => t >= T0(i) && t < (i + 1 < S.length ? T0(i + 1) : 1e9);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 300; scene.fog.far = 1100;

  const SEABED = -6.6, FLOOR = -5.0;
  const Q = V(420, 0, 0), QTOP = 1.5;
  const VOY = V(-300, 0, 420);

  // ---------------- sea + seabed ----------------
  const sea = seaPatch(scene, 240, 80, 0x22a6c2, 0.5);
  const farSea = new THREE.Mesh(new THREE.RingGeometry(112, 1600, 48, 1), new THREE.MeshStandardMaterial({ color: 0x2a9fc0, roughness: 0.35, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  farSea.rotation.x = -Math.PI / 2; farSea.position.y = -0.05; farSea.renderOrder = 1; scene.add(farSea);
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), fm(kit, 0x0f557a)); deep.rotation.x = -Math.PI / 2; deep.position.y = -40; scene.add(deep);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), fm(kit, 0xe9dbab)); bed.rotation.x = -Math.PI / 2; bed.position.y = SEABED; bed.receiveShadow = true; scene.add(bed);
  // sand ripples / darker patches for texture
  { const rS = rng(3), g = new THREE.Group(); scene.add(g);
    for (let n = 0; n < 220; n++) { const a = rS() * 6.28, r = 3 + rS() * 70; const m = kit.box(g, [1.5 + rS() * 4, 0.06, 0.25 + rS() * 0.3], 0, [Math.cos(a) * r, SEABED, Math.sin(a) * r], { material: fm(kit, rS() < 0.5 ? 0xdccb94 : 0xf3e6bd) }); m.rotation.y = 0.4 + rS() * 0.3; m.castShadow = false; } }

  // ---------------- reef: instanced coral ----------------
  const rC = rng(11);
  const coralCols = [0xff7a6b, 0xffb347, 0xc77dff, 0x5fd3b0, 0xff5fa2, 0xffe066, 0x7fd1ff, 0xf28c38];
  const blocked = (x, z) => (Math.abs(x) < 6.2 && Math.abs(z) < 3.9) || (x > -11.5 && x < -5 && Math.abs(z) < 3.2) || (x < -11 && Math.abs(z) < 2.4);
  const coralSpots = [];
  for (let n = 0; n < 900 && coralSpots.length < 520; n++) {
    const a = rC() * Math.PI * 2, r = 4.5 + Math.pow(rC(), 1.5) * 62, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z)) continue;
    coralSpots.push({ x, z, s: 0.6 + rC() * 1.1, ry: rC() * 6.28, type: Math.floor(rC() * 5), c: new THREE.Color(coralCols[Math.floor(rC() * coralCols.length)]) });
  }
  // hook corridor gets extra coral close to the camera path
  for (let n = 0; n < 70; n++) { const k = rC(), x = lerp(-40, -10, k) + (rC() - 0.5) * 8, z = lerp(28, 9, k) + (rC() - 0.5) * 9; if (!blocked(x, z)) coralSpots.push({ x, z, s: 0.8 + rC() * 1.2, ry: rC() * 6.28, type: Math.floor(rC() * 5), c: new THREE.Color(coralCols[n % coralCols.length]) }); }
  const cg = [];
  { const brain = new THREE.IcosahedronGeometry(0.8, 0); brain.scale(1, 0.65, 1); brain.translate(0, 0.35, 0); cg.push(brain); }
  { const parts = []; for (let i = 0; i < 6; i++) { const c = new THREE.ConeGeometry(0.13, 1.5, 5); c.translate(0, 0.75, 0); c.rotateZ((i % 3 - 1) * 0.45); c.rotateY(i * 1.1); c.translate(Math.cos(i) * 0.25, 0, Math.sin(i) * 0.25); parts.push(c.toNonIndexed()); }
    const g = mergeSimple(parts); cg.push(g); }
  { const st = new THREE.CylinderGeometry(0.12, 0.18, 0.7, 6).toNonIndexed(); st.translate(0, 0.35, 0); const d = new THREE.CylinderGeometry(1.1, 0.9, 0.14, 9).toNonIndexed(); d.translate(0, 0.75, 0); cg.push(mergeSimple([st, d])); }
  { const f = new THREE.CircleGeometry(0.9, 7, 0, Math.PI).toNonIndexed(); f.scale(1, 1.3, 1); cg.push(mergeSimple([f, f.clone().rotateY(Math.PI)])); }
  { const parts = []; for (let i = 0; i < 5; i++) { const c = new THREE.CylinderGeometry(0.14, 0.17, 0.6 + (i % 3) * 0.35, 6).toNonIndexed(); c.translate(Math.cos(i * 1.3) * 0.3, 0.4, Math.sin(i * 1.3) * 0.3); parts.push(c); } cg.push(mergeSimple(parts)); }
  function mergeSimple(list) {
    let n = 0; list.forEach(g => (n += g.attributes.position.count));
    const Pa = new Float32Array(n * 3); let o = 0; list.forEach(g => { Pa.set(g.attributes.position.array, o * 3); o += g.attributes.position.count; });
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(Pa, 3)); out.computeVertexNormals(); return out;
  }
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true, side: THREE.DoubleSide });
  const coralIM = cg.map((g, ti) => { const list = coralSpots.filter(c => c.type === ti); const im = new THREE.InstancedMesh(g, coralMat, Math.max(1, list.length)); im.userData.list = list; im.castShadow = true; im.receiveShadow = true; scene.add(im); return im; });
  const _o = new THREE.Object3D(), _c = new THREE.Color(), GREY = new THREE.Color(0x8d8f8c);
  coralIM.forEach(im => im.userData.list.forEach((c, k) => { _o.position.set(c.x, SEABED, c.z); _o.rotation.set(0, c.ry, 0); _o.scale.setScalar(c.s); _o.updateMatrix(); im.setMatrixAt(k, _o.matrix); im.setColorAt(k, c.c); }));
  // rock mounds under the coral
  let rocksIM = null;
  { const rR = rng(5), g = new THREE.DodecahedronGeometry(1, 0); const im = new THREE.InstancedMesh(g, fm(kit, 0xc9b88d), 120); let k = 0;
    for (let n = 0; n < 300 && k < 120; n++) { const a = rR() * 6.28, r = 7 + rR() * 55, x = Math.cos(a) * r, z = Math.sin(a) * r; if (blocked(x, z)) continue;
      _o.position.set(x, SEABED - 0.3, z); _o.rotation.set(rR(), rR() * 3, 0); _o.scale.set(1.5 + rR() * 2.5, 0.6 + rR() * 0.8, 1.5 + rR() * 2); _o.updateMatrix(); im.setMatrixAt(k++, _o.matrix); }
    im.count = k; im.receiveShadow = true; im.castShadow = true; scene.add(im); rocksIM = im; }
  // swaying sea grass / anemones (animated props)
  const grass = [];
  { const rG = rng(9); for (let n = 0; n < 90; n++) { const a = rG() * 6.28, r = 5 + rG() * 40, x = Math.cos(a) * r, z = Math.sin(a) * r; if (blocked(x, z)) continue;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.4 + rG(), 4), fm(kit, rG() < 0.5 ? 0x5fae5a : 0x8ccf6a)); m.geometry.translate(0, 0.7, 0); m.position.set(x, SEABED, z); scene.add(m); grass.push({ m, ph: rG() * 6 }); } }
  on(t => grass.forEach(g => { g.m.rotation.z = Math.sin(t * 1.6 + g.ph) * 0.25; g.m.rotation.x = Math.cos(t * 1.3 + g.ph) * 0.15; }));

  // ---------------- fish schools ----------------
  const schools = [
    { c: [-38, -4.4, 27], R: 3.0, w: 1.3, n: 60, col: 0xffd23f, s: 0.45, sp: 2.4, h: 0.7 },
    { c: [-27, -4.2, 20], R: 3.4, w: -1.0, n: 60, col: 0xff6f91, s: 0.42, sp: 2.2, h: 0.7 },
    { c: [-16, -4.0, 12], R: 3.2, w: 1.1, n: 50, col: 0x47d1c8, s: 0.4, sp: 2.0, h: 0.6 },
    { c: [0, -3.4, 0], R: 7.5, w: -0.32, n: 70, col: 0x3d7bff, s: 0.34, sp: 2.4, h: 1.2 },
    { c: [11, -4.6, -9], R: 5, w: 0.4, n: 40, col: 0xff8a3d, s: 0.38, sp: 1.2, h: 0.7 },
    { c: [-7, -4.4, 11], R: 4, w: -0.5, n: 45, col: 0xd9e4ec, s: 0.34, sp: 1.5, h: 0.8 },
    { c: [13, -3.2, 9], R: 6.5, w: 0.3, n: 45, col: 0xffe14d, s: 0.4, sp: 1.6, h: 1.0 },
    { c: [-14, -3.6, -10], R: 6, w: 0.36, n: 45, col: 0x47d1c8, s: 0.36, sp: 1.4, h: 0.9 },
  ];
  const fishN = schools.reduce((a, s) => a + s.n, 0);
  const fish = new THREE.InstancedMesh(fishGeo(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, flatShading: true, emissive: 0x111111 }), fishN);
  fish.frustumCulled = false; fish.castShadow = false; scene.add(fish);
  const fishD = []; { const rF = rng(21); let k = 0;
    schools.forEach((sc, si) => { for (let i = 0; i < sc.n; i++) { fishD.push({ si, ph: (i / sc.n) * sc.sp + rF() * 0.2, dr: (rF() - 0.5) * 2.2, dy: (rF() - 0.5) * 2 * sc.h, wob: rF() * 6, s: sc.s * (0.8 + rF() * 0.45) }); _c.set(sc.col).offsetHSL((rF() - 0.5) * 0.04, 0, (rF() - 0.5) * 0.12); fish.setColorAt(k++, _c); } }); }
  const fishPos = (d, t) => { const sc = schools[d.si], a = sc.w * t + d.ph, r = sc.R + d.dr + Math.sin(t * 1.3 + d.wob) * 0.4;
    return [sc.c[0] + Math.cos(a) * r, sc.c[1] + d.dy + Math.sin(t * 2 + d.wob) * 0.25, sc.c[2] + Math.sin(a) * r, a]; };
  on(t => { fishD.forEach((d, n) => { const [x, y, z, a] = fishPos(d, t), sc = schools[d.si];
    _o.position.set(x, y, z); _o.rotation.set(0, sc.w > 0 ? -a - Math.PI / 2 : -a + Math.PI / 2, 0); _o.rotateY(Math.sin(t * 10 + d.wob) * 0.25); _o.scale.setScalar(d.s); _o.updateMatrix(); fish.setMatrixAt(n, _o.matrix); });
    fish.instanceMatrix.needsUpdate = true; });

  // rays + reef shark + a turtle-ish grouper, circling the site
  const rays = [ray(kit, scene, 0x34435a), ray(kit, scene, 0x46536a)];
  const shk = shark(kit, scene);
  const grouper = new THREE.Mesh(fishGeo(), fm(kit, 0x8c6a4e)); grouper.scale.setScalar(1.3); scene.add(grouper);
  const circ = (o, t, R, w, y, a0, bank = 0) => { const a = a0 + w * t; o.position.set(Math.cos(a) * R, y + Math.sin(t * 0.7 + a0) * 0.4, Math.sin(a) * R); o.rotation.set(bank, w > 0 ? -a - Math.PI / 2 : -a + Math.PI / 2, 0); };
  on(t => { circ(rays[0], t, 9.5, 0.22, -2.6, 0.5, 0.1); circ(rays[1], t, 16, -0.15, -2.4, 2.5, -0.1); rays.forEach(r => r.userData.flap(t));
    circ(shk, t, 5.8, 0.3, -3.5, 4.2); shk.userData.swim(t); circ(grouper, t, 7.5, -0.12, -5.0, 1.0); });

  // light shafts from the surface
  const shafts = [];
  { const rL = rng(14); for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 + rL() * 2.5, 16), new THREE.MeshBasicMaterial({ color: 0xd8f8ff, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    const a = rL() * 6.28, r = 2 + rL() * 34; m.position.set(Math.cos(a) * r - 6, -4.5, Math.sin(a) * r + 4); m.rotation.set(0, rL() * 3, 0.28); scene.add(m); shafts.push({ m, ph: rL() * 6 }); } }
  on(t => shafts.forEach(s => (s.m.material.opacity = 0.06 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.9 + s.ph)))));

  // bubbles (rise) and dust/sand (sink) particle systems
  const bubbles = particles(kit, scene, s => rng(s), 900, 0xeefcff, { gravity: 1.2, opacity: 0.75, geo: new THREE.IcosahedronGeometry(0.07, 0) });
  const sandP = particles(kit, scene, s => rng(s), 900, 0xe6d49c, { gravity: -2, opacity: 1, geo: new THREE.IcosahedronGeometry(0.12, 0) });
  const silt = particles(kit, scene, s => rng(s), 500, 0x9a9c98, { gravity: 0.05, opacity: 0.55, geo: new THREE.IcosahedronGeometry(0.9, 0) });
  const sparks = particles(kit, scene, s => rng(s), 400, 0xffb23a, { gravity: -6, geo: new THREE.IcosahedronGeometry(0.06, 0) });
  sparks.material.emissive = new THREE.Color(0xff8a00); sparks.material.emissiveIntensity = 2;
  const spray = particles(kit, scene, s => rng(s), 500, 0xf4fbff, { gravity: -6, opacity: 0.9, geo: new THREE.IcosahedronGeometry(0.18, 0) });
  // ambient bubble columns from the reef
  for (let tt = 0; tt < END; tt += 0.2) { const k = Math.floor(tt * 5) % 7; const a = k * 0.9; bubbles.userData.add({ t0: tt, p: [Math.cos(a) * (6 + k), SEABED + 0.6, Math.sin(a) * (6 + k) + 2], dir: [0, 1, 0], n: 3, speed: 1.2, spread: 0.3, life: 4, size: 1, wobble: 0.15, ceil: -0.1 }); }
  // hook bubbles right in front of the camera
  for (let tt = 0; tt < T0(1); tt += 0.1) bubbles.userData.add({ t0: tt, p: [lerp(-40, -12, tt / T0(1)) + (tt * 37 % 3) - 1.5, -6, lerp(30, 10, tt / T0(1)) + (tt * 53 % 3) - 1.5], dir: [0, 1, 0], n: 5, speed: 1.6, spread: 0.6, life: 3, size: 1.6, wobble: 0.2, ceil: -0.1 });

  // footprint outline on the sand (S0)
  const outline = new THREE.Group(); scene.add(outline);
  { const om = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 });
    for (let x = -4.5; x < 4.5; x += 1) for (const z of [-2.5, 2.5]) kit.box(outline, [0.6, 0.05, 0.12], 0, [x + 0.5, SEABED + 0.02, z], { material: om });
    for (let z = -2.5; z < 2.5; z += 1) for (const x of [-4.5, 4.5]) kit.box(outline, [0.12, 0.05, 0.6], 0, [x, SEABED + 0.02, z + 0.5], { material: om });
    outline.userData.mat = om; }

  // ---------------- the room (Ithaa) ----------------
  const room = new THREE.Group(); scene.add(room);
  const steel = kit.mat(0x9aa4ad, { unique: true, metalness: 0.4, roughness: 0.5 });
  const bellyMat = kit.mat(0x5c6670, { unique: true, metalness: 0.3, roughness: 0.6, transparent: true, opacity: 1 });
  const acrylic = new THREE.MeshStandardMaterial({ color: 0xd8f6ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, emissive: 0x1a4a5a, emissiveIntensity: 0.25 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x9ff0f0, roughness: 0.1, transparent: true, opacity: 0.75, emissive: 0x2aa6a6, emissiveIntensity: 0.4, side: THREE.DoubleSide });
  const R_IN = 2.4, R_OUT = 2.62, ARCH_Y = 0.5;
  const belly = kit.box(room, [9.4, 0.6, 5.4], 0, [0, -0.6, 0], { material: bellyMat });
  const ballast = kit.box(room, [9.0, 0.5, 5.0], 0, [0, -0.57, 0], { material: fm(kit, 0xe6d49c) }); ballast.visible = false;
  const floor = kit.box(room, [9.0, 0.06, 4.9], 0, [0, 0, 0], { material: fm(kit, 0xb08560) });
  const sills = [-1, 1].map(s => kit.box(room, [9.2, ARCH_Y, 0.22], 0, [0, 0, s * 2.5], { material: steel }));
  // three acrylic arch sections
  const archShape = new THREE.Shape(); archShape.absarc(0, 0, R_OUT, 0, Math.PI, false); archShape.absarc(0, 0, R_IN, Math.PI, 0, true);
  const arches = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.ExtrudeGeometry(archShape, { depth: 2.96, bevelEnabled: false, curveSegments: 28 }); g.rotateY(Math.PI / 2); g.translate(-1.48, 0, 0);
    const m = new THREE.Mesh(g, acrylic); m.position.set(-3 + k * 3, ARCH_Y, 0); m.renderOrder = 3; room.add(m); arches.push(m);
  }
  const ribs = [], ribGeo = new THREE.TorusGeometry((R_IN + R_OUT) / 2, 0.11, 6, 28, Math.PI); ribGeo.rotateY(Math.PI / 2);
  for (const x of [-4.62, -1.5, 1.5]) { const m = new THREE.Mesh(ribGeo, steel); m.position.set(x, ARCH_Y, 0); m.castShadow = true; room.add(m); ribs.push(m); }
  // end walls (steel, inset so the acrylic edge shows) + a bright edge ring on the east end
  const endShape = new THREE.Shape(); endShape.absarc(0, 0, R_IN, 0, Math.PI, false); endShape.lineTo(R_IN, 0);
  const ends = [];
  for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(endShape, { depth: 0.2, bevelEnabled: false, curveSegments: 20 }); g.rotateY(Math.PI / 2); g.translate(-0.1, 0, 0);
    const m = new THREE.Mesh(g, steel); m.position.set(s * 4.42, ARCH_Y, 0); m.castShadow = true; room.add(m); ends.push(m);
    kit.box(room, [0.25, ARCH_Y, 4.8], 0, [s * 4.42, 0, 0], { material: steel }); }
  const door = kit.box(room, [0.24, 2.1, 1.0], 0, [-4.32, 0.06, 0], { material: fm(kit, 0x2b3138) });
  const edgeRing = new THREE.Mesh(new THREE.RingGeometry(R_IN, R_OUT, 28, 1, 0, Math.PI), edgeMat); edgeRing.rotation.y = Math.PI / 2; edgeRing.position.set(4.505, ARCH_Y, 0); room.add(edgeRing);
  // interior: 7 tables, 14 diners, warm lamps
  const diners = [], lamps = [];
  const lampMat = kit.mat(0xffd9a0, { unique: true, emissive: 0xffb050, emissiveIntensity: 0.6 });
  for (let k = 0; k < 7; k++) {
    const x = -3.6 + k * 1.2, z = (k % 2 ? 1 : -1) * 1.35;
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 12), fm(kit, 0xf4efe6)); tb.position.set(x, 0.75, z); room.add(tb);
    kit.box(room, [0.08, 0.72, 0.08], 0, [x, 0.03, z], { material: fm(kit, 0x333333) });
    const lp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lampMat); lp.position.set(x, 0.85, z); room.add(lp); lamps.push(lp);
    for (const dx of [-0.55, 0.55]) { const p = kit.person(room, [x + dx, -0.35, z], 0.95); p.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2; diners.push(p);
      kit.box(room, [0.4, 0.45, 0.4], 0, [x + dx * 1.05, 0.03, z], { material: fm(kit, 0x7a5236) }); }
  }
  const interior = [...diners, ...lamps];
  room.visible = false;
  const roomCrown = () => room.position.y + ARCH_Y + R_OUT;

  // ---------------- naive options (S1–S4) ----------------
  const divers = [diver(kit, scene), diver(kit, scene), diver(kit, scene)];
  const forms = new THREE.Group(); scene.add(forms);
  for (let x = -4.5; x <= 4.5; x += 1.5) for (const z of [-2.5, 2.5]) { const b = kit.box(forms, [1.4, 1.6, 0.12], 0, [x, SEABED, z], { material: fm(kit, 0xb5895a) }); b.rotation.z = (x * 7 % 3 - 1) * 0.04; }
  forms.visible = false;
  const hose = kit.rod(scene, [3, 0.3, -2], [1.5, SEABED + 1.5, -1], 0.12, 0, { material: fm(kit, 0x2f3338) }); hose.visible = false;
  const box = new THREE.Group(); scene.add(box);
  const boxMat = kit.mat(0x707a82, { unique: true, metalness: 0.45, roughness: 0.5, transparent: true, opacity: 1 });
  kit.box(box, [9, 3.4, 5], 0, [0, 0, 0], { material: boxMat });
  const holes = [];
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12), kit.mat(0x9fe8ff, { emissive: 0x4fb7d0, emissiveIntensity: 0.8 })); h.rotation.x = Math.PI / 2; h.position.set(-3 + k * 2, 2.0, s * 2.52); box.add(h); holes.push(h); }
  const boxPeople = [];
  for (let k = 0; k < 14; k++) { const hx = -3 + (k % 4) * 2, s = (k % 8) < 4 ? -1 : 1; const p = kit.person(box, [hx + ((k >> 3) ? 0.5 : -0.4), 0, s * (1.6 - (k >> 3) * 0.6)], 0.95); boxPeople.push(p); }
  boxPeople.forEach(p => (p.visible = false));
  box.visible = false;

  // ---------------- Singapore shipyard ----------------
  const yard = new THREE.Group(); scene.add(yard);
  kit.box(yard, [150, 3, 70], 0, [Q.x, -1.5, Q.z], { material: fm(kit, 0xcfc8bb) });
  kit.box(yard, [360, 3, 160], 0, [Q.x, -1.5, -150], { material: fm(kit, 0xbfb8aa) });
  { const c = kit.city(yard, [Q.x - 170, -230, Q.x + 170, -80], { seed: 8, minH: 10, maxH: 90, cell: 22, fill: 0.85 }); c.position.y = QTOP; }
  for (let k = 0; k < 18; k++) { const x = Q.x - 60 + (k % 9) * 6.4, z = -24 - Math.floor(k / 9) * 2.6;
    for (let h = 0; h < 1 + (k * 7) % 3; h++) kit.box(yard, [6, 2.5, 2.4], 0, [x, QTOP + h * 2.55, z], { material: fm(kit, [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1][(k + h) % 5]) }); }
  kit.box(yard, [24, 9, 14], 0, [Q.x + 45, QTOP, -18], { material: fm(kit, 0xb8c0c8) }); kit.box(yard, [25, 0.8, 15], 0, [Q.x + 45, QTOP + 9, -18], { material: fm(kit, 0x8e959c) });
  for (let x = -70; x <= 70; x += 7) kit.box(yard, [0.25, 0.04, 66], 0, [Q.x + x, QTOP, 0], { material: fm(kit, 0xb5ad9e) });
  for (let z = -30; z <= 30; z += 7) kit.box(yard, [146, 0.04, 0.25], 0, [Q.x, QTOP, z], { material: fm(kit, 0xb5ad9e) });
  for (const z of [19, 29]) kit.box(yard, [146, 0.05, 0.4], 0, [Q.x, QTOP, z], { material: fm(kit, 0xf2c14e) });
  const yardLbl = kit.label(scene, 'SINGAPORE', [Q.x, 14, -12], 3.2); yardLbl.visible = false;
  const cr1 = kit.crane(yard, [Q.x - 12, -11], 26, 22); cr1.group.position.y = QTOP;
  const cr2 = kit.crane(yard, [Q.x + 26, 13], 30, 24); cr2.group.position.y = QTOP;
  const cr2Box = kit.box(yard, [6, 2.5, 2.4], 0, [0, 0, 0], { material: fm(kit, 0x4f8fd6), center: true });
  const trucks = [0, 1, 2, 3].map(n => kit.car(yard, [0, QTOP, 0], P.cars[n], 0));
  trucks.forEach(c => c.scale.setScalar(1.4));
  const workers = kit.crowd(yard, 26, [Q.x - 20, -9, Q.x + 20, 9], QTOP, 4);
  const liftRib = kit.box(yard, [0.25, 0.25, 5.2], 0, [0, 0, 0], { material: steel, center: true });
  // glass vs acrylic sample panels
  const PX = Q.x - 26, PZ = 15;
  const glassMat = kit.mat(0x5fae7a, { unique: true, transparent: true, opacity: 0.35, roughness: 0.1 });
  const glassP = kit.box(yard, [0.3, 3, 3], 0, [PX, QTOP, PZ - 2.2], { material: glassMat });
  const acrylP = kit.box(yard, [0.3, 3, 3], 0, [PX, QTOP, PZ + 2.2], { material: acrylic });
  const acrylEdge = kit.box(yard, [0.32, 3, 0.06], 0, [PX, QTOP, PZ + 3.7], { material: edgeMat });
  const glassLook = kit.person(yard, [PX - 2.2, QTOP, PZ - 2.2], 1); const acrylLook = kit.person(yard, [PX - 2.2, QTOP, PZ + 2.2], 1);
  const panelFish = [PZ - 2.2, PZ + 2.2].map((z, i) => { const m = new THREE.Mesh(fishGeo(), fm(kit, 0xff8a3d)); m.scale.setScalar(0.9); m.position.set(PX + 2.2, QTOP + 1.5, z); m.rotation.y = Math.PI; yard.add(m); return m; });
  const panelGroup = [glassP, acrylP, acrylEdge, glassLook, acrylLook, ...panelFish];
  panelGroup.forEach(o => (o.visible = false));
  const lblGlass = kit.label(scene, 'GLASS', [PX, QTOP + 4.3, PZ - 2.2], 1.1, { color: '#a8ffb0' });
  const lblAcr = kit.label(scene, 'ACRYLIC', [PX, QTOP + 4.3, PZ + 2.2], 1.1);
  const lbl125 = kit.label(scene, '125 mm', [Q.x + 5.2, QTOP + 0.6 + ARCH_Y + 3.6, 0], 0.7);
  const tick = [kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.025, 0xffffff), kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.025, 0xffffff)];
  const lblDims = kit.label(scene, '5 m × 9 m', [Q.x, 9.6, 0], 1.6);
  const lbl175 = kit.label(scene, '175 t', [Q.x, 9.6, 0], 2.0);
  [lblGlass, lblAcr, lbl125, ...tick, lblDims, lbl175].forEach(o => (o.visible = false));

  // ---------------- barge with its own crane ----------------
  const barge = new THREE.Group(); scene.add(barge);
  kit.box(barge, [30, 2.6, 12], 0, [0, -1.8, 0], { material: fm(kit, 0x3b4652) });
  kit.box(barge, [30.2, 0.5, 12.2], 0, [0, -0.2, 0], { material: fm(kit, 0xd8503c) });
  kit.box(barge, [29.5, 0.1, 11.5], 0, [0, 0.8, 0], { material: fm(kit, 0x8f8a80) });
  kit.box(barge, [4, 3.2, 5], 0, [-12.5, 0.8, -2.5], { material: fm(kit, 0xf4f1ea) }); kit.box(barge, [4.2, 0.9, 5.2], 0, [-12.5, 3.2, -2.5], { material: fm(kit, 0x4a6f8c) });
  const hopper = kit.box(barge, [2.6, 2.6, 2.6], 0, [-4, 0.8, 4.5], { material: fm(kit, 0xf2b632) });
  const craneBase = new THREE.Group(); craneBase.position.set(2, 0.8, 4); barge.add(craneBase);
  const bc = kit.crane(craneBase, [0, 0], 17, 16);
  const bargeCrew = [kit.person(barge, [-9, 0.8, 3], 1), kit.person(barge, [6, 0.8, -3], 1), kit.person(barge, [10, 0.8, 2], 1)];
  const chute = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.35, 0, { material: fm(kit, 0xd9a23a) }); chute.visible = false;
  const cables = [0, 1, 2, 3].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.04, 0x222222)); cables.forEach(c => (c.visible = false));
  const lblDay = liveLabel(scene, [0, 0, 0], 2.2, { maxChars: 7 }); lblDay.visible = false;
  const lblFloat = kit.label(scene, 'IT FLOATS!', [0, 5.5, 0], 1.6, { color: '#ff5a3c', stroke: '#ffffff' }); lblFloat.visible = false;
  const lbl85 = kit.label(scene, '+85 t SAND', [0, 5.5, 0], 1.6); lbl85.visible = false;
  const lblSmother = kit.label(scene, 'CORAL SMOTHERED', [0, -2.4, 0], 1.0, { color: '#ff5a3c', stroke: '#ffffff' }); lblSmother.visible = false;
  const lbl14 = kit.label(scene, '14 DINERS', [0, -0.9, 0], 1.0); lbl14.visible = false;
  const lblPiles = kit.label(scene, '4 STEEL PILES', [0, -1.2, 0], 0.9); lblPiles.visible = false;

  // piles + hammers
  const PILES = [[-3.3, -1.7], [3.3, -1.7], [-3.3, 1.7], [3.3, 1.7]];
  const piles = PILES.map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 8, 10), steel); m.castShadow = true; scene.add(m); m.position.set(x, -9, z); return m; });
  const hammers = PILES.map(() => kit.box(scene, [0.9, 1.3, 0.9], 0, [0, 0, 0], { material: fm(kit, 0xf2b632), center: true }));
  const PILE_TOP = FLOOR - 0.6;
  const pileTop = (k, t) => { const a = T0(13) + 0.3 + k * 0.45, n = 6, step = 0.42;
    if (t < T0(13)) return null; const hits = clamp(Math.floor((t - a) / step) + 1, 0, n); const ph = clamp(((t - a) / step) % 1);
    const y0 = PILE_TOP + 2.3, dy = (y0 - PILE_TOP) / n; const base = y0 - hits * dy; return { y: hits >= n ? PILE_TOP : base - (t > a ? ease.in(clamp(ph * 4)) * 0 : 0), hits, ph, a, step, n }; };
  const pileHitTimes = []; for (let k = 0; k < 4; k++) for (let h = 0; h < 6; h++) pileHitTimes.push({ k, t: T0(13) + 0.3 + k * 0.45 + h * 0.42 });

  // ---------------- jetty, entrance tower, island, boats ----------------
  const jetty = new THREE.Group(); scene.add(jetty);
  const wood = fm(kit, 0xb58a5e), darkWood = fm(kit, 0x7a5a3c);
  kit.box(jetty, [64, 0.3, 3], 0, [-43.5, 1.25, 0], { material: wood });
  for (let x = -75; x <= -12; x += 4) for (const z of [-1.4, 1.4]) { kit.box(jetty, [0.25, 1.25 - SEABED, 0.25], 0, [x, SEABED, z], { material: darkWood }); kit.box(jetty, [0.12, 1.0, 0.12], 0, [x, 1.55, z], { material: darkWood }); }
  for (const z of [-1.4, 1.4]) kit.box(jetty, [63, 0.1, 0.1], 0, [-43.5, 2.5, z], { material: darkWood });
  const pav = new THREE.Group(); scene.add(pav);
  const TX = -8.2;
  kit.box(pav, [7.4, 0.3, 7.4], 0, [TX, 1.25, 0], { material: wood });
  for (const [dx, dz] of [[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.3], [3.3, 3.3]]) { kit.box(pav, [0.3, 3.1, 0.3], 0, [TX + dx, 1.55, dz], { material: darkWood }); kit.box(pav, [0.3, 1.55 - SEABED, 0.3], 0, [TX + dx, SEABED, dz], { material: darkWood }); }
  const roofM = new THREE.Mesh(new THREE.ConeGeometry(5.3, 2.8, 8), fm(kit, 0xc9a36a)); roofM.position.set(TX, 4.65 + 1.4, 0); roofM.castShadow = true; pav.add(roofM);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.5, 8), darkWood); finial.position.set(TX, 7.6, 0); pav.add(finial);
  const FIN_TOP = 7.85;
  // tower shaft (x-ray in S16) with spiral stair
  const towerMat = kit.mat(0xe9e4da, { unique: true, transparent: true, opacity: 1 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.4 - SEABED, 20, 1, true), towerMat); tower.position.set(TX, (1.4 + SEABED) / 2, 0); tower.material.side = THREE.DoubleSide; pav.add(tower);
  const towerCap = kit.box(pav, [4.2, 0.9, 4.2], 0, [TX, 1.4, 0], { material: fm(kit, 0xe9e4da) });
  const passage = kit.box(pav, [2.6, 2.4, 2.0], 0, [TX + 2.6, FLOOR - 0.1, 0], { material: towerMat });
  const stair = new THREE.Group(); pav.add(stair);
  kit.box(stair, [0.3, 1.4 - FLOOR, 0.3], 0, [TX, FLOOR, 0], { material: steel });
  const STEPS = 34;
  for (let k = 0; k < STEPS; k++) { const a = k * 0.55, y = lerp(1.2, FLOOR, k / (STEPS - 1)); const st = kit.box(stair, [1.4, 0.1, 0.5], 0, [TX + Math.cos(a) * 0.85, y, Math.sin(a) * 0.85], { material: fm(kit, 0xb08560) }); st.rotation.y = -a; }
  const stairPeople = [0, 1, 2].map(() => kit.person(scene, [0, 0, 0], 0.95));
  // island + palms + villas
  const island = new THREE.Group(); scene.add(island);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(34, 42, 8, 24), fm(kit, 0xf3e6bd)); m.position.set(-110, -3.4, 0); m.receiveShadow = true; island.add(m);
    const rP = rng(17); for (let n = 0; n < 30; n++) { const a = rP() * 6.28, r = rP() * 28; palm(island, [-110 + Math.cos(a) * r, 0.6, Math.sin(a) * r], 0.9 + rP() * 0.5); }
    for (let n = 0; n < 6; n++) { const x = -60 + n * 8; kit.box(island, [0.2, 1.4 - SEABED, 0.2], 0, [x, SEABED, -18], { material: darkWood }); kit.box(island, [5, 2.6, 4], 0, [x, 1.4, -18], { material: fm(kit, 0xf4efe6) });
      const r2 = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.8, 4), fm(kit, 0xc9a36a)); r2.position.set(x, 4.9, -18); r2.rotation.y = Math.PI / 4; island.add(r2); }
    kit.box(island, [48, 0.3, 2], 0, [-40, 1.25, -12], { material: wood }); }
  function palm(parent, [x, y, z], s = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
    kit.rod(g, [0, 0, 0], [0.5, 7, 0], 0.22, 0, { material: fm(kit, 0x8a6a4a), shadow: true });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const l = kit.box(g, [3.2, 0.12, 0.8], 0, [0.5 + Math.cos(a) * 1.4, 6.8, Math.sin(a) * 1.4], { material: fm(kit, 0x5f9a45) }); l.rotation.y = -a; l.rotation.z = -0.35; }
    return g;
  }
  const jettyPeople = []; for (let n = 0; n < 10; n++) jettyPeople.push({ p: kit.person(scene, [0, 1.4, 0], 1), x0: n * 6.3, v: n % 2 ? 1.1 : -0.9, z: n % 2 ? 0.6 : -0.6 });
  on(t => jettyPeople.forEach(j => { const L = 58; const x = -72 + (((j.x0 + j.v * t) % L) + L) % L; j.p.position.set(x, 1.4, j.z); j.p.position.y = 1.4 + Math.abs(Math.sin(t * 8 + j.x0)) * 0.06; }));
  // dhoni boats + seaplane
  const boats = [];
  for (let n = 0; n < 3; n++) { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1.4, 2.6], 0, [0, -0.5, 0], { material: fm(kit, [0xf4f1ea, 0x4f8fd6, 0xe86a5c][n]) }); const bw = kit.box(g, [2, 1.2, 1.8], 0, [5, 0, 0], { material: fm(kit, 0xf4f1ea) }); bw.rotation.z = 0.5;
    kit.box(g, [3.5, 1.6, 2.2], 0, [-1.5, 0.9, 0], { material: fm(kit, 0xc9a36a) }); kit.person(g, [2, 0.9, 0], 1);
    boats.push({ g, R: 34 + n * 14, w: (n % 2 ? -1 : 1) * (0.1 - n * 0.015), a0: n * 2.1 }); }
  const seaplane = new THREE.Group(); scene.add(seaplane);
  { kit.box(seaplane, [10, 1.8, 1.8], 0, [0, 2.4, 0], { material: fm(kit, 0xf4f1ea) }); kit.box(seaplane, [2.4, 0.25, 16], 0, [0.8, 4.2, 0], { material: fm(kit, 0xf4f1ea) });
    kit.box(seaplane, [1.6, 2.4, 0.2], 0, [-4.5, 3.2, 0], { material: fm(kit, 0x4f8fd6) }); for (const s of [-1, 1]) { kit.box(seaplane, [7, 0.7, 0.7], 0, [0.5, 0, s * 2.2], { material: fm(kit, 0xd9d4cb) }); kit.box(seaplane, [0.15, 2, 0.15], 0, [0.5, 0.6, s * 2.2], { material: fm(kit, 0x333333) }); } }
  const prop = kit.box(seaplane, [0.15, 2.4, 0.3], 0, [5.1, 2.4, 0], { material: fm(kit, 0x333333), center: true }); prop.position.y = 3.3;

  // ---------------- Gus, bubbles, titles ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const crumb = kit.box(scene, [0.22, 0.14, 0.18], 0, [0, 0, 0], { material: fm(kit, 0xe0b060), center: true }); crumb.visible = false;
  const snapper = new THREE.Mesh(fishGeo(), fm(kit, 0xffb02e)); snapper.scale.setScalar(1.0); scene.add(snapper); snapper.visible = false;
  const gusSay = kit.bubble(scene, 'Tip for the chef!', [0, 0, 0], 0.55); gusSay.visible = false;
  const gusNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.5); gusNext.visible = false;
  const title = kit.label(scene, 'ITHAA', [0, 0, 0], 1); title.visible = false;
  const sub = kit.label(scene, 'a reef in the Maldives', [0, 0, 0], 1, { weight: 700 }); sub.visible = false;
  const BUBS = [gusSay];
  const LBLS = [yardLbl, lblGlass, lblAcr, lbl125, lblDims, lbl175, lblDay, lblFloat, lbl85, lblSmother, lbl14, lblPiles];

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showLbl = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z, k) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * k, 200 - 140 * k, z + 140); };
  const setRoom = (x, y, z, rx = 0, rz = 0) => { room.position.set(x, y, z); room.rotation.set(rx, 0, rz); };
  const uwBg = new THREE.Color(0x167a95), uwFog = new THREE.Color(0x1f8aa6);
  let savedBg = null, dayFog = new THREE.Color();
  const _v = new THREE.Vector3();
  const bargeWorld = (lx, ly, lz) => { barge.updateMatrixWorld(); return barge.localToWorld(_v.set(lx, ly, lz)).clone(); };
  const aimBarge = (w) => { craneBase.updateMatrixWorld(); const l = craneBase.worldToLocal(w.clone()); bc.aim(l.x, l.y, l.z); };

  // sand puffs + bubbles at key moments
  const tBoxLand = T0(3) + 1.3, tLand = T1(14) - 0.5;
  for (const [tt, p] of [[tBoxLand, [0, SEABED, 0]], [tLand, [0, SEABED, 0]]]) for (let k = 0; k < 8; k++) { const a = k * 0.785; sandP.userData.add({ t0: tt, p: [p[0] + Math.cos(a) * 4, SEABED + 0.2, p[2] + Math.sin(a) * 2.6], dir: [Math.cos(a), 0.8, Math.sin(a)], n: 14, speed: 2.2, spread: 0.8, life: 1.6, size: 1.6, gravity: -0.8, floor: SEABED }); }
  for (let tt = T0(3); tt < tBoxLand; tt += 0.1) bubbles.userData.add({ t0: tt, p: [0, 1.5 - 6.5 * (tt - T0(3)) / 1.3, 0], dir: [0, 1, 0], n: 10, speed: 1.5, spread: 2.5, life: 1.6, size: 1.8, ceil: -0.1 });
  for (let tt = T0(11); tt < T0(11) + 1.2; tt += 0.06) bubbles.userData.add({ t0: tt, p: [0, -2.4, 0], dir: [0, 1, 0], n: 14, speed: 2.5, spread: 3, life: 1.2, size: 2.4, ceil: 0.2 });
  pileHitTimes.forEach(({ k, t: tt }) => { const [x, z] = PILES[k]; bubbles.userData.add({ t0: tt, p: [x, -2.5, z], dir: [0, 1, 0], n: 10, speed: 2, spread: 1.5, life: 1.3, size: 1.6, ceil: -0.1 }); sandP.userData.add({ t0: tt + 0.05, p: [x, SEABED + 0.1, z], dir: [0, 1, 0], n: 8, speed: 1.6, spread: 2.2, life: 1.0, size: 1.2, gravity: -1, floor: SEABED }); });
  for (let tt = T0(1); tt < T0(3); tt += 0.12) { const d = (tt - T0(1)); silt.userData.add({ t0: tt, p: [1.5, SEABED + 1.3, -1], dir: [Math.cos(tt * 3), 0.15, Math.sin(tt * 3)], n: tt < T0(2) ? 1 : 4, speed: 1.2 + d * 0.25, spread: 1.4, life: Math.min(4, T0(3) - tt - 0.25), size: 1.2, grow: true }); }
  for (let tt = T0(12) + 0.3; tt < T1(12); tt += 0.07) { sandP.userData.add({ t0: tt, p: [-0.8, 3.0, -2.2], dir: [0.2, -1, 0.5], n: 6, speed: 2.5, spread: 0.25, life: 0.7, size: 1.1, gravity: -9 }); }
  for (let tt = T0(6); tt < T0(7); tt += 0.18) { const x = Q.x + [-4.5, -1.5, 1.5, 4.5][Math.floor(tt * 3) % 4]; sparks.userData.add({ t0: tt, p: [x, QTOP + 0.8, 2.6], dir: [0, 1, 0.4], n: 10, speed: 3, spread: 1.5, life: 0.6, size: 1 }); }
  for (let tt = T0(10); tt < T0(11); tt += 0.1) spray.userData.add({ t0: tt, p: [0, 0, 0], dir: [1, 1, 0], n: 6, speed: 4, spread: 1.4, life: 0.8, size: 1, rel: true });

  // ---------------- timeline ----------------
  on(t => {
    if (savedBg) { scene.background = savedBg; savedBg = null; }
    const gk = prog(t, T0(18) - 0.3, 1.6);
    setGolden(gk);
    dayFog.copy(scene.fog.color);
    const atYard = t >= T0(5) && t < T0(10), atVoy = inS(t, 10);
    focusSun(atYard ? Q.x : atVoy ? camera.position.x : 0, atYard ? 0 : atVoy ? VOY.z : 0, gk);

    bubbles.userData.update(t); sandP.userData.update(t); silt.userData.update(t); sparks.userData.update(t);
    boats.forEach(b => { const a = b.a0 + b.w * t; b.g.position.set(Math.cos(a) * b.R - 10, 0.3 + Math.sin(t * 2 + b.a0) * 0.15, Math.sin(a) * b.R + 6); b.g.rotation.y = b.w > 0 ? -a - Math.PI / 2 : -a + Math.PI / 2; b.g.rotation.z = Math.sin(t * 1.7 + b.a0) * 0.05; });
    { const k = clamp((t - T0(18)) / (END - T0(18))); seaplane.position.set(lerp(70, 20, k), Math.max(0, (k - 0.55) * 14), lerp(-55, -40, k)); seaplane.rotation.set(0, Math.PI * 0.9, Math.max(0, k - 0.55) * 0.25); prop.rotation.x = t * 40; seaplane.visible = t >= T0(15); }

    // outline (S0)
    outline.visible = t < T0(3); outline.userData.mat.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 6);
    // divers (S1-S2, S13)
    divers.forEach((d, n) => {
      const on1 = t >= T0(1) && t < T0(3), on2 = inS(t, 13);
      d.visible = on1 || on2; if (!d.visible) return;
      const a = t * 0.5 + n * 2.1, base = on1 ? [[-3, -4.8, 4], [3.5, -4.2, -4.2], [6, -5.2, 2]][n] : [[-6, -4.0, 4], [6, -3.5, -4], [1, -4.8, 4.5]][n];
      d.position.set(base[0] + Math.sin(a) * 0.8, base[1] + Math.sin(t * 1.3 + n) * 0.2, base[2] + Math.cos(a) * 0.5);
      d.rotation.y = Math.atan2(-base[2], -base[0]) * -1 + Math.sin(t * 0.8 + n) * 0.3; d.userData.kick(t);
    });
    forms.visible = t >= T0(1) && t < T0(3); forms.scale.y = Math.max(0.01, prog(t, T0(1) + 0.2, 1.0, ease.back));
    hose.visible = t >= T0(1) && t < T0(3);
    // coral greying in S2
    const grey = t >= T0(2) && t < T0(3) ? prog(t, T0(2) + 0.4, D(2) - 0.6) : 0;
    if (grey > 0 || coralIM[0].userData.wasGrey) {
      coralIM.forEach(im => im.userData.list.forEach((c, k) => { const dd = Math.hypot(c.x, c.z), g = grey * clamp(1 - (dd - 4) / 12); im.setColorAt(k, _c.copy(c.c).lerp(GREY, g)); }));
      coralIM.forEach(im => (im.instanceColor.needsUpdate = true)); coralIM[0].userData.wasGrey = grey > 0;
    }
    lblSmother.position.set(-1, -2.2, 3); showLbl(lblSmother, t, T0(2) + 1.4, T0(3));

    // steel box (S3-S4)
    box.visible = t >= T0(3) && t < T0(5);
    if (box.visible) { const k = prog(t, T0(3), 1.3, ease.in); box.position.set(0, lerp(2, SEABED, k), 0); box.rotation.z = (1 - k) * 0.15; }
    const xr = inS(t, 4) ? prog(t, T0(4), 0.5) : 0;
    boxMat.opacity = 1 - 0.72 * xr; boxMat.depthWrite = xr < 0.5; boxPeople.forEach((p, n) => { p.visible = xr > 0.3; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.08; });
    lbl14.position.set(0, -1.6, 0); showLbl(lbl14, t, T0(4) + 0.6, T0(5));

    // shipyard (S5-S9)
    yard.visible = t >= T0(5) - 0.01 && t < T0(10);
    yardLbl.position.set(Q.x - 4, 13, -10); showLbl(yardLbl, t, T0(5) + 0.3, T0(6));
    trucks.forEach((c, n) => { const L = 120, x = Q.x - 60 + (((n * 30 + t * (5 + n)) % L) + L) % L; c.position.set(x, QTOP, n % 2 ? 22 : 26); c.rotation.y = 0; });
    workers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x), z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z);
      const r = 6.5 + (n % 4) * 0.9, a = (n * 0.7 + t * (n % 2 ? 0.25 : -0.2)); p.position.set(Q.x + Math.cos(a) * r * 1.4, QTOP + Math.abs(Math.sin(t * 8 + n)) * 0.06, Math.sin(a) * r); });
    { const a = t * 0.3; const px = Q.x + 26 + Math.cos(a) * 18, pz = 13 + Math.sin(a) * 14; cr2.aim(px, 9 - QTOP, pz); cr2Box.position.set(px, 9, pz); }
    // room on the quay, built up in S5-S6
    const onQuay = t >= T0(5) && t < T0(10);
    if (onQuay) {
      setRoom(Q.x, QTOP + 0.6, 0);
      const slabK = prog(t, T0(5) + 1.2, 0.8, ease.back); [belly, floor, ...sills].forEach(o => o.scale.set(1, Math.max(0.01, slabK), 1));
      ribs.forEach((r, k) => { const kk = prog(t, T0(6) + 0.2 + k * 0.35, 0.6, ease.back); r.scale.set(1, Math.max(0.01, kk), Math.max(0.01, kk)); r.visible = kk > 0.01; });
      ends.forEach(e => { const kk = prog(t, T0(6) + 0.5, 0.6, ease.back); e.scale.set(1, Math.max(0.01, kk), Math.max(0.01, kk)); e.visible = kk > 0.01; });
      arches.forEach((m, k) => { const kk = prog(t, T0(6) + 1.6 + k * 0.6, 0.7, ease.back); m.scale.set(Math.max(0.01, kk), Math.max(0.01, kk), Math.max(0.01, kk)); m.visible = kk > 0.01; });
      edgeRing.visible = t >= T0(6) + 3.2; door.visible = t >= T0(6) + 0.5;
      interior.forEach(o => (o.visible = false));
      // crane 1 carries a rib across during S6
      const lk = clamp((t - T0(6)) / D(6)); const rp = V(lerp(Q.x - 18, Q.x + 4.5, lk), QTOP + 6 + Math.sin(lk * Math.PI) * 3, lerp(-8, 0, lk));
      liftRib.visible = inS(t, 6) && lk < 0.95; liftRib.position.copy(rp); cr1.aim(rp.x, rp.y + 0.3 - QTOP, rp.z);
      if (!inS(t, 6)) cr1.aim(Q.x - 4, 8 - QTOP, -4);
    } else { [belly, floor, ...sills, ...ribs, ...ends, ...arches].forEach(o => { o.scale.set(1, 1, 1); o.visible = true; }); edgeRing.visible = true; door.visible = true; liftRib.visible = false; }
    room.visible = t >= T0(5) + 1.2;
    // glass vs acrylic (S7)
    const pOn = inS(t, 7); panelGroup.forEach(o => (o.visible = pOn));
    if (pOn) { const g = prog(t, T0(7) + 0.3, 1.4); glassP.scale.x = 1 + g * 2.4; glassMat.opacity = 0.35 + 0.45 * g; glassMat.color.setHex(0x5fae7a).lerp(new THREE.Color(0x2f8a4a), g);
      panelFish[0].position.z = PZ - 2.2 + Math.sin(t * 9) * 0.5 * g; panelFish[0].scale.set(0.9 + g * 0.4 * Math.sin(t * 7), 0.9, 0.9);
      panelFish.forEach((f, i) => { f.position.y = QTOP + 1.5 + Math.sin(t * 2 + i) * 0.2; f.rotation.y = Math.PI + Math.sin(t * 3 + i) * 0.4; }); }
    showLbl(lblGlass, t, T0(7) + 0.3, T0(7) + 1.9);
    showLbl(lblAcr, t, T0(7) + 1.9, T0(8));
    // 125 mm close-up (S8)
    const e8 = inS(t, 8);
    tick.forEach((m, i) => { m.visible = e8; if (e8) { const r = i ? R_OUT : R_IN; setRod(m, [Q.x + 4.6, QTOP + 0.6 + ARCH_Y + r, 0], [Q.x + 4.6, QTOP + 0.6 + ARCH_Y + r + 0.7, 0]); } });
    lbl125.position.set(Q.x + 4.6, QTOP + 0.6 + ARCH_Y + R_OUT + 1.0, 0); showLbl(lbl125, t, T0(8) + 0.4, T0(9));
    edgeMat.emissiveIntensity = 0.4 + (e8 ? 0.8 * (0.5 + 0.5 * Math.sin(t * 6)) : 0);
    // labels on the orbit (S9)
    lblDims.position.set(Q.x, QTOP + 7.5, 0); showLbl(lblDims, t, T0(9) + 0.3, T0(9) + 2.6);
    lbl175.position.set(Q.x, QTOP + 7.5, 0); showLbl(lbl175, t, T0(9) + 2.6, T0(10));

    // barge (S10 voyage, S11-S14 at the site)
    barge.visible = t >= T0(10) && t < T0(15);
    const atSite = t >= T0(11) && t < T0(15);
    if (inS(t, 10)) {
      const u = t - T0(10); barge.position.set(VOY.x + u * 6, Math.sin(t * 1.4) * 0.35, VOY.z); barge.rotation.set(Math.sin(t * 1.1) * 0.03, 0, Math.sin(t * 0.9) * 0.04);
      const rp = bargeWorld(-6, 0.8 + 0.6, -1.5); room.position.copy(rp); room.quaternion.copy(barge.quaternion);
      aimBarge(bargeWorld(-6, 0.8 + 0.6 + ARCH_Y + R_OUT + 1.6, -1.5));
      lblDay.visible = true; lblDay.userData.set('DAY ' + Math.min(16, 1 + Math.floor(15 * clamp((t - T0(10) - 0.3) / (D(10) - 0.4))))); { const p = bargeWorld(-6, 7.6, -1.5); lblDay.position.copy(p); } pop(lblDay, t, T0(10) + 0.3);
      interior.forEach(o => (o.visible = false));
    } else lblDay.visible = false;
    spray.userData.update(t);
    if (inS(t, 10)) { /* bow spray follows the barge */ spray.position.copy(bargeWorld(15, 0, 0)).sub(V(0, 0, 0)); } else spray.position.set(0, 0, 0);
    if (atSite) {
      barge.position.set(0, Math.sin(t * 1.2) * 0.12, -15.5); barge.rotation.set(0, 0, Math.sin(t * 0.9) * 0.012);
      let y, rx = 0, rz = 0;
      if (inS(t, 11)) { const k = prog(t, T0(11), 0.9, ease.back); y = lerp(-4.2, -1.7, k) + Math.sin(t * 2.2) * 0.18 * k; rz = Math.sin(t * 1.9) * 0.06 * k; rx = Math.sin(t * 1.4) * 0.04 * k; }
      else if (inS(t, 12)) { const k = prog(t, T0(12) + 0.4, D(12) - 0.4); y = lerp(-1.7, -2.6, k) + Math.sin(t * 2.2) * 0.18 * (1 - k); rz = Math.sin(t * 1.9) * 0.06 * (1 - k); }
      else if (inS(t, 13)) y = -2.6 + Math.sin(t * 1.5) * 0.04;
      else y = lerp(-2.6, FLOOR, prog(t, T0(14) + 0.2, tLand - T0(14) - 0.2, ease.inOut));
      setRoom(0, y, 0, rx, rz);
      interior.forEach(o => (o.visible = false));
      const hook = V(0, roomCrown() + 2.2, 0); aimBarge(hook);
      const slack = inS(t, 11);
      cables.forEach((c, k) => { c.visible = !slack; if (!slack) { const cx = k % 2 ? 4.0 : -4.0, cz = k < 2 ? -2.2 : 2.2; room.updateMatrixWorld(); const p = room.localToWorld(V(cx, ARCH_Y + 0.4, cz)); setRod(c, [hook.x, hook.y, hook.z], [p.x, p.y, p.z]); } });
    } else cables.forEach(c => (c.visible = false));
    // ballast (S12): belly goes x-ray and sand fills it
    const bx = inS(t, 12) ? prog(t, T0(12), 0.4) : 0;
    bellyMat.opacity = 1 - 0.6 * bx; bellyMat.depthWrite = bx < 0.5;
    ballast.visible = t >= T0(12) + 0.3; ballast.scale.y = Math.max(0.01, t >= T0(13) ? 1 : prog(t, T0(12) + 0.4, D(12) - 0.5, ease.out)); ballast.position.y = -0.58;
    chute.visible = inS(t, 12); if (chute.visible) setRod(chute, [-3.5, 3.4, -11.5], [-0.8, 3.1, -2.4]);
    lblFloat.position.set(0, 5.6, 0); showLbl(lblFloat, t, T0(11) + 0.6, T0(12));
    lbl85.position.set(0, 5.6, 0); showLbl(lbl85, t, T0(12) + 0.5, T0(13));
    // piles (S13+)
    piles.forEach((m, k) => { const pt = pileTop(k, t); m.visible = t >= T0(13); if (!pt) return; m.position.y = pt.y - 4; });
    hammers.forEach((h, k) => { const pt = pileTop(k, t); h.visible = !!(inS(t, 13) && pt && pt.hits < pt.n); if (!h.visible) return; const lift = Math.sin(pt.ph * Math.PI) * 0.5; h.position.set(PILES[k][0], pt.y + 0.65 + lift, PILES[k][1]); });
    lblPiles.position.set(0, -3.6, 4.2); showLbl(lblPiles, t, T0(13) + 0.5, T0(14));

    // final placement (S15+)
    if (t >= T0(15)) { setRoom(0, FLOOR, 0); interior.forEach(o => (o.visible = true)); }
    lampMat.emissiveIntensity = 0.6 + 1.6 * gk;
    acrylic.emissiveIntensity = 0.25 + 0.5 * gk;

    // tower + pavilion (S15+)
    pav.visible = t >= T0(15);
    const tx = inS(t, 16) ? prog(t, T0(16), 0.5) : 0;
    towerMat.opacity = 1 - 0.75 * tx; towerMat.depthWrite = tx < 0.5;
    stairPeople.forEach((p, n) => { p.visible = inS(t, 16); if (!p.visible) return; const k = clamp((t - T0(16) - 0.2 - n * 0.9) / 3.2); const a = k * (STEPS - 1) * 0.55; p.position.set(TX + Math.cos(a) * 0.8, lerp(1.25, FLOOR, k) + 0.06, Math.sin(a) * 0.8); p.rotation.y = -a; });

    // Gus (S15 tip gag, S19 final)
    gus.visible = false; crumb.visible = false; snapper.visible = false;
    const GP = V(-4.8, 1.4, 3.25);
    if (inS(t, 15)) {
      gus.visible = true; const k = prog(t, T0(15) - 0.1, 0.9, ease.out);
      gus.position.set(GP.x + lerp(-5, 0, k), GP.y + lerp(3, 0, k), GP.z + lerp(4, 0, k)); gus.rotation.set(0, 0.25, 0); gus.userData.flap(t, k < 0.98);
      const bow = t > T0(15) + 1.7 && t < T0(15) + 2.3 ? Math.sin((t - T0(15) - 1.7) / 0.6 * Math.PI) * 0.5 : 0; gus.rotation.z = -bow;
      const td = T0(15) + 2.1;
      const fishT = T0(15) + 3.3;
      if (t >= td && t < fishT) { crumb.visible = true; const dt = t - td; const yAir = GP.y + 0.6 - 4.9 * dt * dt; const tw = Math.sqrt((GP.y + 0.6) / 4.9);
        crumb.position.set(GP.x + 0.6 + dt * 0.4, dt < tw ? yAir : -(dt - tw) * 0.7 + Math.sin(t * 6) * 0.03, GP.z - 0.2); crumb.rotation.set(t * 4, t * 3, 0); }
      if (t >= td + 0.2 && t < fishT + 0.8) { snapper.visible = true; const k2 = clamp((t - td - 0.2) / (fishT - td - 0.2)); const cx = GP.x + 0.6 + 0.4 * (fishT - td), cy = -(fishT - td - Math.sqrt((GP.y + 0.6) / 4.9)) * 0.7;
        snapper.position.set(lerp(cx + 5, cx, ease.inOut(k2)) - (t > fishT ? (t - fishT) * 6 : 0), lerp(-2.6, cy, ease.out(k2)), GP.z - 0.2 + lerp(2.5, 0, k2)); snapper.rotation.set(0, Math.PI - 0.4 * (1 - k2), 0.4 * (1 - k2)); }
      gusSay.position.set(GP.x + 0.3, GP.y + 1.05, GP.z + 0.1); showLbl(gusSay, t, T0(15) + 1.0, T0(15) + 2.4);
    } else gusSay.visible = false;
    if (t >= T0(18) + 2.2) {
      gus.visible = true; const k = prog(t, T0(18) + 2.2, 1.4, ease.out);
      gus.position.set(TX + lerp(6, 0, k), FIN_TOP + lerp(5, 0, k), lerp(8, 0.05, k)); gus.rotation.set(0, 0.9 + (k > 0.98 ? Math.sin(t * 2.6) * 0.18 : 0), k > 0.98 ? Math.sin(t * 5) * 0.06 : 0); gus.userData.flap(t, k < 0.98 || (t > T0(19) + 0.3 && t < T0(19) + 0.9));
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // A · S0 hook: race low across the reef through a fish school toward the empty patch
  dir.add({ t0: 0, from: { pos: [-46, -4.7, 34], look: [-36, -5.0, 26] }, to: { pos: [-10, -3.5, 7.5], look: [0, -6.3, 0] }, ease: ease.linear, push: 0, drift: 0.5 });
  // B · S1-S2 divers + formwork, concrete cloud
  dir.add({ t0: T0(1), orbit: { center: [0, SEABED, 0], radius: 15, radius2: 10, height: 4.4, height2: 3.6, a0: 0.9, a1: -0.2, lookY: 1.3 }, push: 0, drift: 0 });
  // C · S3 steel box drops
  dir.add({ t0: T0(3), from: { pos: [-10.5, -3.2, 10.5], look: [0, -4.6, 0] }, to: { pos: [-7.5, -3.8, 8.0], look: [0, -5.0, 0] }, push: 0.05, drift: 0.3 });
  // D · S4 x-ray cutaway from outside
  dir.add({ t0: T0(4), from: { pos: [9, -2.8, 9.5], look: [0, -5.2, 0] }, to: { pos: [4.5, -3.6, 7.2], look: [0, -5.0, 0] }, drift: 0.3, push: 0 });
  // E · S5-S6 shipyard: quay, slab, ribs and arch
  dir.add({ t0: T0(5), from: { pos: [Q.x - 22, 6.5, 22], look: [Q.x, 2, 0] }, to: { pos: [Q.x - 9, 4.2, 11], look: [Q.x + 1, 2.2, 0] }, push: 0, drift: 0.55 });
  dir.add({ t0: T0(6), orbit: { center: [Q.x, QTOP, 0], radius: 17, radius2: 12, height: 8, height2: 5.5, a0: -0.6, a1: 0.7, lookY: 2.2 }, push: 0, drift: 0 });
  // F · S7 glass vs acrylic
  dir.add({ t0: T0(7), from: { pos: [PX - 8, QTOP + 2.4, PZ + 6.5], look: [PX, QTOP + 1.6, PZ] }, to: { pos: [PX - 4.4, QTOP + 1.9, PZ - 1.5], look: [PX, QTOP + 1.6, PZ] }, push: 0, drift: 0.6 });
  // G · S8 close on the acrylic edge
  dir.add({ t0: T0(8), from: { pos: [Q.x + 7.4, QTOP + 5.6, 3.2], look: [Q.x + 4.5, QTOP + 3.6, 0.8] }, to: { pos: [Q.x + 6.0, QTOP + 4.9, 1.2], look: [Q.x + 4.5, QTOP + 3.5, -0.4] }, push: 0, drift: 0.45 });
  // H · S9 orbit the finished room
  dir.add({ t0: T0(9), orbit: { center: [Q.x, QTOP, 0], radius: 15, radius2: 11, height: 6.5, height2: 4.2, a0: 2.2, a1: 0.6, lookY: 2.0 }, push: 0, drift: 0 });
  // I · S10 barge voyage (follow)
  dir.follow(T0(10), (t, u) => { const bx = VOY.x + (t - T0(10)) * 6; const a = lerp(-1.0, 0.7, u); return { pos: [bx - 6 + Math.sin(a) * 20, 5 + Math.sin(t * 1.4) * 0.3, VOY.z - Math.cos(a) * 20], look: [bx - 4, 2.0, VOY.z] }; });
  // J · S11-S12 split-level cutaway: floating, then sand
  dir.add({ t0: T0(11), orbit: { center: [0, 0, -1], radius: 17, radius2: 12.5, height: 3.0, height2: 2.3, a0: 0.3, a1: 1.15, lookY: 0.2 }, push: 0, drift: 0 });
  dir.add({ t0: T0(12), orbit: { center: [-0.5, 0.3, -2], radius: 13, radius2: 9.5, height: 4.0, height2: 2.8, a0: 1.3, a1: 0.45, lookY: 0 }, push: 0, drift: 0 });
  // K · S13 piles underwater
  dir.add({ t0: T0(13), from: { pos: [13, -4.6, 11], look: [0, -4.6, 0] }, to: { pos: [10, -4.4, 8.6], look: [0, -4.8, 0] }, push: 0, drift: 0.3 });
  // L · S14 lowering, from outside
  dir.add({ t0: T0(14), from: { pos: [-11, -4.8, 12], look: [0, -3.0, 0] }, to: { pos: [-8.5, -5.4, 9.5], look: [0, -3.8, 0] }, push: 0, drift: 0.25 });
  // M · S15 Gus on the pavilion deck
  dir.add({ t0: T0(15), from: { pos: [0.6, 2.6, 7.4], look: [-4.0, 0.7, 2.8] }, to: { pos: [-1.5, 2.2, 6.0], look: [-4.1, 0.6, 2.8] }, push: 0, drift: 0.5 });
  // N · S16 tower cutaway (underwater)
  dir.add({ t0: T0(16), from: { pos: [-1.2, -4.6, 10.5], look: [TX, -3.0, 0] }, to: { pos: [-4.6, -3.5, 6.8], look: [TX, -3.4, 0] }, push: 0, drift: 0.5 });
  // O · S17 inside the room
  dir.add({ t0: T0(17), from: { pos: [-3.0, FLOOR + 1.6, 0.35], look: [-0.6, FLOOR + 1.2, -4.5] }, to: { pos: [1.4, FLOOR + 1.5, 0.35], look: [3.2, FLOOR + 1.3, -4.5] }, push: 0, drift: 0 });
  // P · S18 golden reveal
  dir.add({ t0: T0(18), from: { pos: [22, 6.5, 26], look: [-5, 0, 0] }, to: { pos: [5.5, 4.2, 11], look: [-5, 1, 0] }, push: 0, drift: 0.45 });
  // Q · S19 push in on Gus on the finial
  const gusTop = V(TX, FIN_TOP, 0.05);
  dir.follow(T0(19), (t, u) => { const k = ease.cruise(u); const d = lerp(4.3, 3.0, k), a = lerp(0.55, 2.25, k), h = lerp(2.3, 1.4, k);
    const G = V(gusTop.x, gusTop.y + 0.33, gusTop.z), C = V(G.x + Math.sin(a) * d, G.y + h, G.z + Math.cos(a) * d);
    const dG = G.clone().sub(C).normalize(), right = dG.clone().cross(V(0, 1, 0)).normalize();
    const L = dG.applyAxisAngle(right, Math.atan(0.46 * Math.tan(THREE.MathUtils.degToRad(25)))).applyAxisAngle(V(0, 1, 0), -Math.atan(0.12 * Math.tan(THREE.MathUtils.degToRad(25))));
    return { pos: C.toArray(), look: C.clone().add(L).toArray() }; });

  // HUD titles, caption-band guard, underwater mode — after the camera is set
  let logGus = false;
  const applyBase = dir.apply.bind(dir);
  const _gb = new THREE.Box3(), _p = new THREE.Vector3();
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld();
    const cp = camera.position;
    sea.userData.update(t, cp.x, cp.z, inS(t, 10) ? 1.1 : 0.5);
    farSea.position.set(cp.x, -0.05, cp.z);
    for (const o of [...rays, shk, grouper]) { const dl = o.position.distanceTo(cp); o.visible = dl > (o === grouper ? 4 : 7.5); }
    const uw = cp.y < 0;
    if (uw) { if (scene.background !== uwBg) savedBg = scene.background; scene.background = uwBg; scene.fog.color.copy(uwFog); scene.fog.near = 3; scene.fog.far = 58; }
    else { scene.fog.color.copy(dayFog); scene.fog.near = 300; scene.fog.far = 1100; }
    // titles pinned to the top of the frame
    title.visible = t >= T0(18) + 0.6 && t < T0(19); sub.visible = t >= T0(18) + 1.1 && t < T0(19);
    if (title.visible) pinToFrame(camera, title, 0, 0.72, 0.17, prog(t, T0(18) + 0.6, 0.45, ease.back));
    if (sub.visible) pinToFrame(camera, sub, 0, 0.5, 0.075, prog(t, T0(18) + 1.1, 0.45, ease.back));
    // Next? bubble beside Gus's head, constant size in frame
    gusNext.visible = t >= T0(19) + 0.5;
    if (gusNext.visible) {
      const f = new THREE.Vector3(); camera.getWorldDirection(f); const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      gus.updateMatrixWorld(true); const head = gus.localToWorld(V(0.7, 1.25, 0)); const d = head.clone().sub(cp).dot(f), half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      gusNext.position.copy(head).addScaledVector(r, 0.12 * half);
      const k = prog(t, T0(19) + 0.5, 0.45, ease.back), want = 0.24 * half * Math.max(0.001, k), bs = gusNext.userData.baseScale;
      gusNext.scale.set(want * bs.x / bs.y, want, 1);
    }
    [...BUBS, ...LBLS, gusNext].forEach(b => { if (b.visible) bandGuard(camera, b); });
    // measure Gus in the final shot (logged every 0.5 s)
    if (logGus && t >= T0(19) && Math.abs(t * 2 - Math.round(t * 2)) < 0.017) {
      gus.updateMatrixWorld(true); _gb.setFromObject(gus); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (let c = 0; c < 8; c++) { _p.set(c & 1 ? _gb.max.x : _gb.min.x, c & 2 ? _gb.max.y : _gb.min.y, c & 4 ? _gb.max.z : _gb.min.z).project(camera); x0 = Math.min(x0, _p.x); x1 = Math.max(x1, _p.x); y0 = Math.min(y0, _p.y); y1 = Math.max(y1, _p.y); }
      console.error(`gus t=${t.toFixed(1)} width ${(50 * (x1 - x0)).toFixed(1)}% of frame, rows ${(50 * (1 - y1)).toFixed(0)}-${(50 * (1 - y0)).toFixed(0)}% (centre ${(50 * (1 - (y0 + y1) / 2)).toFixed(0)}%)`);
    }
    return i;
  };

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.2 && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(5), at(/^14|fourteen/i, T0(4)), at(/^125/, T0(8)), at(/^175/, T0(9)), at(/^16|sixteen/i, T0(10)), T0(11) + 0.6, at(/^85|eighty/i, T0(12)), tLand, T0(15) + 2.1 + 1.2, T0(18) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 1.4, T0(4) + 0.6, T0(5) + 0.3, T0(7) + 0.3, T0(8) + 0.4, T0(9) + 0.3, T0(9) + 2.6, T0(10) + 0.3, T0(12) + 0.5, T0(13) + 0.5, T0(15) + 1.0, T0(15) + 3.3, T0(18) + 0.6, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tBoxLand, type: 'thud' }, { t: tLand, type: 'thud' }, { t: T0(5) + 1.2, type: 'thud' }, { t: T0(7) + 1.9, type: 'ding' }, { t: T0(11) + 0.6, type: 'ding' });
  pileHitTimes.filter((h, n) => n % 3 === 0).forEach(h => sfx.push({ t: h.t, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // keep low underwater cameras from clipping into coral: shrink any coral near a sampled camera position
  { const cams = []; for (let tt = 0; tt < END; tt += 0.1) { dir.apply(tt); if (camera.position.y < SEABED + 3.6) cams.push(camera.position.clone()); }
    let hidden = 0;
    coralIM.forEach(im => im.userData.list.forEach((c, k) => { if (cams.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 1.7 && SEABED + 1.7 * c.s > p.y - 0.6)) { _o.position.set(c.x, SEABED - 5, c.z); _o.scale.setScalar(0.001); _o.updateMatrix(); im.setMatrixAt(k, _o.matrix); hidden++; } }));
    const m4 = new THREE.Matrix4(), pp = new THREE.Vector3();
    for (let k = 0; k < rocksIM.count; k++) { rocksIM.getMatrixAt(k, m4); pp.setFromMatrixPosition(m4); if (cams.some(p => Math.hypot(p.x - pp.x, p.z - pp.z) < 4.2)) { _o.position.set(0, -50, 0); _o.scale.setScalar(0.001); _o.updateMatrix(); rocksIM.setMatrixAt(k, _o.matrix); } }
    rocksIM.instanceMatrix.needsUpdate = true;
    coralIM.forEach(im => (im.instanceMatrix.needsUpdate = true)); console.error(`ithaa: cleared ${hidden} corals near camera paths`); }

  // framing check: is the subject visible from the camera at the start/middle/end of each shot?
  const occ = []; [room, pav, jetty, box, yard, barge].forEach(o => o.traverse(x => x.isMesh && x.material !== acrylic && occ.push(x)));
  const subjects = [[T0(3) + 1.6, [0, -4.5, 0]], [T0(8) + 1, [Q.x + 4.5, QTOP + 3.2, 0]], [T0(15) + 1, [-4.8, 1.8, 3.25]], [T0(19) + 0.5, [TX, FIN_TOP + 0.4, 0]], [T0(19) + 1.8, [TX, FIN_TOP + 0.4, 0]]];
  const saveVis = new Map(); occ.forEach(m => saveVis.set(m, m.visible));
  for (const [tt, tgt] of subjects) { updaters.forEach(f => f(tt)); dir.apply(tt); scene.updateMatrixWorld(true);
    const vis = occ.filter(m => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
    if (!kit.isClear(vis, camera.position.toArray(), tgt, 0.6)) console.error(`ithaa: subject blocked at t=${tt.toFixed(1)}`); }
  logGus = true;
  console.error(`ithaa: ${coralSpots.length} corals, ${fishN} fish, end ${END.toFixed(1)} s`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
