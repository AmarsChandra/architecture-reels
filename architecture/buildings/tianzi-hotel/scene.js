// Tianzi Hotel, Hebei — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 33; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // ---------------- ground, highway, car park, town ----------------
  kit.plane(scene, [3000, 3000], 0x9fb46a, [0, -0.03, 0]);
  kit.plane(scene, [60, 22], 0x7d8085, [0, -0.01, 24]);
  for (let x = -27; x <= 27; x += 4.5) kit.box(scene, [0.2, 0.02, 5], 0xf2f2f2, [x, 0.0, 28]);
  kit.plane(scene, [800, 14], 0x55595e, [0, 0.0, 45]);
  for (let x = -390; x < 390; x += 8) kit.box(scene, [4, 0.03, 0.3], 0xf2f2f2, [x, 0.01, 45]);
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], [0x3f8fc4, 0xe8455a, 0xf2c33a, 0x2f6b4f, 0x333333][n % 5], 0); c.userData.n = n; cars.push(c); }
  for (const [x, c] of [[-20, 0xe8455a], [-11, 0x3f8fc4], [6.5, 0xf2c33a], [20, 0x333333]]) kit.car(scene, [x, 0, 30], c, Math.PI / 2);
  // highway sign with Gus (S0)
  const SIGN = V3(17, 0, 37.5);
  { const g = new THREE.Group(); g.position.copy(SIGN); scene.add(g); kit.box(g, [0.35, 6.4, 0.35], 0x777777, [-3, 0, 0]); kit.box(g, [0.35, 6.4, 0.35], 0x777777, [3, 0, 0]); kit.box(g, [8, 2.6, 0.3], 0x2f7a4a, [0, 6.2, 0]); kit.box(g, [7.4, 2.1, 0.32], 0x2f7a4a, [0, 6.45, 0.02]); }
  const signTxt = kit.label(scene, 'HOTEL →', [SIGN.x, 7.5, SIGN.z + 0.3], 1.1, { color: '#ffffff' }); signTxt.renderOrder = 0;
  // town: low houses, trees
  const HC = [0xe9d8b8, 0xd8c8b0, 0xc9d0d8, 0xf0c8a8, 0xe0e0d0];
  for (let n = 0; n < 44; n++) { const a = n / 44 * 6.283 + 0.07, r = 92 + (n % 4) * 14, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 45) < 12) continue; const h = 6 + (n % 3) * 3; kit.box(scene, [12, h, 10], HC[n % 5], [x, 0, z]); kit.box(scene, [12.6, 0.8, 10.6], 0x9a5a3a, [x, h, z]); }
  for (let n = 0; n < 22; n++) { const a = n / 22 * 6.283, r = 62 + (n % 3) * 6; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 45) < 9) continue; kit.tree(scene, [x, 0, z], 2.4); }
  { const tg = new THREE.ConeGeometry(0.35, 0.9, 4), pg = new THREE.CircleGeometry(1.4, 6);
    const tm = [kit.mat(0x5f8f3e), kit.mat(0x7aa84a), kit.mat(0xd8c25a)], pm = [new THREE.MeshStandardMaterial({ color: 0x8eaa5a }), new THREE.MeshStandardMaterial({ color: 0xb3c27a }), new THREE.MeshStandardMaterial({ color: 0x7c9a4a })];
    for (let n = 0; n < 900; n++) { const a = rnd() * 6.283, r = 16 + rnd() * 80, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 45) < 8.5 || (Math.abs(x) < 31 && z > 12 && z < 36)) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.4, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.7 + rnd() * 1.4); scene.add(q); } } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(7 + k * 2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 7 - 7, Math.sin(k) * 2, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-220 + n * 40, 95 + (n % 3) * 12, -160 + (n % 4) * 60); c.userData.x = c.position.x; clouds.add(c); }

  // ---------------- plain block (S1-S4) + clones (S3) ----------------
  const blockTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e4e0d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a4a5c'; for (let r = 0; r < 10; r++) for (let c = 0; c < 12; c++) g.fillRect(6 + c * 20.8, 6 + r * 25, 12, 15); });
  const blockMat = new THREE.MeshStandardMaterial({ map: blockTex, roughness: 0.8 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(34, 30, 14), [blockMat, blockMat, kit.mat(0xb8b4aa), kit.mat(0xb8b4aa), blockMat, blockMat]); block.geometry.translate(0, 15, 0); block.castShadow = true; scene.add(block); block.visible = false;
  const clones = []; for (let n = 0; n < 20; n++) { const a = n / 20 * 6.283 + 0.3, r = 135 + (n % 3) * 25; const m = new THREE.Mesh(block.geometry, block.material); m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.y = -a + Math.PI / 2; m.userData.s = 0.6 + (n % 4) * 0.12; m.visible = false; scene.add(m); clones.push(m); }

  // ---------------- the three gods ----------------
  const SKIN = kit.mat(0xf2c9a0), WIN = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, emissive: 0xffd27a, emissiveIntensity: 0 });
  const prof = [[0, 0], [7.2, 0], [7.0, 3], [6.4, 10], [5.8, 18], [5.6, 23], [6.4, 26.2], [5.2, 27.8], [2.0, 29.0], [0.01, 29.1]];
  const rAt = y => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return lerp(r0, r1, (y - y0) / Math.max(1e-3, y1 - y0)); } return 0; };
  const robeTex = (base, dark, trim) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = dark; g.lineWidth = 5; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 21 + 6, 0); g.quadraticCurveTo(i * 21 + 16, h * 0.5, i * 21 + 6, h); g.stroke(); } g.fillStyle = trim; g.fillRect(0, 0, w, 16); g.fillRect(0, h * 0.86, w, 10); g.fillStyle = dark; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 16 + 8, h * 0.45, 4, 0, 6.283); g.fill(); } });
  const robeMats = [];
  const god = (x, z, robeC, darkC, trimC, hatFn, beardC) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const rm = new THREE.MeshStandardMaterial({ map: robeTex(robeC, darkC, trimC), roughness: 0.6, transparent: true, opacity: 1 }); robeMats.push(rm);
    const robe = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 48), rm); robe.castShadow = true; robe.receiveShadow = true; g.add(robe);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.5, 8, 24), kit.mat(0xe8c04a)); collar.rotation.x = Math.PI / 2; collar.position.y = 28.9; g.add(collar);
    const head = new THREE.Group(); head.position.y = 32.4; g.add(head);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(3.5, 24, 18), SKIN); hd.castShadow = true; head.add(hd);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), kit.mat(0x1a1a1a)); e.position.set(s * 1.25, 0.6, 3.15); head.add(e); const ck = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), kit.mat(0xf29a8a)); ck.position.set(s * 2.0, -0.5, 2.75); ck.scale.z = 0.5; head.add(ck); const brow = kit.box(head, [1.2, 0.25, 0.3], 0x2a2a2a, [s * 1.25, 1.4, 3.1], { center: true }); brow.rotation.z = -s * 0.15; const ear = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), SKIN); ear.position.set(s * 3.4, 0, 0); ear.scale.set(0.5, 1.3, 0.8); head.add(ear); }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.16, 6, 16, Math.PI), kit.mat(0x9a3a2a)); smile.rotation.z = Math.PI; smile.position.set(0, -0.7, 3.2); head.add(smile);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5.5, 14), kit.mat(beardC)); beard.rotation.x = Math.PI; beard.position.set(0, -3.4, 2.4); head.add(beard);
    hatFn(head);
    const arms = new THREE.Group(); g.add(arms);
    const arm = (a, b) => { kit.rod(arms, a, b, 1.25, 0, { material: rm }); const hnd = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), SKIN); hnd.position.set(...b); arms.add(hnd); };
    return { g, robe, head, arm, arms };
  };
  // Shou (long life) on the viewer's left, Fu (fortune) centre, Lu (success) right
  const shou = god(-13.5, 0, '#f2c33a', '#d89a2a', '#c8322a', h => { const f = new THREE.Mesh(new THREE.SphereGeometry(3.4, 20, 16), SKIN); f.scale.set(0.95, 1.45, 0.95); f.position.set(0, 2.6, -0.3); h.add(f); }, 0xf6f6f2);
  const fu = god(0, 2, '#d8322a', '#a8221e', '#f2c33a', h => { kit.box(h, [6.6, 3.2, 5.6], 0x222222, [0, 2.4, -0.2]); kit.box(h, [12, 0.5, 1.0], 0x222222, [0, 4.4, -1.6]); kit.box(h, [1.4, 1.0, 0.2], 0xf2c33a, [0, 3.4, 2.62]); }, 0x222222);
  const lu = god(13.5, 0, '#3f8fc4', '#2a6a9a', '#f2c33a', h => { const c = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.4, 3.4, 20), kit.mat(0x1f3a5a)); c.position.y = 3.6; h.add(c); const k = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), kit.mat(0xf2c33a)); k.position.y = 5.8; h.add(k); }, 0x222222);
  const gods = [shou, fu, lu];
  // arms + props
  fu.arm([-5.2, 25.6, 0.5], [-1.8, 18.6, 6.5]); fu.arm([5.2, 25.6, 0.5], [1.8, 18.6, 6.5]);
  { const ch = new THREE.Group(); ch.position.set(0, 19.0, 7.1); fu.g.add(ch); const b = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.8, 12), kit.mat(0xf2c33a)); b.position.y = 0.6; ch.add(b); const hh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), SKIN); hh.position.y = 2.5; ch.add(hh); }
  lu.arm([-5.2, 25.6, 0.5], [-1.6, 21.6, 6.2]); lu.arm([5.2, 25.6, 0.5], [3.0, 15.8, 6.3]);
  { const r = kit.rod(lu.g, [3.4, 14.6, 6.9], [-2.0, 23.6, 6.9], 0.35, 0xe8c04a); const hd = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.4, 8, 16), kit.mat(0x6fc0a0)); hd.position.set(-2.4, 24.3, 6.9); lu.g.add(hd); }
  shou.arm([-5.2, 25.6, 0.5], [-6.6, 20.0, 3.2]); shou.arm([5.2, 25.6, 0.5], [3.0, 17.6, 6.2]);
  { kit.rod(shou.g, [-6.8, 0, 3.2], [-7.0, 40, 3.2], 0.45, 0x7a4a2e); for (const [y, r] of [[36.2, 1.2], [38.0, 0.8]]) { const gd = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), kit.mat(0xe0a23a)); gd.position.set(-6.0, y, 3.2); shou.g.add(gd); } }
  // the peach room
  const PEACH = V3(-13.5 + 3.4, 15.0, 7.8);
  const peach = new THREE.Group(); peach.position.copy(PEACH); scene.add(peach);
  { const pm = new THREE.MeshStandardMaterial({ color: 0xffb0a0, emissive: 0xff7a6a, emissiveIntensity: 0.15, roughness: 0.5 }); const b = new THREE.Mesh(new THREE.SphereGeometry(3.0, 28, 20), pm); b.castShadow = true; peach.add(b); const tip = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.0, 20), pm); tip.position.y = 3.0; peach.add(tip); const blush = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff6a6a, transparent: true, opacity: 0.55 })); blush.position.set(1.6, 1.0, 1.4); blush.scale.z = 0.5; peach.add(blush);
    for (const s of [-1, 1]) { const lf = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), kit.mat(0x4f9a3a)); lf.scale.set(1.6, 0.25, 0.8); lf.position.set(s * 2.2, -2.4, 0.8); lf.rotation.z = s * 0.4; peach.add(lf); } }
  const glowIn = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), new THREE.MeshBasicMaterial({ color: 0xffd27a })); glowIn.scale.set(1, 1.5, 1); glowIn.position.set(0, -0.6, 2.93); peach.add(glowIn);
  const doorP = new THREE.Group(); doorP.position.set(-0.95, -0.6, 2.98); peach.add(doorP); kit.box(doorP, [1.9, 2.8, 0.18], 0x8a4a2e, [0.95, -1.4, 0]); kit.box(doorP, [0.25, 0.25, 0.25], 0xf2c33a, [1.6, 0, 0.1], { center: true });
  const peachWin = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), WIN); peachWin.position.set(1.6, 1.0, 2.6); peachWin.lookAt(V3(4, 2, 10)); peach.add(peachWin);
  // windows on the robes (instanced), floors + rooms for the cutaway
  const winGeo = new THREE.BoxGeometry(1.0, 1.25, 0.25), dummy = new THREE.Object3D();
  const floors = new THREE.Group(); scene.add(floors); floors.visible = false;
  for (const G of gods) { const list = []; for (let f = 0; f < 10; f++) { const y = 1.6 + f * 2.65, r = rAt(y); const n = Math.floor(2.6 * r / 2.1); for (let i = 0; i <= n; i++) { const a = -1.3 + 2.6 * i / n; list.push([Math.sin(a) * (r + 0.02), y, Math.cos(a) * (r + 0.02), a]); }
      if (f < 10) { const d = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.3, r - 0.3, 0.3, 32), kit.mat(0xd8d0c0)); d.position.set(G.g.position.x, y - 1.1, G.g.position.z); floors.add(d); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.78, rr = (r - 0.6) * 0.55; kit.box(floors, [rr * 0.9, 1.6, rr * 0.9], [0xf6f0e0, 0xe8dcc8][k % 2], [G.g.position.x + Math.cos(a) * rr, y - 0.95, G.g.position.z + Math.sin(a) * rr]); } } }
    const im = new THREE.InstancedMesh(winGeo, WIN, list.length); list.forEach(([x, y, z, a], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, a, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); G.g.add(im); G.win = im; }
  // square room (S6)
  const cube = new THREE.Group(); scene.add(cube); cube.visible = false; kit.box(cube, [6, 3.2, 6], 0xf6f0e0, [0, 0, 0], { center: true }); kit.box(cube, [3, 0.8, 2], 0xffffff, [-1, -1.2, 3.05], { center: true }); kit.box(cube, [1.8, 1.4, 0.1], 0x2b3a4a, [1.3, 0.3, 3.02], { center: true });
  // trophy (S10)
  const trophy = new THREE.Group(); trophy.position.set(0, 39.6, 1.8); scene.add(trophy); trophy.visible = false;
  { const gm = new THREE.MeshStandardMaterial({ color: 0xf2c33a, metalness: 0.6, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.4 }); const cup = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [1.8, 0], [1.8, 0.5], [0.5, 0.8], [0.5, 2.2], [2.4, 3.2], [2.8, 5.2], [0, 5.2]].map(([r, y]) => new THREE.Vector2(r, y)), 24), gm); trophy.add(cup); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.25, 8, 16), gm); h.position.set(s * 2.9, 4.0, 0); trophy.add(h); } }
  const confetti = []; { const C = [0xe8455a, 0xf2c33a, 0x3fa7d6, 0x5fbf5a, 0xb05ad6]; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.1), new THREE.MeshBasicMaterial({ color: C[n % 5], side: THREE.DoubleSide })); m.visible = false; m.userData = { x: (rnd() - 0.5) * 50, z: (rnd() - 0.5) * 20 + 6, s: rnd() }; scene.add(m); confetti.push(m); } }
  // tomatoes (S11) and sweat (S12)
  const throwers = []; for (let n = 0; n < 10; n++) { const p = kit.person(scene, [-22 + n * 4.8, 0, 20 + (n % 2) * 2], 1.6); p.visible = false; throwers.push(p); }
  const toms = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), kit.mat(0xd8221e)); m.visible = false; const G = gods[n % 3]; const y = 6 + (n * 7) % 18, a = ((n * 0.73) % 1.6) - 0.8, r = rAt(y); m.userData = { from: V3(-22 + (n % 10) * 4.8, 3, 20 + (n % 2) * 2), to: V3(G.g.position.x + Math.sin(a) * r, y, G.g.position.z + Math.cos(a) * r), d: n * 0.2 }; scene.add(m); toms.push(m); }
  const drops = []; for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.85 })); m.visible = false; m.userData.G = gods[n % 3]; m.userData.s = n * 0.37; scene.add(m); drops.push(m); }
  const sparks = []; for (let n = 0; n < 18; n++) sparks.push(L('✦', [0, 0, 0], 1.6, { color: '#fff6a0' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    beijing: L('NEAR BEIJING', [SIGN.x, 11.6, SIGN.z], 1.2, { color: '#ffd23a' }),
    tenA: L('10 STOREYS', [0, 35, 8], 3.6, { color: '#ffffff' }), boring: L('BORING', [0, 41, 8], 4.6, { color: '#ffffff' }),
    shou: L('LONG LIFE', [-13.5, 47, 2], 3.0, { color: '#ffd23a' }), fu: L('FORTUNE', [0, 52.5, 2], 3.0, { color: '#ff7a59' }), lu: L('SUCCESS', [13.5, 47, 2], 3.0, { color: '#7fd0ff' }),
    sq: L('SQUARE ROOMS', [28, 16, 10], 1.6, { color: '#ffffff' }), rnd: L('ROUND GODS', [13.5, 45, 4], 2.6, { color: '#ffd23a' }),
    robes: L('ROOMS IN THE ROBES', [0, 49, 4], 3.0, { color: '#ffd23a' }),
    peach: L('PEACH ROOM', [PEACH.x, PEACH.y + 6.2, PEACH.z + 1], 1.5, { color: '#ffb0a0' }),
    tenB: L('10 STOREYS', [0, 47, 4], 3.6),
    y2001: L('2001', [0, 59.5, 2], 5.0), record: L('WORLD RECORD', [0, 52.6, 2], 3.8, { color: '#ffd23a' }), image: L('LARGEST IMAGE BUILDING', [0, 48.0, 2], 2.5, { color: '#ffffff' }),
    y2012: L('2012', [0, 56.5, 2], 5.0), ugly: L('UGLIEST?!', [0, 49.0, 2], 4.4, { color: '#ff4a3a' }),
    y2016: L('2016', [0, 56.0, 2], 5.0), weird: L('NO WEIRD BUILDINGS!', [0, 49.2, 2], 3.0, { color: '#ff4a3a' }),
  };
  const gus = kit.pigeon(scene, 1.0);
  const zzzB = B('zzz', [0, 0, 0], 1.0), comfyB = B('So comfy!', [0, 0, 0], 1.1), nextB = B('Next?', [0, 0, 0], 1.4);
  const title = L('TIANZI HOTEL', [0, 0, 0], 3.0), sub = L('Hebei, China · 2000', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const GUS0 = V3(SIGN.x, 7.6, SIGN.z);
  const GUSBED = PEACH.clone().add(V3(0, -1.75, 2.6));
  const HAT = V3(0, 37.6, 2.0);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 250) % 500) - 250; });
    cars.forEach(c => { const n = c.userData.n, dirn = n % 2 ? 1 : -1; c.position.set(((n * 83 + t * 18 * dirn) % 700 + 700) % 700 - 350, 0, 45 + (dirn > 0 ? -3 : 3)); c.rotation.y = dirn > 0 ? Math.PI / 2 : -Math.PI / 2; });
    show(lbl.beijing, t, 0.8, T0(1));
    // block
    block.visible = t >= T0(1) + 0.3 && t < T0(4) + 1.4; if (block.visible) { const k = t < T0(4) ? prog(t, T0(1) + 0.3, 0.9, ease.back) : 1 - prog(t, T0(4) + 0.2, 1.0, ease.inOut); block.scale.set(1, Math.max(0.01, k), 1); }
    show(lbl.tenA, t, T0(1) + 1.4, T0(2) + 1); show(lbl.boring, t, T0(3) + 1.6, T0(4));
    clones.forEach((m, n) => { const a = T0(3) + 0.3 + n * 0.09; m.visible = t >= a && t < T0(4) + 0.8; if (m.visible) { const k = prog(t, a, 0.5, ease.back) * (1 - prog(t, T0(4), 0.6)); m.scale.set(m.userData.s, Math.max(0.01, k * m.userData.s), m.userData.s); } });
    // gods rise
    gods.forEach((G, i) => { const a = T0(4) + 0.6 + [0.5, 0, 0.9][i]; G.g.visible = t >= a; if (G.g.visible) { const k = prog(t, a, 1.3, ease.back); G.g.scale.set(1, Math.max(0.01, k), 1); } });
    peach.visible = t >= T0(4) + 2.4; if (peach.visible) pop(peach, t, T0(4) + 2.4, 0.6);
    show(lbl.shou, t, T0(5) + 2.4, T0(6)); show(lbl.fu, t, T0(5) + 0.6, T0(6)); show(lbl.lu, t, T0(5) + 1.8, T0(6));
    // S6 square room bumps into a round god
    cube.visible = t >= T0(6) + 0.3 && t < T0(7) + 0.3; if (cube.visible) { pop(cube, t, T0(6) + 0.3); const k = prog(t, T0(6) + 0.9, 1.0, ease.in), bounce = prog(t, T0(6) + 1.9, 0.8, ease.out); cube.position.set(30 - 6.5 * k + 3 * Math.sin(bounce * Math.PI) * (bounce < 1 ? 1 : 0), 10 + Math.sin(bounce * Math.PI) * 2, 8); cube.rotation.z = Math.sin(bounce * Math.PI) * 0.5; }
    show(lbl.sq, t, T0(6) + 0.6, T0(7)); show(lbl.rnd, t, T0(6) + 1.8, T0(7));
    // S7 cutaway
    const cut = t >= T0(7) + 0.4 && t < T0(8) ? Math.min(prog(t, T0(7) + 0.4, 0.8), 1 - prog(t, T0(8) - 0.6, 0.6)) : 0;
    robeMats.forEach(m => { m.opacity = 1 - 0.7 * cut; m.depthWrite = cut < 0.05; }); floors.visible = cut > 0.05;
    show(lbl.robes, t, T0(7) + 0.8, T0(8));
    const night = Math.max(prog(t, T0(7) + 1.6, 0.8) * (1 - prog(t, T0(8), 0.6)), prog(t, T0(15), 1.5));
    WIN.emissiveIntensity = 0.9 * night + (t >= T0(14) && t < T0(15) ? 0.6 : 0);
    // S8 peach
    doorP.rotation.y = -1.6 * Math.max(prog(t, T0(8) + 1.6, 0.8, ease.out) * (1 - prog(t, T0(9), 0.5)), prog(t, T0(13) + 1.4, 0.6, ease.out));
    show(lbl.peach, t, T0(8) + 1.0, T0(9)); show(lbl.tenB, t, T0(9) + 1.2, T0(10));
    // S10 record
    trophy.visible = t >= T0(10) + 0.6 && t < T0(11); if (trophy.visible) { pop(trophy, t, T0(10) + 0.6, 0.6); trophy.rotation.y = t * 1.5; }
    show(lbl.y2001, t, T0(10) + 0.3, T0(11)); show(lbl.record, t, T0(10) + 1.2, T0(11)); show(lbl.image, t, T0(10) + 2.4, T0(11));
    confetti.forEach(m => { const u = m.userData; m.visible = t >= T0(10) + 1.2 && t < T0(11); if (m.visible) { const v = t - T0(10) - 1.2; m.position.set(u.x + Math.sin(v * 2 + u.s * 9) * 1.5, 50 - ((v * (5 + u.s * 4) + u.s * 40) % 50), u.z); m.rotation.set(v * 4 + u.s, v * 3, 0); } });
    // S11 tomatoes
    throwers.forEach((p, n) => { p.visible = t >= T0(11) && t < T0(12) + 0.5; if (p.visible) { pop(p, t, T0(11) + n * 0.05); p.rotation.y = Math.PI + Math.sin(t * 6 + n) * 0.3; } });
    toms.forEach(m => { const u = m.userData, a = T0(11) + 0.6 + u.d; m.visible = t >= a && t < T0(12) + 1.0; if (m.visible) { const k = prog(t, a, 0.9); m.position.lerpVectors(u.from, u.to, k); m.position.y += Math.sin(k * Math.PI) * 10; m.scale.set(1, k >= 1 ? 0.35 : 1, 1); if (k >= 1) m.scale.set(1.6, 1.6, 0.4); m.lookAt(V3(0, u.to.y, 0)); } });
    show(lbl.y2012, t, T0(11) + 0.3, T0(12)); show(lbl.ugly, t, T0(11) + 1.2, T0(12));
    // S12 nervous gods
    const nerv = t >= T0(12) + 1.2 && t < T0(13);
    gods.forEach((G, i) => { G.head.rotation.z = nerv ? Math.sin(t * 18 + i) * 0.05 : 0; G.g.rotation.y = nerv ? Math.sin(t * 9 + i * 2) * 0.012 : 0; });
    drops.forEach(m => { m.visible = nerv; if (m.visible) { const G = m.userData.G, ph = ((t - T0(12)) * 0.9 + m.userData.s) % 1; m.position.set(G.g.position.x + Math.sin(m.userData.s * 7) * 3.2, 34 - ph * 8, G.g.position.z + 2.4 + Math.cos(m.userData.s * 5)); } });
    show(lbl.y2016, t, T0(12) + 0.3, T0(13)); show(lbl.weird, t, T0(12) + 1.2, T0(13));
    sparks.forEach((s, n) => { s.visible = t >= T0(15) + 0.6 && t < T0(16); if (s.visible) { const a = n * 0.35 + t * 0.5, r = 24 + (n % 3) * 4; s.position.set(Math.cos(a) * r, 6 + (n % 6) * 7 + Math.sin(t * 2 + n), Math.sin(a) * r * 0.6 + 4); } });
    // Gus
    gus.visible = false; zzzB.visible = false; comfyB.visible = false; nextB.visible = false; gus.rotation.z = 0;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GUS0); gus.rotation.set(0, -0.5 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(15)) { gus.visible = true;
      const k = prog(t, T0(13) + 0.1, D(13) + 1.0, ease.inOut); gus.position.lerpVectors(GUS0, GUSBED, k); gus.position.y += Math.sin(k * Math.PI) * 9; gus.rotation.set(0, Math.atan2(GUSBED.x - GUS0.x, GUSBED.z - GUS0.z), 0); gus.userData.flap(t, k < 0.99);
      if (k >= 0.99) { gus.rotation.set(0, 0.3, 0.6 * prog(t, T0(14) + 2.0, 0.6)); zzzB.position.copy(gus.position).add(V3(0.6, 1.8, 0.4)); comfyB.position.copy(gus.position).add(V3(0.6, 1.9, 0.4)); show(comfyB, t, T0(14) + 0.6, T0(14) + 2.2); show(zzzB, t, T0(14) + 2.4, T0(15)); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(HAT).add(V3(lerp(7, 0, k), lerp(6, 0, k), lerp(7, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.6, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.8));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GUS0.x, GUS0.y + 0.4, GUS0.z], radius: 4, radius2: 16, height: 1.0, height2: 3.5, a0: -2.0, a1: 0.7, lookY: 0.8 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 72, radius2: 56, height: 14, height2: 18, a0: 0.8, a1: -0.6, lookY: 16 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [0, 15, 64], look: [0, 16, 0] }, to: { pos: [0, 14, 48], look: [0, 16, 0] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [12, 26, 62], look: [0, 12, 0] }, to: { pos: [34, 64, 112], look: [0, 0, 0] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 78, radius2: 64, height: 16, height2: 20, a0: -0.9, a1: 0.7, lookY: 20 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 72, radius2: 60, height: 22, height2: 25, a0: 0.7, a1: -0.6, lookY: 26 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [52, 14, 44], look: [18, 14, 6] }, to: { pos: [40, 12, 34], look: [16, 13, 6] }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 64, radius2: 50, height: 18, height2: 22, a0: -0.8, a1: 0.6, lookY: 22 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [PEACH.x, PEACH.y, PEACH.z], radius: 15, radius2: 10, height: 1.0, height2: 2.0, a0: -0.6, a1: 0.6, lookY: 0.6 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [-8, 2, 42], look: [0, 6, 0] }, to: { pos: [-14, 6, 52], look: [0, 34, 0] }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 76, radius2: 62, height: 26, height2: 30, a0: 0.6, a1: -0.6, lookY: 34 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 74, radius2: 62, height: 22, height2: 26, a0: -0.7, a1: 0.5, lookY: 33 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [-34, 14, 56], look: [0, 32, 0] }, to: { pos: [34, 14, 56], look: [0, 32, 0] }, push: 0 })
    .add({ t0: T0(13), from: { pos: [12, 12, 50], look: [-2, 14, 12] }, to: { pos: [-4, 16, 28], look: [PEACH.x, PEACH.y, PEACH.z] }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [GUSBED.x, GUSBED.y + 0.6, GUSBED.z], radius: 7, radius2: 4.6, height: 0.8, height2: 0.4, a0: -0.5, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 82, radius2: 68, height: 12, height2: 20, a0: -1.0, a1: 0.9, lookY: 22 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 92, radius2: 84, height: 16, height2: 18, a0: -0.3, a1: 0.3, lookY: 24 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [HAT.x, HAT.y, HAT.z], radius: 8, radius2: 5, height: 2.2, height2: 1.5, a0: 0.0, a1: 3.4, lookY: 0.5 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  dir.punch([T0(2), T0(3) + 1.6, T0(4) + 1.2, T0(6) + 1.9, T0(8) + 1.6, T0(10) + 0.6, T0(11) + 1.2, T0(12) + 1.2, T0(14) + 0.6].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.8, T0(1) + 0.3, T0(1) + 1.4, T0(3) + 1.6, T0(4) + 0.6, T0(4) + 1.1, T0(4) + 1.5, T0(5) + 0.6, T0(5) + 1.8, T0(5) + 2.4, T0(6) + 0.6, T0(6) + 1.8, T0(7) + 0.8, T0(8) + 1.0, T0(9) + 1.2, T0(10) + 0.3, T0(10) + 1.2, T0(10) + 2.4, T0(11) + 0.3, T0(11) + 1.2, T0(12) + 0.3, T0(12) + 1.2, T0(14) + 0.6, T0(14) + 2.4, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.9, type: 'thud' }, { t: T0(10) + 0.6, type: 'ding' }, { t: T0(11) + 1.5, type: 'thud' }, { t: T0(4) + 1.4, type: 'thud' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
