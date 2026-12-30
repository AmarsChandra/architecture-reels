// Knossos helpers. canvasTex / rnd / instBoxes / withFollow / placeHud / headPivot / local follow the patterns of
// earlier project libs (copied, not imported). Stone, plaster-storey, paving, earth and terracotta textures are new.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// one storey of palace wall (6 m wide x 3.6 m high): plaster, timber band, ashlar base, one dark window/door
export function storeyTex(seed = 3, base = [226, 210, 176]) {
  const r = rnd(seed);
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 500; n++) { const v = (r() - 0.5) * 22; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`; g.fillRect(r() * w, r() * h, 3 + r() * 6, 2 + r() * 4); }
    // ashlar course at the bottom
    g.fillStyle = 'rgba(150,130,100,0.35)'; for (let x = 0; x < w; x += 32) g.fillRect(x, h - 26, 1.5, 26); g.fillRect(0, h - 26, w, 1.5);
    // timber band and top band
    g.fillStyle = '#8a5a34'; g.fillRect(0, h - 30, w, 4); g.fillRect(0, 0, w, 5);
    g.fillStyle = 'rgba(160,60,40,0.55)'; g.fillRect(0, 5, w, 6);
    // windows: two dark openings with timber frames
    for (const x of [44, 160]) {
      g.fillStyle = '#8a5a34'; g.fillRect(x - 4, 38, 60, 72);
      g.fillStyle = '#2a2420'; g.fillRect(x, 42, 52, 64);
      g.fillStyle = '#8a5a34'; g.fillRect(x + 24, 42, 4, 64);
    }
  });
}
// dressed stone blocks (soft contrast)
export function stoneTex(seed = 5, base = [196, 180, 150], rows = 6) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    const rh = h / rows;
    for (let y = 0; y < rows; y++) {
      let x = (y % 2) * 20 - 20;
      while (x < w) { const bw = 40 + r() * 40, v = (r() - 0.5) * 26; g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * 0.9})`; g.fillRect(x + 1.5, y * rh + 1.5, bw - 3, rh - 3); x += bw; }
    }
  });
}
// gypsum / limestone paving slabs
export function pavingTex(seed = 7) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b8ab92'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = (r() - 0.5) * 18; g.fillStyle = `rgb(${222 + v},${214 + v},${194 + v})`; g.fillRect(x * 64 + 2 + r() * 3, y * 64 + 2 + r() * 3, 58 + r() * 3, 58 + r() * 3); }
  });
}
// dry Cretan ground: grass + earth patches (soft)
export function groundTex(seed = 9) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b5b277'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 50; n++) { g.fillStyle = r() < 0.5 ? 'rgba(150,140,90,0.25)' : 'rgba(200,190,130,0.25)'; g.beginPath(); g.arc(r() * w, r() * h, 12 + r() * 30, 0, 7); g.fill(); }
    for (let n = 0; n < 500; n++) { g.fillStyle = r() < 0.5 ? 'rgba(120,120,70,0.35)' : 'rgba(220,210,160,0.3)'; g.fillRect(r() * w, r() * h, 2 + r() * 2, 2 + r() * 2); }
  });
}
export function earthTex(seed = 13) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8c6a48'); gr.addColorStop(1, '#6e5138'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 160; n++) { g.fillStyle = r() < 0.5 ? 'rgba(60,40,25,0.35)' : 'rgba(170,140,100,0.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 7, 2 + r() * 4, 0, 0, 7); g.fill(); }
  });
}
export function waterTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#4f93b8'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 50; n++) { g.strokeStyle = `rgba(220,240,255,${0.3 + r() * 0.4})`; g.lineWidth = 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 3, x + 24, y); g.stroke(); }
  });
}
export function seaTex(seed = 4) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5c9ab8'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 90; n++) { g.strokeStyle = `rgba(220,240,250,${0.2 + r() * 0.3})`; g.lineWidth = 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 15, y - 4, x + 32, y); g.stroke(); }
  });
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// follow shots + post-camera hooks; camera.up is reset to +Y before every follow shot (a shot may roll it)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, up } = s.fn(t, u);
      if (up) dir.cam.up.set(...up);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy where +-1.78 is the top/bottom edge.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 2) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// the Gus head pivot (head, beak, eyes move together)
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

// a person with coloured clothes
export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  p.children[0].material = kit.mat(color);
  return p;
}

// donkey with two jars, facing +x
export function donkey(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const c = 0x8a7a6a;
  kit.box(g, [1.3, 0.55, 0.5], c, [0, 0.75, 0]);
  const nk = kit.box(g, [0.25, 0.6, 0.25], c, [0.65, 1.0, 0]); nk.rotation.z = -0.5;
  kit.box(g, [0.5, 0.25, 0.25], c, [0.95, 1.3, 0]);
  for (const s of [-1, 1]) kit.box(g, [0.06, 0.3, 0.08], 0x4a4038, [0.85, 1.5, 0.08 * s]);
  const legs = [];
  for (const [x, z] of [[0.5, 0.17], [0.5, -0.17], [-0.5, 0.17], [-0.5, -0.17]]) { const l = kit.box(g, [0.12, 0.75, 0.12], 0x5d5046, [x, 0, z]); legs.push(l); }
  for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(0xb0603a)); j.scale.set(1, 1.3, 1); j.position.set(0, 0.85, 0.42 * s); j.castShadow = true; g.add(j); }
  g.userData.legs = legs; return g;
}
