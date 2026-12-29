// Pena Palace — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. A granite peak rises at the origin; its summit plateau sits at Y0.
// The palace (group at [0, Y0, 0]): red old core (east), yellow new palace (west) with the big round tower,
// minaret, Triton portal (north face), outer walls ringing the rim boulders, the terrace (west) where Gus stands.
// Around it: forest of mixed trees, a spiral road with cars, Sintra town at the north foot, the Atlantic to the west.
import { withFollow, hudPlace, aimAt, along, soldier, rockTexture, waterTexture, instBoxes } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -180, right: 180, top: 180, bottom: -180 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const D = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);
  const LAST = S.length - 1, TITLE = S.length - 2;

  // ---------------- key word times ----------------
  const wSintra = wAt(/sintra/i, 0, 1.6), wFantasy = wAt(/fantasy/i, 0, 3.0), wFar = wAt(/far/i, 0, 4.4);
  const w1838 = wAt(/eighteen/i, 1, 0.5), wFerd = wAt(/ferdinand/i, 1, 2.2), wHusb = wAt(/husband/i, 1, 3.4);
  const wFlat = wAt(/flatten/i, 2, 0.6), wBox = wAt(/box/i, 2, 2.8);
  const wGranite = wAt(/granite/i, 3, 1.8), w480 = wAt(/four/i, 3, 2.8);
  const wClimb = wAt(/climb/i, 4, 1.4), wGrown = wAt(/grown/i, 4, 3.0);
  const wRuin = wAt(/ruin/i, 5, 0.4), wMon = wAt(/monastery/i, 5, 1.8), wChapel = wAt(/chapel/i, 5, 2.8);
  const wCore = wAt(/core/i, 6, 0.9), wWrap = wAt(/wrap/i, 6, 1.4);
  const wOne = wAt(/one/i, 7, 1.4), wEvery = wAt(/every/i, 7, 2.2);
  const wMoor = wAt(/moorish/i, 8, 0.1), wGoth = wAt(/gothic/i, 8, 1.2), wManu = wAt(/manueline|windows/i, 8, 2.4), wRen = wAt(/renaissance/i, 8, 3.4), wPurp = wAt(/purpose/i, 8, 4.6);
  const wMonster = wAt(/monster/i, 9, 1.8), wHalf = wAt(/half/i, 9, 2.4), wDoor = wAt(/door/i, 9, 3.6);
  const wRose = wAt(/rose/i, 10, 2.2), wYellow = wAt(/yellow/i, 10, 3.6);
  const wFaded = wAt(/faded/i, 11, 1.4), wDecades = wAt(/decades/i, 11, 2.2), wGrey = wAt(/grey|gray/i, 11, 3.2);
  const w1990 = wAt(/nineteen/i, 12, 0.3), wRestor = wAt(/restorers/i, 12, 1.4), wOrig = wAt(/original/i, 12, 2.6);
  const wBare = wAt(/bare/i, 13, 2.2), wForest = wAt(/forest/i, 13, 3.2);
  const wPlant = wAt(/plant/i, 14, 0.8), w85 = wAt(/eighty/i, 14, 1.4), wCont = wAt(/continent/i, 14, 3.6);
  const wFog = wAt(/fog/i, 15, 0.8), wSwallow = wAt(/swallows/i, 15, 2.2);
  const wFans = wAt(/fans/i, 16, 0.3), wTour = wAt(/tourists/i, 16, 1.4), wStops = wAt(/stops/i, 16, 2.6), wRolls = wAt(/rolls/i, 16, 3.8);
  const w1854 = wAt(/eighteen/i, 17, 1.6), wCrown = wAt(/crown/i, 17, 3.4);

  // ---------------- terrain ----------------
  const Y0 = 85;
  const Hn = (x, z) => {
    const r = Math.hypot(x, z);
    let h = r < 28 ? Y0 : Y0 * Math.exp(-Math.pow((r - 28) / 80, 1.3));
    h += (Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06) + 0.5 * Math.sin(x * 0.13 - z * 0.11) + 0.3 * Math.cos(x * 0.31 + z * 0.27)) * 3.2 * clamp((r - 28) / 25);
    return Math.max(0, h * clamp((470 - r) / 90));
  };
  {
    const N = 170, SZ = 960, g = new THREE.PlaneGeometry(SZ, SZ, N, N); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = [], c = new THREE.Color();
    const scrub = new THREE.Color(0x8d875a), green = new THREE.Color(0x6c8a46), rock = new THREE.Color(0x9a958b), low = new THREE.Color(0x8fae6a);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = Hn(x, z); p.setY(i, h);
      const r = Math.hypot(x, z), n = 0.5 + 0.5 * Math.sin(x * 0.21 + z * 0.17);
      c.copy(scrub).lerp(green, n * 0.6);
      if (r < 70) c.lerp(rock, clamp((70 - r) / 35) * 0.85);
      if (h < 6) c.lerp(low, clamp((6 - h) / 6));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const sp = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, 128, 128); let sd = 11; const R_ = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 260; k++) { const v = 150 + R_() * 105 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(R_() * 128, R_() * 128, 2 + R_() * 6, 1.5 + R_() * 4, R_() * 3, 0, 6.3); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(220, 220); return t; })();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: sp, vertexColors: true, flatShading: true, roughness: 1 })); m.receiveShadow = true; m.castShadow = true; scene.add(m);
  }
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), kit.mat(0x8fae6a, { roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.y = -0.1; g.receiveShadow = true; scene.add(g); }
  const seaTex = waterTexture(); seaTex.repeat.set(60, 140);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2600, 6000), new THREE.MeshStandardMaterial({ map: seaTex, color: 0xcfe6ee, roughness: 0.3, metalness: 0.1 })); m.rotation.x = -Math.PI / 2; m.position.set(-430 - 1300, 0.4, 0); scene.add(m); }

  { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#8e887e'; x.fillRect(0, 0, 128, 128); let sd = 21; const R_ = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < 8; r++) for (let k = -1; k < 9; k++) { const v = 175 + R_() * 50 | 0; x.fillStyle = `rgb(${v},${v - 4},${v - 12})`; x.fillRect(k * 16 + (r % 2) * 8 + 1, r * 16 + 1, 14, 14); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12);
    const pv = new THREE.Mesh(new THREE.CircleGeometry(27.5, 40), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); pv.rotation.x = -Math.PI / 2; pv.position.y = Y0 + 0.05; pv.receiveShadow = true; scene.add(pv); }
  // ---------------- granite boulders ----------------
  const rockBase = rockTexture();
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
  const boulderGeo = new THREE.IcosahedronGeometry(1, 0);
  const instRocks = (parent, list) => {
    const m = new THREE.InstancedMesh(boulderGeo, graniteMat, list.length); const d = new THREE.Object3D(), col = new THREE.Color();
    list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.r[0], o.r[1], o.r[2]); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.set(o.c)); });
    m.instanceColor.needsUpdate = true; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const RIMY = Y0 - 12;
  const rimG = new THREE.Group(); rimG.position.y = RIMY; scene.add(rimG);
  {
    const rr = rng(5), list = [], GC = [0xc9c4b8, 0xb8b2a6, 0xd6d1c5, 0xa9a397];
    for (let k = 0; k < 120; k++) {
      const a = rr() * 6.283, r = 27 + Math.pow(rr(), 0.6) * 24; const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (x < -22 && Math.abs(z - 3) < 13) continue;     // terrace
      const s = 1.2 + rr() * 2.6; list.push({ p: [x, Hn(x, z) - RIMY + s * 0.3, z], r: [rr() * 3, rr() * 3, rr() * 3], s: [s * (1 + rr() * 0.5), s * (0.7 + rr() * 0.5), s * (1 + rr() * 0.4)], c: GC[k % 4] });
    }
    instRocks(rimG, list);
    const sl = [];
    for (let k = 0; k < 420; k++) { const a = rr() * 6.283, r = 50 + rr() * 200; const x = Math.cos(a) * r, z = Math.sin(a) * r; const s = 1 + rr() * 3.5; sl.push({ p: [x, Hn(x, z) + s * 0.2, z], r: [rr() * 3, rr() * 3, rr() * 3], s: [s * 1.3, s * 0.8, s], c: GC[k % 4] }); }
    instRocks(scene, sl);
  }

  // ---------------- palace ----------------
  const masonTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, 128, 128); let sd = 3; const R_ = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < 6; r++) for (let k = -1; k < 5; k++) { const v = 222 + R_() * 33 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(k * 32 + (r % 2) * 16 + 2, r * 21.33 + 2, 28, 17.3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const worldUV = (mesh, sc = 0.32) => { const g = mesh.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, k = mesh.scale; if (!uv || !n) return;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) * k.x, y = p.getY(i) * k.y, z = p.getZ(i) * k.z, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ay > ax && ay > az) { u = x; v = z; } else if (ax > az) { u = z; v = y; } else { u = x; v = y; } uv.setXY(i, u * sc, v * sc); } mesh.geometry = g; };
  const GREY = new THREE.Color(0xa29c92), RED = new THREE.Color(0xbf4a3d), YEL = new THREE.Color(0xf2bf30);
  const redM = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ map: masonTex, color: GREY.clone(), roughness: 0.85 }));
  const yelM = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ map: masonTex, color: GREY.clone(), roughness: 0.85 }));
  const stoneM = new THREE.MeshStandardMaterial({ map: masonTex, color: 0xc7bfaf, roughness: 0.95 }), trimM = kit.mat(0xefe8d8), darkM = kit.mat(0x2a2420, { roughness: 0.6 });
  const domeM = kit.mat(0x6f8ea4, { roughness: 0.5, flatShading: true });
  const tileTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#f4f0e4'; g.fillRect(0, 0, 128, 32); for (let k = 0; k < 8; k++) { g.fillStyle = '#2f6fb0'; g.beginPath(); g.moveTo(k * 16 + 8, 4); g.lineTo(k * 16 + 14, 16); g.lineTo(k * 16 + 8, 28); g.lineTo(k * 16 + 2, 16); g.closePath(); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); return t; })();
  const tileM = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.4 });
  const palace = new THREE.Group(); palace.position.set(0, Y0, 0); scene.add(palace);
  const blk = (parent, s, m, p) => kit.box(parent, s, 0, p, { material: m });
  const GL = new Map(); const gl = G => { if (!GL.has(G)) GL.set(G, { merl: new Map(), win: [], frame: [] }); return GL.get(G); };
  const addM = (G, m, o) => { const M = gl(G).merl; if (!M.has(m)) M.set(m, []); M.get(m).push(o); };
  const crenel = (G, m, cx, cz, w, d, top, y0 = 0) => { for (let x = -w / 2 + 0.5; x <= w / 2 - 0.4; x += 1.8) for (const s of [-1, 1]) addM(G, m, { p: [cx + x, y0 + top + 0.5, cz + s * (d / 2 - 0.35)], s: [0.9, 1.0, 0.7] }); for (let z = -d / 2 + 1.4; z <= d / 2 - 1.3; z += 1.8) for (const s of [-1, 1]) addM(G, m, { p: [cx + s * (w / 2 - 0.35), y0 + top + 0.5, cz + z], s: [0.7, 1.0, 0.9] }); };
  const crenelR = (G, m, cx, cz, r, top) => { const n = Math.round(r * 3.2); for (let k = 0; k < n; k++) { const a = k / n * 6.283; addM(G, m, { p: [cx + Math.cos(a) * (r - 0.3), top + 0.5, cz + Math.sin(a) * (r - 0.3)], s: [0.8, 1.0, 0.6], ry: -a + Math.PI / 2 }); } };
  const windows = (G, cx, cz, w, d, rows, face, step = 2.6) => {
    // face: 'S' (+z), 'N' (-z), 'E' (+x), 'W' (-x)
    const along = face === 'S' || face === 'N' ? w : d, n = Math.floor((along - 2) / step);
    for (let r = 0; r < rows.length; r++) for (let k = 0; k < n; k++) {
      const o = -((n - 1) / 2) * step + k * step, y = rows[r];
      const p = face === 'S' ? [cx + o, y, cz + d / 2] : face === 'N' ? [cx + o, y, cz - d / 2] : face === 'E' ? [cx + w / 2, y, cz + o] : [cx - w / 2, y, cz + o];
      const nrm = face === 'S' ? [0, 0, 1] : face === 'N' ? [0, 0, -1] : face === 'E' ? [1, 0, 0] : [-1, 0, 0];
      const rot = face === 'E' || face === 'W' ? Math.PI / 2 : 0;
      gl(G).frame.push({ p: [p[0] + nrm[0] * 0.06, y, p[2] + nrm[2] * 0.06], s: [1.5, 2.4, 0.12], ry: rot });
      gl(G).win.push({ p: [p[0] + nrm[0] * 0.12, y - 0.05, p[2] + nrm[2] * 0.12], s: [0.95, 1.8, 0.12], ry: rot });
    }
  };
  // --- old core (red): monastery block + chapel + cloister arcade ---
  const coreG = new THREE.Group(); palace.add(coreG);
  blk(coreG, [16, 9, 14], redM[0], [11, 0, -1]); crenel(coreG, redM[1], 11, -1, 16, 14, 9);
  windows(coreG, 11, -1, 16, 14, [6.2], 'N'); windows(coreG, 11, -1, 16, 14, [6.2], 'E');
  blk(coreG, [8, 12, 6], redM[0], [5, 0, -10]); crenel(coreG, redM[1], 5, -10, 8, 6, 12); windows(coreG, 5, -10, 8, 6, [8.5], 'N', 2.4);
  // cloister arcade on the south face
  for (let k = 0; k < 6; k++) { const x = 4.5 + k * 2.6; const col = blk(coreG, [0.45, 3.6, 0.45], trimM, [x, 0, 6.35]); const ar = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.18, 6, 12, Math.PI), trimM); ar.position.set(x + 1.3, 3.6, 6.35); coreG.add(ar); }
  blk(coreG, [15.8, 0.5, 0.6], trimM, [11.3, 4.75, 6.35]);
  for (let k = 0; k < 5; k++) blk(coreG, [1.9, 3.4, 0.1], darkM, [5.8 + k * 2.6, 0, 6.05]);
  const coreMeshes = []; coreG.traverse(o => o.isMesh && coreMeshes.push(o));
  // clock tower (red, Renaissance cupola)
  const clockG = new THREE.Group(); clockG.position.set(19, 0, -8); palace.add(clockG);
  blk(clockG, [5, 22, 5], redM[2], [0, 0, 0]); blk(clockG, [5.8, 0.7, 5.8], trimM, [0, 22, 0]);
  { const dr = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.2, 2.4, 12), redM[2]); dr.position.y = 23.9; clockG.add(dr);
    const dm = new THREE.Mesh(new THREE.SphereGeometry(2.25, 14, 8, 0, 6.283, 0, Math.PI / 2), domeM); dm.position.y = 25.1; dm.castShadow = true; clockG.add(dm);
    const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.6, 8), trimM); ln.position.y = 27.8; clockG.add(ln);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 8), domeM); sp.position.y = 29.3; clockG.add(sp);
    for (const [x, z, ry] of [[0, 2.56, 0], [2.56, 0, Math.PI / 2], [0, -2.56, 0], [-2.56, 0, Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 20), trimM); f.rotation.set(Math.PI / 2, 0, ry); f.position.set(x, 18.5, z); clockG.add(f); const hnd = blk(clockG, [0.12, 0.9, 0.06], darkM, [x * 1.03, 18.4, z * 1.03]); hnd.rotation.y = ry; }
    for (const y of [8, 12.5]) for (const [x, z, ry] of [[0, 2.52, 0], [2.52, 0, Math.PI / 2], [-2.52, 0, Math.PI / 2]]) { blk(clockG, [1.3, 2.2, 0.12], trimM, [x, y, z]).rotation.y = ry; blk(clockG, [0.85, 1.7, 0.14], darkM, [x * 1.02, y + 0.15, z * 1.02]).rotation.y = ry; } }
  // --- new palace (yellow) ---
  const newG = new THREE.Group(); palace.add(newG);
  blk(newG, [20, 11, 12], yelM[0], [-8, 0, 1]); crenel(newG, yelM[1], -8, 1, 20, 12, 11);
  blk(newG, [10, 5, 7], yelM[1], [-5, 11, 1.5]); crenel(newG, yelM[1], -5, 1.5, 10, 7, 5, 11);
  windows(newG, -8, 1, 20, 12, [3.2, 7.6], 'S', 2.8); windows(newG, -8, 1, 20, 12, [7.6], 'N', 2.8);
  // Manueline window frames: twisted columns + ornate arch on the south face (lower row)
  const manuG = new THREE.Group(); newG.add(manuG);
  for (let k = 0; k < 6; k++) { const x = -8 - 2.5 * 2.8 + k * 2.8; for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.5, 6), trimM); c.position.set(x + s * 0.82, 3.2, 7.25); manuG.add(c); for (let j = 0; j < 4; j++) { const tw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 4, 8), trimM); tw.rotation.x = Math.PI / 2 + 0.5; tw.position.set(x + s * 0.82, 2.2 + j * 0.65, 7.25); manuG.add(tw); } }
    const ar = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.16, 5, 14, Math.PI), trimM); ar.position.set(x, 4.45, 7.25); manuG.add(ar);
    const kn = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 6), trimM); kn.position.set(x, 5.6, 7.25); manuG.add(kn); }
  // big round tower with tiled band + onion dome (Moorish)
  const bigT = new THREE.Group(); bigT.position.set(-19, 0, 5); palace.add(bigT);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.6, 19, 22), yelM[2]); c.position.y = 9.5; c.castShadow = c.receiveShadow = true; bigT.add(c);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(5.42, 5.42, 1.5, 22, 1, true), tileM); band.position.y = 16.4; bigT.add(band);
    const pts = []; for (let k = 0; k <= 14; k++) { const u = k / 14; const r = 4.8 * Math.sin(Math.min(1, u * 1.45) * Math.PI * 0.75 + 0.6) * (1 - u * 0.92); pts.push(new THREE.Vector2(Math.max(0.05, r), u * 8)); }
    const dm = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), domeM); dm.position.y = 19; dm.castShadow = true; bigT.add(dm);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.25, 2, 6), trimM); sp.position.y = 27.6; bigT.add(sp); }
  crenelR(bigT, yelM[1], 0, 0, 5.3, 19);
  for (let k = 0; k < 7; k++) { const a = -0.3 + k * 0.55; const x = Math.cos(a) * 5.45, z = Math.sin(a) * 5.45; for (const y of [5, 10.5]) { const f = blk(bigT, [1.4, 2.3, 0.12], trimM, [x, y, z]); f.rotation.y = -a + Math.PI / 2; const w = blk(bigT, [0.9, 1.7, 0.14], darkM, [x * 1.01, y + 0.15, z * 1.01]); w.rotation.y = -a + Math.PI / 2; } }
  // minaret with small onion dome
  const minG = new THREE.Group(); minG.position.set(-12, 0, -6.5); palace.add(minG);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 24, 12), yelM[2]); c.position.y = 12; c.castShadow = true; minG.add(c);
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.5, 12), trimM); bal.position.y = 20; minG.add(bal);
    const pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push(new THREE.Vector2(Math.max(0.03, 1.9 * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.75 + 0.5) * (1 - u * 0.95)), u * 3.4)); }
    const dm = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), domeM); dm.position.y = 24; minG.add(dm); }
  // Triton portal on the north face of the new palace
  const triG = new THREE.Group(); triG.position.set(-6, 0, -5); palace.add(triG);
  { blk(triG, [6.5, 9, 1.6], yelM[0], [0, 0, -0.6]);
    blk(triG, [3, 4.6, 0.2], darkM, [0, 0, -1.45]); const ar = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 14, 1, false, 0, Math.PI), darkM); ar.rotation.set(Math.PI / 2, 0, Math.PI / 2); ar.position.set(0, 4.6, -1.45); triG.add(ar);
    const arT = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.22, 6, 16, Math.PI), trimM); arT.position.set(0, 4.6, -1.5); triG.add(arT); }
  const triton = new THREE.Group(); triton.position.set(0, 7.0, -1.6); triG.add(triton);
  const tritM = kit.mat(0x7c8a72, { roughness: 0.8, flatShading: true });
  { // shell fan
    for (let k = 0; k < 9; k++) { const a = -1.3 + k * (2.6 / 8); const r = kit.box(triton, [0.42, 2.4, 0.3], 0xe8dcc0, [0, 0, 0], { center: true }); r.geometry = r.geometry.clone(); r.geometry.translate(0, 1.2, 0); r.rotation.z = a; r.position.set(0, -0.4, 0.15); }
    const torso = kit.box(triton, [1.3, 1.6, 0.9], 0, [0, -0.2, -0.5], { material: tritM });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), tritM); head.position.set(0, 1.85, -0.6); head.castShadow = true; triton.add(head); triton.userData.head = head;
    for (let k = 0; k < 7; k++) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 5), tritM); const a = -1.2 + k * 0.4; h.position.set(Math.sin(a) * 0.55, 2.2 + Math.cos(a) * 0.3, -0.5); h.rotation.z = -a; head.parent.add(h); }
    const mouth = kit.box(triton, [0.5, 0.18, 0.1], 0, [0, 1.55, -1.18], { material: darkM, center: true });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), kit.mat(0xffe9a0, { emissive: 0xffc040, emissiveIntensity: 0.6 })); e.position.set(s * 0.22, 1.98, -1.17); triton.add(e); }
    const arms = []; for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.75, 0.4, -0.6); triton.add(piv); kit.box(piv, [0.36, 1.5, 0.36], 0, [0, -1.2, 0], { material: tritM }); piv.rotation.z = s * 2.2; arms.push(piv); }
    triton.userData.arms = arms;
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.28, 5, 10, Math.PI * 1.3), tritM); tail.position.set(0, -1.5, -0.6); tail.rotation.z = 0.6; triton.add(tail); }
  for (const [G, o] of GL) { for (const [m, list] of o.merl) instBoxes(G, m, list); if (o.frame.length) { instBoxes(G, trimM, o.frame); instBoxes(G, darkM, o.win, false); } }
  // terrace (Queen's terrace) on the west rim, with parapets
  const TX = -31, TZ = 3, TOPY = -0.6, PAR = 1.1;
  blk(palace, [12, 8, 12], stoneM, [TX, -8.6, TZ]);
  blk(palace, [12.4, 0.6, 12.4], kit.mat(0xd2cabb), [TX, -1.2, TZ]);
  blk(palace, [0.5, PAR, 12.4], stoneM, [TX - 6, TOPY, TZ]); blk(palace, [12.4, PAR, 0.5], stoneM, [TX, TOPY, TZ + 6]); blk(palace, [12.4, PAR, 0.5], stoneM, [TX, TOPY, TZ - 6]);
  const PARY = Y0 + TOPY + PAR;                         // parapet top (world)
  // Moorish gate (grey stone with small domes) on the north rim
  const gateG = new THREE.Group(); gateG.position.set(-1, 0, -26); palace.add(gateG);
  { blk(gateG, [7, 7, 3], stoneM, [0, -3, 0]); blk(gateG, [2.4, 4, 0.2], darkM, [0, -3, -1.55]);
    const ar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.2, 14, 1, false, 0, Math.PI * 1.2), darkM); ar.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.3); ar.position.set(0, 1.0, -1.55); gateG.add(ar);
    for (const x of [-2.6, 0, 2.6]) { const d = new THREE.Mesh(new THREE.SphereGeometry(x ? 0.9 : 1.3, 10, 6, 0, 6.283, 0, Math.PI / 2), domeM); d.position.set(x, 4, 0); gateG.add(d); } }
  // outer walls on the rim, climbing over the boulders (segments rise in S4)
  const wallSegs = [];
  {
    const R = 26.5, n = 22;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283, am = (a0 + a1) / 2;
      const xm = Math.cos(am) * R, zm = Math.sin(am) * R;
      if (xm < -20 && Math.abs(zm - 3) < 10) continue;           // terrace
      if (Math.abs(xm + 1) < 5 && zm < -20) continue;             // gate
      const L = 2 * R * Math.sin(Math.PI / n) + 0.4;
      const base = Hn(Math.cos(am) * (R + 3), Math.sin(am) * (R + 3)) - Y0 - 5 - (k % 3) * 1.5;
      const top = 4 + (k % 4 === 0 ? 2 : 0);
      const g = new THREE.Group(); g.position.set(xm, base, zm); g.rotation.y = -am + Math.PI / 2; palace.add(g);
      kit.box(g, [L, top - base, 1.6], 0, [0, 0, 0], { material: stoneM });
      const ml = []; for (let x = -L / 2 + 0.5; x < L / 2; x += 1.7) ml.push({ p: [x, top - base + 0.45, 0.5], s: [0.8, 0.9, 0.5] });
      instBoxes(g, stoneM, ml);
      wallSegs.push({ g, a: Math.atan2(zm, xm) });
    }
  }
  const palaceMeshes = []; palace.traverse(o => o.isMesh && palaceMeshes.push(o));
  { const MS = new Set([...redM, ...yelM, stoneM]); palace.traverse(o => { if (o.isMesh && !o.isInstancedMesh && MS.has(o.material)) worldUV(o); }); }
  // scaffolds (S12) round the big tower and the clock tower
  const scafG = new THREE.Group(); palace.add(scafG); scafG.visible = false;
  {
    const sl = [];
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, r = 6.6; sl.push({ p: [-19 + Math.cos(a) * r, 9.5, 5 + Math.sin(a) * r], s: [0.15, 19, 0.15] }); }
    for (const y of [4, 8, 12, 16]) for (let k = 0; k < 14; k++) { const a = (k + 0.5) / 14 * 6.283, r = 6.4; sl.push({ p: [-19 + Math.cos(a) * r, y, 5 + Math.sin(a) * r], s: [1.0, 0.12, 3.0], ry: -a, c: 0xa77d4f }); }
    for (const [x, z] of [[16.2, -5.2], [21.8, -5.2], [16.2, -10.8], [21.8, -10.8]]) sl.push({ p: [x, 11, z], s: [0.15, 22, 0.15] });
    for (const y of [5, 10, 15, 20]) { sl.push({ p: [19, y, -5.0], s: [6, 0.12, 1.1], c: 0xa77d4f }); sl.push({ p: [22, y, -8], s: [1.1, 0.12, 6], c: 0xa77d4f }); }
    instBoxes(scafG, kit.mat(0xc9ccd0, { unique: true }), sl);
  }
  // the naive square box (S2-S3), split in 4 pieces
  const boxG = new THREE.Group(); boxG.position.set(0, Y0, 0); scene.add(boxG); boxG.visible = false;
  const boxPieces = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => { const g = new THREE.Group(); g.position.set(sx * 10, 0, sz * 6); boxG.add(g); kit.box(g, [19.8, 14, 11.8], 0x9fa4aa, [0, 0, 0]); const wl = []; for (let x = -8; x <= 8; x += 3.2) for (const y of [4, 9]) wl.push({ p: [x, y, sz * 5.95], s: [1.3, 1.6, 0.1] }); instBoxes(g, darkM, wl, false); g.userData.s = [sx, sz]; return g; });

  // ---------------- forest (mixed trees from many continents) ----------------
  const HOOK = z => Math.sin(z * 0.03) * 7;            // hook path x for a given z (z from 250 down to 60)
  const trees = []; {
    const rt = rng(9); let guard = 0;
    while (trees.length < 4600 && guard++ < 80000) {
      const near = rt() < 0.3; const x = near ? HOOK(0) + (rt() - 0.5) * 40 : (rt() - 0.5) * 860, z = near ? 60 + rt() * 200 : (rt() - 0.5) * 860;
      const r = Math.hypot(x, z); if (r < 40 || r > 420) continue;
      if (x < -400) continue;
      if (z > 55 && z < 265 && Math.abs(x - HOOK(z)) < 3.2) continue;
      if (z < -210 && x > -140 && x < 180) continue;     // town
      if (r < 52 && x < -25 && Math.abs(z - 3) < 14) continue;
      const type = [0, 0, 1, 1, 2, 3][Math.floor(rt() * 6)];
      trees.push({ x, y: Hn(x, z), z, s: 0.8 + rt() * 0.7, ry: rt() * 6, type, c: rt(), r });
    }
  }
  const TT = [
    { trunk: new THREE.CylinderGeometry(0.28, 0.42, 1, 6), crown: new THREE.IcosahedronGeometry(1, 0), th: 5, cs: [3.4, 2.8, 3.4], cy: 6.8, cols: [0x4f7d3a, 0x5f8f42, 0x6f9a48] },          // broadleaf
    { trunk: new THREE.CylinderGeometry(0.22, 0.35, 1, 6), crown: new THREE.ConeGeometry(1, 1, 7), th: 3, cs: [2.6, 11, 2.6], cy: 8, cols: [0x2f5a36, 0x3a6a3e, 0x335f40] },           // conifer
    { trunk: new THREE.CylinderGeometry(0.2, 0.3, 1, 6), crown: new THREE.ConeGeometry(1, 1, 8), th: 4.2, cs: [3.2, 1.3, 3.2], cy: 4.4, cols: [0x86b84a, 0x77a83e], flip: true },          // tree fern
    { trunk: new THREE.CylinderGeometry(0.2, 0.28, 1, 6), crown: new THREE.IcosahedronGeometry(1, 0), th: 9, cs: [2.2, 3.6, 2.2], cy: 10.5, cols: [0x7f9a6a, 0x8fa878] },              // eucalyptus
  ];
  const treeMesh = TT.map((tt, ti) => {
    const list = trees.filter(t => t.type === ti);
    const tm = new THREE.InstancedMesh(tt.trunk, kit.mat(0x5b4330, { unique: true }), list.length);
    const cm = new THREE.InstancedMesh(tt.crown, kit.mat(0xffffff, { unique: true, flatShading: true }), list.length);
    const col = new THREE.Color(); list.forEach((t, i) => cm.setColorAt(i, col.set(tt.cols[i % tt.cols.length])));
    cm.instanceColor.needsUpdate = true; tm.castShadow = cm.castShadow = true; cm.receiveShadow = true; scene.add(tm, cm);
    return { tm, cm, list, tt };
  });
  const _d = new THREE.Object3D();
  let treeState = -1;
  const setTrees = (kf, key) => {
    if (key !== undefined && key === treeState) return; treeState = key;
    for (const { tm, cm, list, tt } of treeMesh) {
      list.forEach((t, i) => {
        const k = Math.max(0.0001, kf(t)), s = t.s * k;
        _d.position.set(t.x, t.y + tt.th * s / 2, t.z); _d.rotation.set(0, t.ry, 0); _d.scale.set(s, tt.th * s, s); _d.updateMatrix(); tm.setMatrixAt(i, _d.matrix);
        _d.position.set(t.x, t.y + tt.cy * s, t.z); _d.rotation.set(tt.flip ? Math.PI : 0, t.ry, 0); _d.scale.set(tt.cs[0] * s, tt.cs[1] * s, tt.cs[2] * s); _d.updateMatrix(); cm.setMatrixAt(i, _d.matrix);
      });
      tm.instanceMatrix.needsUpdate = cm.instanceMatrix.needsUpdate = true;
    }
  };
  setTrees(() => 1, 1);
  // undergrowth along the hook corridor (close detail)
  { const bl = [], rb = rng(19), greens = [0x4f7d3a, 0x5f8f42, 0x41703a, 0x6f9a48, 0x86b84a];
    for (let k = 0; k < 1400; k++) { const z = 60 + rb() * 200, side = rb() < 0.5 ? -1 : 1, x = HOOK(z) + side * (1.7 + rb() * 6); const s = 0.6 + rb() * 1.2; bl.push({ p: [x, Hn(x, z) + s * 0.35, z], s: [s * 1.4, s, s * 1.3], ry: rb() * 6, c: greens[k % 5] }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true, flatShading: true }), bl, false); }

  // ---------------- Sintra town (north foot) ----------------
  { const rh = rng(31), wl = [], rl = [], WC = [0xf4efe4, 0xf2e2c4, 0xf0d6c8, 0xe9e4d0, 0xf6d98e];
    for (let k = 0; k < 340; k++) { const x = -130 + rh() * 300, z = -420 + rh() * 200; const h = 5 + rh() * 6, w = 6 + rh() * 5, d = 6 + rh() * 4, y = Hn(x, z); wl.push({ p: [x, y + h / 2, z], s: [w, h, d], c: WC[k % 5] }); rl.push({ p: [x, y + h + 1.2, z], s: [w * 0.74, 2.4, d * 0.74], ry: Math.PI / 4, c: 0xb8583a }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), wl);
    const rm = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), kit.mat(0xffffff, { unique: true, flatShading: true }), rl.length); const c = new THREE.Color();
    rl.forEach((o, i) => { _d.position.set(...o.p); _d.rotation.set(0, o.ry, 0); _d.scale.set(o.s[0], o.s[1], o.s[2]); _d.updateMatrix(); rm.setMatrixAt(i, _d.matrix); rm.setColorAt(i, c.set(o.c)); }); rm.castShadow = true; scene.add(rm); }

  // ---------------- spiral road + cars ----------------
  const ROAD = []; for (let k = 0; k <= 160; k++) { const u = k / 160, r = 300 - 262 * u, a = -Math.PI / 2 - 2.3 * Math.PI * (1 - u); const x = Math.cos(a) * r, z = Math.sin(a) * r; ROAD.push([x, Hn(x, z) + 0.25, z]); }
  { const rl = []; for (let k = 1; k < ROAD.length; k++) { const a = ROAD[k - 1], b = ROAD[k]; const L = Math.hypot(b[0] - a[0], b[2] - a[2]); rl.push({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [L + 0.6, 0.3, 6], ry: -Math.atan2(b[2] - a[2], b[0] - a[0]), rz: Math.atan2(b[1] - a[1], L) }); }
    instBoxes(scene, kit.mat(0x8c8478, { unique: true }), rl, false); }
  const RLEN = (() => { let s = 0; for (let k = 1; k < ROAD.length; k++) s += Math.hypot(ROAD[k][0] - ROAD[k - 1][0], ROAD[k][1] - ROAD[k - 1][1], ROAD[k][2] - ROAD[k - 1][2]); return s; })();
  const cars = []; for (let k = 0; k < 14; k++) cars.push({ g: kit.car(scene, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][k % 6]), off: k / 14, dir: k % 2 ? 1 : -1 });

  // ---------------- people ----------------
  const JACK = [0x3d4a6b, 0xa8443a, 0x6c7a44, 0xc9a25a, 0x5a4a6a, 0x2f6f8a, 0xe0e0e0];
  const ferd = soldier(kit, scene, [2, Y0, 16], 0x23324f, 1, { hat: true, pants: 0x1c1c1c });
  ferd.rotation.y = -Math.PI / 2 + 0.6;
  const deed = new THREE.Group(); deed.position.set(0.45, 1.25, 0); ferd.userData.body.add(deed);
  const deedTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#f3e7c6'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#6a4a2a'; for (let k = 0; k < 9; k++) g.fillRect(16, 30 + k * 16, 70 + (k * 37 % 30), 5); g.fillStyle = '#b23a2a'; g.beginPath(); g.arc(96, 168, 12, 0, 6.3); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const deedP = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), new THREE.MeshStandardMaterial({ map: deedTex, side: THREE.DoubleSide })); deedP.geometry.translate(0, -0.45, 0); deedP.rotation.y = Math.PI / 2; deed.add(deedP);
  const ferdRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.66, 6), kit.mat(0xe2d3ac)); ferdRoll.rotation.x = Math.PI / 2; ferdRoll.rotation.z = Math.PI / 2; deed.add(ferdRoll);
  const tourists = [[-34, -1.5, 0], [-32.5, -0.5, 1], [-30.5, -2.5, 2], [-29, 0.5, 3]].map(([x, z, n]) => { const p = soldier(kit, scene, [x, Y0 + TOPY, z], JACK[n + 1], n * 1.3, { hat: false, pants: 0x34343a }); p.rotation.y = Math.PI; return p; });
  const walkers = []; for (let k = 0; k < 8; k++) walkers.push(soldier(kit, scene, [0, Y0, 0], JACK[k % JACK.length], k * 0.7, { hat: false, pants: 0x30303a }));
  const restorers = [[-19 + 6.9, 8.1, 5, -0.1], [-19 - 2, 12.1, 5 + 6.6, 1.6], [19, 10.1, -4.6, 0], [22.4, 15.1, -8, 0]].map(([x, y, z, ry], n) => { const p = soldier(kit, palace, [x, y, z], 0xe8e2d4, n, { hat: false, pants: 0x5a6a7a }); p.rotation.y = ry; p.visible = false; return p; });
  const resetPose = ud => { ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.legs.forEach(l => l.rotation.set(0, 0, 0)); ud.body.rotation.set(0, 0, 0); ud.body.position.y = 0; };

  // ---------------- fog and clouds ----------------
  const fogM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 1, flatShading: true, depthWrite: false });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  // hook mist along the forest corridor
  const mistM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 1, depthWrite: false });
  const mist = []; { const rm = rng(77); for (let k = 0; k < 26; k++) { const z = 70 + rm() * 180, x = HOOK(z) + (rm() - 0.5) * 16; const m = new THREE.Mesh(puffGeo, mistM); const s = 2 + rm() * 3; m.position.set(x, Hn(x, z) + 1.5 + rm() * 4, z); m.scale.set(s * 1.6, s * 0.6, s); scene.add(m); mist.push(m); } }
  // big fog banks rolling up the west slope (S15, clearing in S17)
  const banks = []; { const rb = rng(55); for (let k = 0; k < 90; k++) { const a = Math.PI + (rb() - 0.5) * 2.4, r1 = 22 + rb() * 48, r0 = r1 + 90 + rb() * 60; const s = 6 + rb() * 7; const m = new THREE.Mesh(puffGeo, fogM); m.scale.set(s * 1.5, s * 0.7, s); scene.add(m); m.visible = false; const x1 = Math.cos(a) * r1, z1 = Math.sin(a) * r1, x0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0; banks.push({ m, p0: [x0, Hn(x0, z0) + 4, z0], p1: [x1, Math.max(Hn(x1, z1), Y0 - 14) + rb() * 14, z1], d: rb() * 0.5 }); } }
  // terrace fog for the Gus gag (S16)
  const GUS_P = new THREE.Vector3(TX - 6, PARY, TZ - 1);
  const tfog = []; { const rf = rng(66); for (let k = 0; k < 46; k++) { const m = new THREE.Mesh(puffGeo, fogM); const s = 1.2 + rf() * 2.2; m.scale.set(s * 1.4, s * 0.8, s); scene.add(m); m.visible = false;
      const home = new THREE.Vector3(GUS_P.x - 1.5 - rf() * 12, PARY - 2.5 + rf() * 4.5, GUS_P.z - 8 + rf() * 10); const dir = home.clone().sub(GUS_P); dir.y = 0; dir.normalize();
      const back = new THREE.Vector3(GUS_P.x - 3 + rf() * 12, PARY - 1 + rf() * 3, GUS_P.z - 6 + rf() * 13);
      tfog.push({ m, home, dir, back, d: rf() * 0.4 }); } }
  // clouds racing over (S11 time-lapse)
  const clouds = []; { const rc = rng(88); for (let k = 0; k < 16; k++) { const g = new THREE.Group(); scene.add(g); g.visible = false; for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(puffGeo, kit.mat(0xf4f6f8, { flatShading: true })); const s = 6 + rc() * 6; m.scale.set(s * 1.4, s * 0.7, s); m.position.set((j - 2) * 8, rc() * 3, (rc() - 0.5) * 8); g.add(m); } clouds.push({ g, x0: -300 + rc() * 600, y: 140 + rc() * 40, z: -200 + rc() * 400 }); } }

  // ---------------- Gus ----------------
  const GS = 0.5, GCS = 0.72;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const bPhew = kit.bubble(scene, 'Phew!', [0, 0, 0], 0.55), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bPhew, bNext].forEach(b => (b.visible = false));
  const GF = new THREE.Vector3(TX - 6, PARY, TZ + 2.5);  // final spot: on the west parapet

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED_L = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  H('SINTRA, PORTUGAL', 0.15, T0(1), 1.12, 0.85);
  H('FANTASY PALACE', wFantasy - 0.1, T0(1), 0.74, 1.15, 0, GOLD);
  H('1838', w1838 - 0.1, T0(2), 1.12, 1.4, 0, GOLD);
  H('FERDINAND', wFerd - 0.1, T0(2), 0.74, 1.15);
  H('FLATTEN IT', wFlat - 0.1, T0(3), 1.12, 1.1);
  H('SQUARE BOX?', wBox - 0.2, T0(3), 0.74, 1.2, 0, RED_L);
  H('SOLID GRANITE', wGranite - 0.1, T0(4), 1.12, 1.05);
  H('≈480 M UP', w480 - 0.1, T0(4), 0.74, 1.3, 0, GOLD);
  H('CLIMB THE ROCK', wClimb - 0.1, T0(5), 1.12, 1.0);
  H('GROWN, NOT BUILT', wGrown - 0.1, T0(5), 0.74, 1.0, 0, GOLD);
  H('OLD MONASTERY', wMon - 0.1, T0(6), 1.12, 1.0);
  H('CHAPEL + CLOISTER', wChapel - 0.1, T0(6), 0.74, 0.9, 0, GOLD);
  H('KEEP THE CORE', wCore - 0.3, T0(7), 1.12, 1.0, 0, GOLD);
  H('WRAP AROUND IT', wWrap - 0.1, T0(7), 0.74, 1.0);
  H('ONE STYLE?', wOne - 0.1, T0(8), 1.12, 1.15, 0, RED_L);
  H('ALL OF THEM!', wEvery - 0.1, T0(8), 0.74, 1.25, 0, GOLD);
  H('MOORISH', Math.max(T0(8) + 0.05, wMoor - 0.1), wGoth - 0.1, 0.74, 1.3, 0, GOLD);
  H('GOTHIC', wGoth - 0.1, wManu - 0.1, 0.74, 1.3, 0, GOLD);
  H('MANUELINE', wManu - 0.1, wRen - 0.1, 0.74, 1.3, 0, GOLD);
  H('RENAISSANCE', wRen - 0.1, T0(9), 0.74, 1.2, 0, GOLD);
  H('ON PURPOSE', wPurp - 0.1, T0(9), 1.12, 1.0);
  H('TRITON', wMonster - 0.1, T0(10), 1.12, 1.3, 0, GOLD);
  H('HALF MAN, HALF FISH', wHalf - 0.1, T0(10), 0.74, 0.85);
  H('ROSE RED', wRose - 0.1, T0(11), 1.12, 1.25, 0, { color: '#ff8f80' });
  H('BOLD YELLOW', wYellow - 0.1, T0(11), 0.74, 1.25, 0, GOLD);
  H('FADED', wFaded - 0.1, T0(12), 1.12, 1.3, 0, RED_L);
  H('GREY FOR DECADES', wDecades - 0.1, T0(12), 0.74, 1.0, 0, { color: '#d8d8d8' });
  H('1990s', w1990 - 0.1, T0(13), 1.12, 1.4, 0, GOLD);
  H('ORIGINAL TONES', wOrig - 0.1, T0(13), 0.74, 1.05);
  H('BARE ROCK', wBare - 0.1, T0(14), 1.12, 1.3, 0, RED_L);
  H('≈85 HECTARES', w85 - 0.1, T0(15), 1.12, 1.2, 0, GOLD);
  H('TREES FROM EVERY CONTINENT', wCont - 0.3, T0(15), 0.74, 0.8);
  H('ATLANTIC FOG', wFog - 0.1, T0(16), 0.74, 1.2, 0, BLUE);
  H('≈1854', w1854 - 0.1, T0(TITLE), 1.12, 1.4, 0, GOLD);
  H('PENA PALACE', T0(TITLE) + 0.4, T0(LAST), 1.12, 1.25);
  H('Sintra · Portugal', T0(TITLE) + 0.9, T0(LAST), 0.76, 0.8);

  // ---------------- timeline of the scene ----------------
  let curSi = 0;
  const colK = (t, si) => {
    // [red, yellow] colour amount 0 (grey) .. 1
    if (si < 10) return [0, 0];
    if (si === 10) return [prog(t, wRose - 0.25, 0.9), prog(t, wYellow - 0.25, 0.9)];
    if (si === 11) { const k = 1 - prog(t, wFaded - 0.2, Math.max(1, wGrey - wFaded), ease.inOut); return [k, k]; }
    if (si === 12) { const k = prog(t, wRestor - 0.1, Math.max(1.2, wOrig - wRestor + 1.0), ease.inOut); return [k, k]; }
    return [1, 1];
  };
  const tierDelay = [0, 0.18, 0.36];
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(TITLE) - 0.3, 1.6));
    seaTex.offset.set(t * 0.02, t * 0.01);

    // --- colour ---
    for (let k = 0; k < 3; k++) {
      const [r, y] = colK(t - tierDelay[k], si);
      redM[k].color.copy(GREY).lerp(RED, r); yelM[k].color.copy(GREY).lerp(YEL, y);
    }

    // --- palace build state ---
    const showPal = si >= 5 || si <= 1;
    palace.visible = showPal || si === 4;
    // ruin/core always (when palace visible) except S2-S4
    coreG.visible = si <= 1 || si >= 5;
    { const sq = si === 2 ? 1 - prog(t, wFlat - 0.1, 0.8, ease.in) : 1; coreG.scale.y = Math.max(0.001, sq); if (si === 2) { coreG.visible = sq > 0.01; palace.visible = true; } }
    const newK = si < 6 ? 0 : si === 6 ? prog(t, wWrap - 0.35, 1.0, ease.out) : 1;
    newG.visible = newK > 0.001; newG.position.x = (1 - newK) * 14; newG.scale.set(Math.max(0.05, newK), 1, 1);
    triG.visible = newK > 0.999 && si >= 7;
    const tw = [bigT, minG, clockG];
    const twK = i => (si < 7 ? 0 : si === 7 ? popK(t, wEvery - 0.55 + i * 0.22, 0.45) : 1);
    tw.forEach((g, i) => { const k = twK(i); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); });
    { const k = si < 7 ? 0 : si === 7 ? popK(t, wEvery + 0.1, 0.4) : 1; gateG.visible = k > 0.01; gateG.scale.setScalar(Math.max(0.01, k)); }
    // walls climb the rock in S4 (sequential round the rim, starting where the camera is)
    wallSegs.forEach(({ g, a }) => {
      let k = 1;
      if (si < 4) k = 0;
      else if (si === 4) { let da = a - (-0.4); while (da < 0) da += 6.283; k = prog(t, wClimb - 0.5 + da * 0.32, 0.55, ease.out); }
      g.visible = k > 0.005; g.scale.y = Math.max(0.005, k);
    });
    scafG.visible = si === 12;
    restorers.forEach((p, n) => { p.visible = si === 12; if (p.visible) { resetPose(p.userData); p.userData.arms[0].rotation.z = -1.2 + Math.sin(t * 6 + n) * 0.6; p.userData.arms[1].rotation.z = -0.4; } });
    // triton: arms/ head wiggle in S9
    triton.userData.arms.forEach((a, j) => (a.rotation.z = (j ? -1 : 1) * (2.2 + (si === 9 ? Math.sin(t * 3 + j) * 0.15 : 0))));
    triton.rotation.x = si === 9 ? -prog(t, wMonster - 0.4, 0.5, ease.back) * 0.25 : 0;

    // --- rim boulders flatten in S2, pop back in S3 ---
    { let k = 1; if (si === 2) k = 1 - 0.88 * prog(t, wFlat - 0.1, 0.8, ease.in); if (si === 3) k = 0.12 + 0.88 * popK(t, T0(3) + 0.35, 0.5); rimG.scale.y = Math.max(0.05, k); }
    // --- naive box ---
    boxG.visible = si === 2 || si === 3;
    if (boxG.visible) {
      const dropK = si === 2 ? prog(t, wBox - 0.55, 0.5, ease.in) : 1;
      boxG.position.y = Y0 - 2.5 + (1 - dropK) * 60;
      boxPieces.forEach(g => { const [sx, sz] = g.userData.s; const k = si === 3 ? prog(t, T0(3) + 0.15, 1.4, ease.in) : 0; g.position.set(sx * (10 + k * 14), -k * k * 40, sz * (6 + k * 10)); g.rotation.set(sz * k * 0.9, 0, -sx * k * 0.9); });
      boxG.visible = si === 2 ? true : t < T0(3) + 1.6;
    }

    // --- trees: bare in S13, pop in waves (by radius) in S14 ---
    if (si === 13) setTrees(() => 0, 0);
    else if (si === 14) { const t0 = wPlant - 0.2; setTrees(tr => popK(t, t0 + (tr.r - 40) / 380 * 2.6, 0.5)); treeState = -2; }
    else setTrees(() => 1, 1);

    // --- Ferdinand ---
    ferd.visible = si === 1;
    if (ferd.visible) { const ud = ferd.userData; resetPose(ud); ud.arms[0].rotation.z = -1.0; deedP.scale.y = Math.max(0.02, prog(t, w1838 - 0.2, 0.7, ease.out)); ud.arms[1].rotation.z = wFerd < t ? -0.3 - Math.sin((t - wFerd) * 3) * 0.2 : 0; }
    // --- walkers: up the approach and through the Triton gate ---
    walkers.forEach((p, n) => {
      const ud = p.userData;
      p.visible = si >= 9 && si !== 13 && si !== 14;
      if (!p.visible) return;
      const f = ((t * 0.9 + n * 2.3) % 14) / 14;
      const x = -6 + (n % 2 ? 0.8 : -0.8) + (n % 3 - 1) * 0.6, z = lerp(-19, -6.5, f);
      p.position.set(x, Y0, z); p.rotation.y = -Math.PI / 2; ud.walk(t, true, 7);
      p.visible = f < 0.97;
    });
    // tourists on the terrace
    tourists.forEach((p, n) => {
      const ud = p.userData; resetPose(ud);
      p.visible = si >= 9 && si !== 13 && si !== 14;
      if (si === 16) {
        const cheer = t > wTour && t < wStops + 0.3;
        if (cheer) { ud.arms.forEach((a, j) => (a.rotation.z = -2.6 + Math.sin(t * 10 + n + j) * 0.3)); ud.body.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; }
      } else { ud.arms[0].rotation.z = Math.sin(t * 1.5 + n) * 0.2; }
    });
    // cars on the spiral road
    cars.forEach((c, n) => { const f = (((c.off + c.dir * t * 9 / RLEN) % 1) + 1) % 1; const q = along(ROAD, f), q2 = along(ROAD, Math.min(1, f + 0.002)); c.g.position.set(q[0], q[1], q[2]); c.g.rotation.y = -Math.atan2(q2[2] - q[2], q2[0] - q[0]) + (c.dir < 0 ? Math.PI : 0); c.g.position.x += Math.sin(c.g.rotation.y) * 1.4 * c.dir; c.g.position.z += Math.cos(c.g.rotation.y) * 1.4 * c.dir; });

    // --- mist / fog / clouds ---
    mist.forEach((m, k) => { m.visible = si === 0; m.position.x += 0; m.rotation.y = t * 0.2 + k; });
    { const vis = si === 15 || si === 17; banks.forEach(b => { b.m.visible = vis; if (!vis) return;
        let k; if (si === 15) k = prog(t, T0(15) - 0.3 + b.d, D(15) * 0.95, ease.out); else k = 1;
        const p = seg(b.p0, b.p1, k); let y = p[1], fade = 1;
        if (si === 17) { const c = prog(t, T0(17) - 0.2 + b.d * 0.5, 1.0, ease.inOut); y -= c * 40; fade = 1 - c; }
        b.m.position.set(p[0] + Math.sin(t * 0.4 + b.d * 9) * 2, y, p[2]); b.m.scale.y = b.m.scale.x * 0.47 * Math.max(0.05, fade); b.m.visible = fade > 0.02; }); }
    fogM.opacity = si === 16 ? 0.85 : 0.72;
    { const vis = si === 16; tfog.forEach(f => { f.m.visible = vis; if (!vis) return;
        const push = prog(t, wFans + 0.3 + f.d * 0.6, Math.max(1.2, wStops - wFans - 0.9), ease.inOut);
        const ret = prog(t, wRolls - 0.8 + f.d * 0.5, 0.7, ease.in);
        const p = f.home.clone().addScaledVector(f.dir, push * 16 * (1 - ret)); p.y += push * (1 - ret) * -6;
        p.lerp(f.back, ret);
        p.x += Math.sin(t * 0.8 + f.d * 20) * 0.4; f.m.position.copy(p); }); }
    clouds.forEach((c, k) => { c.g.visible = si === 11 || si === 12; if (!c.g.visible) return; c.g.position.set(((c.x0 + (t - T0(11)) * 70 + 300) % 600) - 300, c.y, c.z); });

    // --- Gus ---
    gus.visible = si === 16 || si === LAST;
    bPhew.visible = false;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    if (si === 16) {
      gus.scale.setScalar(GCS);
      const fanning = t > wFans - 0.2 && t < wStops;
      gus.position.copy(GUS_P); gus.rotation.y = Math.PI;
      if (fanning) { gusWings.forEach(w => (w.rotation.x = Math.sin(t * 30) * 1.1 * w.userData.side)); gus.position.y += Math.abs(Math.sin(t * 15)) * 0.05; gus.rotation.z = 0.15; }
      else if (t >= wStops) { foldWings(); gusWings.forEach(w => (w.rotation.x = 1.1 * w.userData.side)); const pant = Math.sin(t * 14); gus.scale.set(GCS, GCS * (1 + pant * 0.04), GCS * (1 + pant * 0.06)); gus.rotation.z = -0.25; }
      else foldWings();
    } else if (si === LAST) {
      const k = prog(t, T0(LAST) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6, GF.z - (1 - k) * 2.5);
      const aCam = lastA(clamp((t - T0(LAST)) / (END - T0(LAST))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.45 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const lastA = u => lerp(-Math.PI / 2 - 0.85, -Math.PI / 2 + 0.75, u);
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bPhew, curSi === 16 && t > wStops + 0.1 ? popK(t, wStops + 0.1, 0.3) : 0);
    bPhew.position.copy(gus.position).addScaledVector(_u, 1.3).addScaledVector(_r, 0.3);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        cam = cam.clone(); cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / cam.aspect)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const xs = [], ys = [], v = new THREE.Vector3(); gus.updateMatrixWorld(true); gus.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(cam); xs.push(v.x); ys.push(v.y); } });
        console.error(`[gus2] t=${t.toFixed(2)} xL=${((xs.reduce((a, b) => Math.min(a, b))+1)/2*100).toFixed(1)} xR=${((xs.reduce((a, b) => Math.max(a, b))+1)/2*100).toFixed(1)} top=${((1 - ys.reduce((a, b) => Math.max(a, b))) / 2 * 100).toFixed(1)} bottom=${((1 - ys.reduce((a, b) => Math.min(a, b))) / 2 * 100).toFixed(1)}`);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.03 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6, r.pos[2] + Math.cos(t * 1.6) * A], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const span = (a, b) => (S[b + 1] ? S[b + 1].t0 : END) - T0(a);
  // S0 hook: fast low flight up through the misty forest, bursting out below the summit
  dir.follow(0, (t, u) => {
    const z = lerp(255, 62, ease.linear(u)), hx = HOOK(z);
    const g = Hn(hx, z), lift = 10 * ease.inOut(clamp((u - 0.82) / 0.18));
    const y = g + 2.2 + lift + Math.sin(t * 4.3) * 0.15;
    const zl = z - 26, gl = Hn(HOOK(zl), zl);
    return { pos: [hx + Math.sin(t * 2.1) * 0.5, y, z], look: [lerp(HOOK(zl), 0, u) + Math.sin(t * 3.1) * 1.2, lerp(gl + 3, Y0 + 6, ease.inOut(u)), zl] };
  });
  // S1: rise around Ferdinand on the summit, ruin behind him
  dir.follow(T0(1), (t, u) => { const a = lerp(-0.35, 0.75, ease.inOut(u)), R = lerp(2.7, 4.6, u); return { pos: [2 + Math.sin(a) * R, Y0 + lerp(1.5, 3.0, ease.inOut(u)), 16 + Math.cos(a) * R], look: [lerp(2, 3, u), Y0 + lerp(1.3, 2.2, u), lerp(16, 14, u)] }; });
  // S2: the summit from above: boulders flatten, the box drops
  dir.follow(T0(2), (t, u) => { const a = lerp(1.1, 0.1, u), R = lerp(50, 40, u); return { pos: [Math.sin(a) * R, Y0 + lerp(24, 14, u), Math.cos(a) * R], look: [0, Y0 + 3, 0] }; });
  // S3: the box cracks off; camera drops down the granite slope looking back up at the peak
  dir.follow(T0(3), (t, u) => { const r = lerp(58, 135, ease.inOut(u)), a = lerp(0.55, 0.8, u); const x = Math.sin(a) * r, z = Math.cos(a) * r; return { pos: [x, Math.max(Hn(x, z) + 6, lerp(Y0 - 8, Y0 - 38, ease.inOut(u))), z], look: [0, Y0 - lerp(4, 10, u), 0] }; });
  // S4: tracking along the rim as wall segments climb the boulders
  dir.follow(T0(4), (t, u) => { const a = lerp(-0.55, 1.05, ease.inOut(u)), r = 52; const x = Math.cos(a) * r, z = Math.sin(a) * r; return { pos: [x, Math.max(Hn(x, z) + 6, Y0 + 2), z], look: [Math.cos(a + 0.25) * 25, Y0 - 1, Math.sin(a + 0.25) * 25] }; });
  // S5-S6: orbit round the ruin, then the new wings slide out and wrap round it
  dir.follow(T0(5), (t, u) => { const k = (t - T0(5)) / span(5, 6); const a = lerp(1.6, -0.9, ease.inOut(k)), R = lerp(24, 30, k); return { pos: [6 + Math.sin(a) * R, Y0 + lerp(4, 12, k), Math.cos(a) * R], look: [lerp(10, 0, k), Y0 + 5, 0] }; });
  // S7: whip across the palace as the towers pop up
  dir.follow(T0(7), (t, u) => ({ pos: seg([-48, Y0 + 9, 34], [30, Y0 + 16, 40], ease.inOut(u)), look: seg([-22, Y0 + 12, 2], [12, Y0 + 12, -2], ease.inOut(u)) }));
  // S8: close passes: dome → battlements → Manueline windows → clock tower
  {
    const P = [[-6, Y0 + 27, 18], [-1, Y0 + 14.5, 13], [-9, Y0 + 4.5, 12.5], [9, Y0 + 19, 7]];
    const L = [[-19, Y0 + 22, 5], [-6, Y0 + 11.5, 6.5], [-13, Y0 + 4, 7.2], [19, Y0 + 19, -8]];
    const ks = [T0(8), wGoth - 0.2, wManu - 0.2, wRen - 0.2, T0(9)];
    dir.follow(T0(8), (t, u) => { let i = 0; while (i < 3 && t > ks[i + 1]) i++; const k = clamp((t - ks[i]) / (ks[i + 1] - ks[i])); const j = Math.min(3, i + 1);
      const e = ease.inOut(clamp((k - 0.55) / 0.45)); return { pos: seg(P[i], P[j], i === 3 ? k * 0.3 : e).map((v, q) => v + (q === 0 ? (k - 0.5) * 3 : 0)), look: seg(L[i], L[j], i === 3 ? k * 0.3 : e) }; }, 0.6);
  }
  // S9: low push up to the Triton over the gate, visitors walking through below
  dir.follow(T0(9), (t, u) => ({ pos: seg([5, Y0 + 1.5, -19], [-11, Y0 + 5, -12.5], ease.inOut(u)), look: seg([-6, Y0 + 5, -6], [-6, Y0 + 8, -6.5], ease.inOut(u)) }));
  // S10: orbit as the colours sweep in
  dir.follow(T0(10), (t, u) => { const a = lerp(0.0, 1.6, ease.inOut(u)), R = lerp(46, 38, u); return { pos: [Math.sin(a) * R, Y0 + lerp(10, 18, u), Math.cos(a) * R], look: [0, Y0 + 9, 0] }; });
  // S11-S12: time-lapse orbit closing in on the big tower; scaffolds and restorers in S12
  dir.follow(T0(11), (t, u) => { const k = (t - T0(11)) / span(11, 12); const a = lerp(0.6, -1.6, ease.inOut(k)), R = lerp(48, 20, ease.inOut(k)); return { pos: [-19 + Math.sin(a) * R, Y0 + lerp(18, 12, k), 5 + Math.cos(a) * R], look: [lerp(-5, -19, k), Y0 + lerp(10, 12, k), lerp(0, 5, k)] }; });
  // S13-S14: pull back from the palace over bare slopes, then the park pops in
  dir.follow(T0(13), (t, u) => { const k = (t - T0(13)) / span(13, 14); const a = lerp(0.2, 1.3, ease.inOut(k)), R = lerp(32, 250, ease.inOut(k)); return { pos: [Math.sin(a) * R, Y0 + lerp(8, 95, ease.inOut(k)), Math.cos(a) * R], look: [0, lerp(Y0 + 6, Y0 - 25, k), 0] }; });
  // S15: from the west slope, fog rolls up toward the palace
  dir.follow(T0(15), (t, u) => ({ pos: seg([-165, 50, 80], [-128, 72, 58], ease.inOut(u)), look: seg([-30, Y0 + 2, 5], [-20, Y0 + 8, 0], ease.inOut(u)) }));
  // S16: Gus on the terrace parapet, side-on, fog beyond
  dir.follow(T0(16), (t, u) => ({ pos: seg([GUS_P.x + 2.8, PARY + 1.3, GUS_P.z + 5.0], [GUS_P.x + 0.3, PARY + 0.6, GUS_P.z + 3.0], ease.inOut(u)), look: seg([GUS_P.x - 2.6, PARY - 0.1, GUS_P.z - 1.4], [GUS_P.x - 2.2, PARY + 0.2, GUS_P.z - 1.0], ease.inOut(u)) }), 0.5);
  // S17: fog clears; crane up the west slope to the finished palace
  dir.follow(T0(17), (t, u) => ({ pos: seg([-70, 48, 85], [-62, Y0 + 22, 62], ease.inOut(u)), look: seg([-20, Y0 - 6, 5], [-2, Y0 + 10, 0], ease.inOut(u)) }));
  // TITLE: golden-hour orbit from the east (sea behind)
  dir.follow(T0(TITLE), (t, u) => { const a = lerp(0.9, 2.1, u), R = lerp(50, 42, u); return { pos: [Math.sin(a) * R, Y0 + lerp(18, 11, u), Math.cos(a) * R], look: [-4, Y0 + 9, 0] }; });
  // LAST: Gus on the parapet, camera gliding alongside at a constant distance
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = lastA(u), d = 3.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.68) };
  }, 0.75);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wFantasy, w1838, wBox, wGranite, w480, wGrown, wMon, wCore, wEvery, wMoor, wGoth, wManu, wRen, wMonster, wRose, wYellow, wFaded, w1990, wBare, w85, wFog, wStops, w1854, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wBox, type: 'thud' }, { t: T0(3) + 0.3, type: 'thud' }, { t: wEvery - 0.5, type: 'thud' }, { t: wStops + 0.1, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
