// Sphere helpers: sphere bands with world-consistent UVs, rod re-aiming, canvas painters.
import * as THREE from 'three';

export const CY = 33.5;                       // sphere centre height (366 ft tall, 516 ft wide -> R 78.5 m)
export const thetaAtY = (R, y) => Math.acos(Math.max(-1, Math.min(1, (y - CY) / R)));

// Part of a sphere whose UVs match a full equirect texture (u = phi/2pi, v = 1 - theta/pi)
export function sphereBand(R, phi0, phiLen, th0, thLen, ws = 64, hs = 12) {
  const g = new THREE.SphereGeometry(R, ws, hs, phi0, phiLen, th0, thLen);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (phi0 + u * phiLen) / (Math.PI * 2), 1 - (th0 + (1 - v) * thLen) / Math.PI);
  }
  g.translate(0, CY, 0);
  return g;
}

// re-aim a kit.rod mesh between two points
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6))); m.scale.set(1, Math.max(len, 1e-3), 1);
}

const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Inner-screen show: deep space, drifting stars, a ringed planet, aurora ribbons
export function paintSpace(g, W, H, t) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#07052a'); gr.addColorStop(0.5, '#2c1466'); gr.addColorStop(0.85, '#b23a7a'); gr.addColorStop(1, '#ff9a5a');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 4; k++) {
    g.strokeStyle = ['rgba(80,255,200,0.55)', 'rgba(120,160,255,0.5)', 'rgba(255,120,220,0.45)', 'rgba(255,230,120,0.4)'][k];
    g.lineWidth = 10 + k * 3; g.beginPath();
    for (let x = 0; x <= W; x += 8) { const y = H * (0.28 + k * 0.12) + Math.sin(x * 0.02 + t * (1.2 + k * 0.3) + k) * 22; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  g.fillStyle = '#ffffff';
  for (let n = 0; n < 140; n++) { const x = ((hash(n) * W + t * (18 + hash(n + 9) * 40)) % W), y = hash(n + 3) * H * 0.7, s = 1 + (hash(n + 5) > 0.8) * 2; g.fillRect(x, y, s, s); }
  const px = W * 0.5 + Math.sin(t * 0.5) * W * 0.25, py = H * 0.4 + Math.cos(t * 0.4) * 20, pr = H * 0.2;
  const pg = g.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
  pg.addColorStop(0, '#bff0ff'); pg.addColorStop(0.6, '#3d8bd6'); pg.addColorStop(1, '#12306b');
  g.fillStyle = pg; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,220,170,0.85)'; g.lineWidth = 6; g.beginPath(); g.ellipse(px, py, pr * 1.8, pr * 0.45, -0.25, 0, Math.PI * 2); g.stroke();
}

// Exosphere content (equirect). mode: {lit: thetaFront (rows with theta > front are lit), eye: bool}
export function paintExo(g, W, H, t, { front = Math.PI, eye = false, eyePhi = 1.0, eyeTheta = 1.3, gaze = [0, 0], blink = 0 } = {}) {
  g.clearRect(0, 0, W, H);
  if (!eye) {
    const y0 = Math.max(0, Math.floor(front / Math.PI * H)), img = g.createImageData(W, H), d = img.data;
    for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) {
      const h = hash(x * 0.37 + y * 1.13), o = (y * W + x) * 4;
      let r = 255, gg = 233, b = 184;
      if (y - y0 < 2) { r = gg = b = 255; }
      else if (h > 0.9) { const c = new THREE.Color().setHSL(((h * 3000 + t * 90) % 360) / 360, 0.95, 0.6); r = c.r * 255; gg = c.g * 255; b = c.b * 255; }
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return;
  }
  const s = H / Math.PI;
  // sclera with a pinkish rim and veins
  const cx = eyePhi / (Math.PI * 2) * W + gaze[0] * s, cy = eyeTheta * s + gaze[1] * s;
  const sg = g.createRadialGradient(cx, cy, 10, cx, cy, W * 0.5);
  sg.addColorStop(0, '#fffaf4'); sg.addColorStop(0.55, '#f8e6e0'); sg.addColorStop(1, '#e8a8a0');
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#d0403a'; g.lineWidth = 1.2;
  for (let v = 0; v < 18; v++) {
    const a = hash(v) * Math.PI * 2; let x = cx + Math.cos(a) * W * 0.45, y = cy + Math.sin(a) * H * 0.45;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (cx - x) * 0.18 + (hash(v * 7 + k) - 0.5) * 10; y += (cy - y) * 0.18 + (hash(v * 5 + k) - 0.5) * 10; g.lineTo(x, y); }
    g.stroke();
  }
  const ir = 0.42 * s;
  const ig = g.createRadialGradient(cx, cy, ir * 0.3, cx, cy, ir);
  ig.addColorStop(0, '#5fd0ff'); ig.addColorStop(0.6, '#1d7fc4'); ig.addColorStop(1, '#0a2f66');
  g.fillStyle = ig; g.beginPath(); g.arc(cx, cy, ir, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(180,240,255,0.6)'; g.lineWidth = 1;
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * ir * 0.45, cy + Math.sin(a) * ir * 0.45); g.lineTo(cx + Math.cos(a) * ir * 0.95, cy + Math.sin(a) * ir * 0.95); g.stroke(); }
  g.fillStyle = '#05070c'; g.beginPath(); g.arc(cx, cy, ir * 0.42, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx - ir * 0.3, cy - ir * 0.32, ir * 0.14, 0, Math.PI * 2); g.fill();
  if (blink > 0) {                                  // eyelids close from top and bottom
    g.fillStyle = '#d99a7c';
    const reach = blink * (ir * 1.6);
    g.fillRect(0, 0, W, Math.max(0, cy - ir * 1.6 + reach));
    g.fillRect(0, cy + ir * 1.6 - reach, W, H);
  }
}

// one LED puck per texel: soft round dot used as an alphaMap
export function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 32, 32);
  const gr = g.createRadialGradient(16, 16, 8, 16, 16, 15); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.beginPath(); g.arc(16, 16, 15, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function skyTex(top, hor) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
