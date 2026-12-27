// Hovenring helpers: cyclists, ring segments, traffic lights, arrows, small utils.
import * as THREE from 'three';

// ---- world constants (metres) ----
export const R_OUT = 36;        // outer edge of the deck (72 m across)
export const R_PATH = 33.6;     // centre line of the cycle path
export const R_IN = 31.2;       // inner edge of the path / outer edge of the counterweight box
export const R_CW = 28.2;       // inner edge of the counterweight box
export const DH = 6.5;          // top of the deck
export const MAST = 70;         // pylon height
export const NCAB = 24;         // cables
export const NSEG = 72;         // deck segments
export const ROAD_A = 13;       // half width of the motorway (along x)
export const ROAD_B = 10;       // half width of the cross road (along z)

const shadow = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };

// cyclist: bike + rider, ~1.8 m tall, facing +x. userData.spin(t) spins wheels, userData.pedal(t)
const wheelGeo = new THREE.TorusGeometry(0.34, 0.05, 6, 16);
const frameGeo = new THREE.BoxGeometry(1, 0.06, 0.06);
const torsoGeo = new THREE.CylinderGeometry(0.17, 0.22, 0.7, 7);
const headGeo = new THREE.SphereGeometry(0.17, 10, 8);
const legGeo = new THREE.BoxGeometry(0.11, 0.55, 0.11);
export function cyclist(kit, parent, shirt = 0xff6b3d) {
  const g = new THREE.Group();
  const dark = kit.mat(0x222222), body = kit.mat(0x161616), sh = kit.mat(shirt);
  const wheels = [];
  for (const x of [-0.52, 0.52]) { const w = shadow(new THREE.Mesh(wheelGeo, dark)); w.position.set(x, 0.36, 0); g.add(w); wheels.push(w); }
  const f1 = new THREE.Mesh(frameGeo, kit.mat(0xd8dde2)); f1.position.set(0, 0.62, 0); f1.scale.x = 0.9; g.add(f1);
  const f2 = new THREE.Mesh(frameGeo, kit.mat(0xd8dde2)); f2.position.set(-0.22, 0.52, 0); f2.rotation.z = 1.1; f2.scale.x = 0.55; g.add(f2);
  const torso = shadow(new THREE.Mesh(torsoGeo, sh), true, false); torso.position.set(-0.08, 1.2, 0); torso.rotation.z = -0.45; g.add(torso);
  const head = shadow(new THREE.Mesh(headGeo, body), true, false); head.position.set(0.12, 1.66, 0); g.add(head);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(-0.22, 0.88, 0.12 * s); const l = new THREE.Mesh(legGeo, body); l.position.y = -0.27; piv.add(l); g.add(piv); legs.push(piv); }
  const arm = new THREE.Mesh(frameGeo, body); arm.position.set(0.22, 1.25, 0); arm.rotation.z = -0.6; arm.scale.x = 0.55; g.add(arm);
  // phone (for the Gus gag) held up in front of the face
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.16), kit.mat(0x30343a)); phone.position.set(0.42, 1.72, 0); phone.visible = false; g.add(phone);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); flash.position.set(0.48, 1.72, 0); flash.visible = false; g.add(flash);
  g.userData = {
    phone, flash,
    spin(t, v = 5) { wheels.forEach(w => (w.rotation.z = -t * v / 0.34)); legs.forEach((l, i) => (l.rotation.z = Math.sin(t * v * 1.6 + i * Math.PI) * 0.5)); },
  };
  parent.add(g); return g;
}

// one curved deck segment as an extruded annulus sector (angles a0..a1), y from yb to yt
export function sector(r0, r1, a0, a1, yb, yt, material, n = 4) {
  const sh = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; if (i === 0) sh.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); else sh.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; sh.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: yt - yb, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); geo.translate(0, yb, 0);   // shape x,y -> world x,-z
  return shadow(new THREE.Mesh(geo, material));
}
// world position on a circle with the same convention as sector(): angle a -> (cos a * r, y, -sin a * r)
export const ringPt = (r, a, y) => new THREE.Vector3(Math.cos(a) * r, y, -Math.sin(a) * r);

// traffic light: pole + head with 3 lamps; returns {g, set(state)} state 'r'|'y'|'g'
export function trafficLight(kit, parent, [x, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [0.25, 4.2, 0.25], 0x3a3f47, [0, 0, 0]);
  kit.box(g, [0.7, 2.0, 0.6], 0x22262b, [0, 4.0, 0]);
  const cols = { r: 0xff3b2e, y: 0xffc23a, g: 0x3ddc6a };
  const lamps = {};
  ['r', 'y', 'g'].forEach((k, i) => { lamps[k] = kit.box(g, [0.45, 0.45, 0.2], cols[k], [0, 5.55 - i * 0.62, 0.32], { unique: true, emissive: cols[k], emissiveIntensity: 0 }); });
  return { g, set(s) { for (const k in lamps) { lamps[k].material.emissiveIntensity = k === s ? 2.2 : 0; lamps[k].material.color.setHex(k === s ? cols[k] : 0x333333); } } };
}

// flat arrow (shaft + head) in a group, pointing +x, length L
export function arrow(kit, parent, L, color, thick = 0.6) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { unique: true, emissive: color, emissiveIntensity: 0.6 });
  kit.box(g, [L * 0.7, thick, thick], 0, [L * 0.35, 0, 0], { material: m, center: true });
  const head = new THREE.Mesh(new THREE.ConeGeometry(thick * 1.6, L * 0.3, 10), m); head.rotation.z = -Math.PI / 2; head.position.x = L * 0.85; g.add(head);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

// instanced boxes {p, s, r}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// sky gradient texture
export function skyTex(top, hor) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
