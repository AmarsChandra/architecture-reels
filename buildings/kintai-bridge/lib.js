// Kintai Bridge helpers: arch geometry (stacked keta beams), spindle piers, instanced parts,
// Japanese houses, boats, castle, HUD labels and camera safety checks.
import * as THREE from 'three';

export const BANK = 5.0;          // river-bank top; normal water at y = 0, riverbed -3
export const PT = 6.2;            // pier top / arch springing
export const SPAN = 35.1, C = SPAN / 2, RISE = 6.6;
export const PX = [-52.65, -17.55, 17.55, 52.65];           // four river piers
export const XC = [-70.2, -35.1, 0, 35.1, 70.2];            // span centres
export const ABUT = 87.75;
export const LINES = [-2, -1, 0, 1, 2];                     // five beam lines across the 5 m width
export const NL = 11, TB = 0.42, WB = 0.42;                 // 11 layers, beam depth / width
export const HALF_W = 2.55;                                  // deck half width

const R = (C * C + RISE * RISE) / (2 * RISE), CY = PT + RISE - R;
export const soffit = d => CY + Math.sqrt(Math.max(0, R * R - (C - d) * (C - d)));   // d = distance from pier toward crown

// one half-span of stacked beams in local (d, y) coordinates
export const BEAMS = (() => {
  const out = []; let prevFront = PT - 0.3;
  for (let k = 1; k <= NL; k++) {
    const db = k === NL ? C - 0.35 : C * k / NL;
    const yb = Math.max(soffit(db), prevFront + 0.26); prevFront = yb;
    const da = Math.max(0, C * (k - 2.6) / NL);
    let ya;
    if (k === 1) ya = PT; else { const p = out[k - 2]; ya = p.ya + (p.yb - p.ya) * (da - p.da) / (p.db - p.da) + TB; }
    out.push({ k, da, ya, db, yb });
  }
  return out;
})();
const beamTop = (b, d) => b.ya + (b.yb - b.ya) * (d - b.da) / (b.db - b.da) + TB;
// deck height above a half-span (d in 0..C)
const DECK = (() => {
  const n = 200, raw = [];
  for (let i = 0; i <= n; i++) { const d = C * i / n; let m = PT + 0.5; for (const b of BEAMS) if (d >= b.da - 0.05 && d <= b.db + 0.05) m = Math.max(m, beamTop(b, d)); raw.push(m); }
  const sm = raw.map((_, i) => { let m = -1e9; for (let j = Math.max(0, i - 9); j <= Math.min(n, i + 9); j++) m = Math.max(m, raw[j]); return m; });
  // make it monotonic toward the crown so the walkway never dips mid-span
  for (let i = 1; i <= n; i++) sm[i] = Math.max(sm[i], sm[i - 1]);
  return sm.map(v => v + 0.18);
})();
export const deckD = d => { const n = DECK.length - 1, u = Math.max(0, Math.min(n, d / C * n)), i = Math.floor(u), f = u - i; return DECK[i] * (1 - f) + DECK[Math.min(n, i + 1)] * f; };
export function spanOf(x) { let j = 0, best = 1e9; XC.forEach((c, i) => { if (Math.abs(x - c) < best) { best = Math.abs(x - c); j = i; } }); return j; }
// walking surface height at world x (arch spans), road beyond abutments
export function deckY(x) {
  if (Math.abs(x) > ABUT) return Math.abs(x) > ABUT + 6 ? BANK : PT + 0.7 - (PT + 0.7 - BANK) * (Math.abs(x) - ABUT) / 6;
  const j = spanOf(x), d = C - Math.abs(x - XC[j]);
  return deckD(Math.max(0, d));
}

// generic instanced set: items [{p:Vector3, q:Quaternion, s:Vector3, ...}] in a parent group
export function instSet(kit, parent, geo, material, items) {
  const m = new THREE.InstancedMesh(geo, material, items.length);
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion();
  const api = {
    mesh: m, items,
    set(i, { dp = null, s = 1, dq = null } = {}) {
      const it = items[i]; P.copy(it.p); if (dp) P.add(dp);
      S.copy(it.s).multiplyScalar(s); Q.copy(it.q); if (dq) Q.premultiply(dq);
      M.compose(P, Q, S); m.setMatrixAt(i, M);
    },
    all(fn) { for (let i = 0; i < items.length; i++) api.set(i, fn(items[i], i) || {}); m.instanceMatrix.needsUpdate = true; },
  };
  api.all(() => ({}));
  return api;
}

const ZAX = new THREE.Vector3(0, 0, 1);
// build one span (local x relative to span centre). Returns group + instanced parts with metadata.
export function buildSpan(kit, parent, xc) {
  const g = new THREE.Group(); g.position.set(xc, 0, 0); parent.add(g);
  const beams = [], bands = [], wedges = [];
  for (const side of [-1, 1]) for (const z of LINES) for (const b of BEAMS) {
    // local x: pier at side*C, crown at 0 ; d increases toward the crown
    const xa = side * (C - b.da), xb = side * (C - b.db);
    const A = new THREE.Vector3(xa, b.ya, z), B = new THREE.Vector3(xb, b.yb, z);
    const dirv = B.clone().sub(A), len = dirv.length() + 0.3; dirv.normalize();
    const nrm = new THREE.Vector3(-dirv.y, dirv.x, 0); if (nrm.y < 0) nrm.negate();
    const p = A.clone().add(B).multiplyScalar(0.5).addScaledVector(nrm, TB / 2);
    const q = new THREE.Quaternion().setFromAxisAngle(ZAX, Math.atan2(dirv.y, dirv.x));
    beams.push({ p, q, s: new THREE.Vector3(len, TB, WB), k: b.k, z, side, dir: dirv.clone(), len });
    const pb = A.clone().lerp(B, 0.55).addScaledVector(nrm, TB / 2);
    bands.push({ p: pb, q, s: new THREE.Vector3(0.16, TB + 0.1, WB + 0.1), k: b.k, z, side });
    if (b.k > 1) {
      const pw = A.clone().addScaledVector(dirv, 0.5).addScaledVector(nrm, -0.02);
      wedges.push({ p: pw, q: q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ZAX, Math.PI / 4)), s: new THREE.Vector3(0.34, 0.34, WB + 0.04), k: b.k, z, side });
    }
  }
  // ridge (crown) beams linking both sides
  for (const z of LINES) beams.push({ p: new THREE.Vector3(0, BEAMS[NL - 1].yb + TB / 2 + 0.05, z), q: new THREE.Quaternion(), s: new THREE.Vector3(1.6, TB, WB), k: NL + 1, z, side: 0, dir: new THREE.Vector3(1, 0, 0), len: 1.6 });
  const wood = kit.mat(0xb07a4a, { roughness: 0.8 }), woodB = kit.mat(0x9c6a3e), iron = kit.mat(0x2b2f35, { roughness: 0.45, metalness: 0.5 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const B = instSet(kit, g, box, wood, beams);
  const wedgeGeo = new THREE.BoxGeometry(1, 1, 1);
  const Wd = instSet(kit, g, wedgeGeo, kit.mat(0x6e4a2c), wedges);
  const Bd = instSet(kit, g, box, iron, bands);
  // crossbeams (hari) under the deck
  const cross = [];
  for (let x = -C + 1.2; x <= C - 1.2; x += 2.6) cross.push({ p: new THREE.Vector3(x, deckD(C - Math.abs(x)) - 0.3, 0), q: new THREE.Quaternion(), s: new THREE.Vector3(0.36, 0.3, 5.0), x });
  const X = instSet(kit, g, box, woodB, cross);
  // stepped deck boards
  const boards = [];
  for (let x = -C + 0.35; x < C; x += 0.7) boards.push({ p: new THREE.Vector3(x, deckD(C - Math.abs(x)) - 0.06, 0), q: new THREE.Quaternion(), s: new THREE.Vector3(0.66, 0.12, HALF_W * 2), x });
  const D = instSet(kit, g, box, kit.mat(0xc79a68), boards);
  // railings: posts + handrails both sides
  const posts = [], rails = [];
  let px = null, py = null;
  for (let x = -C + 0.4; x <= C - 0.39; x += 1.45) {
    const y = deckD(C - Math.abs(x));
    for (const z of [-HALF_W + 0.1, HALF_W - 0.1]) {
      posts.push({ p: new THREE.Vector3(x, y + 0.5, z), q: new THREE.Quaternion(), s: new THREE.Vector3(0.18, 1.0, 0.18), x });
      if (px !== null) { const len = Math.hypot(x - px, y - py); rails.push({ p: new THREE.Vector3((x + px) / 2, (y + py) / 2 + 0.95, z), q: new THREE.Quaternion().setFromAxisAngle(ZAX, Math.atan2(y - py, x - px)), s: new THREE.Vector3(len + 0.1, 0.12, 0.16), x }); }
    }
    px = x; py = y;
  }
  const Po = instSet(kit, g, box, woodB, posts), Ra = instSet(kit, g, box, woodB, rails);
  return { g, B, Wd, Bd, X, D, Po, Ra, xc };
}

// spindle (lens) pier, built from stacked stone courses. Returns group + courses
export function spindleGeo(halfW, halfL, h) {
  const sh = new THREE.Shape(), n = 24;
  for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; const f = i ? 'lineTo' : 'moveTo'; sh[f](halfW * (1 - u * u) ** 0.85, halfL * u); }
  for (let i = n - 1; i > 0; i--) { const u = -1 + 2 * i / n; sh.lineTo(-halfW * (1 - u * u) ** 0.85, halfL * u); }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g;
}
export function pier(kit, parent, x, { halfW = 2.4, halfL = 6.6, colors = [0xbfb7a6, 0xa9a190], courses = 6, material = null } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, 0); parent.add(g);
  const h0 = -3, H = PT - h0, ch = H / courses, list = [];
  for (let i = 0; i < courses; i++) {
    const k = 1 - i * 0.025;
    const m = new THREE.Mesh(spindleGeo(halfW * k, halfL * k, ch - 0.04), material ? material[i % 2] : kit.mat(colors[i % 2]));
    m.position.y = h0 + i * ch; m.castShadow = m.receiveShadow = true; g.add(m); list.push(m);
    // joint lines (darker thin slab) for a coursed-stone look
    const j = new THREE.Mesh(spindleGeo(halfW * k + 0.04, halfL * k + 0.04, 0.06), kit.mat(0x8a8273)); j.position.y = h0 + (i + 1) * ch - 0.05; g.add(j); list.push(j);
  }
  return { g, list, halfW, halfL };
}

// Japanese house: white walls, dark hip roof
export function house(kit, parent, [x, y, z], w, d, h, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], 0xeee8dc, [0, 0, 0]);
  kit.box(g, [w + 0.05, 0.35, d + 0.05], 0x6b5444, [0, h * 0.45, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), kit.mat(0x3f454e));
  roof.rotation.y = Math.PI / 4; roof.scale.set(w * 1.35, h * 0.75, d * 1.4); roof.position.y = h + h * 0.37; roof.castShadow = true; g.add(roof);
  return g;
}
export function castle(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  kit.box(g, [16, 5, 14], 0x9a9284, [0, 0, 0]);
  let w = 12, h = 4.2, yy = 5;
  for (let i = 0; i < 4; i++) {
    kit.box(g, [w, h, w * 0.85], 0xf1ede4, [0, yy, 0]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), kit.mat(0x3a4049)); roof.rotation.y = Math.PI / 4; roof.scale.set(w * 1.5, 2.2, w * 1.3); roof.position.y = yy + h + 0.9; g.add(roof);
    yy += h + 1.2; w *= 0.74; h *= 0.9;
  }
  return g;
}
export function boat(kit, parent, color = 0x7a5536) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7, 0.6, 1.8], color, [0, -0.2, 0]);
  const bow = kit.box(g, [1.6, 0.6, 1.3], color, [3.9, -0.1, 0]); bow.rotation.z = 0.3;
  kit.box(g, [2.4, 1.0, 1.4], 0xd9c7a0, [-1.2, 0.4, 0]);
  const p = kit.person(g, [2.2, 0.35, 0]);
  const pole = kit.rod(g, [2.5, 1.2, 0.3], [4.2, -2.5, 0.6], 0.05, 0x5a3b25);
  g.userData.pole = pole; g.userData.person = p;
  return g;
}

// screen-space HUD labels. add(sprite, t0, t1, yTop (0 = top of frame), frac = height share)
export function hud(camera) {
  const items = [];
  const f = new THREE.Vector3(), up = new THREE.Vector3();
  return {
    add(spr, t0, t1, yTop, frac = 0.08, x = 0) { spr.visible = false; const it = { spr, t0, t1, yTop, frac, x }; items.push(it); return it; },
    items,
    place(t, pop) {
      camera.updateMatrixWorld(); camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1);
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const dist = 8, half = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      for (const h of items) {
        const on = t >= h.t0 && t < h.t1; h.spr.visible = on; if (!on) continue;
        const s = h.spr, ar = s.userData.baseScale.x / s.userData.baseScale.y;
        const hh = 2 * half * h.frac * pop(t, h.t0);
        s.scale.set(hh * ar, hh, 1);
        s.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(up, (1 - 2 * h.yTop) * half).addScaledVector(right, h.x * half);
        s.visible = hh > 1e-3;
      }
    },
  };
}

// QA helper: warns about overlays in the caption band (42-58% of height) and camera inside water/geometry
export function qaCheck(scene, camera, waterY, inside) {
  const last = {}, v = new THREE.Vector3();
  const warn = (k, t, msg) => { if (last[k] === undefined || t - last[k] > 0.5) { last[k] = t; console.error(`QA ${msg} @${t.toFixed(2)}`); } };
  return t => {
    const p = camera.position;
    if (p.y < waterY(t) + 0.8) warn('water', t, `camera near water y=${p.y.toFixed(2)}`);
    const why = inside(p, t); if (why) warn('inside', t, `camera inside ${why} ${p.toArray().map(a => a.toFixed(1))}`);
    camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const p0 = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), ws = new THREE.Vector3().setFromMatrixScale(o.matrixWorld), c = o.center;
      let minY = 9, maxY = -9, minX = 9, maxX = -9;
      for (const [sx, sy] of [[-c.x, -c.y], [1 - c.x, -c.y], [-c.x, 1 - c.y], [1 - c.x, 1 - c.y]]) {
        v.copy(p0).addScaledVector(right, sx * ws.x).addScaledVector(up, sy * ws.y).project(camera);
        if (v.z > 1) return; minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      if (maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return;
      const top = (1 - maxY) / 2, bot = (1 - minY) / 2;
      if (bot > 0.42 && top < 0.58) warn('band' + o.id, t, `label in caption band "${o.userData.txt || o.id}" ${top.toFixed(2)}-${bot.toFixed(2)}`);
    });
  };
}
