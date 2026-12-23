// Guangzhou Circle helpers: follow-camera shots (copied from turning-torso/lib.js), annulus geometry, ring builder.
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

// Flat annulus in the XY plane, extruded along Z and centred on z = 0.
export function annulusGeo(R, r, depth, opts = {}) {
  const sh = new THREE.Shape(); sh.absarc(0, 0, R, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, r, 0, Math.PI * 2, true); sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: !!opts.bevel, bevelSize: opts.bevel || 0, bevelThickness: opts.bevel || 0, bevelSegments: 2, curveSegments: opts.seg || 72 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// Ring dimensions (metres): 138 m tall, 33 floors, ~50 m hole.
export const RING = { cy: 69, R: 69, r: 25, NF: 33, FH: 138 / 33, HD: 15 };
const halfW = (rad, dy) => (Math.abs(dy) < rad ? Math.sqrt(rad * rad - dy * dy) : 0);

// Floor pieces of the "squared circle": per floor, one box (no hole) or two boxes (left/right of the hole).
export function ringPieces() {
  const { cy, R, r, NF, FH } = RING, out = [];
  for (let f = 0; f < NF; f++) {
    const ym = (f + 0.5) * FH, dy = ym - cy, wo = halfW(R, dy), wi = halfW(r, dy);
    if (wi > 0) { out.push({ f, ym, x0: wi, x1: wo, side: 1 }); out.push({ f, ym, x0: -wo, x1: -wi, side: -1 }); }
    else out.push({ f, ym, x0: -wo, x1: wo, side: 0 });
  }
  return out;
}

/**
 * Builds one copy of the building inside `parent` (the mirrored reflection is a second copy).
 * Returns handles the scene animates: naive smooth ring (clipped), boxes (two rows), copper walls with glass strips.
 */
export function makeRing(kit, parent, { mirror = false, people = false } = {}) {
  const { cy, R, r, FH, HD } = RING;
  const g = new THREE.Group(); parent.add(g);
  const clip = mirror ? new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e4) : new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
  // naive smooth ring
  const naiveMat = kit.mat(0x8fb8d6, { unique: true, roughness: 0.25, metalness: 0.2, transparent: true });
  naiveMat.clippingPlanes = [clip];
  const naive = new THREE.Mesh(annulusGeo(R, r, HD * 2 - 1), naiveMat); naive.position.y = cy; naive.castShadow = naive.receiveShadow = true; g.add(naive);
  const lineMat = kit.mat(0xf4f2ec, { unique: true, transparent: true }); lineMat.clippingPlanes = [clip];
  const lines = new THREE.Group(); g.add(lines);
  for (let f = 1; f < 33; f++) {
    const y = f * FH, dy = y - cy, wo = halfW(R, dy) - 0.4, wi = halfW(r, dy) + 0.4;
    const segs = wi > 0.4 ? [[wi, wo], [-wo, -wi]] : [[-wo, wo]];
    for (const [a, b] of segs) { if (b - a < 0.5) continue; const m = kit.box(lines, [b - a, 0.45, HD * 2 - 0.4], 0, [(a + b) / 2, y - 0.22, 0], { material: lineMat }); m.castShadow = false; }
  }
  // the squared-circle boxes (two rows, front z>0 and back z<0)
  const glassMat = kit.mat(0x7fa6c4, { unique: true, roughness: 0.25, metalness: 0.25 });
  const redMat = kit.mat(0xe8664a, { unique: true, roughness: 0.4, emissive: 0xff3a1a, emissiveIntensity: 0.25 });
  const slabMat = kit.mat(0xf1eee6, { unique: true });
  const finMat = kit.mat(0xd9dde2, { unique: true });
  const boxes = [];
  for (const p of ringPieces()) for (const row of [1, -1]) {
    const w = p.x1 - p.x0, b = new THREE.Group();
    const gl = kit.box(b, [w, FH - 0.7, 13.6], 0, [0, 0.6, 0], { material: glassMat });
    kit.box(b, [w + 0.3, 0.6, 14.2], 0, [0, 0, 0], { material: slabMat });
    // vertical fins on the curved end faces (the stepped glass facade)
    for (const s of [-1, 1]) for (let z = -6; z <= 6; z += 3) kit.box(b, [0.35, FH - 0.7, 0.35], 0, [s * (w / 2 + 0.1), 0.6, z], { material: finMat });
    const home = new THREE.Vector3((p.x0 + p.x1) / 2, p.ym - FH / 2, row * 7.5);
    b.position.copy(home); g.add(b);
    boxes.push({ ...p, row, g: b, glass: gl, home, w });
  }
  // copper walls (front/back annulus) with glass strips per floor
  const copperMat = kit.mat(0xc27a48, { unique: true, roughness: 0.45, metalness: 0.55 });
  const stripMat = kit.mat(0x3d5f7c, { unique: true, roughness: 0.2, metalness: 0.3, emissive: 0xffc070, emissiveIntensity: 0 });
  const copper = [];
  for (const s of [1, -1]) {
    const c = new THREE.Group(); g.add(c);
    const wall = new THREE.Mesh(annulusGeo(R + 0.4, r - 0.4, 1.0), copperMat); wall.position.set(0, cy, 0); wall.castShadow = wall.receiveShadow = true; c.add(wall);
    for (const p of ringPieces()) {
      const ww = p.x1 - p.x0 - 3.5; if (ww < 1) continue;
      const m = kit.box(c, [ww, FH * 0.42, 0.3], 0, [(p.x0 + p.x1) / 2, p.ym - FH * 0.21, s * 0.6], { material: stripMat }); m.castShadow = false;
    }
    c.userData.side = s; c.position.z = s * (HD + 0.1); copper.push(c);
  }
  // dollhouse floor plates + traders (front row, right half) for the interior cut-away
  const plates = new THREE.Group(); g.add(plates); plates.visible = false;
  const traders = [];
  boxes.filter(b => b.row === 1 && b.f >= 4 && b.f <= 29 && b.x1 > 8).forEach(b => {
    const x0 = b.x0, x1 = b.x1;
    kit.box(plates, [x1 - x0, 0.6, 14], 0x9aa1a8, [(x0 + x1) / 2, b.home.y, 7.5]);
    const cnt = Math.min(7, Math.floor((x1 - x0) / 6)), step = (x1 - x0 - 6) / Math.max(1, cnt - 1);
    if (people) for (let n = 0; n < cnt; n++) {
      const pp = kit.person(plates, [x0 + 3 + n * step, b.home.y + 0.6, 3 + ((n * 5 + b.f) % 9)]);
      traders.push({ p: pp, x: pp.position.x, ph: n * 1.7 + b.f });
    }
  });
  if (mirror) { g.scale.y = -1; g.position.y = -1.6; }
  return { g, clip, naive, naiveMat, lines, lineMat, boxes, glassMat, redMat, copper, stripMat, plates, traders };
}
