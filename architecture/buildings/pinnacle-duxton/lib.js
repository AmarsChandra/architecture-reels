// Pinnacle@Duxton helpers: follow-camera shots and box merging (copied from the-interlace/lib.js),
// wind arrows, instanced coloured boxes/trees, a "keep the target at a fixed screen spot" camera,
// and the curved tower layout.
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

// Merge a list of boxes [{s:[w,h,d], p:[x,y,z]}] (p = centre) into one geometry.
export function mergeBoxes(list) {
  const pos = [], nor = [];
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed(); g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

// Instanced boxes with per-instance colour: list of {p:[x,y,z] (centre), s:[w,h,d], c:hex, ry?}
const unit = new THREE.BoxGeometry(1, 1, 1);
export function instBoxes(parent, kit, list, opts = {}) {
  const m = new THREE.InstancedMesh(unit, kit.mat(0xffffff, { unique: true, roughness: opts.roughness ?? 0.88 }), list.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => {
    o.position.set(...b.p); o.rotation.set(0, b.ry || 0, 0); o.scale.set(...b.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(b.c));
  });
  m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}

// Instanced low-poly trees: list of [x, y, z, s]
export function trees(parent, kit, list, color = 0x6faa55) {
  const tg = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tg.translate(0, 0.8, 0);
  const cg = new THREE.IcosahedronGeometry(1.3, 0); cg.translate(0, 2.4, 0);
  const tr = new THREE.InstancedMesh(tg, kit.mat(0x8a6a4a), list.length), cr = new THREE.InstancedMesh(cg, kit.mat(color), list.length);
  const o = new THREE.Object3D();
  list.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.set(0, i * 1.7, 0); o.scale.setScalar(s); o.updateMatrix(); tr.setMatrixAt(i, o.matrix); cr.setMatrixAt(i, o.matrix); });
  for (const q of [tr, cr]) { q.castShadow = true; q.receiveShadow = true; parent.add(q); }
  return { tr, cr };
}

// Wind arrow pointing +x (length ~ 7 m)
export function arrow(kit, parent, color = 0xffffff, s = 1) {
  const g = new THREE.Group();
  const m = kit.mat(color, { unique: true, transparent: true, emissive: color, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 8), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = -1;
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.2, 10), m); head.rotation.z = -Math.PI / 2; head.position.x = 2.6;
  g.add(shaft, head); g.scale.setScalar(s); g.userData.mat = m; parent.add(g); return g;
}

// Camera that keeps world point `target` at screen spot (nx, ny) in NDC (-1..1, y up), looking along yaw/pitch.
// Moving `dist` toward 0 flies straight at the target while it stays put on screen and grows.
export function rayCam(target, yaw, pitch, nx, ny, dist, fov = 50) {
  const f = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const u = new THREE.Vector3().crossVectors(r, f);
  const k = Math.tan(fov * Math.PI / 360);
  const d = f.clone().addScaledVector(r, nx * k).addScaledVector(u, ny * k).normalize();
  const T = new THREE.Vector3(...target), pos = T.clone().addScaledVector(d, -dist);
  return { pos: pos.toArray(), look: pos.clone().addScaledVector(f, 10).toArray() };
}

// ---------------- the curved row of seven towers ----------------
export const FH = 3, NF = 50, TW = 20, TD = 16, R = 170, DA = 0.17, ZC = -10;
export function towerPose(i, k) {        // k: 0 = straight row, 1 = final curve
  const th = (i - 3) * DA, chord = 2 * R * Math.sin(DA / 2);
  const sx = (i - 3) * chord, sz = ZC;
  const cx = R * Math.sin(th), cz = ZC + R * (1 - Math.cos(th));
  return { x: sx + (cx - sx) * k, z: sz + (cz - sz) * k, yaw: -th * k };
}
