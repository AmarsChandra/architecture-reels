// Three Gorges Ship Lift: builders (ships, clock, dial, instanced boxes). Pure geometry, no timeline.
export function makeLib(THREE, kit, P) {
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // many static boxes in one draw call: list of [w,h,d,x,y,z] (y = bottom)
  function boxes(parent, list, color, opts = {}) {
    const m = new THREE.InstancedMesh(unitBox, opts.material || kit.mat(color, opts), list.length);
    list.forEach(([w, h, d, x, y, z], i) => { _m.compose(_p.set(x, y + h / 2, z), _q.identity(), _s.set(w, h, d)); m.setMatrixAt(i, _m); });
    m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
  }

  // ---- ships (origin = waterline centre, bow toward -x) ----
  function ship(type = 'cruise') {
    const g = new THREE.Group();
    if (type === 'cruise') {
      const L = 84, W = 12.5;
      kit.box(g, [L, 4.2, W], 0xf7f5f0, [0, -2.2, 0]);
      kit.box(g, [L + 0.1, 0.9, W + 0.1], 0x2f5d8a, [0, -1.0, 0]);                 // blue band
      const bow = kit.box(g, [W * 0.707, 4.2, W * 0.707], 0xf7f5f0, [-L / 2, -2.2, 0]); bow.rotation.y = Math.PI / 4;
      const bowB = kit.box(g, [W * 0.72, 0.9, W * 0.72], 0x2f5d8a, [-L / 2, -1.0, 0]); bowB.rotation.y = Math.PI / 4;
      const decks = [[L - 10, 0], [L - 18, 2.8], [L - 30, 5.6], [L - 50, 8.4]];
      const posts = [], wins = [];
      decks.forEach(([dl, y], k) => {
        kit.box(g, [dl, 2.8, W - 1 - k * 0.6], 0xffffff, [4, y + 2, 0]);
        wins.push([dl + 0.1, 1.2, W - 0.8 - k * 0.6, 4, y + 2.8, 0]);
        for (let x = -dl / 2 + 1.5; x < dl / 2; x += 2.4) for (const s of [1, -1]) posts.push([0.35, 1.3, 0.2, 4 + x, y + 2.75, s * (W - 0.7 - k * 0.6) / 2]);
      });
      boxes(g, wins, 0x30445c, { roughness: 0.3 });
      boxes(g, posts, 0xffffff);
      kit.box(g, [6, 2.4, 5], 0xffffff, [-12, 11.2, 0]);                              // bridge
      kit.box(g, [6.1, 0.9, 5.1], 0x30445c, [-12, 12.4, 0]);
      kit.box(g, [3.2, 5, 3.2], 0xd8483a, [16, 11.2, 0]);                             // funnel
      kit.box(g, [3.3, 0.8, 3.3], 0x222222, [16, 15.4, 0]);
      const rail = []; for (let x = -26; x < 30; x += 1.6) for (const s of [1, -1]) rail.push([0.12, 1.1, 0.12, x, 11.2, s * 3.6]);
      boxes(g, rail, 0xe9e9e9, { cast: false });
      const people = [];
      for (let n = 0; n < 16; n++) people.push(kit.person(g, [-24 + n * 3.2, 11.2, (n % 2 ? 1 : -1) * 2.4], 1));
      g.userData = { L, W, people, bowX: -L / 2 - 8, deckY: 11.2 };
    } else if (type === 'cargo') {
      const L = 70, W = 11;
      kit.box(g, [L, 4.5, W], 0xc0392b, [0, -2.5, 0]);
      kit.box(g, [L + 0.1, 0.5, W + 0.1], 0x222831, [0, 1.6, 0]);
      const cols = [0x2e86c1, 0xf2c14e, 0x27ae60, 0xe67e22, 0x8e44ad, 0xecf0f1];
      const cont = [];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) cont.push([6, 2.5, 3.2, -26 + i * 6.3, 2 + k * 2.55, (j - 1) * 3.3, cols[(i * 3 + j + k) % 6]]);
      cols.forEach(c => boxes(g, cont.filter(x => x[6] === c).map(x => x.slice(0, 6)), c));
      kit.box(g, [8, 9, 9], 0xf4f1ea, [30, 2, 0]);
      kit.box(g, [8.1, 1.2, 9.1], 0x30445c, [30, 9, 0]);
      g.userData = { L, W, people: [], bowX: -L / 2, deckY: 2 };
    } else {
      const L = 42, W = 8.5;
      kit.box(g, [L, 3.4, W], 0x3a6fb0, [0, -1.8, 0]);
      kit.box(g, [22, 3, 7], 0xf4f1ea, [4, 1.6, 0]);
      kit.box(g, [22.1, 1.0, 7.1], 0x30445c, [4, 2.7, 0]);
      kit.box(g, [8, 2.6, 6], 0xf4f1ea, [6, 4.6, 0]);
      for (let n = 0; n < 5; n++) kit.person(g, [-14 + n * 2.4, 1.6, 0], 1);
      g.userData = { L, W, people: [], bowX: -L / 2, deckY: 1.6 };
    }
    // wake (hidden unless moving)
    const wake = kit.box(g, [30, 0.06, g.userData.W * 0.9], 0xeaf6fb, [g.userData.L / 2 + 15, 0.05, 0]); wake.castShadow = false;
    g.userData.wake = wake;
    return g;
  }

  // ---- big clock: group facing +z, .set(hours) ----
  function clock(parent, R = 12) {
    const g = new THREE.Group(); parent.add(g);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 40), kit.mat(0xffffff)); face.rotation.x = Math.PI / 2; g.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 1.0, 8, 40), kit.mat(0xe8402f)); rim.position.z = 0.3; g.add(rim);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const tk = kit.box(g, [0.8, i % 3 ? 1.6 : 2.8, 0.4], 0x222222, [Math.sin(a) * (R - 2.4), Math.cos(a) * (R - 2.4), 0.6], { center: true }); tk.rotation.z = -a; }
    const mk = (len, w, c) => { const piv = new THREE.Group(); piv.position.z = 0.9; g.add(piv); kit.box(piv, [w, len, 0.4], c, [0, len / 2 - 1, 0], { center: true }); return piv; };
    const hr = mk(R * 0.55, 1.4, 0x222222), mn = mk(R * 0.85, 0.8, 0x222222);
    g.userData.set = h => { mn.rotation.z = -h * Math.PI * 2; hr.rotation.z = -h / 12 * Math.PI * 2; };
    return g;
  }

  // ---- weight dial: group facing +z, .set(k 0..1) ----
  function dial(parent, R = 7) {
    const g = new THREE.Group(); parent.add(g);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.8, 36), kit.mat(0xffffff)); face.rotation.x = Math.PI / 2; g.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.6, 8, 36), kit.mat(0x3a3f47)); rim.position.z = 0.3; g.add(rim);
    kit.box(g, [2 * R + 1.2, 0.9, 1], 0x3a3f47, [0, -0.9, 0]);
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; const tk = kit.box(g, [0.35, i % 5 ? 1.1 : 2, 0.3], i >= 8 ? 0xe8402f : 0x222222, [-Math.cos(a + Math.PI / 2) * (R - 1.4) * -1, Math.sin(a + Math.PI / 2) * (R - 1.4), 0.5], { center: true }); tk.rotation.z = -a; }
    const piv = new THREE.Group(); piv.position.z = 0.7; g.add(piv);
    kit.box(piv, [0.6, R * 0.85, 0.3], 0xe8402f, [0, R * 0.42, 0], { center: true });
    g.userData.set = k => { piv.rotation.z = Math.PI / 2 - k * Math.PI; };
    return g;
  }

  // tilted rings around a rod: reads as a screw thread when spun
  function screw(parent, r = 1.3, len = 10) {
    const g = new THREE.Group(); parent.add(g);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.7, len, 12), kit.mat(0x9aa3ab, { metalness: 0.4, roughness: 0.4 })); core.position.y = len / 2; g.add(core);
    const ringGeo = new THREE.TorusGeometry(r * 0.85, r * 0.28, 6, 18), rm = kit.mat(0xc9d0d6, { metalness: 0.5, roughness: 0.35 });
    for (let y = 0.6; y < len; y += 0.9) { const t = new THREE.Mesh(ringGeo, rm); t.rotation.x = Math.PI / 2 + 0.22; t.position.y = y; t.castShadow = true; g.add(t); }
    kit.box(g, [0.5, len, 0.5], 0xe8402f, [r * 0.75, 0, 0]);   // marker stripe so the spin reads
    return g;
  }

  return { boxes, ship, clock, dial, screw, unitBox };
}

// Follow-camera shots: fn(t, u) -> {pos, look}; punch FOV still applies (pattern copied from copenhill/lib.js).
export function withFollow(THREE, dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}
