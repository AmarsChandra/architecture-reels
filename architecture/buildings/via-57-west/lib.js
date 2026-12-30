// VIA 57 West helpers. instBoxes / instGeo / withFollow / placeHud / local / headPivot copied from tietgen-dormitory/lib.js
// (copied, not imported). winMat() below is new: a procedural window grid in world space, so stretched boxes keep storeys.
import * as THREE from 'three';

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?: rotY, q?: Quaternion} ----------
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); if (o.q) d.quaternion.copy(o.q); else d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced arbitrary geometry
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

// ---------- HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy in logical
// units where +-1.78 is the top/bottom edge of the 9:16 frame. frac = height as a fraction of frame width ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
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
// ---------- the Gus head pivot (head, beak, eyes swing together) ----------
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

// Standard material with a world-space window grid on vertical faces (storey FH, bay BW). Works on instanced boxes.
export function winMat(base, win = 0x2d3e52, { FH = 3.2, BW = 1.6, rough = 0.6, metal = 0.15, frame = 0.1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: base, roughness: rough, metalness: metal });
  m.onBeforeCompile = sh => {
    sh.uniforms.uWin = { value: new THREE.Color(win) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 _wp = vec4(transformed, 1.0); vec3 _wn = objectNormal;
        #ifdef USE_INSTANCING
          _wp = instanceMatrix * _wp; _wn = mat3(instanceMatrix) * _wn;
        #endif
        vWP = (modelMatrix * _wp).xyz; vWN = normalize(mat3(modelMatrix) * _wn);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform vec3 uWin;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 nn = normalize(vWN);
          if (abs(nn.y) < 0.5) {
            float hc = abs(nn.x) > 0.5 ? vWP.z : vWP.x;
            float fy = fract(vWP.y / ${FH.toFixed(3)}), fx = fract(hc / ${BW.toFixed(3)});
            float w = step(0.26, fy) * step(fy, 0.93) * step(${frame.toFixed(3)}, fx) * step(fx, ${(1 - frame).toFixed(3)});
            float rf = 0.85 + 0.3 * fract(sin(floor(hc / ${BW.toFixed(3)}) * 12.9898 + floor(vWP.y / ${FH.toFixed(3)}) * 78.233) * 43758.5453);
            diffuseColor.rgb = mix(diffuseColor.rgb, uWin * rf, w * 0.6);
          } }`);
  };
  m.customProgramCacheKey = () => 'win' + base + '_' + win + FH + BW + frame;
  return m;
}
