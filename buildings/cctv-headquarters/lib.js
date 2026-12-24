// CCTV Headquarters helpers: building segments (boxes with an optional lean), an instanced diagrid per
// face whose density follows a force function, and a few props. 1 unit = 1 m.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

// dark glass with floor lines + mullions (gives the big faces some detail)
let _fc = null;
function facadeTexture(color, ru, rv) {
  if (!_fc) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#d5dde6'; g.fillRect(0, 30, 64, 16);
    g.fillStyle = '#9aa6b2'; g.fillRect(0, 0, 64, 6); g.fillRect(0, 0, 5, 64);
    _fc = c;
  }
  const t = new THREE.CanvasTexture(_fc); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(ru, rv); t.anisotropy = 4;
  return t;
}

// A segment: group holding a body box (local origin at the base/start) plus an instanced diagrid.
// size [w, h, d]; the body spans x in [-w/2,w/2], y in [0,h], z in [-d/2,d/2] (or z in [0,d] if zStart).
// shear [kx, kz]: world x += kx*y, z += kz*y (applied via the group's matrix, so growth keeps the lean).
export function segment(parent, kit, { size, pos, color, frame = 0xd9dde1, shear = null, zStart = false, xStart = false, dens, step = 12, cols = 3, radius = 0.55, skipFaces = [] }) {
  const [w, h, d] = size;
  const g = new THREE.Group(); parent.add(g);
  const bodyMat = kit.mat(color, { unique: true, roughness: 0.45, metalness: 0.15 });
  bodyMat.map = facadeTexture(color, Math.max(w, d) / 3.2, h / 4.5); if (w < 60 && d < 60 && h < 80) bodyMat.map.repeat.set(w / 3.2, h / 4.5);
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(xStart ? w / 2 : 0, h / 2, zStart ? d / 2 : 0);
  const body = new THREE.Mesh(geo, bodyMat); body.castShadow = body.receiveShadow = true; g.add(body);
  const ox = xStart ? w / 2 : 0, oz = zStart ? d / 2 : 0;
  // local -> world (no growth), for the density function
  const base = new THREE.Vector3(...pos);
  const toWorld = p => new THREE.Vector3(base.x + p.x + (shear ? shear[0] * p.y : 0), base.y + p.y, base.z + p.z + (shear ? shear[1] * p.y : 0));
  // faces: [origin, U (width), V (march direction), normal, name]
  const hw = w / 2, hd = d / 2, e = 0.35;
  const C = new THREE.Vector3(ox, 0, oz);
  const faces = [];
  const longY = h >= Math.max(w, d);
  if (longY) {
    faces.push([C.clone().add(new THREE.Vector3(-hw, 0, hd + e)), new THREE.Vector3(w, 0, 0), new THREE.Vector3(0, h, 0), 'pz']);
    faces.push([C.clone().add(new THREE.Vector3(hw, 0, -hd - e)), new THREE.Vector3(-w, 0, 0), new THREE.Vector3(0, h, 0), 'nz']);
    faces.push([C.clone().add(new THREE.Vector3(hw + e, 0, hd)), new THREE.Vector3(0, 0, -d), new THREE.Vector3(0, h, 0), 'px']);
    faces.push([C.clone().add(new THREE.Vector3(-hw - e, 0, -hd)), new THREE.Vector3(0, 0, d), new THREE.Vector3(0, h, 0), 'nx']);
  } else if (d >= w) {           // long along z
    faces.push([C.clone().add(new THREE.Vector3(hw + e, 0, -hd)), new THREE.Vector3(0, h, 0), new THREE.Vector3(0, 0, d), 'px']);
    faces.push([C.clone().add(new THREE.Vector3(-hw - e, 0, -hd)), new THREE.Vector3(0, h, 0), new THREE.Vector3(0, 0, d), 'nx']);
    faces.push([C.clone().add(new THREE.Vector3(-hw, -e, -hd)), new THREE.Vector3(w, 0, 0), new THREE.Vector3(0, 0, d), 'ny']);
    faces.push([C.clone().add(new THREE.Vector3(-hw, h + e, -hd)), new THREE.Vector3(w, 0, 0), new THREE.Vector3(0, 0, d), 'py']);
    faces.push([C.clone().add(new THREE.Vector3(-hw, 0, hd + e)), new THREE.Vector3(w, 0, 0), new THREE.Vector3(0, h, 0), 'pz']);
  } else {                       // long along x
    faces.push([C.clone().add(new THREE.Vector3(-hw, 0, hd + e)), new THREE.Vector3(0, h, 0), new THREE.Vector3(w, 0, 0), 'pz']);
    faces.push([C.clone().add(new THREE.Vector3(-hw, 0, -hd - e)), new THREE.Vector3(0, h, 0), new THREE.Vector3(w, 0, 0), 'nz']);
    faces.push([C.clone().add(new THREE.Vector3(-hw, -e, -hd)), new THREE.Vector3(0, 0, d), new THREE.Vector3(w, 0, 0), 'ny']);
    faces.push([C.clone().add(new THREE.Vector3(-hw, h + e, -hd)), new THREE.Vector3(0, 0, d), new THREE.Vector3(w, 0, 0), 'py']);
    faces.push([C.clone().add(new THREE.Vector3(hw + e, 0, -hd)), new THREE.Vector3(0, h, 0), new THREE.Vector3(0, 0, d), 'px']);
  }
  const rods = [];
  for (const [O, U, V, name] of faces) {
    if (skipFaces.includes(name)) continue;
    const L = V.length(), Vn = V.clone().normalize();
    let v = 0;
    while (v < L - 0.5) {
      const mid = O.clone().addScaledVector(U, 0.5).addScaledVector(Vn, v + step / 2);
      const k = dens ? dens(toWorld(mid)) : 1;
      const sv = Math.min(L - v, Math.max(3.5, step / k));
      const nc = Math.max(1, Math.round(cols * Math.min(2.2, Math.max(0.5, k))));
      for (let c = 0; c < nc; c++) {
        const a = O.clone().addScaledVector(U, c / nc).addScaledVector(Vn, v);
        const b = O.clone().addScaledVector(U, (c + 1) / nc).addScaledVector(Vn, v + sv);
        const a2 = O.clone().addScaledVector(U, (c + 1) / nc).addScaledVector(Vn, v);
        const b2 = O.clone().addScaledVector(U, c / nc).addScaledVector(Vn, v + sv);
        rods.push({ a, b, k, v }, { a: a2, b: b2, k, v });
      }
      // horizontal tie at the row edge
      rods.push({ a: O.clone().addScaledVector(Vn, v), b: O.clone().add(U).addScaledVector(Vn, v), k, v, tie: true });
      v += sv;
    }
  }
  rods.sort((p, q) => p.v - q.v);
  const cyl = new THREE.CylinderGeometry(radius, radius, 1, 5); cyl.translate(0, 0.5, 0);
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const inst = new THREE.InstancedMesh(cyl, rodMat, rods.length);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), S = new THREE.Vector3(), dir = new THREE.Vector3(), col = new THREE.Color(frame);
  rods.forEach((r, i) => {
    dir.copy(r.b).sub(r.a); const len = dir.length(); q.setFromUnitVectors(UP, dir.normalize());
    M.compose(r.a, q, S.set(r.tie ? 0.7 : 1, len, r.tie ? 0.7 : 1)); inst.setMatrixAt(i, M); inst.setColorAt(i, col);
  });
  inst.castShadow = false; inst.receiveShadow = true; inst.count = 0; g.add(inst);
  const seg = { g, body, bodyMat, inst, rods, frame, base, shear, grow: 1, size };
  seg.setFrame = k => { inst.count = Math.floor(rods.length * Math.max(0, Math.min(1, k))); };
  const heat = new THREE.Color(), cold = new THREE.Color(0x9fd2ff), hot = new THREE.Color(0xff3b2a);
  seg.setHeat = k => {
    rods.forEach((r, i) => {
      const f = Math.max(0, Math.min(1, (r.k - 0.6) / 1.3));
      heat.copy(col).lerp(cold.clone().lerp(hot, f), k); inst.setColorAt(i, heat);
    });
    inst.instanceColor.needsUpdate = true;
  };
  // growth along y (with shear kept true) via an explicit matrix
  g.matrixAutoUpdate = false;
  seg.place = (sy = 1, offset = [0, 0, 0], sxz = [1, 1]) => {
    const kx = shear ? shear[0] : 0, kz = shear ? shear[1] : 0;
    const Ms = new THREE.Matrix4().set(sxz[0], kx * sy, 0, base.x + offset[0], 0, sy, 0, base.y + offset[1], 0, kz * sy, sxz[1], base.z + offset[2], 0, 0, 0, 1);
    g.matrix.copy(Ms); g.matrixWorldNeedsUpdate = true;
    g.visible = sy > 0.002 && sxz[0] > 0.002 && sxz[1] > 0.002;
  };
  seg.place(1);
  return seg;
}

// Tripod + TV camera prop
export function tvCamera(parent, kit, [x, y, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  for (const a of [0, 2.1, 4.2]) kit.rod(g, [Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7], [0, 1.5, 0], 0.05, 0x333333);
  const head = new THREE.Group(); head.position.y = 1.6; g.add(head);
  kit.box(head, [0.9, 0.5, 0.45], 0x2d3138, [0, 0, 0]);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.45, 10), kit.mat(0x111111)); lens.rotation.z = Math.PI / 2; lens.position.set(0.62, 0.25, 0); head.add(lens);
  const red = kit.box(head, [0.12, 0.12, 0.12], 0xff3b2a, [-0.3, 0.52, 0], { unique: true, emissive: 0xff2a1a, emissiveIntensity: 1 });
  g.userData = { head, red };
  return g;
}

// Thermometer prop: tube + red column (setLevel 0..1)
export function thermometer(parent, kit, [x, y, z], H = 12) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.box(g, [2.2, H + 1, 2.2], 0xffffff, [0, 0, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 10), kit.mat(0xe8402f)); bulb.position.y = 0.4; g.add(bulb);
  const col = kit.box(g, [1.0, 1, 2.4], 0xe8402f, [0, 0.4, 0]);
  g.userData.setLevel = k => { col.scale.y = Math.max(0.01, k * H); };
  return g;
}
