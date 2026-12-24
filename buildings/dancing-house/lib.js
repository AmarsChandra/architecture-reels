// Dancing House helpers: instancing, pitched roofs, Prague tram, live counter label, river-front houses.
import * as THREE from 'three';

// Instanced mesh from a list of {p:[x,y,z], s:[sx,sy,sz], r:rotY, c:color}  (pattern from mountain-dwellings/lib.js)
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// unit box sitting on y=0
export const unitBox = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })();
// unit pitched roof: ridge along x, triangle in (z, y), base on y=0; scale to (len, height, depth)
export const roofGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); return g;
})();

// Prague tram (red and cream, two sections), ~15 m long, faces +x, wheels on y=0
export function tram(kit, parent) {
  const g = new THREE.Group();
  for (const dx of [-3.8, 3.8]) {
    kit.box(g, [7.4, 1.5, 2.5], 0xd4262e, [dx, 0.45, 0]);
    kit.box(g, [7.4, 1.1, 2.5], 0xf3e9d2, [dx, 1.95, 0]);
    for (let x = -3; x <= 3; x += 1.5) kit.box(g, [1.15, 0.8, 2.56], 0x2b3440, [dx + x, 2.05, 0]);
    kit.box(g, [7.0, 0.3, 2.2], 0xb5b9bd, [dx, 3.05, 0]);
  }
  kit.box(g, [0.3, 0.6, 2.56], 0xd4262e, [7.55, 1.2, 0]);
  kit.rod(g, [1, 3.35, 0], [2.6, 4.8, 0], 0.06, 0x333333);
  kit.rod(g, [2.6, 4.8, 0], [0.8, 5.1, 0], 0.06, 0x333333);
  parent.add(g); return g;
}

// text sprite whose text can change per frame (pattern from birds-nest/lib.js)
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 6 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// A row of 19th-century apartment houses along a street front.
// houses: [{x0, x1, h, color}] ; front face at z = zf, facing +z; depth d. Returns {group, occ:[meshes], windows:list}
export const HOUSE_COLORS = [0xead9b5, 0xe7c7a8, 0xd9e0c8, 0xf0e2cf, 0xe3b9a6, 0xd6d0bd, 0xefd79a, 0xc9d6dc];
export function houseRow(kit, parent, houses, { zf = 0, d = 16, floors = 7, sideX = null } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const bodies = [], cornices = [], roofs = [], wins = [], shops = [];
  for (const hs of houses) {
    const w = hs.x1 - hs.x0, cx = (hs.x0 + hs.x1) / 2;
    bodies.push({ p: [cx, 0, zf - d / 2], s: [w, hs.h, d], c: hs.color });
    cornices.push({ p: [cx, hs.h - 0.8, zf - d / 2 + 0.25], s: [w + 0.2, 0.8, d + 0.5], c: 0xf6f1e6 });
    cornices.push({ p: [cx, 4.0, zf - d / 2 + 0.15], s: [w, 0.35, d + 0.3], c: 0xf6f1e6 });
    roofs.push({ p: [cx, hs.h, zf - d / 2], s: [w, 5.5, d], c: 0xa9503c });
    const n = Math.max(2, Math.floor(w / 3.2)), fl = (hs.h - 4.2) / (floors - 1);
    for (let i = 0; i < n; i++) {
      const x = hs.x0 + (i + 0.5) * w / n;
      shops.push({ p: [x, 0.6, zf + 0.06], s: [w / n * 0.7, 2.8, 0.2] });
      for (let f = 1; f < floors; f++) wins.push({ p: [x, 4.2 + (f - 1) * fl + fl * 0.22, zf + 0.08], s: [1.25, fl * 0.55, 0.25] });
    }
    if (sideX != null && (hs.x0 === sideX || hs.x1 === sideX)) {
      const sx = hs.x0 === sideX ? hs.x0 - 0.08 : hs.x1 + 0.08, m = Math.floor(d / 3.4);
      for (let i = 0; i < m; i++) for (let f = 1; f < floors; f++) wins.push({ p: [sx, 4.2 + (f - 1) * fl + fl * 0.22, zf - (i + 0.5) * d / m], s: [0.25, fl * 0.55, 1.25] });
    }
  }
  const occ = [];
  occ.push(inst(g, unitBox, kit.mat(0xffffff, { unique: true }), bodies));
  inst(g, unitBox, kit.mat(0xffffff, { unique: true }), cornices);
  occ.push(inst(g, roofGeo, kit.mat(0xffffff, { unique: true }), roofs));
  inst(g, unitBox, kit.mat(0x3d4f60, { roughness: 0.35 }), wins, false);
  inst(g, unitBox, kit.mat(0x4a5560, { roughness: 0.35 }), shops, false);
  return { group: g, occ };
}
