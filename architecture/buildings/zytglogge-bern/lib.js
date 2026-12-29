// Zytglogge (Bern) helpers. withFollow / liveLabel / placeHud / headPivot / instBoxes / instGeo follow the
// pattern of ulugh-beg-observatory/lib.js (copied, not imported); gears, roof prism, bears, rooster,
// jester and the golden knight are new.
import * as THREE from 'three';

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?: rotY} ----------
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function instGeo(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- follow shots + post-camera hooks ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// ---------- text sprite whose text can change (counters); text must fit maxChars ----------
export function liveLabel(parent, worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    if (text.length > maxChars) console.error(`liveLabel overflow: "${text}" > ${maxChars}`);
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy in logical
// units where +-1.78 is the top/bottom edge of the 9:16 frame. frac = height as a fraction of frame width ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 3) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- people with coloured clothes ----------
export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  p.children[0].material = kit.mat(color);
  return p;
}
export function hat(kit, p, color) {
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 8), kit.mat(color)); h.position.y = 1.66; p.add(h); return h;
}

// ---------- the Gus head pivot (head, beak, eyes move together) ----------
export function headPivot(gus) {
  const piv = new THREE.Group(); piv.position.set(0.55, 1.0, 0); gus.add(piv);
  const move = [];
  gus.children.forEach(c => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (g.type === 'ConeGeometry' || (g.type === 'SphereGeometry' && (g.parameters.radius === 0.27 || g.parameters.radius === 0.06))) move.push(c);
  });
  move.forEach(c => { gus.remove(c); c.position.sub(piv.position); piv.add(c); });
  return piv;
}

// ---------- gear: extruded toothed disc in the XY plane, axle along Z ----------
export function gearGeo(r, teeth, thick = 0.15) {
  const s = new THREE.Shape(), d = Math.max(0.06, r * 0.16);
  for (let k = 0; k < teeth; k++) {
    const a0 = k / teeth * Math.PI * 2, a1 = (k + 0.25) / teeth * Math.PI * 2, a2 = (k + 0.5) / teeth * Math.PI * 2, a3 = (k + 0.75) / teeth * Math.PI * 2;
    const P = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr];
    if (k === 0) s.moveTo(...P(a0, r - d));
    s.lineTo(...P(a1, r - d)); s.lineTo(...P(a1, r)); s.lineTo(...P(a2, r)); s.lineTo(...P(a2, r - d)); s.lineTo(...P(a3, r - d));
    s.lineTo(...P((k + 1) / teeth * Math.PI * 2, r - d));
  }
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.18, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -thick / 2);
  return g;
}

// ---------- gable roof prism (ridge along X), base at y=0 ----------
export function roofGeo(len, depth, h) {
  const s = new THREE.Shape(); s.moveTo(-depth / 2, 0); s.lineTo(depth / 2, 0); s.lineTo(0, h); s.lineTo(-depth / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2);
  return g;
}

// ---------- little clockwork bear ----------
export function bear(kit, parent, s = 1, color = 0x7a4a2a) {
  const g = new THREE.Group(), m = kit.mat(color);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), m); b.scale.set(1, 1.15, 0.9); b.position.y = 0.38; b.castShadow = true;
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), m); h.position.set(0.08, 0.86, 0);
  const sn = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), kit.mat(0xc9a27a)); sn.position.set(0.25, 0.83, 0);
  g.add(b, h, sn);
  for (const sz of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), m); e.position.set(0.02, 1.04, 0.13 * sz); g.add(e); }
  for (const sz of [1, -1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 6), m); l.position.set(0, 0.08, 0.14 * sz); g.add(l); }
  const eyeM = kit.mat(0x111111);
  for (const sz of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), eyeM); e.position.set(0.24, 0.92, 0.08 * sz); g.add(e); }
  g.scale.setScalar(s); parent.add(g); return g;
}

// ---------- golden rooster: returns group with .wings, .head ----------
export function rooster(kit, parent, s = 1) {
  const g = new THREE.Group(), gold = kit.mat(0xe3b341, { metalness: 0.55, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), gold); body.scale.set(1.2, 0.95, 0.8); body.position.y = 0.6; body.castShadow = true; g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 6), kit.mat(0x2f6b4a)); tail.position.set(-0.55, 0.95, 0); tail.rotation.z = 0.6; g.add(tail);
  const head = new THREE.Group(); head.position.set(0.42, 0.95, 0); g.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), gold); hd.position.set(0.05, 0.22, 0); head.add(hd);
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.06), kit.mat(0xd8452f)); comb.position.set(0.02, 0.44, 0); head.add(comb);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), kit.mat(0xf2a23a)); beak.rotation.z = -Math.PI / 2; beak.position.set(0.3, 0.22, 0); head.add(beak);
  const wat = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), kit.mat(0xd8452f)); wat.position.set(0.2, 0.08, 0); head.add(wat);
  const wings = [];
  for (const sz of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.75, 0.32 * sz); const w = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.5), gold); w.position.z = 0.24 * sz; piv.add(w); piv.userData.side = sz; wings.push(piv); g.add(piv); }
  for (const sz of [1, -1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), kit.mat(0xf2a23a)); l.position.set(0, 0.15, 0.12 * sz); g.add(l); }
  g.userData.wings = wings; g.userData.head = head;
  g.scale.setScalar(s); parent.add(g); return g;
}

// ---------- jester: person-like figure with two-pointed cap and bell sticks ----------
export function jester(kit, parent, s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.25, 8), kit.mat(0x3a7fd0)); body.position.y = 0.63; body.castShadow = true; g.add(body);
  const half = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.325, 1.26, 8, 1, false, 0, Math.PI), kit.mat(0xf2c14e)); half.position.y = 0.63; g.add(half);
  const head = new THREE.Group(); head.position.y = 1.5; g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8), kit.mat(0xf1d2b0)));
  for (const sz of [1, -1]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), kit.mat(sz > 0 ? 0x3a9a6a : 0xf2c14e)); c.position.set(0, 0.3, 0.16 * sz); c.rotation.x = -0.9 * sz; head.add(c);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), kit.mat(0xffd34a, { metalness: 0.5 })); b.position.set(0, 0.42, 0.42 * sz); head.add(b);
  }
  const arms = [];
  for (const sz of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 1.15, 0.27 * sz); g.add(piv);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), kit.mat(sz > 0 ? 0xf2c14e : 0x3a7fd0)); a.position.y = -0.3; piv.add(a);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), kit.mat(0x6b4d33)); st.position.set(0.2, -0.6, 0); st.rotation.z = -1.2; piv.add(st);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), kit.mat(0xffd34a, { metalness: 0.6, roughness: 0.3 })); bl.position.set(0.43, -0.5, 0); piv.add(bl);
    arms.push(piv);
  }
  g.userData.head = head; g.userData.arms = arms;
  g.scale.setScalar(s); parent.add(g); return g;
}

// ---------- golden knight with hammer: returns group with .arm (rotate z to swing) ----------
export function knight(kit, parent, s = 1) {
  const g = new THREE.Group(), gold = kit.mat(0xf0c040, { metalness: 0.6, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 1.25, 8), gold); body.position.y = 0.63; body.castShadow = true; g.add(body);
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.38, 10), gold); helm.position.y = 1.5; g.add(helm);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), gold); crest.position.y = 1.83; g.add(crest);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), kit.mat(0x3a2a10)); visor.position.set(0.21, 1.53, 0); g.add(visor);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 10), gold); shield.rotation.x = Math.PI / 2; shield.position.set(0.05, 0.85, -0.38); g.add(shield);
  const arm = new THREE.Group(); arm.position.set(0, 1.15, 0.32); g.add(arm);
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 6), gold); a.position.y = -0.27; arm.add(a);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), kit.mat(0x6b4d33)); handle.rotation.z = Math.PI / 2; handle.position.set(0.42, -0.5, 0); arm.add(handle);
  const headH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.16), gold); headH.position.set(0.85, -0.5, 0); arm.add(headH);
  g.userData.arm = arm;
  g.scale.setScalar(s); parent.add(g); return g;
}
