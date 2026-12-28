// SMART Tunnel (Kuala Lumpur): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Two sets:
//  SURF (origin): the city. River along Z at x=0, traffic-jam road along X at z=60, motorway portal at x=240, z=-120.
//  SEC (x offset SX): a cutaway of the tunnel along X. The near half (z>0) is removed with a global clipping plane
//  in cutaway shots and restored for the shots taken inside the tunnel.
import { rippleTexture, withFollow, setRod, mergeGeos, mergedRods, mergedBoxes } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, NS_ = S.length;
  const T0 = i => S[Math.min(i, NS_ - 1)].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) && re.test(x.w)); return w ? w.s : fb; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showAt = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (name, text, h, opts) => { const s = kit.label(scene, text, [0, 0, 0], h, opts); s.userData.name = name; s.visible = false; return s; };
  const B = (name, text, h) => { const s = kit.bubble(scene, text, [0, 0, 0], h); s.userData.name = name; s.visible = false; return s; };
  scene.fog.near = 300; scene.fog.far = 1300;

  // global clipping plane: keeps z <= clip.constant (cutaway); constant = 1e6 disables it
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6);
  renderer.clippingPlanes = [clip];

  // ====================================================================================
  // SURFACE WORLD
  // ====================================================================================
  const SURF = new THREE.Group(); scene.add(SURF);
  const paveM = kit.mat(0xd9d2c3), concM = kit.mat(0xcfc9bd), roadM = kit.mat(0x5d6168), grassM = kit.mat(0x93c072);
  const darkM = kit.mat(0x2f3a40), whiteM = kit.mat(0xf1efe8);
  kit.box(SURF, [1500, 8, 3000], 0, [15 + 750, -8, 0], { material: paveM });
  kit.box(SURF, [1500, 8, 3000], 0, [-15 - 750, -8, 0], { material: paveM });
  kit.box(SURF, [30, 1, 3000], 0, [0, -8, 0], { material: kit.mat(0x8a8576) });
  // bank roads (both sides of the river), along Z
  for (const s of [-1, 1]) {
    kit.box(SURF, [8, 0.06, 3000], 0, [s * 22, 0, 0], { material: roadM });
    const dash = []; for (let z = -900; z < 900; z += 6) dash.push([[0.18, 0.03, 3], [s * 22, 0.07, z], 0]);
    SURF.add(mergedBoxes(dash, whiteM));
  }
  // river water (animated facets) + flow streaks
  const RL = 900, RSX = 16, RSZ = 220;
  const riverGeo = new THREE.PlaneGeometry(30, RL, RSX, RSZ).rotateX(-Math.PI / 2).toNonIndexed();
  const riverBase = riverGeo.attributes.position.array.slice();
  const river = new THREE.Mesh(riverGeo, new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 0.35, metalness: 0.1, flatShading: true }));
  river.receiveShadow = true; SURF.add(river);
  const riverWave = (t, amp) => { const a = riverGeo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const x = riverBase[i], z = riverBase[i + 2]; const e = Math.min(1, (15 - Math.abs(x)) / 3);
      a[i + 1] = e * amp * (Math.sin(z * 0.25 + t * 6.5) * 0.5 + Math.sin(x * 0.7 + z * 0.13 + t * 4.1) * 0.45 + Math.sin((x - z) * 0.45 + t * 7.3) * 0.25); }
    riverGeo.attributes.position.needsUpdate = true; riverGeo.computeVertexNormals(); };
  const foam = []; { const r = rng(5); for (let n = 0; n < 160; n++) { const m = kit.box(SURF, [0.5 + r() * 0.8, 0.08, 2 + r() * 4], 0xf3eee2, [0, 0, 0], { center: true }); m.castShadow = false; foam.push({ m, x: (r() - 0.5) * 26, z0: r() * RL, v: 12 + r() * 6 }); } }
  // channel walls (move outward in S1): group per side with wall, railing, trees and lamps
  const walls = [-1, 1].map(s => {
    const g = new THREE.Group(); SURF.add(g);
    kit.box(g, [0.9, 8.2, 3000], 0, [s * 0.45, -7.2, 0], { material: concM });
    const posts = []; for (let z = -900; z < 900; z += 2.2) posts.push([[s * 0.6, 1, z], [s * 0.6, 2.1, z]]);
    g.add(mergedRods(posts, 0.06, darkM)); g.add(mergedBoxes([[[0.12, 0.1, 3000], [s * 0.6, 2.1, 0], 0]], darkM));
    for (let z = -600; z < 600; z += 11) kit.tree(g, [s * 2.4, 1, z + (Math.abs(z * 7) % 4)], 1.5);
    const lamps = []; for (let z = -600; z < 600; z += 22) lamps.push([[s * 1.3, 1, z], [s * 1.3, 6.5, z]]);
    g.add(mergedRods(lamps, 0.09, darkM));
    kit.box(g, [3.6, 1, 3000], 0, [s * 2.3, 0, 0], { material: paveM }); // sidewalk strip (moves with wall)
    g.userData.s = s; return g; });
  // rain
  const NR = 1400, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(NR * 6);
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xdde6ee, transparent: true, opacity: 0.75, fog: false }));
  rain.frustumCulled = false; scene.add(rain);
  const rainSeed = []; { const r = rng(21); for (let n = 0; n < NR; n++) rainSeed.push([r(), r(), r(), 0.8 + r() * 0.6]); }
  const updRain = (t, c, on_) => { rain.visible = on_; if (!on_) return; const bx = 60, by = 40;
    for (let n = 0; n < NR; n++) { const [a, b, cc, sp] = rainSeed[n];
      const x = c[0] + (a - 0.5) * bx, z = c[2] + (cc - 0.5) * bx; const y = c[1] - by / 2 + ((b * by - t * 22 * sp) % by + by) % by;
      rainPos.set([x, y, z, x + 0.25, y + 1.6, z], n * 6); }
    rainGeo.attributes.position.needsUpdate = true; };

  // city filler (merged, with exclusions)
  const pondC = [100, 230];
  const excl = (x, z, w, d) => {
    if (Math.abs(x) - w / 2 < 30) return true;                                    // river + banks
    if (x > 20 && Math.abs(z - 60) < 12 + d / 2) return true;                     // jam road
    if (x > 60 && x < 360 && Math.abs(z + 120) < 22 + d / 2) return true;         // portal road + berm
    if (Math.hypot(x - pondC[0], z - pondC[1]) < 62) return true;                 // storage pond
    if (Math.abs(x - 16) < 30 && Math.abs(z + 260) < 30) return true;             // intake
    return false; };
  const cityBox = { a: [], b: [], c: [], win: [] };
  { const r = rng(17), cell = 22;
    for (let x = -900; x < 900; x += cell) for (let z = -900; z < 900; z += cell) {
      if (r() > 0.78) continue;
      const w = cell * (0.55 + r() * 0.3), d = cell * (0.55 + r() * 0.3), cx = x + cell / 2, cz = z + cell / 2;
      if (excl(cx, cz, w, d)) continue;
      const near = Math.abs(cx) < 140 && Math.abs(cz) < 420;
      const tall = r() < (near ? 0.22 : 0.12);
      const h = tall ? 45 + r() * 95 : 8 + Math.pow(r(), 1.8) * 30;
      const list = [cityBox.a, cityBox.b, cityBox.c][Math.floor(r() * 3)];
      list.push([[w, h, d], [cx, h / 2, cz], 0]);
      if (near || (Math.abs(cz - 60) < 60 && cx < 450) || (Math.abs(cz + 120) < 120 && cx > 60 && cx < 700)) {
        for (let y = 3.2; y < h - 1.5; y += 3.4) { cityBox.win.push([[w + 0.12, 1.1, d * 0.86], [cx, y, cz], 0]); cityBox.win.push([[w * 0.86, 1.1, d + 0.12], [cx, y, cz], 0]); }
      }
    } }
  SURF.add(mergedBoxes(cityBox.a, kit.mat(0xc7ccd2))); SURF.add(mergedBoxes(cityBox.b, kit.mat(0xd9cdb8))); SURF.add(mergedBoxes(cityBox.c, kit.mat(0xb3bfca)));
  { const m = mergedBoxes(cityBox.win, kit.mat(0x6f8fa8, { roughness: 0.4 })); m.castShadow = false; SURF.add(m); }
  // front-row buildings along both banks (shake in S1)
  const front = [];
  { const r = rng(41); for (const s of [-1, 1]) for (let z = -200; z < 200; z += 16) {
    const g = new THREE.Group(); g.position.set(s * 34, 0, z + 8); SURF.add(g);
    const h = 12 + r() * 40, w = 9 + r() * 3, d = 12 + r() * 2;
    kit.box(g, [w, h, d], [0xe4d6c0, 0xc9d1d8, 0xf0e4d2, 0xb8c6cf][Math.floor(r() * 4)], [0, 0, 0]);
    const wb = []; for (let y = 3; y < h - 1; y += 3.2) wb.push([[w + 0.12, 1.2, d * 0.8], [0, y, 0], 0]); g.add(mergedBoxes(wb, kit.mat(0x5f7f98, { roughness: 0.4 })));
    kit.box(g, [w * 0.5, 2.2, d * 0.4], 0x9aa3aa, [0, h, 0]);
    front.push({ g, s, ph: r() * 6 }); } }
  // bank-road cars and sidewalk people
  const bankCars = []; { const r = rng(8); for (let n = 0; n < 70; n++) { const s = n % 2 ? 1 : -1, lane = n % 4 < 2 ? 20 : 24, dirn = lane === 20 ? -1 : 1;
    const c = kit.car(SURF, [0, 0, 0], kit.mat ? style.PALETTE.cars[n % 7] : 0xffffff, 0); bankCars.push({ c, x: s * lane, dirn, z0: r() * 900, v: 9 + r() * 4 }); } }
  const walkers = []; { const r = rng(9); for (let n = 0; n < 50; n++) { const s = n % 2 ? 1 : -1; walkers.push({ p: kit.person(SURF, [0, 0, 0], 1), s, z0: r() * 600, v: (r() < 0.5 ? 1 : -1) * (1.2 + r() * 0.4) }); } }
  // intake weir and storage pond (for the aerial)
  kit.box(SURF, [14, 2.5, 26], 0, [24, 0, -260], { material: concM });
  kit.box(SURF, [10, 0.3, 22], 0x6fa8c4, [24, 2.5, -260]);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(52, 40), kit.mat(0x6fb0cc, { roughness: 0.3 })); pond.rotation.x = -Math.PI / 2; pond.position.set(pondC[0], 0.08, pondC[1]); SURF.add(pond);
  const pondRim = new THREE.Mesh(new THREE.RingGeometry(52, 60, 40), grassM); pondRim.rotation.x = -Math.PI / 2; pondRim.position.set(pondC[0], 0.06, pondC[1]); SURF.add(pondRim);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; kit.tree(SURF, [pondC[0] + Math.cos(a) * 57, 0, pondC[1] + Math.sin(a) * 57], 2); }
  // glowing bypass line (map overlay, drawn on top)
  const bypassCurve = new THREE.CatmullRomCurve3([[24, -260], [70, -150], [104, -20], [112, 100], [100, 228]].map(([x, z]) => V(x, 2, z)));
  const bypassGeo = new THREE.TubeGeometry(bypassCurve, 160, 3.2, 8, false);
  const bypass = new THREE.Mesh(bypassGeo, new THREE.MeshBasicMaterial({ color: 0xffa531, depthTest: false, transparent: true, fog: false }));
  bypass.renderOrder = 5; SURF.add(bypass); bypass.visible = false;
  const bArrows = []; for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(4.6, 9, 10), new THREE.MeshBasicMaterial({ color: 0x3fb7ff, depthTest: false, transparent: true, fog: false })); m.renderOrder = 6; m.visible = false; SURF.add(m); bArrows.push(m); }
  const ringM = new THREE.MeshBasicMaterial({ color: 0x3fb7ff, depthTest: false, transparent: true, opacity: 0.9, fog: false });
  const endRings = [[24, -260], [100, 228]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(14, 1.6, 6, 32), ringM); m.rotation.x = Math.PI / 2; m.position.set(x, 3, z); m.renderOrder = 6; m.visible = false; SURF.add(m); return m; });

  // traffic-jam road along X at z=60
  kit.box(SURF, [700, 0.06, 18], 0, [370, 0, 60], { material: roadM });
  { const d = []; for (let x = 30; x < 720; x += 6) for (const z of [55, 58, 62, 65]) d.push([[3, 0.03, 0.16], [x, 0.07, z], 0]); d.push([[700, 0.03, 0.25], [370, 0.07, 60], 0]); SURF.add(mergedBoxes(d, whiteM)); }
  kit.box(SURF, [700, 0.25, 3], 0, [370, 0, 70.5], { material: paveM }); kit.box(SURF, [700, 0.25, 3], 0, [370, 0, 49.5], { material: paveM });
  for (let x = 40; x < 700; x += 14) { kit.tree(SURF, [x, 0, 71.5], 1.4); kit.tree(SURF, [x + 7, 0, 48.5], 1.4); }
  const jam = []; { const r = rng(12); const lanes = [[53.5, 1], [56.5, 1], [59.2, 1], [61, -1], [63.6, -1], [66.4, -1]];
    lanes.forEach(([z, dirn], li) => { for (let x = 40; x < 460; x += 5.6 + r() * 1.4) { const c = kit.car(SURF, [x, 0, z], style.PALETTE.cars[Math.floor(r() * 7)], dirn > 0 ? 0 : Math.PI);
      const bl = kit.box(c, [0.08, 0.22, 1.5], 0xff2a1a, [-2.12, 0.6, 0], { emissive: 0xff2a1a, emissiveIntensity: 0.2 }); bl.castShadow = false;
      jam.push({ c, x0: x, z, dirn, ph: r() * 6, bl }); } }); }
  const downArrow = new THREE.Group(); SURF.add(downArrow); downArrow.visible = false;
  { const m = kit.mat(0xffa531, { emissive: 0xff8a00, emissiveIntensity: 0.6 }); kit.box(downArrow, [1.6, 5, 1.6], 0, [0, 3.2, 0], { material: m });
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.2, 12), m); c.rotation.x = Math.PI; c.position.y = 1.6; downArrow.add(c); }

  // motorway portal (golden-hour finale) at x=240, road along X at z=-120
  const PX = 240, PZ = -120;
  kit.box(SURF, [260, 0.06, 13], 0, [PX - 120, 0, PZ], { material: roadM });
  { const d = []; for (let x = PX - 250; x < PX; x += 6) d.push([[3, 0.03, 0.16], [x, 0.07, PZ], 0]); for (const z of [PZ - 6, PZ + 6]) d.push([[250, 0.03, 0.2], [PX - 125, 0.07, z], 0]); SURF.add(mergedBoxes(d, whiteM)); }
  const parapet = []; for (const z of [PZ - 7.1, PZ + 7.1]) parapet.push([[250, 1.0, 0.7], [PX - 125, 0.5, z], 0]); SURF.add(mergedBoxes(parapet, concM));
  kit.box(SURF, [6, 13, 30], 0, [PX + 3, 0, PZ], { material: kit.mat(0xd7cfbf) });
  kit.box(SURF, [0.5, 7.2, 13], 0x101418, [PX - 0.05, 0, PZ]);                    // dark opening
  kit.box(SURF, [6.6, 1.2, 31], 0, [PX + 3, 13, PZ], { material: kit.mat(0xbfb6a6) });
  { const lm = kit.mat(0xfff0b8, { emissive: 0xffd27a, emissiveIntensity: 0.8 }); for (let k = 0; k < 7; k++) kit.box(SURF, [0.3, 0.3, 1.2], 0, [PX - 0.3, 6.6, PZ - 5.4 + k * 1.8], { material: lm }); }
  kit.box(SURF, [110, 11, 60], 0, [PX + 61, 0, PZ], { material: grassM });       // earth berm over the tunnel box
  for (let n = 0; n < 30; n++) kit.tree(SURF, [PX + 15 + (n % 10) * 9, 11, PZ - 22 + Math.floor(n / 10) * 20], 2.0);
  for (let x = PX - 240; x < PX - 8; x += 12) { kit.tree(SURF, [x, 0, PZ - 11], 1.6); kit.tree(SURF, [x + 6, 0, PZ + 11], 1.6); }
  const pCars = []; { const r = rng(14); for (let n = 0; n < 26; n++) { const dirn = n % 2 ? 1 : -1; const c = kit.car(SURF, [0, 0, 0], style.PALETTE.cars[n % 7], dirn > 0 ? 0 : Math.PI); pCars.push({ c, dirn, z: PZ + (dirn > 0 ? 3 : -3) + (n % 4 < 2 ? 0 : (dirn > 0 ? -0 : 0)), x0: r() * 260, v: 13 + r() * 3 }); } }

  // ====================================================================================
  // SECTION (cutaway) WORLD
  // ====================================================================================
  const SX = 3000;
  const SEC = new THREE.Group(); SEC.position.set(SX, 0, 0); scene.add(SEC);
  const Yc = -16, Ri = 5.9, Ro = 6.6, XA = -300, XB = 300, XD0 = -90, XD1 = 90;
  const yL = Yc - 2.2, yU = Yc + 1.7;                  // deck tops
  const chord = y => Math.sqrt(Math.max(0, Ri * Ri - (y - Yc) * (y - Yc)));
  // earth (faces end exactly at z=0)
  const soilM = kit.mat(0xb08a60), clayM = kit.mat(0xc99a62), limeM = kit.mat(0xd8d2c2);
  kit.box(SEC, [900, 3, 140], 0, [0, -3, -70], { material: soilM });
  kit.box(SEC, [900, (-3) - (Yc + Ro), 140], 0, [0, Yc + Ro, -70], { material: clayM });
  kit.box(SEC, [900, (Yc - Ro) + 70, 140], 0, [0, -70, -70], { material: limeM });
  kit.box(SEC, [900, 2 * Ro, 140 - Ro], 0, [0, Yc - Ro, -70 - Ro / 2], { material: limeM });
  // strata stripes and veins on the face
  { const st = [], r = rng(33);
    for (let k = 0; k < 40; k++) st.push([[900, 0.18, 0.05], [0, -4 - r() * 6, 0.02], 0]);
    for (let k = 0; k < 160; k++) { const y = Yc - Ro - 1 - r() * 40; st.push([[4 + r() * 18, 0.25, 0.05], [-450 + r() * 900, y, 0.02], (r() - 0.5) * 0.4]); }
    SEC.add(mergedBoxes(st, kit.mat(0x9a7a56))); }
  // caves in the limestone (dark voids on the face), and slurry fills
  const caves = [[-212, Yc + 1.5, 3.2], [-236, Yc - 3.5, 2.4], [-205, Yc - 9, 2.6], [-70, Yc + 3, 2.8], [-95, Yc - 10, 2.2], [-260, Yc + 2.5, 2.6], [-128, Yc - 9.5, 2.0], [-40, Yc - 2, 2.4]];
  const caveMs = caves.map(([x, y, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), kit.mat(0x2a241e)); m.scale.set(1.5, 0.8, 0.35); m.position.set(x, y, 0); SEC.add(m);
    const f = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 14, 10), kit.mat(0x8f8a80)); f.scale.set(1.45, 0.76, 0.4); f.position.set(x, y, 0.01); f.visible = false; SEC.add(f); return { m, f, x, y, r }; });
  // unbored plugs (cover the tunnel band during boring)
  const plugM = limeM;
  const plugL = kit.box(SEC, [1, 2 * Ro, Ro + 1], 0, [0, Yc - Ro, -(Ro + 1) / 2], { material: plugM });
  const plugR = kit.box(SEC, [1, 2 * Ro, Ro + 1], 0, [0, Yc - Ro, -(Ro + 1) / 2], { material: plugM });
  // section surface: road, cars, buildings
  kit.box(SEC, [900, 0.06, 10], 0, [0, 0, -6], { material: roadM });
  { const d = []; for (let x = -440; x < 440; x += 6) d.push([[3, 0.03, 0.15], [x, 0.07, -6], 0]); SEC.add(mergedBoxes(d, whiteM)); }
  { const bl = [], r = rng(61); for (let x = -440; x < 440; x += 13) { const h = 8 + Math.pow(r(), 2) * 40; bl.push([[10, h, 12], [x, h / 2, -22 - r() * 6], 0]); }
    SEC.add(mergedBoxes(bl, kit.mat(0xc9ced4))); for (let x = -440; x < 440; x += 9) kit.tree(SEC, [x, 0, -12.5], 1.4); }
  const secTopCars = []; for (let n = 0; n < 40; n++) { const dirn = n % 2 ? 1 : -1; secTopCars.push({ c: kit.car(SEC, [0, 0, 0], style.PALETTE.cars[n % 7], dirn > 0 ? 0 : Math.PI), dirn, z: dirn > 0 ? -3.6 : -8.4, x0: n * 22 }); }

  // tunnel shell segments (full cylinders; the clip plane makes the cutaway)
  const shellM = new THREE.MeshStandardMaterial({ color: 0xe3ddd2, roughness: 0.85, side: THREE.DoubleSide });
  const jointM = kit.mat(0x9d978c);
  const SEG = 4, segGeo = new THREE.CylinderGeometry(Ri, Ri, SEG, 44, 1, true).rotateZ(Math.PI / 2).translate(SEG / 2, Yc, 0);
  const jointGeo = new THREE.TorusGeometry(Ri - 0.03, 0.07, 4, 44).rotateY(Math.PI / 2).translate(0, Yc, 0);
  const shellSegs = [];
  for (let x = XA; x < XB; x += SEG) { const g = new THREE.Group(); g.position.x = x; SEC.add(g);
    const m = new THREE.Mesh(segGeo, shellM); m.receiveShadow = true; g.add(m); g.add(new THREE.Mesh(jointGeo, jointM)); g.add(new THREE.Mesh(jointGeo.clone().translate(SEG / 2, 0, 0), jointM));
    shellSegs.push({ g, x }); }
  // invert floor, lights
  kit.box(SEC, [XB - XA, 0.3, 2 * chord(Yc - Ri + 0.55)], 0, [0, Yc - Ri + 0.25, 0], { material: kit.mat(0xcac3b6) });
  const lampM = kit.mat(0xfff3c4, { emissive: 0xffe08a, emissiveIntensity: 1.2 });
  { const lm = []; for (let x = XA + 2; x < XB; x += 6) { lm.push([[1.4, 0.14, 0.35], [x, Yc + Ri - 0.35, -1.6], 0], [[1.4, 0.14, 0.35], [x, Yc + Ri - 0.35, 1.6], 0]); }
    for (let x = XD0 + 2; x < XD1; x += 5) for (const z of [-3.2, 3.2]) lm.push([[1.2, 0.12, 0.3], [x, yU - 0.55, z], 0]);
    for (let x = XA + 2; x < XB; x += 6) for (const s of [-1, 1]) lm.push([[0.8, 0.12, 0.25], [x, Yc - 2.9, s * (chord(Yc - 2.9) - 0.25)], 0]);
    const m = mergedBoxes(lm, lampM); m.castShadow = false; SEC.add(m); }
  // decks (grow from XD0 in S8): group per deck, geometry origin at XD0
  const deckM = kit.mat(0x8f949a), deckEdgeM = kit.mat(0xd8d2c6);
  const mkDeck = (yTop) => { const g = new THREE.Group(); g.position.set(XD0, 0, 0); SEC.add(g); const len = XD1 - XD0, w = 2 * (chord(yTop - 0.45) - 0.05);
    kit.box(g, [len, 0.45, w], 0, [len / 2, yTop - 0.45, 0], { material: deckEdgeM });
    kit.box(g, [len, 0.04, w - 1.2], 0, [len / 2, yTop, 0], { material: deckM });
    const d = []; for (let x = 1; x < len; x += 6) d.push([[3, 0.03, 0.18], [x + 1.5, yTop + 0.05, 0], 0]); for (const s of [-1, 1]) d.push([[len, 0.03, 0.18], [len / 2, yTop + 0.05, s * (w / 2 - 0.9)], 0]);
    g.add(mergedBoxes(d, whiteM));
    const kb = []; for (const s of [-1, 1]) kb.push([[len, 0.5, 0.35], [len / 2, yTop, s * (w / 2 - 0.4)], 0]); g.add(mergedBoxes(kb, deckEdgeM));
    g.visible = false; return g; };
  const deckLo = mkDeck(yL), deckUp = mkDeck(yU);
  // mud layer + clean stripes on the lower deck (S13-S14)
  const mudM = kit.mat(0x6b5236), cleanM = kit.mat(0xa4a9ae);
  const mud = new THREE.Group(); SEC.add(mud); mud.visible = false;
  { const r = rng(71); const mb = [[[XD1 - XD0 - 2, 0.06, 9.4], [0, yL + 0.07, 0], 0]];
    for (let k = 0; k < 120; k++) mb.push([[1 + r() * 3, 0.08, 0.6 + r() * 1.8], [XD0 + r() * (XD1 - XD0), yL + 0.1, (r() - 0.5) * 8.6], r() * 0.3]);
    mud.add(mergedBoxes(mb, mudM));
    const pd = []; for (let k = 0; k < 40; k++) pd.push([[1.5 + r() * 2, 0.04, 1 + r() * 1.5], [XD0 + r() * (XD1 - XD0), yL + 0.13, (r() - 0.5) * 8], 0]); mud.add(mergedBoxes(pd, kit.mat(0x8aa3b0, { roughness: 0.2, metalness: 0.2 }))); }
  const mkStripe = (z, w) => { const m = kit.box(SEC, [1, 0.05, w], 0, [0, yL + 0.15, z], { material: cleanM }); m.castShadow = false; m.visible = false; return m; };
  // cars on the decks (lower deck +X, upper deck -X), both lanes
  const deckCars = []; { const r = rng(19); const span = XD1 - XD0 - 8;
    for (const [yy, dirn] of [[yL, 1], [yU, -1]]) for (const z of [-2.7, 2.7]) for (let n = 0; n < 14; n++) {
      const c = kit.car(SEC, [0, 0, 0], style.PALETTE.cars[Math.floor(r() * 7)], dirn > 0 ? 0 : Math.PI); c.visible = false;
      deckCars.push({ c, y: yy, z: z + (r() - 0.5) * 0.3, dirn, x0: n * span / 14 + r() * 4, v: 14 + r() * 3 }); } }
  // lane signals (green -> red) under the upper deck and the crown
  const sigG = kit.mat(0x3fe07a, { emissive: 0x2fd06a, emissiveIntensity: 1.4 }), sigR = kit.mat(0xff3a2a, { emissive: 0xff2a1a, emissiveIntensity: 1.6 });
  const signals = []; for (let x = XD0 + 20; x < XD1; x += 30) for (const [yy, zz] of [[yU - 1.0, -2.7], [Yc + Ri - 1.2, -2.7]]) { const g = new THREE.Group(); g.position.set(x, yy, zz); SEC.add(g);
    kit.box(g, [0.3, 0.8, 0.8], 0x22272c, [0, -0.4, 0]); const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.28, 16), sigG); lamp.rotation.y = -Math.PI / 2; lamp.position.set(-0.17, 0, 0); g.add(lamp); signals.push(lamp); }
  // barrier arms at the deck section ends (drop in S11)
  const barriers = [];
  for (const [yy, xx] of [[yL, XD0 + 6], [yU, XD1 - 6], [yL, XD1 - 6], [yU, XD0 + 6]]) { const piv = new THREE.Group(); piv.position.set(xx, yy + 1.1, -4.6); SEC.add(piv);
    for (let k = 0; k < 6; k++) kit.box(piv, [0.2, 0.2, 0.75], k % 2 ? 0xffffff : 0xff4a2e, [0, -0.1, 0.38 + k * 0.75]);
    kit.box(SEC, [0.4, 1.3, 0.4], 0x3a3f47, [xx, yy, -4.6]); barriers.push(piv); }
  // gates at XD0 and XD1: two leaves per road level, hinged at the walls
  const gateM = kit.mat(0xf2c14e), gateS = kit.mat(0x2d3236);
  const gates = [];
  for (const xg of [XD0, XD1]) for (const [y0, y1] of [[yL, yU - 0.45], [yU, Yc + Ri]]) {
    const w = chord((y0 + y1) / 2) + 0.05, h = y1 - y0;
    for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(xg, y0, s * w); SEC.add(piv);
      kit.box(piv, [0.5, h, w], 0, [0, 0, -s * w / 2], { material: gateM });
      for (let k = 0; k < 4; k++) kit.box(piv, [0.54, 0.35, w * 0.9], 0, [0, h * (k + 0.5) / 4 - 0.17, -s * w / 2], { material: gateS });
      gates.push({ piv, s, xg }); } }
  // water: precomputed extruded levels for upstream (XA..XD0) and deck section (XD0..XB)
  const waterM = new THREE.MeshStandardMaterial({ color: 0x5f8fa6, roughness: 0.3, metalness: 0.1, map: rippleTexture(), side: THREE.DoubleSide });
  const waterTex = waterM.map;
  const mkWater = (level, x0, x1) => {
    const lv = level - Yc, n = 40, sh = new THREE.Shape(); const a0 = Math.asin(clamp(lv / Ri, -1, 1));
    // region inside the circle below lv (full width)
    sh.moveTo(-Math.sqrt(Math.max(0, Ri * Ri - lv * lv)), lv);
    for (let k = 0; k <= n; k++) { const a = Math.PI - a0 + (2 * Math.PI - (Math.PI - 2 * a0)) * 0 + k / n * (Math.PI + 2 * a0); sh.lineTo(Ri * Math.cos(Math.PI - a0 + k / n * (Math.PI + 2 * a0)), Ri * Math.sin(Math.PI - a0 + k / n * (Math.PI + 2 * a0))); }
    sh.lineTo(-Math.sqrt(Math.max(0, Ri * Ri - lv * lv)), lv);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 1 });
    const m = new THREE.Mesh(geo, waterM); m.rotation.y = Math.PI / 2; m.position.set(x0, Yc, 0); m.visible = false; SEC.add(m); return m; };
  const NW = 22, wLo = Yc - Ri + 0.4, wHi = Yc + Ri - 0.05;
  const levelAt = k => lerp(wLo, wHi, k / (NW - 1));
  const wU = [], wD = [];
  for (let k = 0; k < NW; k++) { wU.push(mkWater(levelAt(k), XA, XD0)); wD.push(mkWater(levelAt(k), XD0, XB)); }
  const chanLevel = Yc - 3.0;
  const wChan = mkWater(chanLevel, XA, XB);       // mode 2 channel water (scaled along X for the arriving front)
  const showLevel = (arr, lev) => { let best = -1; if (lev > wLo - 0.01) best = Math.round(clamp((lev - wLo) / (wHi - wLo)) * (NW - 1)); arr.forEach((m, k) => (m.visible = k === best)); };
  // flowing foam streaks on the water surface
  const streaks = []; { const r = rng(91); for (let n = 0; n < 90; n++) { const m = kit.box(SEC, [1.5 + r() * 2.5, 0.06, 0.18], 0xf4f6f6, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; streaks.push({ m, x0: r() * 600, zf: r() * 2 - 1, v: 9 + r() * 5 }); } }
  // boring machines
  const tbmM = kit.mat(0x4f8fd6, { metalness: 0.3, roughness: 0.5 }), tbmD = kit.mat(0x2d3a46), cutM = kit.mat(0xf2c14e, { metalness: 0.3, roughness: 0.5 });
  const mkTBM = (dirn) => { const g = new THREE.Group(); SEC.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.35, 11, 36, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4f8fd6, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }));
    body.position.set(-dirn * 5.5, Yc, 0); g.add(body);
    const head = new THREE.Group(); head.position.set(0.2 * dirn, Yc, 0); g.add(head);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.6, 36).rotateZ(Math.PI / 2), cutM); head.add(disc);
    for (let k = 0; k < 6; k++) { const sp = kit.box(head, [0.9, 12.6, 0.9], 0, [dirn * 0.4, 0, 0], { material: tbmD, center: true }); sp.rotation.x = k * Math.PI / 6; }
    for (let k = 0; k < 30; k++) { const a = k * 2.4, rr = 1 + (k % 6); const tt = kit.box(head, [0.6, 0.35, 0.35], 0, [dirn * 0.5, Math.sin(a) * rr, Math.cos(a) * rr], { material: kit.mat(0xd0d4d8), center: true }); }
    // machinery inside: drive motors, conveyor, gantry
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; kit.box(g, [2.4, 0.9, 0.9], 0x7a8288, [-dirn * 2, Yc + Math.sin(a) * 3.6 - 0.45, Math.cos(a) * 3.6]); }
    kit.box(g, [14, 0.6, 1.4], 0x3a3f47, [-dirn * 9, Yc - 2.2, 0]);
    for (let k = 0; k < 4; k++) kit.box(g, [3, 3.5, 7], 0xe86a5c, [-dirn * (14 + k * 4), Yc - 4.8, 0]);
    return { g, head }; };
  const tbms = [mkTBM(-1), mkTBM(1)];
  const MID = -150;
  const slurry = []; { const r = rng(55); for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35 + r() * 0.35, 6, 5), kit.mat(0x8f8a80)); m.visible = false; SEC.add(m); slurry.push({ m, ph: r(), k: n % 3, dz: r() }); } }
  const debris = []; { const r = rng(57); for (let n = 0; n < 60; n++) { const m = kit.box(SEC, [0.4, 0.4, 0.4], 0xb7a88f, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; debris.push({ m, ph: r(), a: r() * 6.28, side: n % 2 }); } }
  // scale person + 13 m dimension
  const scalePerson = kit.person(SEC, [-18, Yc - Ri + 0.4, -1.2], 1);
  const dimM = kit.mat(0xffd23f, { emissive: 0xffd23f, emissiveIntensity: 0.8 });
  const dimRod = kit.rod(SEC, [0, 0, 0], [0, 1, 0], 0.16, 0, { material: dimM }); dimRod.visible = false;
  const dimCaps = [0, 1].map(() => { const m = kit.box(SEC, [0.12, 0.12, 2.2], 0, [0, 0, 0], { center: true, material: dimM }); m.visible = false; return m; });
  const lenStreak = kit.box(SEC, [16, 0.35, 0.35], 0, [0, 0, 0], { center: true, material: dimM }); lenStreak.visible = false; lenStreak.castShadow = false;
  // crews with pressure washers (S13)
  const vestM = kit.mat(0xff8a2b), helmM = kit.mat(0xf6f2e8);
  const crews = [-2.8, 0, 2.8].map((z, n) => { const g = new THREE.Group(); SEC.add(g);
    const p = kit.person(g, [0, 0, 0], 1); kit.box(g, [0.5, 0.6, 0.62], 0, [0, 0.75, 0], { material: vestM }); const hm = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), helmM); hm.position.y = 1.6; g.add(hm);
    kit.rod(g, [0.15, 1.0, 0.2], [1.5, 0.55, 0.2], 0.04, 0x2d3236); g.visible = false; return { g, z, n, stripe: mkStripe(z + 0.2, 2.2) }; });
  const spray = []; for (let n = 0; n < 150; n++) { const m = kit.box(SEC, [0.12, 0.12, 0.12], 0xeaf6ff, [0, 0, 0], { center: true, emissive: 0x9fd0ff, emissiveIntensity: 0.4 }); m.castShadow = false; m.visible = false; spray.push({ m, ph: (n * 0.618) % 1, src: n % 4, j: ((n * 7919) % 100) / 100 }); }

  // ====================================================================================
  // GUS
  // ====================================================================================
  const gus = kit.pigeon(scene, 0.7); gus.visible = false;
  const lance = new THREE.Group(); gus.add(lance); lance.position.set(0.55, 0.85, -0.25);
  kit.box(lance, [0.25, 0.32, 0.12], 0xf2c14e, [0, -0.1, 0]); kit.rod(lance, [0, 0, 0], [1.4, -0.25, 0], 0.035, 0x2d3236); kit.box(lance, [0.14, 0.1, 0.1], 0xff6b3d, [1.42, -0.3, 0]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.15, 0), V(-0.6, -0.6, 0.1), V(-1.6, -0.85, 0.5), V(-3.2, -0.9, 0.3)]), 30, 0.04, 6), kit.mat(0x2d3236)); lance.add(hose);
  const gusStripe = mkStripe(-1.2, 1.1);
  const bubHelp = B('bubHelp', "I'll help!", 0.5);
  const bubWhoa = B('bubWhoa', 'WHOOOA!', 0.55);
  const bubNext = B('bubNext', 'Next?', 0.42);

  // ====================================================================================
  // LABELS
  // ====================================================================================
  const lblNoRoom = L('lblNoRoom', 'NO ROOM!', 1, { color: '#ff7a3d' });
  const lblBypass = L('lblBypass', 'FLOOD BYPASS', 1, { color: '#ffd23f' });
  const lblUp = L('lblUp', 'IN: UPSTREAM', 1); const lblDown = L('lblDown', 'OUT: DOWNSTREAM', 1);
  const lblKm = L('lblKm', '9.7 KM LONG', 1); const lbl13 = L('lbl13', '13 m ACROSS', 1, { color: '#ffd23f' });
  const lblTbm = L('lblTbm', '2 BORING MACHINES', 1); const lblCaves = L('lblCaves', 'HIDDEN CAVES', 1, { color: '#ffd23f' }); const lblSlurry = L('lblSlurry', 'SLURRY LEAKS!', 1, { color: '#ff7a3d' });
  const lblEmpty = L('lblEmpty', 'DRY DAY = EMPTY', 1);
  const lblJam = L('lblJam', 'GRIDLOCK', 1, { color: '#ff7a3d' }); const lblMoto = L('lblMoto', '+ MOTORWAY', 1, { color: '#ffd23f' });
  const lblDecks = L('lblDecks', '2 ROAD DECKS', 1); const lblWater = L('lblWater', 'FLOOR: WATER ONLY', 1, { color: '#7fd0ff' });
  const lblM1 = L('lblM1', 'MODE 1 · DRY', 1); const lblM2 = L('lblM2', 'MODE 2 · ROAD OPEN', 1, { color: '#7fd0ff' });
  const lblM3 = L('lblM3', 'MODE 3 · ROAD CLOSED', 1, { color: '#ff7a3d' });
  const lblGates = L('lblGates', 'GATES OPEN', 1, { color: '#ffd23f' }); const lblFlood = L('lblFlood', 'FULL FLOOD', 1, { color: '#7fd0ff' });
  const lbl48 = L('lbl48', 'OPEN AGAIN', 1); const lbl48b = L('lbl48b', 'WITHIN 48 HOURS', 1, { color: '#ffd23f' });
  const lbl2007 = L('lbl2007', 'OPENED 2007', 1); const lblFirst = L('lblFirst', 'CARS + FLOODS', 1, { color: '#ffd23f' });
  const title = L('title', 'SMART TUNNEL', 1); const sub = L('sub', 'Kuala Lumpur · 2007', 1);

  // ====================================================================================
  // CAMERA HELPERS
  // ====================================================================================
  const shots = [];
  const camRel = (c, d, up, side = 0) => { const p = V(...c.pos), f = V(...c.look).sub(p).normalize(), r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), uu = new THREE.Vector3().crossVectors(r, f); return p.addScaledVector(f, d).addScaledVector(uu, up).addScaledVector(r, side); };
  const camAt = t => { let s = shots[0], k = 0; for (let n = 0; n < shots.length; n++) if (shots[n].t0 <= t) { s = shots[n]; k = n; } const t1 = shots[k + 1] ? shots[k + 1].t0 : END + 0.5; return { ...s.fn(t, clamp((t - s.t0) / (t1 - s.t0))), fov: s.fov ?? 50 }; };
  const HF = fov => Math.tan(fov * Math.PI / 360) * 16 / 9;
  const lblSlots = new Map(); const slot = (o, fy, hFrac = 0.06) => lblSlots.set(o, { fy, hFrac });
  slot(lblNoRoom, 0.2, 0.075); slot(lblBypass, 0.16, 0.07); slot(lblUp, 0.24, 0.05); slot(lblDown, 0.3, 0.05);
  slot(lblKm, 0.17, 0.07); slot(lbl13, 0.26, 0.07); slot(lblTbm, 0.18, 0.062); slot(lblCaves, 0.18, 0.07); slot(lblSlurry, 0.27, 0.07);
  slot(lblEmpty, 0.2, 0.068); slot(lblJam, 0.18, 0.075); slot(lblMoto, 0.27, 0.07); slot(lblDecks, 0.17, 0.07); slot(lblWater, 0.26, 0.062);
  slot(lblM1, 0.18, 0.07); slot(lblM2, 0.18, 0.066); slot(lblM3, 0.18, 0.062); slot(lblGates, 0.17, 0.07); slot(lblFlood, 0.26, 0.07);
  slot(lbl48, 0.17, 0.065); slot(lbl48b, 0.25, 0.065); slot(lbl2007, 0.17, 0.075); slot(lblFirst, 0.26, 0.065); slot(title, 0.16, 0.1); slot(sub, 0.25, 0.054);
  const placeSlots = t => { for (const [o, s] of lblSlots) { if (!o.visible) continue; const c = camAt(t), d = 20, hh = d * HF(c.fov); o.position.copy(camRel(c, d, (1 - 2 * s.fy) * hh)); const base = o.userData.base0 || (o.userData.base0 = o.scale.clone().divideScalar(o.scale.y)); const target = 2 * hh * s.hFrac; const k = o.scale.y / (o.userData.baseScale.y || 1); o.userData.baseScale = base.clone().multiplyScalar(target); o.scale.copy(o.userData.baseScale).multiplyScalar(k); } };

  // ====================================================================================
  // TIMELINE STATE
  // ====================================================================================
  const inSec = t => (t >= T0(3) && t < T0(7)) || (t >= T0(8) && t < T0(15));
  const insideShot = t => (t >= T0(6) && t < T0(7)) || (t >= T0(13) && t < T0(15));
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * golden, 200 - 140 * golden, z + 140); };
  let golden = 0;
  const wallX = t => 15 + 3.2 * prog(t, T0(1) + 0.3, 1.9, ease.inOut);
  const tHit = () => T0(1) + 2.2;
  const kickT = () => tw(/kick/i, 14, T0(14) + 2.3);
  const gusX = t => { const k = t - kickT(); return 52 + (t < kickT() ? 0.5 * prog(t, T0(14), 1.2) : 0.5 - 15 * ease.out(clamp(k / 2.3)) - (k > 2.3 ? 1.2 * (k - 2.3) : 0)); };
  const GZ_ = -1.2;
  // final Gus on the portal parapet
  const GX = PX - 26, GS = 0.62, GZF = PZ + 7.1, GYF = 1.0;
  const finCam = u => { const a = lerp(1.95, 1.35, u), d = 4.6; const cx = GX + Math.cos(a) * d, cz = GZF + Math.sin(a) * d; const ly = GYF + 0.62 * GS + 0.31 * d;
    return { pos: [cx, ly + 0.05, cz], look: [GX - Math.cos(a) * 0.6, ly - 0.1, GZF - Math.sin(a) * 0.6] }; };

  on(t => {
    const sec = inSec(t), inside = insideShot(t);
    SURF.visible = !sec; SEC.visible = sec;
    clip.constant = sec && !inside ? 0 : 1e6;
    golden = prog(t, T0(15) - 0.3, 1.6); setGolden(golden);
    const c = camAt(t);
    focusSun(sec ? c.look[0] : c.look[0], sec ? 0 : c.look[2]);
    rippleTexture().offset.set(t * 0.02, -t * 0.05);

    // ---------- surface ----------
    if (!sec) {
      const storm = t < T0(2);
      updRain(t, c.pos, storm);
      const wl = t < T0(1) ? lerp(-4.6, -2.2, prog(t, 0, T0(1), ease.linear)) : -2.2;
      river.position.y = wl; river.position.z = 0;
      const wx = wallX(t); river.scale.x = wx / 15;
      if (Math.abs(c.pos[0]) < 120 && Math.abs(c.pos[2]) < 500 && c.pos[1] < 120) riverWave(t, storm ? 0.55 : 0.3);
      foam.forEach(f => { f.m.visible = storm; if (!storm) return; const z = ((f.z0 - f.v * t) % RL + RL) % RL - RL / 2; f.m.position.set(f.x * wx / 15, wl + 0.35, z); });
      const jit = t > tHit() && t < T0(2) ? 0.12 * Math.sin(t * 40) * Math.exp(-(t - tHit()) * 1.5) : 0;
      walls.forEach(g => { g.position.x = g.userData.s * (wx + (t > tHit() ? jit * 4 : 0)); });
      front.forEach(f => { const k = t > tHit() && t < T0(2) ? Math.exp(-(t - tHit()) * 1.2) : 0; f.g.rotation.z = 0.035 * k * Math.sin(t * 30 + f.ph); f.g.position.x = f.s * 34 + 0.25 * k * Math.sin(t * 37 + f.ph); });
      bankCars.forEach(b => { const z = ((b.z0 + b.dirn * b.v * t) % 900 + 900) % 900 - 450; b.c.position.set(b.x, 0, z); b.c.rotation.y = b.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; });
      walkers.forEach(w => { const z = ((w.z0 + w.v * t) % 600 + 600) % 600 - 300; w.p.position.set(w.s * (wallX(t) + 2.6), 1 + Math.abs(Math.sin(t * 8 + w.z0)) * 0.05, z); });
      // aerial bypass line (S2)
      const onB = t >= T0(2) && t < T0(3); bypass.visible = onB;
      if (onB) { const k = prog(t, T0(2) + 0.5, 2.2, ease.inOut); bypassGeo.setDrawRange(0, Math.floor(k * bypassGeo.index.count / 6) * 6);
        bArrows.forEach((m, n) => { const u = ((t - T0(2)) * 0.22 + n / bArrows.length) % 1; m.visible = u < k && t > T0(2) + 0.8; if (!m.visible) return; const p = bypassCurve.getPointAt(u), tg = bypassCurve.getTangentAt(u); m.position.copy(p).setY(5); m.quaternion.setFromUnitVectors(V(0, 1, 0), tg); });
        endRings.forEach((m, n) => { const k2 = prog(t, T0(2) + (n ? 2.7 : 0.4), 0.5, ease.back); m.visible = k2 > 0.01; m.scale.setScalar(Math.max(0.01, k2) * (1 + 0.12 * Math.sin(t * 6))); }); }
      else { bArrows.forEach(m => (m.visible = false)); endRings.forEach(m => (m.visible = false)); }
      // jam (S7): stop-go crawl, brake lights
      jam.forEach(j => { const go = Math.max(0, Math.sin(t * 1.3 + j.ph)); j.c.position.x = j.x0 + j.dirn * (0.6 * t + 0.4 * go); j.bl.material = go > 0.3 ? kit.mat(0x6a1a14) : kit.mat(0xff2a1a, { emissive: 0xff2a1a, emissiveIntensity: 1.2 }); });
      downArrow.visible = t >= T0(7) && t < T0(8) && t > tw(/motorway/i, 7, T0(7) + 2.4) - 0.2;
      if (downArrow.visible) { const k = prog(t, tw(/motorway/i, 7, T0(7) + 2.4) - 0.2, 0.4, ease.back); downArrow.scale.setScalar(Math.max(0.01, k)); downArrow.position.set(c.look[0] + 6, 1.5 + 0.8 * Math.abs(Math.sin(t * 6)), 60); }
      pCars.forEach(p => { const span = 250; let x = PX - span + ((p.x0 + p.dirn * p.v * t) % span + span) % span; p.c.position.set(x, 0, p.z); p.c.visible = x < PX - 1; p.c.rotation.y = p.dirn > 0 ? 0 : Math.PI; });
    } else updRain(t, c.pos, false);

    // ---------- section ----------
    if (sec) {
      // boring (S4-S5): bored range grows from MID
      const boring = t >= T0(4) && t < T0(6);
      const bk = boring ? clamp((t - T0(4)) / (T0(6) - T0(4))) : 1;
      const bl = boring ? MID - 6 - 75 * bk : XA - 10, br = boring ? MID + 6 + 75 * bk : XB + 10;
      shellSegs.forEach(s => (s.g.visible = s.x >= bl - 0.1 && s.x + SEG <= br + SEG));
      plugL.visible = plugR.visible = boring;
      if (boring) { plugL.scale.x = bl - (XA - 150); plugL.position.x = ((XA - 150) + bl) / 2; plugR.scale.x = (XB + 150) - br; plugR.position.x = (br + (XB + 150)) / 2; }
      tbms.forEach((m, n) => { m.g.visible = boring; if (!boring) return; const x = n ? br : bl; m.g.position.x = x; m.head.rotation.x = (n ? 1 : -1) * t * 2.2; });
      debris.forEach(d => { d.m.visible = boring; if (!boring) return; const u = (d.ph + t * 1.4) % 1, x = d.side ? br : bl, s = d.side ? -1 : 1; d.m.position.set(x + s * (1 + u * 10), Yc - 2.0 + Math.sin(u * 3) * 0.4, Math.cos(d.a) * 0.8 - 0.4); d.m.rotation.set(t * 3 + d.a, t * 2, 0); });
      const leak = t >= T0(5) && t < T0(6);
      caveMs.forEach(cv => { const fillK = leak ? prog(t, T0(5) + 1.2 + Math.abs(cv.x - bl) * 0.01, 2.2, ease.out) : 0; cv.f.visible = fillK > 0.02; cv.f.scale.set(1.45 * fillK, 0.76 * fillK, 0.4); });
      slurry.forEach(s => { s.m.visible = leak && t > T0(5) + 0.4; if (!s.m.visible) return; const cv = caveMs[[0, 1, 2][s.k]]; const u = (s.ph + (t - T0(5)) * 0.7) % 1; const A = V(bl - 0.5, Yc + (s.dz - 0.5) * 8, 0.3), Bp = V(cv.x, cv.y, 0.3); s.m.position.lerpVectors(A, Bp, u); s.m.position.y += Math.sin(u * Math.PI) * 1.2; });
      // decks
      const dkLo = t < T0(8) ? 0 : prog(t, T0(8) + 0.2, 1.4, ease.out), dkUp = t < T0(8) ? 0 : prog(t, T0(8) + 0.8, 1.4, ease.out);
      deckLo.visible = dkLo > 0.01; deckLo.scale.x = Math.max(0.01, dkLo); deckUp.visible = dkUp > 0.01; deckUp.scale.x = Math.max(0.01, dkUp);
      scalePerson.visible = t < T0(4);
      // cars: appear S8, clear out in S11
      const carsOn = t >= T0(8) + 2.0 && t < T0(12);
      const tc = T0(11) + 1.6, span = XD1 - XD0 - 8;
      deckCars.forEach(dc => { if (!carsOn) { dc.c.visible = false; return; }
        const tt = Math.min(t, tc); let s = ((dc.x0 + dc.v * tt) % span + span) % span; if (t > tc) s += dc.v * (t - tc) + 7 * (t - tc) ** 2;
        const x = dc.dirn > 0 ? XD0 + 4 + s : XD1 - 4 - s; dc.c.visible = x > XD0 + 2 && x < XD1 - 2; dc.c.position.set(x, dc.y, dc.z); });
      const closed = t >= tw(/closes/i, 11, T0(11) + 2.0) - 0.3 && t < T0(13);
      signals.forEach(l => (l.material = closed ? sigR : sigG));
      barriers.forEach(b => { b.rotation.x = closed ? -Math.PI / 2 * (1 - prog(t, tw(/closes/i, 11, T0(11) + 2.0) - 0.3, 0.6, ease.out)) : -Math.PI / 2; b.visible = t >= T0(8); });
      // gates swing open in S12
      const gk = t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.5, 1.4, ease.inOut) : 0;
      gates.forEach(g => { g.piv.rotation.y = g.s * gk * 1.35; g.piv.visible = t >= T0(8) && t < T0(13); });
      // water
      let chanOn = false, chanK = 0, upLev = -99, dnLev = -99;
      if (t >= T0(10) && t < T0(11)) { chanOn = true; chanK = clamp((t - T0(10) - 0.6) / 2.2); }
      if (t >= T0(11) && t < T0(12)) { chanOn = true; chanK = 1; upLev = lerp(chanLevel, wHi, prog(t, T0(11) + 1.0, D(11), ease.inOut)); }
      if (t >= T0(12) && t < T0(13)) { upLev = wHi; dnLev = lerp(chanLevel, wHi, prog(t, T0(12) + 1.4, 2.0, ease.inOut)); chanOn = dnLev < chanLevel + 0.3; chanK = 1; }
      wChan.visible = chanOn && chanK > 0.002; wChan.scale.z = Math.max(0.002, chanK);
      showLevel(wU, upLev); showLevel(wD, dnLev);
      waterTex.offset.set(-t * 0.6, 0);
      streaks.forEach(s => { const x = XA + ((s.x0 + s.v * t) % 600 + 600) % 600; let lev = -99;
        if (x < XD0) lev = Math.max(upLev, chanOn && x < XA + chanK * 600 ? chanLevel : -99); else lev = Math.max(dnLev, chanOn && x < XA + chanK * 600 ? chanLevel : -99);
        s.m.visible = lev > -50 && !inside; if (!s.m.visible) return; const cw = chord(lev) - 0.3; s.m.position.set(x, lev + 0.04, -Math.abs(s.zf) * cw); });
      // dimension + length streak (S3)
      const onD = t >= T0(3) && t < T0(4); dimRod.visible = onD && t > tw(/thirteen|13/i, 3, T0(3) + 2.4) - 0.2; dimCaps.forEach(m => (m.visible = dimRod.visible));
      if (dimRod.visible) { const k = prog(t, tw(/thirteen|13/i, 3, T0(3) + 2.4) - 0.2, 0.5, ease.out); const xd = -22; setRod(dimRod, V(xd, Yc - Ro, 0.4), V(xd, lerp(Yc - Ro, Yc + Ro, k) + 0.01, 0.4)); dimCaps[0].position.set(xd, Yc - Ro, 0.4); dimCaps[1].position.set(xd, lerp(Yc - Ro, Yc + Ro, k), 0.4); dimCaps.forEach(m => (m.rotation.y = 0)); }
      lenStreak.visible = onD; if (onD) lenStreak.position.set(-60 + ((t - T0(3)) * 45) % 120, Yc - 2, -2);
      // wash crews (S13) and mud (S13-S14)
      mud.visible = t >= T0(13) && t < T0(15);
      const washing = t >= T0(13) && t < T0(14);
      crews.forEach(cr => { cr.g.visible = washing; cr.stripe.visible = washing; if (!washing) return; const x0 = 6 - cr.n * 1.5, x = x0 + 1.1 * (t - T0(13)); cr.g.position.set(x, yL + 0.1, cr.z); cr.g.rotation.y = 0; cr.g.children[0].position.y = Math.abs(Math.sin(t * 5 + cr.n)) * 0.04;
        const len = Math.max(0.1, x + 1.6 - (x0 - 6)); cr.stripe.scale.x = len; cr.stripe.position.x = (x0 - 6) + len / 2; });
      // Gus (S14)
      const gOn = t >= T0(14) && t < T0(15);
      gusStripe.visible = gOn && t > kickT();
      if (gusStripe.visible) { const x1 = 52 + 0.5 + 1.9, x0 = gusX(t) + 1.9; gusStripe.scale.x = Math.max(0.1, x1 - x0); gusStripe.position.set((x0 + x1) / 2, yL + 0.16, GZ_); }
      // spray particles (crews or Gus)
      spray.forEach(p => { let src = null;
        if (washing) { const cr = crews[p.src % 3]; src = [cr.g.position.x + 1.5, yL + 0.65, cr.z + 0.2, 1]; }
        else if (gOn && t > kickT()) { src = [gusX(t) + 0.7 * 1.42 + 0.55 * 0.7, yL + 0.1 + 0.7 * 0.55, GZ_ - 0.18, 1]; }
        p.m.visible = !!src && (p.src < 3 || washing); if (!p.m.visible) return;
        const u = (p.ph + t * 2.6) % 1; p.m.position.set(src[0] + u * 1.6, src[1] - u * (src[1] - yL - 0.12) + Math.sin(u * 3) * 0.1, src[2] + (p.j - 0.5) * u * 1.1); p.m.scale.setScalar(0.6 + u * 1.2); });
      // lamps glow (inside)
    }

    // ---------- labels ----------
    showAt(lblNoRoom, t, tw(/crowd/i, 1, T0(1) + 2.4), T0(2));
    showAt(lblBypass, t, T0(2) + 0.6, T0(3));
    showAt(lblUp, t, tw(/upstream/i, 2, T0(2) + 2.0), T0(3)); showAt(lblDown, t, tw(/downstream/i, 2, T0(2) + 3.3), T0(3));
    showAt(lblKm, t, tw(/nine|9/i, 3, T0(3) + 0.8), T0(4)); showAt(lbl13, t, tw(/thirteen|13/i, 3, T0(3) + 2.4), T0(4));
    showAt(lblTbm, t, T0(4) + 0.4, T0(5)); showAt(lblCaves, t, tw(/caves/i, 5, T0(5) + 1.6), T0(6)); showAt(lblSlurry, t, tw(/leak/i, 5, T0(5) + 3.2), T0(6));
    showAt(lblEmpty, t, tw(/empty/i, 6, T0(6) + 2.2) - 0.3, T0(7));
    showAt(lblJam, t, tw(/jammed/i, 7, T0(7) + 1.4), T0(8)); showAt(lblMoto, t, tw(/motorway/i, 7, T0(7) + 2.6), T0(8));
    showAt(lblDecks, t, tw(/decks/i, 8, T0(8) + 1.8), T0(9)); showAt(lblWater, t, tw(/water/i, 8, T0(8) + 4.2), T0(9));
    showAt(lblM1, t, tw(/mode/i, 9, T0(9) + 1.0), T0(10)); showAt(lblM2, t, tw(/mode/i, 10, T0(10) + 1.2), T0(11));
    showAt(lblM3, t, tw(/mode/i, 11, T0(11) + 1.0), T0(12));
    showAt(lblGates, t, T0(12) + 0.6, T0(13)); showAt(lblFlood, t, tw(/floods/i, 12, T0(12) + 3.0), T0(13));
    showAt(lbl48, t, tw(/reopens/i, 13, T0(13) + 3.0), T0(14)); showAt(lbl48b, t, tw(/forty/i, 13, T0(13) + 3.8), T0(14));
    showAt(lbl2007, t, tw(/thousand|2007/i, 15, T0(15) + 2.0), T0(16)); showAt(lblFirst, t, tw(/cars/i, 15, T0(15) + 4.0), T0(16));
    showAt(title, t, T0(16) + 0.5, T0(17)); showAt(sub, t, T0(16) + 1.0, T0(17));
    placeSlots(t);

    // ---------- Gus ----------
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(0.7); lance.visible = true;
      const x = gusX(t), k = t - kickT(), sliding = k > 0 && k < 2.6;
      gus.position.set(SX + x, yL + 0.1 + (sliding ? 0 : 0.04 * Math.abs(Math.sin(t * 9))), GZ_);
      gus.rotation.set(sliding ? 0.18 * Math.sin(t * 25) : 0, 0, sliding ? 0.32 : (k < 0 ? 0.08 * Math.sin(t * 3) : 0.1));
      gus.userData.flap(t, sliding);
      lance.rotation.z = sliding ? 0.25 * Math.sin(t * 18) : 0;
    } else if (t >= T0(17) - 0.05) {
      gOn = true; lance.visible = false; gus.scale.setScalar(GS);
      const u = clamp((t - T0(17)) / (END - T0(17))), fc = finCam(u);
      const k = prog(t, T0(17) - 0.05, 0.6, ease.out);
      gus.position.set(GX - lerp(2.5, 0, k), GYF + lerp(2.2, 0, k) + (k > 0.98 ? 0.05 * Math.abs(Math.sin(t * 7)) : 0), GZF);
      const dx = fc.pos[0] - GX, dz = fc.pos[2] - GZF;
      gus.rotation.set(0, Math.atan2(-dz, dx) + 0.4 + 0.08 * Math.sin(t * 2.2) * (k > 0.98), 0);
      { const tf = t - T0(17); gus.userData.flap(t, k < 0.98 || (tf > 1.3 && tf < 1.9)); }
      const side = V(-dz, 0, dx).normalize();
      bubNext.position.set(GX - side.x * 0.9 * GS, GYF + 0.5 * GS, GZF - side.z * 0.9 * GS);
    }
    gus.visible = gOn;
    bubHelp.position.set(SX + gusX(t) + 0.2, yL + 1.35, GZ_ + 0.3); bubWhoa.position.set(SX + gusX(t) + 0.3, yL + 1.4, GZ_ + 0.3);
    showAt(bubHelp, t, T0(14) + 0.4, kickT());
    showAt(bubWhoa, t, kickT() + 0.25, T0(15));
    showAt(bubNext, t, T0(17) + 0.5, 1e9);
  });

  // ====================================================================================
  // CAMERA
  // ====================================================================================
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.2 }));
  const F = (t0, fn, fov) => { shots.push({ t0, fn, fov }); dir.follow(t0, fn, fov); };
  const sx = x => SX + x;
  const wlAt = t => (t < T0(1) ? lerp(-4.6, -2.2, prog(t, 0, T0(1), ease.linear)) : -2.2);
  // S0 hook: skim low along the swelling river in the rain
  F(0, (t, u) => { const z = lerp(260, 130, u); const y = wlAt(t) + 2.2 + 0.25 * Math.sin(t * 2); return { pos: [-9.5 + 3 * u, y, z], look: [4 + 4 * u, y + 0.3 + 2 * u, z - 30] }; }, 62);
  // S1 walls push outward into the crowded banks
  F(T0(1), (t, u) => ({ pos: [lerp(-12, -4, u), lerp(30, 22, u), lerp(-40, -20, u)], look: [lerp(18, 20, u), lerp(4, 6, u), lerp(-80, -70, u)] }), 55);
  // S2 aerial: bypass line under the city
  F(T0(2), (t, u) => ({ pos: [lerp(40, 70, u), lerp(420, 380, u), lerp(390, 360, u)], look: [lerp(70, 80, u), 0, lerp(-10, -20, u)] }), 50);
  // S3 cutaway: bore and person for scale
  F(T0(3), (t, u) => ({ pos: [sx(lerp(-4, -14, u)), Yc + lerp(4, 1, u), lerp(24, 19, u)], look: [sx(lerp(-24, -26, u)), Yc + 0.5, -2] }), 50);
  // S4-S5 boring machines drive apart, then close on the left machine and the caves
  F(T0(4), (t, u) => { const bk = clamp((t - T0(4)) / (T0(6) - T0(4))), bl = MID - 6 - 75 * bk; const k = ease.inOut(clamp((u - 0.38) / 0.4));
    return { pos: [sx(lerp(MID + 10, bl + 16, k)), Yc + lerp(10, 2, k), lerp(70, 26, k)], look: [sx(lerp(MID, bl - 8, k)), Yc + lerp(0, -1.5, k), -2] }; }, 50);
  // S6 inside: fly through the empty tunnel
  F(T0(6), (t, u) => { const x = lerp(-40, 30, u); return { pos: [sx(x), Yc - 2.4 + 0.3 * Math.sin(t * 1.5), 2.2], look: [sx(x + 20), Yc - 1.2, -1.2] }; }, 62);
  // S7 surface: truck past the jammed cars
  F(T0(7), (t, u) => { const x = lerp(120, 150, u); return { pos: [x, lerp(1.6, 4.5, ease.in(u)), 60.1], look: [x + 18, lerp(1.0, 0.5, u), 57.5] }; }, 60);
  // S8 cutaway: decks slide in
  F(T0(8), (t, u) => ({ pos: [sx(lerp(-60, -40, u)), Yc + lerp(2, 0.5, u), lerp(26, 21, u)], look: [sx(lerp(-40, -22, u)), Yc - 0.5, -2] }), 52);
  // S9-S10 cutaway: mode 1 then mode 2 (closer, lower)
  F(T0(9), (t, u) => ({ pos: [sx(lerp(-10, 20, u)), Yc + lerp(1.5, -2.5, ease.inOut(u)), lerp(22, 13, ease.inOut(u))], look: [sx(lerp(6, 34, u)), Yc + lerp(0, -2.8, ease.inOut(u)), -2.5] }), 52);
  // S11 cutaway: cars cleared out, barriers drop
  F(T0(11), (t, u) => ({ pos: [sx(lerp(40, 66, u)), Yc + lerp(0, 1, u), lerp(20, 17, u)], look: [sx(lerp(62, 86, u)), Yc, -2] }), 52);
  // S12 cutaway at the upstream gates: gates swing open, the tunnel floods
  F(T0(12), (t, u) => ({ pos: [sx(lerp(XD0 + 22, XD0 + 12, u)), Yc + lerp(-1, 2, u), lerp(19, 22, u)], look: [sx(lerp(XD0 + 2, XD0 - 2, u)), Yc, -2] }), 54);
  // S13 inside: crews pressure-washing the lower deck
  F(T0(13), (t, u) => { const x = lerp(16, 12, u) + 1.1 * (t - T0(13)); return { pos: [sx(x), yL + lerp(1.9, 1.3, u), lerp(-4.0, -3.4, u)], look: [sx(x - 9), yL + 0.4, 0.8] }; }, 60);
  // S14 Gus: camera ahead of him, chasing as he skids backwards
  F(T0(14), (t, u) => { const g = gusX(t); const k = clamp((t - kickT()) / 1.6); return { pos: [sx(g + lerp(3.0, 4.6, k)), yL + lerp(1.0, 1.3, k), GZ_ + lerp(1.4, 1.0, k)], look: [sx(g - 0.2), yL + 0.55, GZ_] }; }, 54);
  // S15 golden: cars stream into the portal
  F(T0(15), (t, u) => ({ pos: [lerp(PX - 80, PX - 52, u), lerp(2.2, 3.4, u), PZ + lerp(11, 10, u)], look: [PX + 2, lerp(4, 5, u), PZ - 1] }), 56);
  // S16 reveal: fly over the portal toward the skyline
  F(T0(16), (t, u) => ({ pos: [lerp(PX - 90, PX - 40, u), lerp(32, 22, u), lerp(PZ + 50, PZ + 28, u)], look: [lerp(PX + 60, PX + 100, u), lerp(18, 22, u), PZ - 20] }), 54);
  // S17 Gus on the parapet, facing camera; camera glides alongside
  F(T0(17), (t, u) => finCam(u), 50);

  // punches on numbers and punchlines (none in the final shot)
  dir.punch([tw(/crowd/i, 1), tw(/nine|9/i, 3), tw(/thirteen|13/i, 3), tw(/two|2/i, 4), tw(/leak/i, 5), tw(/empty/i, 6), tw(/jammed/i, 7), tw(/decks/i, 8), tw(/one/i, 9), tw(/two/i, 10), tw(/three/i, 11), tw(/floods/i, 12), tw(/forty|48/i, 13), kickT(), tw(/thousand|2007/i, 15), T0(16) + 0.5]
    .filter(x => x != null && x < T0(17) - 1).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tw(/crowd/i, 1, T0(1) + 2.4), T0(2) + 0.6, tw(/nine|9/i, 3, T0(3) + 0.8), tw(/thirteen|13/i, 3, T0(3) + 2.4), T0(4) + 0.4, tw(/caves/i, 5, T0(5) + 1.6), tw(/empty/i, 6, T0(6) + 2.2),
    tw(/jammed/i, 7, T0(7) + 1.4), tw(/decks/i, 8, T0(8) + 1.8), tw(/mode/i, 9, T0(9) + 1), tw(/mode/i, 10, T0(10) + 1.2), tw(/mode/i, 11, T0(11) + 1), T0(12) + 0.6, tw(/forty/i, 13, T0(13) + 3.8),
    T0(14) + 0.4, tw(/thousand|2007/i, 15, T0(15) + 2), T0(16) + 0.5, T0(17) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tHit(), type: 'thud' }, { t: tw(/closes/i, 11, T0(11) + 2) - 0.2, type: 'thud' }, { t: T0(12) + 0.6, type: 'thud' }, { t: kickT() + 0.1, type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  if (DEBUG) console.error('smart-tunnel: built');
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
