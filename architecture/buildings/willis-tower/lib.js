// Willis Tower helpers: follow-camera shots, instanced boxes, canvas textures, tube geometry, L train, hand.
import * as THREE from 'three';

// Adds shots with fn(t, u) -> {pos, look} (punch FOV still applies). (pattern from empire-state-building/lib.js)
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

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// Willis skin: bronze glass, black aluminium mullions, dark spandrels. One tile = 12 units wide x 8 units (4 floors) tall.
export function facadeTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4b4038'; g.fillRect(0, 0, w, h);
    for (let f = 0; f < 4; f++) {
      const y = f * 64;
      const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, '#5d5148'); gr.addColorStop(1, '#3a312b');
      g.fillStyle = gr; g.fillRect(0, y, w, 64);
      g.fillStyle = '#141516'; g.fillRect(0, y + 48, w, 16);
    }
    g.fillStyle = '#9aa1a8';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 3, h);
    g.fillStyle = '#0e0f10';
    for (let x = 0; x < w; x += 16) g.fillRect(x + 3, 0, 2, h);
  });
}
// louvred mechanical belt
export function louvreTex() {
  return canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#6f757b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c3034'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3);
  });
}
export function checkerTex(a = '#d8453b', b = '#f4efe6', n = 8) {
  return canvasTex(256, 256, (g, w, h) => {
    const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
  });
}
export function plankTex() {
  return canvasTex(256, 256, (g, w, h) => {
    for (let j = 0; j < 8; j++) { g.fillStyle = j % 2 ? '#8a5f3c' : '#9b6c45'; g.fillRect(0, j * 32, w, 32); g.fillStyle = '#5e3e25'; g.fillRect(0, j * 32, w, 2); g.fillRect(((j * 97) % 200) + 20, j * 32, 2, 32); }
  });
}

// Box with UVs in world units (tile tw x th), origin at base centre.
export function worldBox(w, h, d, tw, th) {
  const geo = new THREE.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0);
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), nz = N.getZ(i);
    if (Math.abs(nx) > 0.5) U.setXY(i, (z + d / 2) / tw, y / th);
    else if (Math.abs(nz) > 0.5) U.setXY(i, (x + w / 2) / tw, y / th);
    else U.setXY(i, (x + w / 2) / tw, (z + d / 2) / tw);
  }
  U.needsUpdate = true; return geo;
}

// Elevated "L" train along local +x, n cars. Returns group.
export function lTrain(kit, parent, n = 4) {
  const g = new THREE.Group(); parent.add(g);
  for (let k = 0; k < n; k++) {
    const x = -k * 10.4;
    kit.box(g, [10, 2.6, 2.6], 0xc9ced3, [x, 0.4, 0], { metalness: 0.5, roughness: 0.35 });
    kit.box(g, [9.4, 0.8, 2.66], 0x2b3640, [x, 1.6, 0], { roughness: 0.3 });
    kit.box(g, [10, 0.25, 2.66], 0xc8102e, [x, 1.2, 0]);
  }
  return g;
}

// Low-poly fist holding nine sticks (3x3). Returns {group, sticks}
export function fist(kit, parent, skin = 0xe2b48c) {
  const g = new THREE.Group(); parent.add(g);
  const sm = kit.mat(skin, { roughness: 0.7 });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.3, 1.0), sm); palm.position.set(0, 0.65, -0.8); palm.castShadow = true; g.add(palm);
  for (let k = 0; k < 4; k++) {           // curled fingers wrapping the sticks (front)
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.15, 10), sm); f.rotation.z = Math.PI / 2; f.position.set(0, 0.22 + k * 0.3, 0.42); f.castShadow = true; g.add(f);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), sm); tip.position.set(0.58, 0.22 + k * 0.3, 0.42); g.add(tip);
  }
  const th = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.9, 10), sm); th.position.set(-0.62, 1.15, 0.05); th.rotation.x = 0.5; th.castShadow = true; g.add(th);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 3, 12), kit.mat(0x2f4a6d)); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0.6, -2.3); arm.castShadow = true; g.add(arm);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.25, 12), kit.mat(0xf4f1ea)); cuff.rotation.x = Math.PI / 2; cuff.position.set(0, 0.6, -0.95); g.add(cuff);
  const sticks = [];
  const white = kit.mat(0xf7f5ef, { roughness: 0.6 }), filt = kit.mat(0xd98c3f), ash = kit.mat(0x8a8580);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const s = new THREE.Group(); s.position.set(i * 0.3, 0, j * 0.3); g.add(s);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.4, 10), white); b.position.y = 1.2; b.castShadow = true; s.add(b);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.6, 10), filt); f.position.y = 0.3; s.add(f);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.08, 10), ash); a.position.y = 2.42; s.add(a);
    s.userData.ij = [i, j]; sticks.push(s);
  }
  return { group: g, sticks };
}
