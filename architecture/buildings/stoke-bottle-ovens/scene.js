// Bottle ovens of Stoke-on-Trent: how do you fire thousands of plates at once with coal?
// Naive open fire (uneven heat, soot), round brick oven with fire-mouths, saggars stacked in bungs, the bricked-up
// clammins, the bottle-shaped hovel working as a chimney, days of firing then slow cooling, Gus waiting for a
// "biscuit", coal per firing + about 2,000 ovens and a smoky sky, the Clean Air Act 1956, about 47 survivors,
// golden reveal of a yard of ovens, Gus on the yard wall. One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, brickTex, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : END + 1);
  const SN = { hook: 0, naive: 1, problem: 2, oven: 3, flames: 4, saggar: 5, bungs: 6, clammins: 7, hovel: 8, chimney: 9, firing: 10, cool: 11, gag1: 12, gag2: 13, coal: 14, act: 15, today: 16, reveal: 17, follow: 18 };
  renderer.localClippingEnabled = true;
  const DS = THREE.DoubleSide;
  const shadowed = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const occB = [];                                                     // camera no-go boxes [x0,y0,z0,x1,y1,z1]
  const _o = new THREE.Object3D(), _c = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------------- materials ----------------
  const ovenY = new THREE.Plane(V3(0, -1, 0), 100), ovenZ = new THREE.Plane(V3(0, 0, 1), 1000);
  const hovY = new THREE.Plane(V3(0, -1, 0), 100), hovZ = new THREE.Plane(V3(0, 0, 1), 1000);
  const brHov = brickTex(5, [170, 112, 92], 8, 8, 4); brHov.repeat.set(56, 22);
  const brHovIn = brickTex(8, [128, 88, 74], 6, 8, 4); brHovIn.repeat.set(50, 20);
  const brOven = brickTex(6, [176, 120, 96], 8, 8, 4); brOven.repeat.set(36, 11);
  const brIn = brickTex(7, [150, 98, 80], 7, 8, 4); brIn.repeat.set(30, 9);
  const hovMat = new THREE.MeshStandardMaterial({ map: brHov, roughness: 0.95, side: DS, clippingPlanes: [hovY, hovZ], clipShadows: true });
  const hovInMat = new THREE.MeshStandardMaterial({ map: brHovIn, roughness: 0.95, side: DS, clippingPlanes: [hovY, hovZ], clipShadows: true });
  const hovCutMat = new THREE.MeshStandardMaterial({ color: 0xc49a82, roughness: 0.95, side: DS, clippingPlanes: [hovY], clipShadows: true });
  const ovenMat = new THREE.MeshStandardMaterial({ map: brOven, roughness: 0.95, side: DS, clippingPlanes: [ovenY, ovenZ], clipShadows: true });
  const ovenInMat = new THREE.MeshStandardMaterial({ map: brIn, roughness: 0.95, side: DS, emissive: 0xff6a20, emissiveMap: brIn, emissiveIntensity: 0, clippingPlanes: [ovenY, ovenZ], clipShadows: true });
  const ovenCutMat = new THREE.MeshStandardMaterial({ color: 0xd0a68c, roughness: 0.95, side: DS, clippingPlanes: [ovenY], clipShadows: true });
  const brMouth = brickTex(6, [176, 120, 96], 8, 8, 4); brMouth.repeat.set(1.5, 1.6);
  const mouthMat = new THREE.MeshStandardMaterial({ map: brMouth, roughness: 0.95, clippingPlanes: [ovenY, ovenZ], clipShadows: true });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x2a1e19, clippingPlanes: [ovenY, ovenZ] });
  const hovDoorMat = new THREE.MeshStandardMaterial({ color: 0x2e2420, roughness: 1, clippingPlanes: [hovY, hovZ] });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 0.7, metalness: 0.3, clippingPlanes: [hovY, hovZ] });
  const fieldBrick = brickTex(9, [166, 112, 94], 7, 8, 4); fieldBrick.repeat.set(40, 16);
  const fieldMat = new THREE.MeshStandardMaterial({ map: fieldBrick, roughness: 0.95 });
  const sagMat = new THREE.MeshStandardMaterial({ color: 0xc9a487, roughness: 1, clippingPlanes: [ovenZ] });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });

  // ---------------- profiles ----------------
  const ovenOutP = [[4.1, 0], [4.15, 2.5], [4.15, 4.8], [3.85, 5.8], [3.1, 6.6], [2.0, 7.2], [1.05, 7.45], [0.9, 7.6]];
  const ovenInP = [[3.4, 0], [3.45, 2.5], [3.45, 4.7], [3.15, 5.5], [2.5, 6.1], [1.6, 6.6], [0.9, 6.85]];
  const hovOutP = [[7.6, 0], [7.8, 2.5], [7.8, 5.2], [7.4, 7.8], [6.4, 10.2], [4.9, 12.5], [3.5, 14.5], [2.5, 16.3], [2.05, 17.8], [2.05, 18.5], [2.35, 18.7], [2.35, 19.1]];
  const hovInP = [[7.15, 0], [7.35, 2.5], [7.35, 5.2], [6.95, 7.8], [5.95, 10.1], [4.5, 12.3], [3.1, 14.3], [2.1, 16.1], [1.65, 17.7], [1.65, 19.1]];
  const HOVH = 19.1, OVH = 7.6;
  const rAt = (P, y) => { if (y <= P[0][1]) return P[0][0]; for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return lerp(r0, r1, (y - y0) / Math.max(1e-6, y1 - y0)); } return P[P.length - 1][0]; };
  const lathe = (P, seg = 48) => new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  function cutFaces(parent, outP, inP, mat) {
    const sh = new THREE.Shape(); outP.forEach(([r, y], i) => i ? sh.lineTo(r, y) : sh.moveTo(r, y)); [...inP].reverse().forEach(([r, y]) => sh.lineTo(r, y)); sh.closePath();
    const g = new THREE.ShapeGeometry(sh), grp = new THREE.Group();
    for (const s of [1, -1]) { const m = shadowed(new THREE.Mesh(g, mat)); m.scale.x = s; grp.add(m); }
    parent.add(grp); return grp;
  }

  // ---------------- ground, streets, town ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: 0x8d8884, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const cobTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(41); g.fillStyle = 'rgb(104,96,88)'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < w; x += 16) { const v = 136 + r() * 26; g.fillStyle = `rgb(${v},${v - 8},${v - 16})`; g.fillRect(x + 1, y + 1, 14, 14); } });
  cobTex.repeat.set(64, 56);
  const yardMat = new THREE.MeshStandardMaterial({ map: cobTex, color: 0xd8cfc2, roughness: 1 });
  meshBox(scene, new THREE.BoxGeometry(84, 0.1, 74), yardMat, [0, 0.05, 11], false);
  const houseTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,40,50,0.28)';
    for (const y of [14, 50]) for (const x of [22, 74]) g.fillRect(x, y, 26, 26);
    g.fillRect(22, 90, 26, 26); g.fillStyle = 'rgba(40,30,30,0.34)'; g.fillRect(76, 88, 22, 40);
  });
  const houseMat = new THREE.MeshStandardMaterial({ map: houseTex, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x6b6766, roughness: 0.95 });
  const hCols = [0xb57d68, 0xab7262, 0xc08c74, 0xa47868, 0xb98f7e, 0xa86f5e];
  const houses = [], ranges = [], fieldOvens = [];
  const rT = rng(12);
  const BX = V3(-100, 0, -100);                                       // waste ground: the hook vortex + the naive fire
  for (let cx = -500; cx <= 500; cx += 100) for (let cz = -500; cz <= 500; cz += 100) {
    if (cx === 0 && cz === 0) continue;
    const works = !(cx === BX.x && cz === BX.z) && rT() < 0.58;
    const x0 = cx - 42, x1 = cx + 42, z0 = cz - 42, z1 = cz + 42;
    if (works) {
      ranges.push({ x: cx, z: z1 - 4, w: 84, d: 8, h: 8 + rT() * 2 }, { x: x0 + 4, z: cz - 4, w: 8, d: 68, h: 7 + rT() * 2 }, { x: x1 - 4, z: cz - 4, w: 8, d: 68, h: 7 + rT() * 2 });
      const n = 2 + Math.floor(rT() * 3), spots = [[-18, -12], [16, -10], [-14, 18], [18, 20], [0, 4]];
      for (let k = 0; k < n; k++) { const [dx, dz] = spots[(k + Math.floor(rT() * 5)) % 5]; if (fieldOvens.some(o => Math.hypot(o.x - cx - dx, o.z - cz - dz) < 15)) continue; fieldOvens.push({ x: cx + dx + rT() * 3, z: cz + dz + rT() * 3, s: 0.85 + rT() * 0.25 }); }
    } else {
      // terraced streets: rows of houses along the block edges + one row through the middle
      for (const [sx, sz, dx, dz] of (cx === BX.x && cz === BX.z) ? [[x0, z0 + 5, 1, 0], [x0, z1 - 5, 1, 0]] : [[x0, z0 + 5, 1, 0], [x0, z1 - 5, 1, 0], [x0, cz, 1, 0]]) {
        for (let s = 0; s < 84; ) { const w = 5 + rT() * 1.5, h = 7 + rT() * 2; houses.push({ x: sx + dx * (s + w / 2), z: sz + dz * (s + w / 2), w: dx ? w : 9, d: dx ? 9 : w, h, c: hCols[houses.length % hCols.length] }); s += w; }
      }
    }
  }
  // hero block: works ranges round a cobbled yard, a low front wall with a gateway
  ranges.push({ x: 0, z: 44, w: 84, d: 8, h: 9 }, { x: -38, z: 11, w: 8, d: 58, h: 8 }, { x: 38, z: 11, w: 8, d: 58, h: 8 });
  instBoxes(scene, houseMat, houses.map(o => ({ p: [o.x, o.h / 2, o.z], s: [o.w - 0.15, o.h, o.d], c: o.c })));
  instBoxes(scene, roofMat, houses.map(o => ({ p: [o.x, o.h + 0.6, o.z], s: [o.w, 1.2, o.d * 0.8] })), false);
  const rangeTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,36,40,0.30)'; for (const y of [18, 74]) for (let x = 8; x < w; x += 30) g.fillRect(x, y, 18, 28); });
  rangeTex.repeat.set(1, 1);
  instBoxes(scene, new THREE.MeshStandardMaterial({ map: rangeTex, roughness: 0.92 }), ranges.map((o, i) => ({ p: [o.x, o.h / 2, o.z], s: [o.w, o.h, o.d], c: [0xb27a64, 0xa87260, 0xbb8670][i % 3] })));
  instBoxes(scene, roofMat, ranges.map(o => ({ p: [o.x, o.h + 0.35, o.z], s: [o.w + 0.3, 0.7, o.d + 0.3] })), false);
  houses.forEach(o => occB.push([o.x - o.w / 2 - 0.6, -10, o.z - o.d / 2 - 0.6, o.x + o.w / 2 + 0.6, o.h + 2, o.z + o.d / 2 + 0.6]));
  ranges.forEach(o => occB.push([o.x - o.w / 2 - 0.6, -10, o.z - o.d / 2 - 0.6, o.x + o.w / 2 + 0.6, o.h + 1.5, o.z + o.d / 2 + 0.6]));
  // front wall with coping + gate piers
  const WALLZ = -26, WALLH = 1.0;
  const wallTex = brickTex(13, [170, 110, 90], 7, 4, 4); wallTex.repeat.set(12, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 });
  for (const [a, b] of [[-42, -4], [4, 42]]) {
    meshBox(scene, new THREE.BoxGeometry(b - a, WALLH, 0.5), wallMat, [(a + b) / 2, WALLH / 2, WALLZ]);
    kit.box(scene, [b - a + 0.1, 0.1, 0.62], 0xbcae9c, [(a + b) / 2, WALLH, WALLZ]);
    occB.push([a - 0.3, -10, WALLZ - 0.5, b + 0.3, WALLH + 0.6, WALLZ + 0.5]);
  }
  for (const x of [-4.4, 4.4]) { kit.box(scene, [0.9, 2.2, 0.9], 0x9a6a58, [x, 0, WALLZ]); occB.push([x - 0.7, -10, WALLZ - 0.7, x + 0.7, 2.6, WALLZ + 0.7]); }
  // field bottle ovens (instanced) + the yard's own cluster
  const fieldGeo = lathe(hovOutP, 18);
  const fieldIM = new THREE.InstancedMesh(fieldGeo, fieldMat, fieldOvens.length); fieldIM.castShadow = true; fieldIM.receiveShadow = true; fieldIM.frustumCulled = false; scene.add(fieldIM);
  const rS = rng(77); fieldOvens.forEach((o, i) => { o.keep = rS() < 0.07; o.ph = rS(); });
  const setField = t => {
    fieldOvens.forEach((o, i) => {
      const k = o.keep ? 1 : 1 - prog(t, T0(SN.today) + 0.15 + o.ph * 1.2, 0.5, ease.in);
      o.k = k;
      if (k < 0.01) { fieldIM.setMatrixAt(i, ZERO); return; }
      _o.position.set(o.x, 0, o.z); _o.rotation.set(0, o.ph * 6, 0); _o.scale.set(o.s, o.s * k, o.s); _o.updateMatrix(); fieldIM.setMatrixAt(i, _o.matrix);
    });
    fieldIM.instanceMatrix.needsUpdate = true;
  };
  setField(0);
  const clusterGeo = lathe(hovOutP, 40);
  const cluster = [[-20, 16, 0.92], [20, 14, 1.0], [2, 31, 0.86]].map(([x, z, s]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    shadowed(g.add(new THREE.Mesh(clusterGeo, fieldMat)) && g.children[0]);
    for (const y of [2.4, 4.8, 7.2]) { const b = new THREE.Mesh(new THREE.TorusGeometry(rAt(hovOutP, y) + 0.03, 0.06, 5, 40), kit.mat(0x4a4440)); b.rotation.x = Math.PI / 2; b.position.y = y; g.add(b); }
    const dr = kit.box(g, [1.4, 2.4, 0.4], 0x2e2420, [0, 0, -7.65]);
    return { g, x, z, s };
  });

  // ---------------- the hero oven + hovel ----------------
  const hero = new THREE.Group(); scene.add(hero);
  const ovenG = new THREE.Group(); hero.add(ovenG);
  shadowed(ovenG.add(new THREE.Mesh(lathe(ovenOutP), ovenMat)) && ovenG.children[0]);
  const ovenIn = shadowed(new THREE.Mesh(lathe(ovenInP), ovenInMat)); ovenG.add(ovenIn);
  const ovenCut = cutFaces(ovenG, ovenOutP, ovenInP, ovenCutMat);
  { const fl = new THREE.Mesh(new THREE.CircleGeometry(3.42, 40), new THREE.MeshStandardMaterial({ color: 0x9a7a66, roughness: 1, clippingPlanes: [ovenZ] })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.11; fl.receiveShadow = true; ovenG.add(fl); }
  // fire-mouths (8) round the base, glowing faces
  const NM = 8, mouthA = k => Math.PI / 8 + k * Math.PI / 4;
  const mouths = [];
  for (let k = 0; k < NM; k++) {
    const a = mouthA(k), g = new THREE.Group(); g.position.set(Math.sin(a) * 4.45, 0, Math.cos(a) * 4.45); g.rotation.y = a; ovenG.add(g);
    const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 0.9), mouthMat)); b.position.y = 0.62; g.add(b);
    const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.525, 0.525, 0.9, 12, 1, false, -Math.PI / 2, Math.PI), mouthMat)); cap.rotation.x = Math.PI / 2; cap.position.set(0, 1.0, 0); g.add(cap);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ color: 0x2a1e19, clippingPlanes: [ovenZ] })); face.position.set(0, 0.48, 0.46); g.add(face);
    mouths.push({ g, face, a });
  }
  // the doorway (clammins) facing -z
  const DOORZ = -4.16;
  const doorPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.15), darkMat); doorPanel.position.set(0, 1.1, DOORZ); doorPanel.rotation.y = Math.PI; ovenG.add(doorPanel);
  { const arch = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 0.3), ovenMat)); arch.position.set(0, 2.25, DOORZ - 0.05); ovenG.add(arch); }
  const BRW = 0.27, BRH = 0.088, BCOLS = 5, BROWS = 24, SPY = 13 * BCOLS + 2;
  const clamIM = new THREE.InstancedMesh(new THREE.BoxGeometry(BRW - 0.012, BRH - 0.012, 0.14), new THREE.MeshStandardMaterial({ color: 0xb98a72, roughness: 0.95, clippingPlanes: [ovenZ] }), BCOLS * BROWS);
  clamIM.castShadow = true; clamIM.frustumCulled = false; ovenG.add(clamIM);
  const spyGlow = new THREE.Mesh(new THREE.PlaneGeometry(BRW * 0.8, BRH * 0.8), new THREE.MeshBasicMaterial({ color: 0xffa040 })); spyGlow.rotation.y = Math.PI; ovenG.add(spyGlow);
  const brickPos = i => { const row = Math.floor(i / BCOLS), col = i % BCOLS; return [(col - 2) * BRW + (row % 2 ? 0.04 : -0.04), 0.06 + row * BRH + BRH / 2, DOORZ - 0.08]; };
  { const p = brickPos(SPY); spyGlow.position.set(p[0], p[1], DOORZ - 0.02); }
  const setBricks = n => { for (let i = 0; i < BCOLS * BROWS; i++) { if (i >= n || i === SPY) { clamIM.setMatrixAt(i, ZERO); continue; } const p = brickPos(i); _o.position.set(...p); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); clamIM.setMatrixAt(i, _o.matrix); } clamIM.instanceMatrix.needsUpdate = true; };
  // flame tongues inside the oven
  const flameMats = [new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.85, clippingPlanes: [ovenZ] }), new THREE.MeshBasicMaterial({ color: 0xff7a26, transparent: true, opacity: 0.85, clippingPlanes: [ovenZ] })];
  const flames = [];
  for (let k = 0; k < NM; k++) for (let j = 0; j < 3; j++) {
    const a = mouthA(k) + (j - 1) * 0.11, m = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1, 7).translate(0, 0.5, 0), flameMats[j % 2]);
    m.position.set(Math.sin(a) * 3.15, 0.15, Math.cos(a) * 3.15); m.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25); ovenG.add(m); flames.push({ m, k, j });
  }
  const ovenLight = new THREE.PointLight(0xff8a3a, 0, 14, 1.5); ovenLight.position.set(0, 2.5, 1); ovenG.add(ovenLight);

  // hovel
  const hovG = new THREE.Group(); hero.add(hovG);
  shadowed(hovG.add(new THREE.Mesh(lathe(hovOutP, 56), hovMat)) && hovG.children[0]);
  shadowed(hovG.add(new THREE.Mesh(lathe(hovInP, 56), hovInMat)) && hovG.children[1]);
  const hovCut = cutFaces(hovG, hovOutP, hovInP, hovCutMat);
  for (const y of [2.4, 4.8, 7.2]) { const b = new THREE.Mesh(new THREE.TorusGeometry(rAt(hovOutP, y) + 0.03, 0.06, 5, 56), bandMat); b.rotation.x = Math.PI / 2; b.position.y = y; hovG.add(b); }
  for (const a of [Math.PI, Math.PI / 2, -Math.PI / 2]) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 0.5), hovDoorMat); d.position.set(Math.sin(a) * 7.62, 1.25, Math.cos(a) * 7.62); d.rotation.y = a; hovG.add(d); }

  // ---------------- saggars ----------------
  const bungs = [];
  for (let x = -3.0; x <= 3.01; x += 0.58) for (let z = -3.0; z <= 3.01; z += 0.58) { const r = Math.hypot(x, z); if (r < 2.95 && r > 0.45) bungs.push([x, z]); }
  bungs.sort((a, b) => (b[1] - a[1]) || (a[0] - b[0]));               // back rows first, so the front fills last
  const NSL = 12, SAGH = 0.3, NSG = bungs.length * NSL;
  const sagGeo = new THREE.CylinderGeometry(0.27, 0.27, SAGH - 0.015, 14);
  const sagIM = new THREE.InstancedMesh(sagGeo, sagMat, NSG); sagIM.castShadow = true; sagIM.receiveShadow = true; sagIM.frustumCulled = false; ovenG.add(sagIM);
  const sagCols = [0xc9a487, 0xbf9a7e, 0xd2ae90]; for (let i = 0; i < NSG; i++) sagIM.setColorAt(i, _c.set(sagCols[(i * 7) % 3]));
  const setSaggars = (t, t0, dur) => {
    for (let b = 0; b < bungs.length; b++) for (let l = 0; l < NSL; l++) {
      const i = b * NSL + l, k = t0 == null ? 1 : prog(t, t0 + (b / bungs.length) * dur + l * 0.02, 0.22, ease.back);
      if (k < 0.01) { sagIM.setMatrixAt(i, ZERO); continue; }
      _o.position.set(bungs[b][0], 0.12 + l * SAGH + SAGH / 2 + (1 - Math.min(1, k)) * 0.6, bungs[b][1]); _o.rotation.set(0, 0, 0); _o.scale.setScalar(Math.max(0.01, k)); _o.updateMatrix(); sagIM.setMatrixAt(i, _o.matrix);
    }
    sagIM.instanceMatrix.needsUpdate = true;
  };
  // the demo plate + saggar (S5)
  const PL = V3(0.85, 0.12, 0.95), SG = V3(0.15, 0.12, 1.15);
  const plateGeo = new THREE.CylinderGeometry(0.13, 0.095, 0.022, 24);
  const demoPlate = new THREE.Group(); demoPlate.scale.setScalar(1.6); scene.add(demoPlate);
  const dpm = shadowed(new THREE.Mesh(plateGeo, kit.mat(0xf3ecdc, { roughness: 0.3 }))); dpm.position.y = 0.011; demoPlate.add(dpm);
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.006, 4, 28), kit.mat(0x7f9bc0)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.023; demoPlate.add(rim); }
  const NASH = 46, ashIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.004, 0.014), kit.mat(0x4a4642), NASH); ashIM.frustumCulled = false; demoPlate.add(ashIM);
  const rA = rng(23), ash = []; for (let n = 0; n < NASH; n++) { const a = rA() * 6.283, r = Math.sqrt(rA()) * 0.1; ash.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, t: rA(), sp: rA() }); }
  const demoSag = new THREE.Group(); demoSag.position.copy(SG); scene.add(demoSag);
  { const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.3, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xc9a487, roughness: 1, side: DS }))); w.position.y = 0.15; demoSag.add(w);
    const bt = new THREE.Mesh(new THREE.CircleGeometry(0.27, 28), kit.mat(0xb8957a)); bt.rotation.x = -Math.PI / 2; bt.position.y = 0.02; demoSag.add(bt); }
  const lid = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.035, 28), kit.mat(0xc19c80))); demoSag.add(lid);
  // floating ash in the oven air (S5)
  const NFA = 70, faIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.006, 0.02), kit.mat(0x5a5450), NFA); faIM.frustumCulled = false; scene.add(faIM);
  const fa = []; for (let n = 0; n < NFA; n++) fa.push({ x: PL.x + (rA() - 0.5) * 1.6, z: PL.z + (rA() - 0.2) * 1.2, ph: rA(), sp: 0.15 + rA() * 0.2 });

  // ---------------- hook vortex + naive fire (waste ground) ----------------
  const naive = new THREE.Group(); naive.position.copy(BX); scene.add(naive);
  meshBox(naive, new THREE.CylinderGeometry(14, 14, 0.06, 40), new THREE.MeshStandardMaterial({ color: 0x7c7670, roughness: 1 }), [0, 0.03, 0], false);
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.7, flatShading: true });
  const rC = rng(31);
  const bigCoal = new THREE.Group(); naive.add(bigCoal);
  for (let n = 0; n < 40; n++) { const a = rC() * 6.28, r = Math.sqrt(rC()) * 1.1, m = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + rC() * 0.12, 0), coalMat)); m.position.set(Math.cos(a) * r, 0.1 + (1.1 - r) * 0.45 + rC() * 0.1, Math.sin(a) * r); m.rotation.set(rC() * 3, rC() * 3, 0); bigCoal.add(m); }
  const bigFl = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1, 7).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: n % 2 ? 0xffc050 : 0xff7a26 })); const a = n * 0.52; m.position.set(Math.cos(a) * 0.45 * (n % 3) / 2, 0.45, Math.sin(a) * 0.45 * (n % 3) / 2); bigCoal.add(m); bigFl.push(m); }
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 22, 1.4); fireLight.position.set(0, 1.4, 0); naive.add(fireLight);
  const NPL = 380, vortex = [], rV = rng(55);
  for (let n = 0; n < NPL; n++) { const band = rV() < 0.62; vortex.push({ r: band ? 1.6 + rV() * 2.9 : 7.7 + rV() * 2.8, a: rV() * 6.283, y: rV() * 17, vy: 2.2 + rV() * 2.6, w: 0, tilt: rV() * 6, sp: 2 + rV() * 5 }); }
  vortex.forEach(p => { p.w = -(1.3 + 3.2 / p.r); });
  const vortexIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.32, 0.05, 18), plateMat, NPL); vortexIM.castShadow = false; vortexIM.frustumCulled = false; scene.add(vortexIM);
  for (let n = 0; n < NPL; n++) vortexIM.setColorAt(n, _c.set([0xf6f0e2, 0xeee6d2, 0xdfe6f0, 0xf2e2cc][n % 4]));
  // small open fire with plates leaning round it
  const smallFire = new THREE.Group(); naive.add(smallFire);
  for (let n = 0; n < 14; n++) { const a = rC() * 6.28, r = Math.sqrt(rC()) * 0.22; const m = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 + rC() * 0.04, 0), coalMat)); m.position.set(Math.cos(a) * r, 0.07 + (0.22 - r) * 0.3, Math.sin(a) * r); smallFire.add(m); }
  const smFl = []; for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.06, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: n % 2 ? 0xffc050 : 0xff7a26 })); const a = n * 0.7, r = 0.04 + (n % 3) * 0.05; m.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r); smallFire.add(m); smFl.push(m); }
  const NRP = 16, ringIM = new THREE.InstancedMesh(plateGeo, plateMat, NRP); ringIM.castShadow = true; ringIM.frustumCulled = false; smallFire.add(ringIM);
  for (let n = 0; n < NRP; n++) { const a = n / NRP * 6.283; _o.position.set(Math.cos(a) * 0.52, 0.125, Math.sin(a) * 0.52); _o.rotation.set(0, 0, 0); _o.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(-Math.cos(a) * 0.93, 0.36, -Math.sin(a) * 0.93).normalize()); _o.scale.setScalar(1); _o.updateMatrix(); ringIM.setMatrixAt(n, _o.matrix); }
  const NSP = 40, smIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x55504c, transparent: true, opacity: 0.55, depthWrite: false }), NSP); smIM.frustumCulled = false; naive.add(smIM);
  // a few onlookers at the waste ground
  for (const [x, z, c] of [[-6, 5, 0x6f8fb0], [5.5, 6.5, 0x9a7a5a], [7, -3.5, 0x6f8a6a]]) { const p = kit.person(naive, [x, 0, z]); p.children[0].material = kit.mat(c); p.lookAt(BX.x, 0, BX.z); }

  // ---------------- big smoke (all ovens) ----------------
  const smokeSrc = [{ x: 0, z: 0, s: 1 }, ...cluster.map(c => ({ x: c.x, z: c.z, s: c.s })), ...fieldOvens.map(o => ({ x: o.x, z: o.z, s: o.s, f: o }))];
  const PPS = 4, NBS = smokeSrc.length * PPS;
  const bsIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x625c57, transparent: true, opacity: 0.5, depthWrite: false }), NBS); bsIM.frustumCulled = false; scene.add(bsIM);
  const rB = rng(91), bsPh = []; for (let n = 0; n < NBS; n++) bsPh.push(rB());
  function setBigSmoke(t, dens) {
    bsIM.visible = dens > 0.01; if (!bsIM.visible) return;
    smokeSrc.forEach((src, si) => {
      for (let j = 0; j < PPS; j++) {
        const i = si * PPS + j, a = ((t * 0.09 + j / PPS + bsPh[i]) % 1), d = dens * (src.f ? src.f.k ?? 1 : 1);
        if (d < 0.02) { bsIM.setMatrixAt(i, ZERO); continue; }
        _o.position.set(src.x + a * 26 * src.s, HOVH * src.s + 0.5 + a * 20, src.z + Math.sin(a * 4 + i) * 2.5); _o.rotation.set(i, i * 0.7, 0); _o.scale.setScalar((1.6 + a * 6.5) * src.s * d); _o.updateMatrix(); bsIM.setMatrixAt(i, _o.matrix);
      }
    });
    bsIM.instanceMatrix.needsUpdate = true;
  }
  // coal heap for "fifteen tons"
  const heap = new THREE.Group(); heap.position.set(13, 0, -13); scene.add(heap);
  shadowed(heap.add(new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.6, 14), coalMat)) && heap.children[0]); heap.children[0].position.y = 1.3;
  for (let n = 0; n < 40; n++) { const a = rC() * 6.28, r = 2.4 + rC() * 1.4, m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15 + rC() * 0.15, 0), coalMat); m.position.set(Math.cos(a) * r, 0.12 + Math.max(0, 3.4 - r) * 0.7, Math.sin(a) * r); heap.add(m); }
  const barrow = new THREE.Group(); scene.add(barrow);
  kit.box(barrow, [1.2, 0.4, 0.7], 0x6e5440, [0, 0.35, 0]); kit.box(barrow, [0.06, 0.06, 1.6], 0x4a3a2a, [-0.3, 0.5, 0]).rotation.y = Math.PI / 2;
  { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 12), kit.mat(0x333333)); wh.rotation.x = Math.PI / 2; wh.position.set(0.7, 0.25, 0); barrow.add(wh); }
  const barrowCoal = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.35, 8), coalMat); barrowCoal.position.set(0, 0.72, 0); barrow.add(barrowCoal);

  // ---------------- people ----------------
  const firemen = [5 * Math.PI / 8, 7 * Math.PI / 8, 9 * Math.PI / 8, 11 * Math.PI / 8].map((a, k) => {
    const p = kit.person(scene, [Math.sin(a) * 5.95, 0, Math.cos(a) * 5.95]); p.children[0].material = kit.mat([0x5f6f80, 0x6e5a4a, 0x5a6a58, 0x705e6a][k]);
    p.rotation.y = a + Math.PI;                                        // faces the mouth
    const sh = new THREE.Group(); sh.position.set(0, 0.95, 0.25); p.add(sh);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 5), kit.mat(0x8a6a4a)); hd.rotation.x = Math.PI / 2 - 0.55; hd.position.set(0.18, -0.15, 0.35); sh.add(hd);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.3), kit.mat(0x55585e, { metalness: 0.4 })); bl.position.set(0.18, -0.48, 0.88); bl.rotation.x = -0.4; sh.add(bl);
    const lump = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), coalMat); scene.add(lump);
    const pile = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 8), coalMat)); pile.position.set(Math.sin(a + 0.16) * 6.7, 0.22, Math.cos(a + 0.16) * 6.7); scene.add(pile);
    return { p, sh, a, lump, pile, ph: k * 0.37 };
  });
  const shelter = [1.25, -1.3, 1.5].map((a, k) => { const p = kit.person(scene, [Math.sin(a) * 6.1, 0, Math.cos(a) * 6.1]); p.children[0].material = kit.mat([0x7a6a5a, 0x5f7f9a, 0x8a6a6a][k]); p.rotation.y = a + Math.PI / 2; return { p, a, k }; });
  const placer = kit.person(scene, [0, 0, 0]); placer.children[0].material = kit.mat(0x6a5a4a);
  const placerPlate = new THREE.Mesh(plateGeo, kit.mat(0xe9dcc6, { roughness: 0.9 })); scene.add(placerPlate);
  const yardFolk = [];
  { const rW = rng(44); for (let n = 0; n < 9; n++) { const p = kit.person(scene, [0, 0.1, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0x9a7a5a, 0x5f9a74, 0x8a6a6a, 0x5f6f80][n % 5]); yardFolk.push({ p, x0: -28 + rW() * 56, z: [-18.5, -20, -21.5, -19, -22][n % 5] + rW() * 1.5, v: (rW() < 0.5 ? -1 : 1) * (0.9 + rW() * 0.4), ph: rW() * 6 }); } }
  // stacks of spare saggars in the yard
  { const st = []; for (const [x, z] of [[-26, -8], [-27.2, -8], [-26.6, -9.1], [26, -6], [27.2, -6]]) for (let l = 0; l < 6; l++) st.push({ p: [x, 0.1 + l * 0.3 + 0.15, z], s: [0.54, 0.28, 0.54] }); instBoxes(scene, kit.mat(0xc9a487), st, true, new THREE.CylinderGeometry(0.5, 0.5, 1, 12)); }
  occB.push([-28, -10, -10, -25, 2.5, -7], [25, -10, -7, 28, 2.5, -5], [9, -10, -17, 17, 3.2, -9]);
  // modern cars on the front street (present day only)
  const cars = [[10, -33, 0], [19, -33, 2], [-22, -36, 4], [-33, -33, 1]].map(([x, z, c]) => kit.car(scene, [x, 0, z], style.PALETTE.cars[c], 0));

  // ---------------- Gus ----------------
  const GS = 0.45, GSE = 0.52;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const napkin = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.26, 0); sh.lineTo(0.26, 0); sh.lineTo(0, -0.42); sh.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0xffffff, side: DS, roughness: 0.8 })); m.rotation.y = Math.PI / 2; m.position.set(0.84, 1.02, 0); m.rotation.z = 0; return m; })();
  gus.add(napkin);
  const GZ = V3(0.5, 0.1, -5.45), GIN = V3(2.6, 0.1, -6.2), PLT = V3(0.5, 0.1, -4.86);
  const GF = V3(-10, WALLH + 0.1, WALLZ);

  // ---------------- HUD ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', ORG = '#ff9a5c', WRM = '#ffe9c2', BLU = '#9fe0ff', GRN = '#b8f28a';
  const wn = {
    thousands: wAt(/^thousand/i, 0, 1.0), coal: wAt(/^coal/i, 0, T1(0) - 0.5),
    open: wAt(/^open/i, 1, T1(1) - 0.8),
    scorch: wAt(/^scorch/i, 2, T0(2) + 1.6), smudge: wAt(/^smudge/i, 2, T1(2) - 1.0),
    round: wAt(/^round/i, 3, T0(3) + 1.2), mouths: wAt(/mouth/i, 3, T1(3) - 1.2),
    sides: wAt(/^sides/i, 4, T1(4) - 0.5),
    ash: wAt(/^ash/i, 5, T0(5) + 0.7), piece: wAt(/^piece/i, 5, T0(5) + 2.4), saggar: wAt(/^sag/i, 5, T1(5) - 0.5),
    dozen: wAt(/^dozen/i, 6, T0(6) + 1.8), thousand: wAt(/^thousand/i, 6, T1(6) - 0.9),
    brick: wAt(/^brick/i, 7, T0(7) + 0.5), clammins: wAt(/^cla/i, 7, T0(7) + 1.6), spy: wAt(/^spy/i, 7, T1(7) - 0.5),
    bottle: wAt(/^bottle/i, 8, T0(8) + 2.6), hovel: wAt(/^hovel/i, 8, T1(8) - 0.4),
    chimney: wAt(/^chimney/i, 9, T0(9) + 0.8), shelters: wAt(/^shelter/i, 9, T1(9) - 1.0),
    days: wAt(/^days/i, 10, T0(10) + 3.0), twelve: wAt(/^(twelve|1200|1,200)/i, 10, T1(10) - 1.2),
    cools: wAt(/^cool/i, 11, T0(11) + 0.4), more: wAt(/^more/i, 11, T0(11) + 1.8),
    biscuit: wAt(/^biscuit/i, 12, T0(12) + 2.2), napkin: wAt(/^napkin/i, 12, T1(12) - 0.5),
    plate: wAt(/^plate/i, 13, T0(13) + 1.2), impressed: wAt(/^impress/i, 13, T1(13) - 0.6),
    fifteen: wAt(/^(fifteen|15)/i, 14, T0(14) + 1.8), reportedly: wAt(/^reported/i, 14, T0(14) + 3.8), dark: wAt(/^dark/i, 14, T1(14) - 0.4),
    act: wAt(/^act/i, 15, T0(15) + 2.0), y1956: wAt(/^(1956|nineteen)/i, 15, T0(15) + 2.4), ended: wAt(/^ended/i, 15, T1(15) - 1.0),
    n47: wAt(/^(47|forty)/i, 16, T0(16) + 1.0), protected: wAt(/^protect/i, 16, T1(16) - 0.6),
  };
  Hh(lbl('THOUSANDS OF PLATES', YEL), wn.thousands - 0.1, T0(1), 0, YA, 0.1);
  Hh(lbl('JUST COAL', ORG), wn.coal - 0.15, T0(1), 0, YB, 0.11);
  Hh(lbl('OPEN FIRE?', WRM), wn.open - 0.15, T0(2), 0, YA, 0.12);
  Hh(lbl('UNEVEN HEAT', ORG), wn.scorch - 0.1, T0(3), 0, YA, 0.12);
  Hh(lbl('SOOT ON THE GLAZE', WRM), wn.smudge - 0.1, T0(3), 0, YB, 0.1);
  Hh(lbl('ROUND BRICK OVEN', YEL), wn.round - 0.1, T0(4), 0, YA, 0.1);
  Hh(lbl('FIRE-MOUTHS', ORG), wn.mouths - 0.1, T0(4), 0, YB, 0.12);
  Hh(lbl('HEAT FROM ALL SIDES', ORG), wn.sides - 0.6, T0(5), 0, YA, 0.1);
  Hh(lbl('ASH!', WRM), wn.ash - 0.1, wn.piece, 0, YA, 0.13);
  Hh(lbl('SAGGAR', YEL), wn.saggar - 0.1, T0(6), 0, YA, 0.13);
  Hh(lbl('12 HIGH', YEL), wn.dozen - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('1,000+ SAGGARS', ORG), wn.thousand - 0.1, T0(7), 0, YB, 0.11);
  Hh(lbl('THE CLAMMINS', YEL), wn.clammins - 0.1, T0(8), 0, YA, 0.12);
  Hh(lbl('+ SPYHOLE', ORG), wn.spy - 0.1, T0(8), 0, YB, 0.11);
  Hh(lbl('BOTTLE-SHAPED', WRM), wn.bottle - 0.1, T0(9), 0, YB, 0.11);
  Hh(lbl('THE HOVEL', YEL), wn.hovel - 0.1, T0(9), 0, YA, 0.13);
  Hh(lbl('WORKS LIKE A CHIMNEY', BLU), wn.chimney - 0.2, T0(10), 0, YA, 0.09);
  Hh(lbl('+ SHELTER', WRM), wn.shelters - 0.1, T0(10), 0, YB, 0.11);
  Hh(lbl('2–3 DAYS OF COAL', ORG), wn.days - 0.3, T0(11), 0, YA, 0.1);
  Hh(lbl('1,200°C+', YEL), wn.twelve - 0.1, T0(11), 0, YB, 0.13);
  Hh(lbl('SLOW COOL', BLU), wn.cools - 0.1, T0(12), 0, YA, 0.12);
  Hh(lbl('~2 MORE DAYS', WRM), wn.more - 0.2, T0(12), 0, YB, 0.11);
  Hh(lbl('"BISCUIT" FIRING', YEL), wn.biscuit - 0.1, T0(13), 0, YA, 0.11);
  Hh(kit.bubble(scene, "That's no biscuit!", [0, 0, 0], 1), wn.impressed - 0.2, T0(14), -0.35, 0.62, 0.1);
  Hh(lbl('~15 TONS A FIRING', ORG), wn.fifteen - 0.1, wn.reportedly + 0.4, 0, YA, 0.1);
  Hh(lbl('~2,000 OVENS', YEL), wn.reportedly + 0.4, T0(15), 0, YA, 0.12);
  Hh(lbl('SMOKY SKY', WRM), wn.dark - 0.1, T0(15), 0, YB, 0.12);
  Hh(lbl('CLEAN AIR ACT 1956', BLU), wn.y1956 - 0.3, T0(16), 0, YA, 0.1);
  Hh(lbl('~47 LEFT', YEL), wn.n47 - 0.1, T0(17), 0, YA, 0.13);
  Hh(lbl('ALL PROTECTED', GRN), wn.protected - 0.2, T0(17), 0, YB, 0.11);
  Hh(lbl('BOTTLE OVENS'), T0(17) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Stoke-on-Trent, England', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.45, -0.5, 0.13);

  // ---------------- state over time ----------------
  const ovenBuilt = t => t < T0(SN.oven) ? 0 : inS(t, SN.oven) ? OVH * prog(t, T0(SN.oven) + 0.1, wn.mouths - T0(SN.oven) - 0.3, ease.inOut) : OVH + 0.5;
  const hovBuilt = t => t < T0(SN.hovel) ? 0 : inS(t, SN.hovel) ? HOVH * prog(t, T0(SN.hovel) + 0.2, wn.hovel - T0(SN.hovel) - 0.2, ease.inOut) : HOVH + 0.5;
  const ovenIsCut = t => inS(t, SN.flames, SN.bungs) || inS(t, SN.chimney);
  const hovIsCut = t => inS(t, SN.chimney, SN.gag2);
  const mouthHeat = (t, k) => {
    if (inS(t, SN.flames)) return prog(t, T0(SN.flames) + 0.15 + k * 0.28, 0.35);
    if (inS(t, SN.saggar)) return 0.55;
    if (inS(t, SN.chimney)) return 0.8;
    if (inS(t, SN.firing)) return 1;
    if (inS(t, SN.cool)) return 1 - prog(t, T0(SN.cool), D(SN.cool) * 0.9, ease.linear);
    return 0;
  };
  const bricksN = t => {
    const N = BCOLS * BROWS;
    if (t < T0(SN.clammins)) return 0;
    if (inS(t, SN.clammins)) return Math.floor(N * prog(t, wn.brick - 0.1, wn.spy - wn.brick - 0.2, ease.linear));
    if (inS(t, SN.cool)) return Math.floor(N * (1 - prog(t, wn.more - 0.6, T1(SN.cool) - wn.more + 0.4, ease.linear)));
    if (inS(t, SN.gag1, SN.gag2)) return 0;
    return N;
  };
  const focusSun = (x, y, z, gold = 0) => { sun.target.position.set(x, y, z); sun.position.set(x + 90 + 60 * gold, y + 200 - 130 * gold, z - 150); sun.target.updateMatrixWorld(); };
  // sky: golden blend + smoke darkening (own background texture)
  const DAY = { s: new THREE.Color(style.PALETTE.sky), h: new THREE.Color(style.PALETTE.skyHorizon) }, GOLD = { s: new THREE.Color('#f3b98a'), h: new THREE.Color('#ffe2b8') }, SMK = { s: new THREE.Color('#6a625c'), h: new THREE.Color('#9a9088') };
  let skyTex = null, skyKey = '';
  function setSky(gk, dk) {
    setGolden(gk);
    const g = Math.round(gk * 40) / 40, d = Math.round(dk * 40) / 40, key = g + '_' + d;
    const s = DAY.s.clone().lerp(GOLD.s, g).lerp(SMK.s, d), h = DAY.h.clone().lerp(GOLD.h, g).lerp(SMK.h, d);
    if (scene.background !== skyTex || key !== skyKey) {
      if (scene.background && scene.background !== skyTex) scene.background.dispose();
      if (skyTex) skyTex.dispose();
      skyTex = canvasTex(2, 512, (c) => { const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#' + s.getHexString()); gr.addColorStop(0.55, '#' + h.getHexString()); gr.addColorStop(1, '#' + h.getHexString()); c.fillStyle = gr; c.fillRect(0, 0, 2, 512); });
      skyTex.wrapS = skyTex.wrapT = THREE.ClampToEdgeWrapping;
      scene.background = skyTex; skyKey = key;
    }
    scene.fog.color.copy(h);
    scene.fog.near = lerp(300, 140, dk); scene.fog.far = lerp(1300, 700, dk);
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.3 * dk); sun.intensity = 2.6 * (1 - 0.45 * dk);
  }
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const tArrive = GG + 1.3, tPlOut = G2 + 0.15, tPlDown = tPlOut + 0.9, tFlip1 = wn.plate + 0.35, tTurn = wn.impressed - 0.5;
  const placerPos = t => { const k = prog(t, tPlOut, 0.8, ease.inOut), back = prog(t, tPlDown + 0.7, 0.9, ease.inOut); return V3(-0.25, 0, lerp(-3.7, -4.65, k) + (-3.7 + 4.65) * back); };

  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    const dk = inS(t, SN.coal) ? prog(t, wn.reportedly - 0.6, 2.6) : inS(t, SN.act) ? 1 - prog(t, wn.act - 0.6, 2.6) : 0;
    const dens = inS(t, SN.coal) ? prog(t, T0(SN.coal) + 0.2, 1.4) : inS(t, SN.act) ? 1 - prog(t, wn.act - 0.9, 2.4) : 0;
    setSky(gold, dk);
    if (inS(t, SN.hook, SN.problem)) focusSun(BX.x, 0, BX.z);
    else if (t >= T0(SN.follow)) focusSun(GF.x * 0.6, 0, GF.z * 0.4, gold);
    else focusSun(0, 6, 0, gold);

    // ---- town ----
    setField(t);
    setBigSmoke(t, dens);
    cars.forEach(c => { c.visible = t >= T0(SN.today); });
    yardFolk.forEach(o => { const x = -30 + ((((o.x0 + 30 + o.v * t) % 60) + 60) % 60); o.p.position.set(x, 0.1 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; o.p.visible = !inS(t, SN.gag1, SN.gag2) && !(t >= T0(SN.follow) && Math.abs(x - GF.x) < 9); });

    // ---- hero oven + hovel ----
    const ob = ovenBuilt(t), hb = hovBuilt(t);
    ovenG.visible = ob > 0.02;
    ovenY.constant = ob; ovenZ.constant = ovenIsCut(t) ? 0 : 1000;
    hovG.visible = hb > 0.02;
    hovY.constant = hb; hovZ.constant = hovIsCut(t) ? 0 : 1000;
    ovenCut.visible = ovenIsCut(t); hovCut.visible = hovIsCut(t);
    const mPop = k => inS(t, SN.oven) ? prog(t, wn.mouths - 0.3 + k * 0.09, 0.3, ease.back) : t >= T0(SN.flames) ? 1 : 0;
    let hsum = 0;
    mouths.forEach((m, k) => {
      const s = mPop(k); m.g.visible = s > 0.01; m.g.scale.setScalar(Math.max(0.01, s));
      const h = mouthHeat(t, k); hsum += h;
      const fl = 0.75 + 0.25 * Math.sin(t * 13 + k * 2.1);
      m.face.material.color.setRGB(lerp(0.16, 1.0, h * fl), lerp(0.12, 0.55, h * fl), lerp(0.1, 0.16, h));
    });
    const heat = hsum / NM;
    ovenInMat.emissiveIntensity = 0.55 * heat * (0.9 + 0.1 * Math.sin(t * 9));
    ovenLight.intensity = 18 * heat;
    const flOn = inS(t, SN.flames, SN.saggar) || inS(t, SN.chimney);
    flames.forEach(f => {
      const h = mouthHeat(t, f.k); f.m.visible = flOn && h > 0.02;
      if (f.m.visible) { const q = (inS(t, SN.saggar) ? 0.7 : 2.6) * h * (0.75 + 0.3 * Math.abs(Math.sin(t * (8 + f.j * 3) + f.k))); f.m.scale.set(1, Math.max(0.05, q), 1); }
    });
    setBricks(bricksN(t));
    spyGlow.visible = inS(t, SN.firing, SN.cool) && bricksN(t) > SPY; spyGlow.material.color.setRGB(1, 0.6 * (0.8 + 0.2 * Math.sin(t * 11)), 0.2).multiplyScalar(Math.max(0.25, heat));
    doorPanel.material.color.set(inS(t, SN.gag1, SN.gag2) ? 0x1e1512 : 0x2a1e19);

    // ---- saggars ----
    const sagOn = t >= T0(SN.bungs);
    sagIM.visible = sagOn;
    if (inS(t, SN.bungs)) setSaggars(t, T0(SN.bungs) + 0.1, wn.thousand - T0(SN.bungs) - 0.1);
    else if (sagOn && !sagIM.userData.full) { setSaggars(t, null); sagIM.userData.full = true; }
    if (inS(t, SN.bungs)) sagIM.userData.full = false;
    // ---- demo plate / saggar / ash (S5) ----
    const dOn = inS(t, SN.saggar);
    demoPlate.visible = demoSag.visible = faIM.visible = dOn;
    if (dOn) {
      const tMove = wn.piece + 0.1, k = prog(t, tMove, 0.9, ease.inOut);
      const P = PL.clone().lerp(SG.clone().add(V3(0, 0.03, 0)), k); P.y += 0.45 * Math.sin(k * Math.PI);
      demoPlate.position.copy(P); demoPlate.rotation.set(0, t * 0.2, 0.25 * Math.sin(k * Math.PI));
      ash.forEach((a, i) => {
        const tl = wn.ash - 0.8 + a.t * 1.6, f = (t - tl) / 0.7;
        if (f < 0 || (f < 1 && k > 0.02)) { ashIM.setMatrixAt(i, ZERO); return; }
        const y = f < 1 ? 0.024 + (1 - f) * 1.4 : 0.024; _o.position.set(a.x + (f < 1 ? Math.sin(f * 6 + i) * 0.05 : 0), y, a.z); _o.rotation.set(f < 1 ? f * 5 : 0, i, 0); _o.scale.setScalar(1); _o.updateMatrix(); ashIM.setMatrixAt(i, _o.matrix);
      });
      ashIM.instanceMatrix.needsUpdate = true;
      const lk = prog(t, tMove + 0.95, 0.45, ease.out);
      lid.position.set(0, lerp(0.75, 0.317, lk), 0); lid.rotation.set(0.4 * (1 - lk), 0, 0); lid.visible = lk > 0.01 || t > tMove + 0.9;
      fa.forEach((p, i) => { const a = ((t * p.sp + p.ph) % 1); _o.position.set(p.x + Math.sin(t + i) * 0.1, 1.9 - a * 1.8, p.z); _o.rotation.set(t * 2 + i, i, 0); _o.scale.setScalar(1); _o.updateMatrix(); faIM.setMatrixAt(i, _o.matrix); });
      faIM.instanceMatrix.needsUpdate = true;
    }

    // ---- hook vortex ----
    const hookOn = t < T0(SN.naive);
    vortexIM.visible = bigCoal.visible = hookOn;
    fireLight.intensity = hookOn ? 50 + 10 * Math.sin(t * 13) : inS(t, SN.naive, SN.problem) ? 6 + 2 * Math.sin(t * 15) : 0;
    fireLight.position.y = hookOn ? 1.4 : 0.5;
    if (hookOn) {
      vortex.forEach((p, i) => { const a = p.a + p.w * t, y = (p.y + p.vy * t) % 17; _o.position.set(BX.x + Math.cos(a) * p.r, 0.4 + y, BX.z + Math.sin(a) * p.r); _o.rotation.set(p.tilt + t * p.sp * 0.3, -a, p.tilt * 0.5 + t * 0.8); _o.scale.setScalar(1); _o.updateMatrix(); vortexIM.setMatrixAt(i, _o.matrix); });
      vortexIM.instanceMatrix.needsUpdate = true;
      bigFl.forEach((f, k) => { const q = 0.9 + 0.9 * Math.abs(Math.sin(t * (7 + k) + k)); f.scale.set(1, q, 1); });
    }
    // ---- naive fire ----
    const nOn = inS(t, SN.naive, SN.problem);
    smallFire.visible = smIM.visible = nOn;
    if (nOn) {
      const wind = inS(t, SN.problem) ? prog(t, T0(SN.problem), 0.8) : 0.15;
      smFl.forEach((f, k) => { const q = 0.18 + 0.2 * Math.abs(Math.sin(t * (9 + k * 1.7) + k)); f.scale.set(1, q, 1); f.rotation.set(0, 0, -0.7 * wind - 0.1 * Math.sin(t * 5 + k)); });
      const soot = inS(t, SN.problem) ? prog(t, wn.smudge - 0.5, 1.6, ease.linear) : 0;
      for (let n = 0; n < NRP; n++) {
        const a = n / NRP * 6.283, down = clamp((Math.cos(a) + 0.2) / 1.2) * wind;          // +x side is downwind of the fire
        _c.setRGB(0.95, 0.93, 0.87).lerp(new THREE.Color(0xd07838), down * 0.8);
        _c.lerp(new THREE.Color(0x5a5048), soot * (0.35 + 0.4 * ((n * 7) % 5) / 5));
        ringIM.setColorAt(n, _c);
      }
      ringIM.instanceColor.needsUpdate = true;
      for (let i = 0; i < NSP; i++) { const a = ((t * 0.32 + i / NSP) % 1); _o.position.set(a * 2.2 * (0.3 + wind) + Math.sin(i * 3.1 + t) * 0.25 * a, 0.35 + a * 2.6, Math.cos(i * 2.3) * 0.35 * a); _o.rotation.set(i, i, 0); _o.scale.setScalar(0.04 + a * 0.26); _o.updateMatrix(); smIM.setMatrixAt(i, _o.matrix); }
      smIM.instanceMatrix.needsUpdate = true;
      smIM.material.opacity = 0.28 + 0.2 * (inS(t, SN.problem) ? 1 : 0);
    }
    // ---- coal heap + barrow (S14) ----
    heap.visible = t >= T0(SN.coal) && t < T0(SN.act);
    if (heap.visible) heap.scale.setScalar(Math.max(0.05, prog(t, T0(SN.coal) - 0.1, wn.fifteen - T0(SN.coal) + 0.3, ease.out)));
    barrow.visible = heap.visible;
    if (barrow.visible) { const k = ((t - T0(SN.coal)) * 0.35) % 1; barrow.position.set(lerp(19, 9.8, k), 0.1, lerp(-19, -16.2, k)); barrow.rotation.y = 0.6; }

    // ---- people ----
    const fOn = inS(t, SN.firing);
    firemen.forEach(f => {
      f.p.visible = f.pile.visible = fOn; f.lump.visible = false; if (!fOn) return;
      const c = ((t + f.ph) % 1.1) / 1.1;                               // dig (0-0.45) -> swing (0.45-0.7) -> back
      const sw = c < 0.45 ? -0.5 * Math.sin(c / 0.45 * Math.PI / 2) : c < 0.7 ? lerp(-0.5, 0.6, (c - 0.45) / 0.25) : lerp(0.6, 0, (c - 0.7) / 0.3);
      f.sh.rotation.x = -sw * 0.8; f.p.rotation.x = 0; f.p.children[1].position.y = 1.5 - 0.12 * Math.max(0, -sw);
      f.p.rotation.y = f.a + Math.PI + 0.45 * sw;
      if (c > 0.6 && c < 0.85) { const k = (c - 0.6) / 0.25, A = V3(Math.sin(f.a) * 5.55, 0.7, Math.cos(f.a) * 5.55), B = V3(Math.sin(f.a) * 4.9, 0.5, Math.cos(f.a) * 4.9); f.lump.visible = true; f.lump.position.copy(A.lerp(B, k)).add(V3(0, 0.35 * Math.sin(k * Math.PI), 0)); f.lump.rotation.set(t * 9, t * 7, 0); }
    });
    shelter.forEach(o => { o.p.visible = inS(t, SN.chimney); o.p.children[1].position.y = 1.5 + 0.03 * Math.sin(t * 3 + o.k); });
    const plOn = t >= tPlOut - 0.05 && inS(t, SN.gag2);
    placer.visible = plOn; placerPlate.visible = inS(t, SN.gag2) && t >= tPlOut - 0.05;
    if (plOn) {
      const P = placerPos(t); placer.position.copy(P); placer.rotation.y = Math.PI;
      const bend = prog(t, tPlDown - 0.35, 0.3) * (1 - prog(t, tPlDown + 0.25, 0.4));
      placer.rotation.x = -0.45 * bend; placer.position.y = 0;
    }
    // ---- Gus (gag) ----
    let gOn = false;
    if (t >= GG && t < T0(SN.coal)) {
      gOn = true; gus.scale.setScalar(GS); fold(); napkin.visible = true;
      const k = prog(t, GG, tArrive - GG, ease.linear);
      gus.position.copy(GIN.clone().lerp(GZ, k)); gus.position.y += k < 1 ? Math.abs(Math.sin(t * 10)) * 0.04 : 0;
      const face = Math.atan2(-(GZ.z - GIN.z), GZ.x - GIN.x);           // walking direction
      let ry = k < 1 ? face : -Math.PI / 2;                              // then face the door (+z)
      const eager = t > tArrive && t < tPlDown ? Math.sin((t - tArrive) * 9) : 0;
      gus.rotation.set(0, ry, 0.12 * eager);
      head.rotation.set(0, 0, 0.12 * eager + 0.05 * Math.sin(t * 3));
      // plate placed, flipped twice by Gus's beak
      if (placerPlate.visible) {
        if (t < tPlDown) { const P = placerPos(t), lk = prog(t, tPlDown - 0.35, 0.35); placerPlate.position.set(lerp(P.x + 0.3, PLT.x, lk), lerp(1.05, PLT.y + 0.03, lk), lerp(P.z - 0.3, PLT.z, lk)); placerPlate.rotation.set(0, 0, 0); }
        else {
          const f1 = prog(t, tFlip1, 0.4, ease.inOut), f2 = prog(t, tFlip1 + 0.75, 0.4, ease.inOut);
          const ang = Math.PI * (f1 + f2);
          placerPlate.position.set(PLT.x, PLT.y + 0.03 + 0.22 * (Math.sin(f1 * Math.PI) + Math.sin(f2 * Math.PI)), PLT.z); placerPlate.rotation.set(ang, 0, 0);
          const peck = Math.max(Math.sin(f1 * Math.PI), Math.sin(f2 * Math.PI));
          head.rotation.z = -0.7 * peck;
        }
      }
      if (t > tTurn) { const tk = prog(t, tTurn, 0.35, ease.inOut); gus.rotation.y = lerp(-Math.PI / 2, 0.3, tk); head.rotation.set(0.25 * Math.sin((t - tTurn) * 6) * (1 - prog(t, tTurn + 0.8, 0.4)), 0, 0.05); }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(GSE); napkin.visible = false;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(1.4 * (1 - landK), 0.6 * Math.sin(landK * Math.PI), -0.4 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + TURN, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.35 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.015 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const TURN = -1.15;                                                 // ~66 deg turned from the lens
  const fA = t => lerp(-1.92, -1.56, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  var CAMD = 4.5, CAMH = 0.5, LOOKUP = 0.62;
  const pol = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const B = (x, y, z) => [BX.x + x, BX.y + y, BX.z + z];
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  const shk = t => t < T0(1) ? 2.6 : t >= T0(SN.follow) ? 1.7 : inS(t, SN.hovel, SN.chimney) ? 4.6 : (inS(t, SN.saggar) || inS(t, SN.gag1) || inS(t, SN.oven) || inS(t, SN.reveal)) ? 4.2 : inS(t, SN.firing) ? 2.6 : 3.4;
  dir.post.push((t, cam) => { const end = 1, hk = shk(t); cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.1 * Math.sin(t * 3.1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: spin through a vortex of plates round a coal fire
    .follow(T0(0), (t, u) => { const a = 0.3 + 2.3 * u, R = lerp(5.4, 6.6, u), y = lerp(1.0, 5.2, ease.inOut(u)); return { pos: B(Math.cos(a) * R, y, Math.sin(a) * R), look: B(0, lerp(1.4, 6.5, u), 0) }; }, { fov: 80 })
    // S1 the small open fire, settling down to the plates
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, -0.1, k), R = lerp(2.6, 1.6, k); return { pos: B(Math.cos(a) * R, lerp(1.9, 0.75, k), Math.sin(a) * R), look: B(0, 0.15, 0) }; }, { fov: 62 })
    // S2 low round the ring: scorched side, raw side, smoke smudging
    .follow(T0(2), (t, u) => { const k = ease.cruise(u), a = lerp(0.6, 2.2, k), R = lerp(1.25, 1.05, k); return { pos: B(Math.cos(a) * R, lerp(0.5, 0.42, k), Math.sin(a) * R), look: B(Math.cos(a + 2.4) * 0.35, 0.16, Math.sin(a + 2.4) * 0.35) }; }, { fov: 62 })
    // S3 the oven rises in rings, fire-mouths pop round the base
    .follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(Math.PI - 0.95, Math.PI + 0.65, k), R = lerp(13, 9.2, k); return { pos: pol(a, R, lerp(8.5, 3.2, k)), look: [0, lerp(3.2, 2.0, k), 0] }; }, { fov: 60 })
    // S4 cut-away: fires light one by one, flames climb the inner wall
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(Math.PI + 0.6, Math.PI - 0.35, k), R = lerp(8.2, 6.4, k); return { pos: pol(a, R, lerp(4.6, 3.0, k)), look: [0, lerp(2.4, 2.0, k), 1.2] }; }, { fov: 64 })
    // S5 close on a plate on the oven floor: ash drifts down, then into the saggar
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(1.3, 0.75, k), lerp(0.62, 0.7, k), lerp(0.22, 0.2, k)], look: [lerp(0.75, 0.25, k), 0.2, lerp(1.0, 1.12, k)] }; }, { fov: 58 })
    // S6 the bungs pop up; rise along them
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2.6, 4.6, k), lerp(1.2, 6.2, k), lerp(-3.4, -5.6, k)], look: [lerp(0.6, 0, k), lerp(1.4, 2.6, k), 1.2] }; }, { fov: 62 })
    // S7 the doorway bricked up course by course
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2.0, 1.3, k), lerp(1.7, 1.25, k), lerp(-7.6, -6.3, k)], look: [lerp(-0.2, 0.15, k), 1.1, DOORZ] }; }, { fov: 58 })
    // S8 the hovel wraps up round the oven; pull back and rise
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), a = lerp(Math.PI + 0.75, Math.PI - 0.35, k), R = lerp(15, 27, k); return { pos: pol(a, R, lerp(3.5, 14, k)), look: [0, lerp(4, 10, k), 0] }; }, { fov: 64 })
    // S9 double cut-away: air pulled in through the fires and up the neck
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(Math.PI - 0.8, Math.PI + 0.7, k), R = lerp(20, 16.5, k); return { pos: pol(a, R, lerp(5, 11, k)), look: [0, lerp(6.5, 10, k), 1.5] }; }, { fov: 64 })
    // S10 firemen shovelling coal into the glowing mouths
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(Math.PI - 1.05, Math.PI + 0.35, k), R = lerp(10.6, 9.4, k); return { pos: pol(a, R, lerp(2.6, 2.1, k)), look: [Math.sin(a) * 4.5, 1.1, Math.cos(a) * 4.5] }; }, { fov: 62 })
    // S11 at the door: glow fades, the clammins come down
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2.4, -0.6, k), lerp(1.9, 1.4, k), lerp(-8.6, -7.0, k)], look: [0, 1.1, DOORZ] }; }, { fov: 58 })
    // S12-S13 the gag: low beside Gus at the open doorway
    .follow(T0(12), (t, u) => {
      if (t < G2) { const k = prog(t, GG, D(SN.gag1), ease.linear); return { pos: [lerp(3.5, 1.6, k), lerp(1.05, 0.72, k), lerp(-8.0, -6.95, k)], look: [lerp(1.6, 0.5, k), 0.4, lerp(-5.7, -5.1, k)] }; }
      const k = prog(t, G2, D(SN.gag2) + 0.12, ease.linear);
      return { pos: [lerp(1.85, 1.6, k), lerp(0.75, 0.68, k), lerp(-6.8, -6.55, k)], look: [lerp(0.45, 0.4, k), lerp(0.55, 0.45, k), -5.05] };
    }, { fov: 60, push: 0, drift: 0 })
    // S14 the coal heap grows, then crane up over the smoking town
    .follow(T0(14), (t, u) => { const k = ease.inOut(u), k2 = prog(t, wn.reportedly - 0.8, T1(14) - wn.reportedly + 0.8, ease.inOut); const near = [lerp(20, 18, k), lerp(3.2, 4, k), lerp(-20, -18, k)], far = [70, 70, -150]; return { pos: near.map((v, i) => lerp(v, far[i], k2)), look: [lerp(13, 0, k2), lerp(1.6, 12, k2), lerp(-13, 0, k2)] }; }, { fov: 64 })
    // S15-S16 high over the town: smoke clears, most ovens vanish
    .follow(T0(15), (t, u) => { const k = ease.cruise(u), a = lerp(Math.PI - 0.6, Math.PI + 0.5, k), R = lerp(160, 125, k); return { pos: pol(a, R, lerp(78, 58, k)), look: [0, 6, 20] }; }, { fov: 62 })
    // S17 golden hour orbit round the yard cluster
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(Math.PI + 0.95, Math.PI - 0.05, k), R = lerp(70, 56, k); return { pos: pol(a, R, lerp(24, 15, k)), look: [0, 9, 10] }; }, { fov: 58 })
    // S18 Gus on the yard wall, the ovens behind; camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(CAMD + 0.15, CAMD - 0.25, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.y + CAMH;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy + LOOKUP, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  // ---------------- air arrows (S9) ----------------
  const streams = [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].map(a => new THREE.CatmullRomCurve3([[11, 0.6], [7.5, 0.7], [4.9, 0.5], [3.6, 0.6], [2.7, 2.4], [1.7, 5.0], [0.6, 7.3], [0.7, 10], [0.9, 13.5], [0.75, 17], [0.5, 21.5]].map(([r, y]) => V3(Math.sin(a) * r, y, Math.cos(a) * r)), false, 'centripetal'));
  const APS = 16, arIM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.55, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), streams.length * APS); arIM.frustumCulled = false; scene.add(arIM);
  const COLA = new THREE.Color(0xa8e4ff), COLH = new THREE.Color(0xffa040), COLS = new THREE.Color(0xc8c0b8);
  on(t => {
    arIM.visible = inS(t, SN.chimney) && t > T0(SN.chimney) + 0.2;
    if (!arIM.visible) return;
    const ak = prog(t, T0(SN.chimney) + 0.2, 0.5);
    streams.forEach((c, s) => { for (let j = 0; j < APS; j++) { const i = s * APS + j, u = ((t - T0(SN.chimney)) * 0.22 + j / APS + s * 0.07) % 1; const p = c.getPointAt(u), tg = c.getTangentAt(u); _o.position.copy(p); _o.lookAt(p.clone().add(tg)); _o.scale.setScalar(ak); _o.updateMatrix(); arIM.setMatrixAt(i, _o.matrix); arIM.setColorAt(i, u < 0.28 ? COLA : u < 0.6 ? _c.copy(COLH) : _c.copy(COLH).lerp(COLS, (u - 0.6) / 0.4)); } });
    arIM.instanceMatrix.needsUpdate = true; arIM.instanceColor.needsUpdate = true;
  });

  dir.punch([wn.thousands, wn.coal, wn.scorch, wn.smudge, wn.round, wn.ash, wn.saggar, wn.dozen, wn.thousand, wn.clammins, wn.hovel, wn.chimney, wn.twelve, wn.biscuit, wn.impressed, wn.fifteen, wn.reportedly + 0.4, wn.y1956, wn.n47, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.mouths, type: 'thud' }, { t: wn.saggar + 0.4, type: 'thud' }, { t: wn.spy, type: 'ding' }, { t: wn.hovel, type: 'thud' }, { t: wn.impressed, type: 'ding' }, { t: wn.y1956, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.y < 0.25) return 'ground';
    for (const b of occB) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    const r = Math.hypot(p.x, p.z), hb = hovBuilt(t), ob = ovenBuilt(t);
    if (hb > 0.1 && p.y < hb + 1) {
      const cutOK = hovIsCut(t) && p.z < -0.3;
      if (r > rAt(hovInP, p.y) - 0.35 && r < rAt(hovOutP, p.y) + 0.5 && !cutOK) return 'hovel wall';
      if (r <= rAt(hovInP, p.y) - 0.35 && !hovIsCut(t)) return 'inside hovel';
    }
    if (ob > 0.1 && p.y < ob + 0.8) {
      const cutOK = ovenIsCut(t) && p.z < -0.3;
      if (r > rAt(ovenInP, p.y) - 0.3 && r < rAt(ovenOutP, p.y) + 1.4 && !cutOK && p.y < 2.2) return 'oven/mouths';
      if (r > rAt(ovenInP, p.y) - 0.3 && r < rAt(ovenOutP, p.y) + 0.4 && !cutOK) return 'oven wall';
      if (r <= rAt(ovenInP, p.y) - 0.3 && !ovenIsCut(t)) return 'inside oven';
    }
    for (const c of cluster) { const rr = Math.hypot(p.x - c.x, p.z - c.z); if (rr < 8.4 * c.s && p.y < (HOVH + 1) * c.s) return 'cluster oven'; }
    for (const o of fieldOvens) { if ((o.k ?? 1) < 0.05) continue; const rr = Math.hypot(p.x - o.x, p.z - o.z); if (rr < 8.4 * o.s && p.y < (HOVH + 1) * o.s) return 'field oven'; }
    if (gus.visible && p.distanceTo(gus.position) < 0.6) return 'gus';
    if (placer.visible && Math.hypot(p.x - placer.position.x, p.z - placer.position.z) < 0.6 && p.y < 2) return 'placer';
    for (const f of firemen) if (f.p.visible && Math.hypot(p.x - f.p.position.x, p.z - f.p.position.z) < 1.4 && p.y < 2.2) return 'fireman';
    if (heap.visible && Math.hypot(p.x - 13, p.z + 13) < 4 && p.y < 3.5) return 'heap';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`stoke-bottle-ovens: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(2)).join(',')}`); }
  }
  console.error(`stoke-bottle-ovens: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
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
      console.error(`stoke-bottle-ovens: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
