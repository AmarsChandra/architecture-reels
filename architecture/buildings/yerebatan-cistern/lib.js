// Yerebatan Cistern helpers. Director/HUD/instancing/speckle helpers adapted from the puma-punku project lib;
// streak texture pattern adapted from tokyo-g-cans. Brick texture, Medusa block and houses are new.
import * as THREE from 'three';

export const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

export function stdMat(color = 0xffffff, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.9, metalness: o.metalness ?? 0, flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1, map: o.map || null, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, depthWrite: o.depthWrite ?? true });
}

// instanced mesh; items: {p:[x,y,z], s:[sx,sy,sz], r (rotY), rx, rz, c (colour)}
export function instanced(parent, geo, material, items, { cast = true, recv = true } = {}) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length)); m.castShadow = cast; m.receiveShadow = recv;
  const d = new THREE.Object3D(), c = new THREE.Color();
  items.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c != null) m.setColorAt(i, c.set(o.c)); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true; m.count = items.length; parent.add(m); m.userData.items = items; return m;
}
// rewrite instance matrices from items with a per-item transform fn(o, i, dummy)
export function reinstance(m, fn) {
  const d = new THREE.Object3D();
  m.userData.items.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...(o.s || [1, 1, 1])); fn(o, i, d); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.instanceMatrix.needsUpdate = true;
}

// Director with path shots (shot.path(u, t) -> {pos, look, roll})
export function makeDirector(anim, camera, post = () => {}) {
  class Dir2 extends anim.Director {
    add(shot) { if (shot.path && !shot.from) { shot.from = shot.to = { pos: [0, 0, 1], look: [0, 0, 0] }; } return super.add(shot); }
    apply(t) {
      const i = super.apply(t), s = this.shots[i];
      if (s.path) {
        const t1 = this.shots[i + 1] ? this.shots[i + 1].t0 : s.t0 + 6, u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
        const { pos, look, roll } = s.path(u, t); this.cam.position.set(...pos); this.cam.lookAt(...look); if (roll) this.cam.rotateZ(roll);
      }
      this.cam.updateMatrixWorld(); post(t, this.cam, i); return i;
    }
  }
  return new Dir2(camera, { push: 0, drift: 0 });
}

// screen-anchored overlay for a portrait frame. sx = horizontal NDC, sy = vertical NDC (+1 top), frac = height as a fraction of frame height
export function hudP(sprite, cam, sx, sy, frac, k = 1, dist = 6) {
  cam.updateMatrixWorld();
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const halfH = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), halfV = halfH / cam.aspect;
  sprite.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, sx * halfH).addScaledVector(u, sy * halfV);
  const b = sprite.userData.baseScale; let h = frac * 2 * halfV;
  const maxW = 2 * halfH * 0.86; if (h * b.x / b.y > maxW) h = maxW * b.y / b.x;
  h *= Math.max(1e-3, k);
  sprite.scale.set(h * b.x / b.y, h, 1); sprite.visible = k > 0.001;
}

// text sprite whose text can change per frame (pattern from tokyo-g-cans/derinkuyu)
export function liveLabel(parent, { color = '#ffffff', stroke = 'rgba(0,0,0,0.6)', maxChars = 14 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  s.scale.set(c.width / c.height, 1, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- textures (give the motion metric something to bite on) ----------
function canvasTex(size, draw, seed = 1, w = size, h = size) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  draw(g, r, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export const stoneTex = () => canvasTex(256, (g, r, S) => {
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { const v = Math.floor(150 + r() * 70); g.fillStyle = `rgba(${v},${v},${v},0.55)`; g.beginPath(); g.ellipse(r() * S, r() * S, 8 + r() * 26, 5 + r() * 16, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 3200; i++) { const v = Math.floor(120 + r() * 125); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * S, r() * S, 1 + r() * 2.5, 1 + r() * 2.5); }
  for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(70,70,70,0.45)'; g.lineWidth = 1; g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
}, 11);
export const brickTex = () => canvasTex(256, (g, r, S) => {
  g.fillStyle = '#e8e0d4'; g.fillRect(0, 0, S, S);
  const bh = 16, bw = 48;
  for (let y = 0, row = 0; y < S; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < S; x += bw) {
    const v = 0.78 + r() * 0.22; g.fillStyle = `rgb(${Math.floor(225 * v)},${Math.floor(180 * v)},${Math.floor(150 * v)})`;
    g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
  }
  for (let i = 0; i < 900; i++) { const v = Math.floor(90 + r() * 120); g.fillStyle = `rgba(${v},${v - 20},${v - 30},0.5)`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
}, 5);
export const groundTex = () => canvasTex(256, (g, r, S) => {
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { const v = Math.floor(150 + r() * 95); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * S, r() * S, 2 + r() * 3, 4 + r() * 7); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(110,110,110,0.25)'; g.beginPath(); g.arc(r() * S, r() * S, 6 + r() * 14, 0, 7); g.fill(); }
}, 7);
export const cobbleTex = () => canvasTex(256, (g, r, S) => {
  g.fillStyle = '#8f877a'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 16) for (let x = 0; x < S; x += 16) { const v = Math.floor(170 + r() * 60); g.fillStyle = `rgb(${v},${v - 8},${v - 20})`; g.beginPath(); g.roundRect(x + 1.5 + r() * 2, y + 1.5 + r() * 2, 12, 12, 4); g.fill(); }
}, 9);
export const plankTex = () => canvasTex(128, (g, r, S) => {
  g.fillStyle = '#8a5a34'; g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 16) { const v = 0.8 + r() * 0.3; g.fillStyle = `rgb(${Math.floor(170 * v)},${Math.floor(115 * v)},${Math.floor(70 * v)})`; g.fillRect(x + 1, 0, 14, S); }
  for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(60,35,15,0.35)'; g.fillRect(r() * S, r() * S, 1, 4 + r() * 10); }
}, 3);
// scrolling streak texture for flowing / shimmering water
export function streakTex(seed = 1, { base = '#3f93c4', streak = 'rgba(235,248,255,0.75)', dark = 'rgba(20,70,110,0.45)', n = 70, w = 128, h = 256, len = 40, horiz = false } = {}) {
  return canvasTex(0, (g, r) => {
    g.fillStyle = base; g.fillRect(0, 0, horiz ? h : w, horiz ? w : h);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, l = len * (0.4 + r()), th = 1.5 + r() * 3.5;
      g.fillStyle = i % 3 ? streak : dark;
      if (horiz) { g.fillRect(y, x, l, th); if (y + l > h) g.fillRect(y - h, x, l, th); }
      else { g.fillRect(x, y, th, l); if (y + l > h) g.fillRect(x, y - h, th, l); }
    }
  }, seed, horiz ? h : w, horiz ? w : h);
}

// ---------- geometry ----------
// hip roof: square pyramid, base 1x1 at y=0, apex at y=1
export function hipRoofGeo() { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); return g; }
// capital: inverted truncated pyramid, from y=0 (narrow) to y=1 (wide), unit width at top
export function capitalGeo() { const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * 0.55, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); return g; }
// domical vault shell for one bay: radius 1 hemisphere, squashed later per instance
export function vaultGeo() { return new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2); }

// Medusa head carved on a stone block. Block 1.5 m cube, base at y=0, face on the +x side. The face
// group (head) can be rotated about the x axis (its viewing axis): 0 = upright, PI/2 = sideways, PI = upside down.
export function medusaBlock(kit, parent, roll = 0) {
  const g = new THREE.Group(); parent.add(g);
  const stone = kit.mat(0xb8ad98), dark = kit.mat(0x6e6455), eyeM = new THREE.MeshStandardMaterial({ color: 0x9a8f7c, emissive: 0xffb347, emissiveIntensity: 0 });
  const blk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), stone); blk.position.y = 0.75; blk.castShadow = blk.receiveShadow = true; g.add(blk);
  const face = new THREE.Group(); face.position.set(0.78, 0.75, 0); face.rotation.x = roll; g.add(face);
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; face.add(o); return o; };
  add(new THREE.SphereGeometry(0.42, 12, 10), stone, 0.0, 0.0, 0, 0.45, 1.1, 0.95);           // face oval
  add(new THREE.ConeGeometry(0.08, 0.22, 6), stone, 0.2, -0.05, 0, 1, 1, 1).rotation.z = Math.PI; // nose
  const eyes = [0.15, -0.15].map(z => add(new THREE.SphereGeometry(0.07, 8, 6), eyeM, 0.17, 0.13, z));
  for (const z of [0.15, -0.15]) add(new THREE.BoxGeometry(0.05, 0.03, 0.16), dark, 0.19, 0.22, z);  // brows
  add(new THREE.BoxGeometry(0.05, 0.04, 0.2), dark, 0.18, -0.25, 0);                                   // mouth
  // snake hair: curled tubes around the face
  for (let k = 0; k < 13; k++) {
    const a = -0.25 * Math.PI + (k / 12) * Math.PI * 1.5, R = 0.52;
    const tor = add(new THREE.TorusGeometry(0.12, 0.04, 5, 10, Math.PI * 1.4), stone, 0.02, Math.sin(a) * R * 1.05, Math.cos(a) * R);
    tor.rotation.set(a, Math.PI / 2, 0);
  }
  g.userData.eyes = eyes; g.userData.eyeMat = eyeM; g.userData.face = face;
  return g;
}
