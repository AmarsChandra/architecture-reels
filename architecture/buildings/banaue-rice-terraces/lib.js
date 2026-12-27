// Banaue / Ifugao rice terraces helpers.
// World layout: the mountain rises toward -z. Contours curve toward the camera at the sides (an amphitheatre).
// Parameter space (x, u): u = uphill distance from the valley edge; world z = zc(x) - u.
//   u < 0          valley floor (river, village, road), rising again for u < -60 (opposite slope)
//   0 .. UT        the terraced slope (NT steps of depth DR and height DH)
//   UT .. UF       watershed forest (muyong)
//   > UF           summit
import * as THREE from 'three';

export const NT = 22, DR = 4.5, DH = 2.4, WW = 0.6;          // steps, step depth, step height, wall width
export const UT = NT * DR, HT = NT * DH;                       // 99 m, 52.8 m
export const UF = 165, SLOPE = DH / DR;
export const HF = HT + (UF - UT) * 0.62;
export const CURV = 0.0025, XLAT = 128, XLAT2 = 150;           // terraces fade out between |x| XLAT..XLAT2
export const zc = x => CURV * x * x;
export const zOf = (x, u) => zc(x) - u;
export const uOf = (x, z) => zc(x) - z;

const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const smooth = sm;
const noise = (x, u) => 1.1 * Math.sin(x * 0.07 + u * 0.05) + 0.7 * Math.sin(x * 0.17 - u * 0.11 + 1.3) + 0.4 * Math.sin(u * 0.23 + x * 0.09);

export function nat(u) {
  if (u < -60) return (-60 - u) * 0.45;
  if (u < 0) return 0;
  if (u < UT) return u * SLOPE;
  if (u < UF) return HT + (u - UT) * 0.62;
  return HF + (u - UF) * 0.95;
}
export function stepped(u) {
  if (u < 0 || u >= UT) return nat(u);
  const k = Math.floor(u / DR), f = u - k * DR;
  if (f < WW) return k * DH + DH * (f / WW);
  if (f < WW + 0.45) return (k + 1) * DH + 0.35;       // dike lip on the downhill edge of each paddy
  if (f < WW + 0.65) return (k + 1) * DH + 0.35 * (1 - (f - WW - 0.45) / 0.2);
  return (k + 1) * DH;
}
export const stepOf = u => Math.floor(u / DR);
export const paddyY = k => (k + 1) * DH;                       // paddy k surface height (k = 0 lowest)
export const lat = x => 1 - sm((Math.abs(x) - XLAT) / (XLAT2 - XLAT));
export const spur = x => Math.max(0, Math.abs(x) - 140) * 0.75 + sm((Math.abs(x) - 150) / 60) * 20;

// state: { m(k) morph per step 0..1, G gully depth 0..1, breach 0..1 }
export const GULLIES = [-70, -38, -8, 24, 52, 86];
export function heightAt(x, u, st) {
  let h = nat(u) + spur(x);
  const zone = u > 0 && u < UT;
  let mk = 0;
  if (zone) {
    const k = Math.min(NT - 1, stepOf(u));
    mk = st.m(k) * lat(x);
    h += (stepped(u) - nat(u)) * mk;
    if (st.G > 0) {
      let g = 0;
      for (const gx of GULLIES) g += Math.exp(-Math.pow((x - gx) / 3.2, 2));
      h -= st.G * 2.6 * g * sm(u / 10) * sm((UT - u) / 12) * (1 - mk);
    }
    if (st.breach > 0) {          // a burst notch in wall BK, |x - BX| < 4
      const BK = st.BK, BX = st.BX;
      const fu = u - BK * DR;
      if (fu > -0.2 && fu < WW + 1.6 && Math.abs(x - BX) < 4.5) {
        const w = sm((4.5 - Math.abs(x - BX)) / 1.5) * sm((fu + 0.2) / 0.3) * sm((WW + 1.6 - fu) / 0.6);
        const low = BK * DH + 0.4 + fu * 0.3;
        h = h - (h - Math.min(h, low)) * w * st.breach;
      }
    }
    h += noise(x, u) * 0.6 * (1 - mk) * sm(u / 6) * sm((UT - u) / 6);
  } else if (u >= UT) h += noise(x, u) * 1.2 * sm((u - UT) / 8);
  else if (u < -62) h += noise(x, u) * 2 * sm((-62 - u) / 10);
  return h;
}

// u samples: valley, per-step wall/dike/paddy samples, forest, summit
export function uSamples() {
  const a = [];
  for (let u = -150; u < -60; u += 6) a.push(u);
  for (let u = -60; u < 0; u += 4) a.push(u);
  for (let k = 0; k < NT; k++) for (const f of [0, 0.2, 0.4, WW, WW + 0.45, WW + 0.65, 2.3, 3.4]) a.push(k * DR + f);
  for (let u = UT; u < UF; u += 3.5) a.push(u);
  for (let u = UF; u <= 300; u += 9) a.push(u);
  return a;
}
export function xSamples() {
  const a = [];
  for (let x = -300; x < -160; x += 10) a.push(x);
  for (let x = -160; x < 160; x += 2.5) a.push(x);
  for (let x = 160; x <= 300; x += 10) a.push(x);
  return a;
}

const C = {
  grass: new THREE.Color(0x8cbc5e), grass2: new THREE.Color(0x79ab52), mud: new THREE.Color(0x9b7048), mud2: new THREE.Color(0x7d5636),
  stone: new THREE.Color(0x8f8a7e), stone2: new THREE.Color(0x7a766c), dike: new THREE.Color(0x6e9f45), paddy: new THREE.Color(0x8a7a4c),
  paddyWet: new THREE.Color(0x6f8a4a), forest: new THREE.Color(0x3f7a3a), forest2: new THREE.Color(0x356b33), valley: new THREE.Color(0xa3cf78),
  rock: new THREE.Color(0x8d8a7c), moss: new THREE.Color(0x8a8458), bank: new THREE.Color(0xc2b088),
};

// Terrain mesh with per-quad flat colours; call .userData.update(st, key) to re-pose when the state changes.
export function buildTerrain(parent) {
  const xs = xSamples(), us = uSamples();
  const nq = (xs.length - 1) * (us.length - 1);
  const pos = new Float32Array(nq * 18), col = new Float32Array(nq * 18);
  const px = new Float32Array(nq * 6), pu = new Float32Array(nq * 6);
  const qu = new Float32Array(nq), qx = new Float32Array(nq);
  let q = 0;
  for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const corners = [[xs[i], us[j]], [xs[i + 1], us[j]], [xs[i], us[j + 1]], [xs[i + 1], us[j]], [xs[i + 1], us[j + 1]], [xs[i], us[j + 1]]];
    corners.forEach(([x, u], v) => { px[q * 6 + v] = x; pu[q * 6 + v] = u; pos[(q * 6 + v) * 3] = x; pos[(q * 6 + v) * 3 + 2] = zOf(x, u); });
    qu[q] = (us[j] + us[j + 1]) / 2; qx[q] = (xs[i] + xs[i + 1]) / 2; q++;
  }
  const g = new THREE.BufferGeometry();
  const pa = new THREE.BufferAttribute(pos, 3), ca = new THREE.BufferAttribute(col, 3);
  g.setAttribute('position', pa); g.setAttribute('color', ca);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const c = new THREE.Color();
  let lastKey = null;
  m.userData.update = (st, key) => {
    if (key === lastKey) return; lastKey = key;
    for (let v = 0; v < nq * 6; v++) pos[v * 3 + 1] = heightAt(px[v], pu[v], st);
    for (let k = 0; k < nq; k++) {
      const u = qu[k], x = qx[k];
      const hsh = Math.sin(x * 12.9898 + u * 78.233) * 43758.5453, jit = 0.92 + 0.16 * (hsh - Math.floor(hsh));
      if (u < -60) c.copy(C.grass2).lerp(C.forest, 0.5 + 0.4 * Math.sin(x * 0.05 + u * 0.07));
      else if (u < 0) c.copy(Math.abs(u + 30) < 9 ? C.bank : C.valley);
      else if (u < UT) {
        const s = Math.min(NT - 1, stepOf(u)), f = u - s * DR, mk = st.m(s) * lat(x);
        const nc = C.grass.clone().lerp(C.grass2, 0.5 + 0.5 * Math.sin(x * 0.09 + u * 0.13));
        if (st.G > 0) { let gg = 0; for (const gx of GULLIES) gg += Math.exp(-Math.pow((x - gx) / 6, 2)); nc.lerp(C.mud, Math.min(1, st.G * (0.35 + gg))); }
        const tc = f < WW ? (Math.sin(x * 0.11 + s * 1.3) > 0.45 ? C.moss : Math.sin(x * 1.7 + Math.floor(f / 0.2) * 2.1) > 0 ? C.stone : C.stone2) : f < WW + 0.65 ? C.dike : (st.wet && st.wet(s) > 0.5 ? C.paddyWet : C.paddy);
        c.copy(nc).lerp(tc, mk);
        if (st.breach > 0 && s === st.BK && Math.abs(x - st.BX) < 4.5 && f < WW + 1.6) c.lerp(C.mud2, st.breach);
      } else if (u < UF) c.copy(C.forest).lerp(C.forest2, 0.5 + 0.5 * Math.sin(x * 0.11 + u * 0.07));
      else c.copy(C.forest2).lerp(C.rock, sm((u - UF - 40) / 60));
      c.multiplyScalar(jit);
      for (let v = 0; v < 6; v++) { col[(k * 6 + v) * 3] = c.r; col[(k * 6 + v) * 3 + 1] = c.g; col[(k * 6 + v) * 3 + 2] = c.b; }
    }
    pa.needsUpdate = true; ca.needsUpdate = true;
    g.computeBoundingSphere();
  };
  return m;
}

// Ribbon following a contour (constant u) between x0..x1 at height y; width along u (uA..uB)
export function contourRibbon(parent, material, x0, x1, uA, uB, y, step = 2.5) {
  const pos = [], idx = [];
  let n = 0;
  for (let x = x0; x <= x1 + 1e-6; x += step) {
    pos.push(x, y, zOf(x, uA), x, y, zOf(x, uB));
    if (n > 0) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    n++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; parent.add(m); return m;
}

// instanced parts: list of {p:[x,y,z], s:[sx,sy,sz], r?, rx?, rz?, c?}
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); m.userData.list = list; return m;
}
export function reinst(m, f) {
  const d = new THREE.Object3D();
  m.userData.list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s);
    if (f(o, i, d) === false) d.scale.set(0, 0, 0);
    d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
}

// Ifugao-style house: square room raised on four posts under a tall pyramid thatch roof
export function house(parent, M, [x, y, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  for (const [dx, dz] of [[1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 6), M.wood); p.position.set(dx, 1.1, dz); p.castShadow = true; g.add(p);
  }
  const room = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.7, 3.2), M.wood2); room.position.y = 2.2 + 0.85; room.castShadow = room.receiveShadow = true; g.add(room);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.6, 4), M.thatch); roof.rotation.y = Math.PI / 4; roof.position.y = 2.2 + 1.2 + 1.8; roof.castShadow = true; g.add(roof);
  return g;
}

// box from A to B
export function segBox(parent, A, B, w, h, material) {
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len + 0.05), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.lookAt(B); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
