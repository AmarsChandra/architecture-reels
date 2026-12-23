// Marina Bay Sands helpers: follow-camera shots (copied from turning-torso/lib.js), hotel tower with a
// leaning leg, SkyPark hull pieces, supertree, ArtScience lotus, observation wheel, sand barge.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
export function withFollow(dir) {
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

// ---------- dimensions (metres). Row of towers runs along x (north = -x), the bay is +z ----------
export const M = {
  F: 3.55, floors: 55, W: 42, TX: [-95, 0, 95],
  YM: 23 * 3.55,                 // level 23: where the two legs meet (transfer trusses)
  HT: 55 * 3.55,                 // roof of the towers
  LEAN: 26.5,                    // base offset of the leaning leg -> 26 degrees at the foot
  DECK0: 195.25, DECK1: 201.2,   // SkyPark hull bottom / deck top
  XN: -183, XS: 128, XC: -116,   // cantilever tip, south end, north face of the north tower
};
export const COL = { white: 0xeeebe4, glass: 0x9db9cf, rib: 0xf7f5ef, deck: 0xd8cbb4, hull: 0xf1efe9, pool: 0x3fc0e6 };

// half-width of the SkyPark plan at x (boat shape: pointed north tip, rounded south end)
export function halfW(x) {
  if (x < -133) { const k = Math.max(0, (x - M.XN) / 50); return 5 + 15 * (k * k * (3 - 2 * k)); }
  if (x > 100) { const k = Math.min(1, (x - 100) / (M.XS - 100)); return Math.max(3, 20 * Math.sqrt(1 - k * k)); }
  return 20;
}
// extruded slice of the hull plan between x=a and x=b, from y0 to y1 (world coords, origin at 0)
export function hullGeo(a, b, y0, y1, s = 1) {
  const n = Math.max(2, Math.ceil((b - a) / 4)), sh = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; i ? sh.lineTo(x, -halfW(x) * s) : sh.moveTo(x, -halfW(x) * s); }
  for (let i = n; i >= 0; i--) { const x = a + (b - a) * i / n; sh.lineTo(x, halfW(x) * s); }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  return g;
}
// a hull piece (deck plate + white hull + dark glass band) as a group; materials passed in so they can x-ray
export function hullPiece(parent, a, b, mats) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(hullGeo(a, b, M.DECK0 - 2, M.DECK1 - 1.2, 0.93), mats.hull);
  const band = new THREE.Mesh(hullGeo(a, b, M.DECK1 - 4.2, M.DECK1 - 2.6, 0.945), mats.band);
  const deck = new THREE.Mesh(hullGeo(a, b, M.DECK1 - 1.2, M.DECK1, 1), mats.deck);
  [hull, band, deck].forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); });
  parent.add(g); return g;
}

// ---------- hotel tower: straight west leg (bay side), leaning east leg, upper body above level 23 ----------
export function tower(kit, parent, cx) {
  const { F, W, YM, HT } = M;
  const g = new THREE.Group(); g.position.x = cx; parent.add(g);
  const body = (grp, h, d, z, y0, ribEvery = 2) => {
    kit.box(grp, [W, h, d], COL.white, [0, y0, z]);
    kit.box(grp, [W - 0.8, h - 0.4, d + 0.3], COL.glass, [0, y0 + 0.2, z], { roughness: 0.35 });
    for (let y = y0 + F * ribEvery; y < y0 + h - 0.5; y += F * ribEvery) kit.box(grp, [W - 0.8, 0.8, d + 0.6], COL.rib, [0, y - 0.4, z]);
  };
  const west = new THREE.Group(); g.add(west); body(west, YM, 15, 12.5, 0);
  const upper = new THREE.Group(); upper.position.y = YM; g.add(upper); body(upper, HT - YM, 38, 1, 0);
  kit.box(upper, [W - 4, 2.4, 20], 0xc9ccd0, [0, HT - YM, -4]);              // roof plant
  // level-23 transfer truss band (glows in the props beat)
  const trussMat = kit.mat(0xffffff, { unique: true, emissive: 0xff6a2b, emissiveIntensity: 0 });
  const truss = kit.box(g, [W + 1, 3.2, 39], 0, [0, YM - 3.2, 1], { material: trussMat });
  const east = new THREE.Group(); g.add(east);
  const floors = [];
  for (let j = 0; j < 23; j++) {
    const f = new THREE.Group(); east.add(f);
    kit.box(f, [W, F + 0.25, 15], COL.white, [0, -F / 2, 0]);
    kit.box(f, [W - 0.8, F - 1.0, 15.3], COL.glass, [0, -F / 2 + 0.2, 0], { roughness: 0.35 });
    floors.push(f);
  }
  const setLean = (k, upTo = 23) => floors.forEach((f, j) => {
    const yc = (j + 0.5) * F, u = Math.max(0, 1 - yc / YM);
    f.position.set(0, yc, -10.5 - M.LEAN * Math.pow(u, 1.5) * k);
    f.rotation.x = Math.atan(M.LEAN * 1.5 * Math.sqrt(u) / YM * k);
    f.visible = j < upTo;
  });
  setLean(1);
  return { g, west, upper, east, floors, truss, trussMat, setLean };
}

// Gardens by the Bay supertree
export function supertree(kit, parent, [x, z], h, color = 0x9b5fb0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.2, h, 8), kit.mat(0x7a6a8a)); tr.position.y = h / 2; tr.castShadow = true; g.add(tr);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.32, 1.6, h * 0.22, 12, 1, true), kit.mat(color, { roughness: 0.7 }));
  cup.material.side = THREE.DoubleSide; cup.position.y = h * 0.92; cup.castShadow = true; g.add(cup);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; const b = kit.box(g, [1.2, h * 0.5, 1.2], 0x5f9a4a, [Math.cos(a) * 2.2, h * 0.2, Math.sin(a) * 2.2]); b.rotation.z = Math.cos(a) * 0.08; }
  return g;
}

// ArtScience Museum: round base, 10 petal "fingers" that open; returns {g, petals, setOpen(k)}
export function lotus(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(15, 18, 8, 20), kit.mat(0xd9d6cf)); base.position.y = 4; base.castShadow = base.receiveShadow = true; g.add(base);
  const petalMat = kit.mat(0xf2f0ea, { roughness: 0.55 });
  const petalGeo = new THREE.ConeGeometry(7.5, 1, 10); petalGeo.translate(0, 0.5, 0); petalGeo.scale(1, 1, 0.42);
  const lens = [40, 34, 28, 24, 22, 22, 24, 28, 34, 40], petals = [];
  for (let k = 0; k < 10; k++) {
    const piv = new THREE.Group(); const a = -Math.PI * 0.85 + k * (Math.PI * 1.7 / 9);
    piv.position.set(Math.sin(a) * 11, 6, Math.cos(a) * 11); piv.rotation.y = a; g.add(piv);
    const m = new THREE.Mesh(petalGeo, petalMat); m.scale.y = lens[k]; m.castShadow = true; piv.add(m);
    petals.push(piv);
  }
  const setOpen = k => petals.forEach((p, n) => (p.rotation.x = 0.12 + (0.45 + 0.12 * Math.abs(n - 4.5) / 4.5) * k));
  setOpen(1);
  return { g, petals, setOpen };
}

// Observation wheel; returns {g, rim}
export function wheel(kit, parent, [x, z], r = 60) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const leg = (dx) => { const m = kit.rod(g, [dx, 0, 0], [0, r + 8, 0], 1.6, 0xdfe3e6); m.castShadow = true; };
  leg(-24); leg(24);
  const rim = new THREE.Group(); rim.position.y = r + 8; g.add(rim);
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, 1.1, 6, 48), kit.mat(0xe9ecef)); rim.add(t);
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2;
    kit.rod(rim, [0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.35, 0xc9ced3);
    const cap = kit.box(rim, [5, 3, 5], 0x9fd3ea, [Math.cos(a) * r, Math.sin(a) * r - 1.5, 0]); cap.userData.a = a;
  }
  return { g, rim };
}

// Sand barge facing +x
export function barge(kit, parent, color = 0x5a6b78) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [22, 2.4, 8], color, [0, -1.2, 0]);
  kit.box(g, [18, 1.4, 6.6], 0xe3c98f, [-1, 1.2, 0]);
  kit.box(g, [4, 4.5, 6], 0xf4f1ea, [-8.5, 1.2, 0]);
  kit.box(g, [1, 6, 1], 0xd64a3a, [6, 1.2, 0]);
  return g;
}
