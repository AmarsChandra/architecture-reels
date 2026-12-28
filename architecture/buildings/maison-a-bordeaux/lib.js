// Maison à Bordeaux helpers. sm / stdMat / instanced / reinstance / makeDirector / hudP / liveLabel / canvasTex / streakTex / hipRoofGeo
// copied from the mucem-marseille project lib (copied, not imported). New: rock, grass, book and silhouette textures, wheelchair figure, cat.
import * as THREE from 'three';

export const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

export function stdMat(color = 0xffffff, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.9, metalness: o.metalness ?? 0, flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1, map: o.map || null, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, depthWrite: o.depthWrite ?? true, alphaTest: o.alphaTest ?? 0 });
}

export function instanced(parent, geo, material, items, { cast = true, recv = true } = {}) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length)); m.castShadow = cast; m.receiveShadow = recv;
  const d = new THREE.Object3D(), c = new THREE.Color();
  items.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c != null) m.setColorAt(i, c.set(o.c)); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true; m.count = items.length; parent.add(m); m.userData.items = items; m.frustumCulled = false; return m;
}
export function reinstance(m, fn) {
  const d = new THREE.Object3D();
  m.userData.items.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...(o.s || [1, 1, 1])); fn(o, i, d); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.instanceMatrix.needsUpdate = true;
}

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

export function canvasTex(draw, seed = 1, w = 256, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  draw(g, r, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function streakTex(seed = 1, { base = '#3f93c4', streak = 'rgba(235,248,255,0.75)', dark = 'rgba(20,70,110,0.45)', n = 70, w = 128, h = 256, len = 40 } = {}) {
  return canvasTex((g, r) => {
    g.fillStyle = base; g.fillRect(0, 0, h, w);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, l = len * (0.4 + r()), th = 1.5 + r() * 3.5;
      g.fillStyle = i % 3 ? streak : dark;
      g.fillRect(y, x, l, th); if (y + l > h) g.fillRect(y - h, x, l, th);
    }
  }, seed, h, w);
}

export function hipRoofGeo() { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); return g; }

const noiseTex = (base, dots, seed, n = 2500, sz = 3) => canvasTex((g, r, S) => {
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[Math.floor(r() * dots.length)]; const s = 1 + r() * sz; g.fillRect(r() * S, r() * S, s, s); }
}, seed);
export const grassTex = () => noiseTex('#8fbf68', ['rgba(60,110,40,0.5)', 'rgba(170,210,110,0.5)', 'rgba(110,150,60,0.6)'], 5, 3000, 3);
export const soilTex = () => noiseTex('#c9a878', ['rgba(120,85,50,0.45)', 'rgba(220,195,150,0.5)'], 6, 2500, 3);
export const rockTex = () => canvasTex((g, r, S) => {
  g.fillStyle = '#cdb994'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const v = 0.78 + r() * 0.25; g.fillStyle = `rgba(${Math.floor(200 * v)},${Math.floor(178 * v)},${Math.floor(138 * v)},0.85)`; g.beginPath(); g.ellipse(r() * S, r() * S, 10 + r() * 30, 6 + r() * 14, r() * 3, 0, 6.3); g.fill(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(90,70,45,0.35)'; g.lineWidth = 1 + r() * 1.5; g.beginPath(); const x = r() * S, y = r() * S; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 20); g.stroke(); }
  for (let i = 0; i < 1800; i++) { const v = Math.floor(110 + r() * 110); g.fillStyle = `rgba(${v},${v - 12},${v - 30},0.45)`; g.fillRect(r() * S, r() * S, 1.5, 1.5); }
}, 17);
export const boxTex = () => canvasTex((g, r, S) => {
  g.fillStyle = '#6a5446'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { const v = Math.floor(60 + r() * 70); g.fillStyle = `rgba(${v + 25},${v + 5},${v - 10},0.35)`; g.fillRect(r() * S, r() * S, 2, 2); }
  g.strokeStyle = 'rgba(40,28,22,0.5)'; g.lineWidth = 2; for (let y = 0; y <= S; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
}, 23);
export const winTex = () => canvasTex((g, r, S) => {
  g.fillStyle = '#efe6d2'; g.fillRect(0, 0, S, S); g.fillStyle = '#4d5866';
  for (const [x, y] of [[10, 12], [38, 12], [10, 38], [38, 38]]) g.fillRect(x * 4, y * 4, 56, 64);
}, 3, 256);
// silhouette canvases (white on transparent; tint via material colour)
function silTex(draw) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; draw(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const eagleTex = () => silTex(g => {
  g.beginPath(); g.moveTo(256, 70);                          // head top
  g.quadraticCurveTo(275, 66, 288, 80); g.lineTo(306, 92); g.lineTo(284, 96);   // hooked beak
  g.quadraticCurveTo(300, 110, 330, 108);                    // right shoulder
  g.lineTo(380, 80); g.lineTo(430, 60); g.lineTo(500, 40);   // right wing leading edge
  g.lineTo(480, 70); g.lineTo(495, 78); g.lineTo(468, 98); g.lineTo(480, 108); g.lineTo(450, 122); g.lineTo(458, 134); g.lineTo(420, 140); // feathers
  g.quadraticCurveTo(360, 150, 300, 160);
  g.lineTo(320, 230); g.lineTo(290, 215); g.lineTo(256, 238); g.lineTo(222, 215); g.lineTo(192, 230); // tail fan
  g.lineTo(212, 160); g.quadraticCurveTo(152, 150, 92, 140);
  g.lineTo(54, 134); g.lineTo(62, 122); g.lineTo(32, 108); g.lineTo(44, 98); g.lineTo(17, 78); g.lineTo(32, 70); g.lineTo(12, 40);
  g.lineTo(82, 60); g.lineTo(132, 80); g.lineTo(182, 108);
  g.quadraticCurveTo(220, 112, 236, 96); g.quadraticCurveTo(236, 72, 256, 70); g.closePath(); g.fill();
});
export const pigeonSilTex = () => silTex(g => {
  g.beginPath(); g.ellipse(250, 170, 70, 45, 0, 0, 6.3); g.fill();
  g.beginPath(); g.arc(305, 118, 26, 0, 6.3); g.fill();
  g.beginPath(); g.moveTo(326, 112); g.lineTo(350, 120); g.lineTo(326, 126); g.fill();
  g.beginPath(); g.moveTo(185, 160); g.lineTo(140, 150); g.lineTo(150, 185); g.fill();
  g.fillRect(240, 210, 6, 30); g.fillRect(262, 210, 6, 30);
});
export const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.6, 'rgba(255,214,150,0.65)'); gr.addColorStop(1, 'rgba(255,200,130,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// seated figure in a wheelchair (~1.35 m), faces +x
export function wheelchairPerson(kit, parent, [x, y, z] = [0, 0, 0], col = 0x161616) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const steel = kit.mat(0x9aa3ad, { metalness: 0.5 }), dark = kit.mat(0x2a2d31);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 18), steel); w.position.set(-0.05, 0.32, s * 0.3); w.castShadow = true; g.add(w);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 8), dark); f.rotation.x = Math.PI / 2; f.position.set(0.32, 0.07, s * 0.22); g.add(f);
  }
  kit.box(g, [0.45, 0.06, 0.5], 0x2a2d31, [0.05, 0.47, 0]);
  kit.box(g, [0.06, 0.45, 0.5], 0x2a2d31, [-0.2, 0.5, 0]);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.34), kit.mat(col)); legs.position.set(0.18, 0.58, 0); g.add(legs);
  const shin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.3), kit.mat(col)); shin.position.set(0.37, 0.32, 0); g.add(shin);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.62, 8), kit.mat(col)); body.position.set(-0.04, 0.85, 0); body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), kit.mat(col)); head.position.set(-0.02, 1.32, 0); head.castShadow = true; g.add(head);
  return g;
}
// low-poly cat, faces +x; returns group with .legs
export function cat(kit, parent, col = 0xd98a3d) {
  const g = new THREE.Group(); parent.add(g); const m = kit.mat(col);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.22), m); body.position.y = 0.3; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), m); head.position.set(0.33, 0.45, 0); g.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), m); e.position.set(0.33, 0.58, s * 0.07); g.add(e);
    const ey = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), kit.mat(0x1d2b12)); ey.position.set(0.45, 0.47, s * 0.05); g.add(ey); }
  const tail = new THREE.Group(); tail.position.set(-0.27, 0.36, 0); g.add(tail);
  const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.4, 6), m); tm.position.y = 0.2; tail.add(tm); tail.rotation.z = 0.5;
  const legs = []; for (const [dx, dz] of [[0.2, 0.07], [0.2, -0.07], [-0.2, 0.07], [-0.2, -0.07]]) { const p = new THREE.Group(); p.position.set(dx, 0.22, dz); g.add(p); const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), m); l.position.y = -0.11; p.add(l); legs.push(p); }
  g.userData.legs = legs; g.userData.tail = tail; g.userData.body = body; return g;
}
