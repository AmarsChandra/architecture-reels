// Sapporo Dome helpers: follow shots + post-camera hooks, HUD overlays, textures, dome geometry.
import * as THREE from 'three';

// Director wrapper: shots with fn(t,u)->{pos,look}, plus hooks that run after the camera is placed (HUD overlays).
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
    dir.post.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite pinned to a screen spot (NDC sx, sy; y up), height = frac of frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- dome: elliptical wall ring + elliptical cap ----------
export const DOME = { rx: 125, rz: 115, wallH: 12, capH: 48 };
DOME.top = DOME.wallH + DOME.capH;
// height of the outer skin at (x, z); 0 outside the footprint
export const skinY = (x, z) => { const q = (x / DOME.rx) ** 2 + (z / DOME.rz) ** 2; return q >= 1 ? 0 : DOME.wallH + DOME.capH * Math.sqrt(1 - q); };

// seating bowl (circular inner edge so the 147 m tray diagonal can spin inside)
export const BOWL = { r0: 80, r1: 113, y0: 1.2, y1: 17, steps: 11 };
export const stepR = k => BOWL.r0 + (BOWL.r1 - BOWL.r0) * k / BOWL.steps;
export const stepY = k => BOWL.y0 + (BOWL.y1 - BOWL.y0) * k / BOWL.steps;

const canvasTex = (w, h, draw, rep = [1, 1]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
};
// football pitch: mown stripes + white markings (u along the 120 m length)
export function pitchTexture(c1 = '#3f9e3a', c2 = '#52b648') {
  return canvasTex(1200, 850, (g, W, H) => {
    for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? c1 : c2; g.fillRect(k * W / 16, 0, W / 16 + 1, H); }
    g.strokeStyle = '#f4f7f0'; g.lineWidth = 9; const m = 40;
    g.strokeRect(m, m, W - 2 * m, H - 2 * m);
    g.beginPath(); g.moveTo(W / 2, m); g.lineTo(W / 2, H - m); g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, 92, 0, Math.PI * 2); g.stroke();
    for (const s of [0, 1]) {
      const x0 = s ? W - m : m, d = s ? -1 : 1;
      g.strokeRect(Math.min(x0, x0 + d * 165), H / 2 - 202, 165, 404);
      g.strokeRect(Math.min(x0, x0 + d * 55), H / 2 - 92, 55, 184);
      g.beginPath(); g.arc(x0 + d * 110, H / 2, 92, s ? Math.PI * 0.7 : -Math.PI * 0.3, s ? Math.PI * 1.3 : Math.PI * 0.3); g.stroke();
    }
    g.fillStyle = '#f4f7f0'; g.beginPath(); g.arc(W / 2, H / 2, 8, 0, 7); g.fill();
  });
}
// artificial turf: blue-green, tight stripes
export function turfTexture() {
  return canvasTex(256, 256, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#2f9c6a' : '#38b07a'; g.fillRect(0, k * 32, 256, 32); } }, [1, 5]);
}
// silver roof panels
export function roofTexture() {
  return canvasTex(512, 256, (g, W, H) => {
    g.fillStyle = '#c9ced4'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? '#bfc5cc' : '#d3d8dd'; g.fillRect(k * 32, 0, 32, H); }
    g.strokeStyle = '#9aa2ab'; g.lineWidth = 4;
    for (let k = 0; k <= 16; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, H); g.stroke(); }
    for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(0, k * 32); g.lineTo(W, k * 32); g.stroke(); }
  }, [6, 3]);
}
// stepped seat rows (colour bands)
export function seatTexture(a = '#3d6fb4', b = '#5a8bd0') {
  return canvasTex(64, 256, (g) => { for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? a : b; g.fillRect(0, k * 16, 64, 16); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, k * 16 + 13, 64, 3); } }, [40, 1]);
}
// soft radial glow (sun)
export function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,245,1)'); gr.addColorStop(0.25, 'rgba(255,250,215,0.85)'); gr.addColorStop(1, 'rgba(255,240,180,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// recolour a kit.person
export function tint(kit, p, body, head) {
  const ms = p.children.filter(o => o.isMesh);
  if (ms[0]) ms[0].material = kit.mat(body); if (ms[1] && head != null) ms[1].material = kit.mat(head);
  return p;
}

// stepped block of seats (for open stadium bowls and movable lower stands). Front edge at z=0 facing -z? -> faces +z.
export function standBlock(kit, parent, w, rows, rowD, rowH, color, rowColor) {
  const g = new THREE.Group(); parent.add(g);
  for (let k = 0; k < rows; k++) {
    kit.box(g, [w, rowH * (k + 1), rowD], k % 2 ? color : rowColor, [0, 0, -k * rowD - rowD / 2]);
  }
  return g;
}
