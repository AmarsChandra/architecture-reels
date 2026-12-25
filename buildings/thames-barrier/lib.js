// Thames Barrier helpers. withFollow / movRod / setRod / ship / tug / waveWater / rain adapted from
// maeslantkering/lib.js (copied, not imported). Gate, pier-shell and HUD-label helpers are new.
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

const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 8); rodGeo.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function movRod(parent, material, radius) {
  const m = new THREE.Mesh(rodGeo, material); m.castShadow = true; m.userData.r = radius; parent.add(m); return m;
}
export function setRod(m, a, b, k = 1) {
  _a.copy(a); _b.copy(b); const d = _b.sub(_a), len = d.length() * k;
  m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r); m.visible = len > 0.01;
}

// Cargo ship pointing along +x (bow at +x). Origin at waterline centre.
export function ship(kit, parent, len, hullColor, seed, rng) {
  const g = new THREE.Group(), r = rng(seed), W = len * 0.16;
  kit.box(g, [len, 6, W], hullColor, [0, -3.5, 0]);
  const bow = kit.box(g, [W * 0.707, 6, W * 0.707], hullColor, [len * 0.5, -3.5, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [len + 0.4, 1.0, W + 0.4], 0xf4f1ea, [0, 2.2, 0]);
  const cols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0xd9823b];
  const bays = Math.floor(len * 0.6 / 6.4), rows = 3;
  for (let b = 0; b < bays; b++) {
    const h = 1 + Math.floor(r() * 3);
    for (let row = 0; row < rows; row++) for (let l = 0; l < h; l++) {
      if (r() < 0.08) continue;
      kit.box(g, [6, 2.5, W / rows - 0.3], cols[Math.floor(r() * cols.length)], [-len * 0.22 + b * 6.4, 3.2 + l * 2.5, (row - (rows - 1) / 2) * (W / rows)]);
    }
  }
  kit.box(g, [7, 10, W * 0.9], 0xf4f1ea, [-len * 0.4, 3.2, 0]);
  kit.box(g, [7.4, 1.3, W * 0.95], 0x2d3a46, [-len * 0.4, 11.4, 0]);
  kit.box(g, [2.6, 5, 2.6], 0x3a3f47, [-len * 0.46, 13.2, 0]);
  const wake = kit.box(g, [len * 0.7, 0.06, W * 0.7], 0xa9d6ea, [-len * 0.8, 0.0, 0]); wake.castShadow = false;
  parent.add(g); return g;
}
export function tug(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [16, 4, 6], color, [0, -2.5, 0]);
  kit.box(g, [6, 4, 4.4], 0xf4f1ea, [1, 1.5, 0]);
  kit.box(g, [6.2, 1, 4.6], 0x2d3a46, [1, 4.3, 0]);
  const wake = kit.box(g, [16, 0.06, 4], 0xa9d6ea, [-15, 0.0, 0]); wake.castShadow = false;
  parent.add(g); return g;
}

// Low-poly wave plane. h(x, z, t) gives the height; update(t) moves the vertices.
export function waveWater(parent, color, [w, d], [sx, sz], [cx, cz], hfn) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2); geo.translate(cx, 0, cz);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true, transparent: true, opacity: 1 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; parent.add(m);
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  m.userData.update = t => {
    for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = hfn(base[i * 3], base[i * 3 + 2], t);
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}

// Rain streaks around the camera (instanced). update(t, camPos, k) k=0..1 intensity.
export function rain(parent, n, rng) {
  const geo = new THREE.BoxGeometry(0.12, 3.6, 0.12);
  const mat = new THREE.MeshBasicMaterial({ color: 0xf2f6fa, transparent: true, opacity: 0.8, fog: false });
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; parent.add(im);
  const r = rng(99), seeds = Array.from({ length: n }, () => {
    let sx = r() * 2 - 1, sz = r() * 2 - 1; const d = Math.hypot(sx, sz); if (d < 0.4) { const k = 0.4 / Math.max(d, 1e-3); sx *= k; sz *= k; }
    return [sx, r(), sz, 30 + r() * 20]; });
  const o = new THREE.Object3D();
  im.userData.update = (t, c, k) => {
    im.visible = k > 0.02; if (!im.visible) return;
    seeds.forEach(([sx, sy, sz, v], i) => {
      const y = 30 - ((sy * 60 + t * v) % 60);
      o.position.set(c.x + sx * 45, c.y + y, c.z + sz * 45); o.rotation.set(0.25, 0, 0.12);
      o.scale.setScalar(i < n * k ? 1 : 0.0001); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// Rising sector gate. Cross-section (x-y) is a circular segment of radius R and half-angle th,
// extruded across the opening (z) with width W. The group origin is the pivot (circle centre).
// rotation.z = 0: arc points down (gate lies flat in the sill); PI/2: chord vertical (defence); PI: arc up (maintenance).
export function sectorGate(kit, parent, R, th, W, skinMat, endMat, armMat) {
  const g = new THREE.Group(); parent.add(g);
  const a0 = -Math.PI / 2 - th, a1 = -Math.PI / 2 + th;
  const seg = new THREE.Shape(); seg.moveTo(R * Math.cos(a0), R * Math.sin(a0)); seg.absarc(0, 0, R, a0, a1, false); seg.closePath();
  const skin = new THREE.Mesh(new THREE.ExtrudeGeometry(seg, { depth: W - 2, bevelEnabled: false, curveSegments: 24 }), skinMat);
  skin.geometry.translate(0, 0, -(W - 2) / 2); skin.castShadow = skin.receiveShadow = true; g.add(skin);
  // ribs across the curved face
  for (let k = 1; k < 6; k++) {
    const a = a0 + (a1 - a0) * k / 6;
    const rib = kit.box(g, [1.0, 1.0, W - 2.2], 0x6f7a84, [R * Math.cos(a), R * Math.sin(a), 0], { center: true });
    rib.rotation.z = a;
  }
  // pie-slice end plates ("slice of a wheel") + lever arm, at both ends
  const pie = new THREE.Shape(); pie.moveTo(0, 0); pie.lineTo(R * Math.cos(a0), R * Math.sin(a0)); pie.absarc(0, 0, R, a0, a1, false); pie.closePath();
  const pieGeo = new THREE.ExtrudeGeometry(pie, { depth: 1.4, bevelEnabled: false, curveSegments: 24 });
  const arms = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(pieGeo, endMat); p.position.z = s * (W / 2 - 1) - 0.7; p.castShadow = true; g.add(p);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.16, R * 0.16, 2.4, 20), armMat); hub.rotation.x = Math.PI / 2; hub.position.z = s * (W / 2 - 1); g.add(hub);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(R * 0.16, R * 0.75, 1.6), armMat); arm.geometry.translate(0, R * 0.375, 0);
    arm.position.z = s * (W / 2 - 0.4); arm.castShadow = true; g.add(arm); arms.push(arm);
  }
  g.userData = { R, th, W, arms, tipLocal: new THREE.Vector3(0, R * 0.72, 0) };
  return g;
}

// Stainless "sail" shell: pointed hood profile in x-y, extruded across z.
export function shell(parent, len, h, wid, material) {
  const s = new THREE.Shape();
  s.moveTo(-len / 2, 0); s.quadraticCurveTo(-len * 0.3, h * 0.85, len * 0.12, h);
  s.quadraticCurveTo(len * 0.22, h * 0.55, len / 2, 0); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: wid, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 2, curveSegments: 16 });
  geo.translate(0, 0, -wid / 2);
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Screen-anchored label: keeps a sprite at NDC (nx, ny) with a height of hFrac of the frame.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}
