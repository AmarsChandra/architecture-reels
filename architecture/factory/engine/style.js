// House style: palette, lighting, sky, fog, renderer. Change the look of every video here.
import * as THREE from 'three';

export const PALETTE = {
  sky: '#cfe4f6', skyHorizon: '#f2f6f9',
  ground: 0xe6dcc8, grass: 0x9ccf7a, water: 0x6fb3d2, concrete: 0xd9d4cb,
  building: 0xc3c9d0, buildingAlt: 0xb4bcc6, module: 0xe9e2d4, moduleShade: 0xd8cfbe,
  glass: 0x8fb8d6, garden: 0x86c26a, tree: 0x6faa55, trunk: 0x8a6a4a,
  person: 0x161616, accent: 0xff6b3d, cable: 0xe8402f, steel: 0x8e959c, crane: 0xf2b632,
  cars: [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47],
};

function skyTexture(top, horizon) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, horizon); gr.addColorStop(1, horizon);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createStage(size = 1080, height = size) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = skyTexture(PALETTE.sky, PALETTE.skyHorizon);
  scene.fog = new THREE.Fog(PALETTE.skyHorizon, 260, 900);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xc9bca5, 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.6);
  sun.position.set(120, 200, 140);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 10, far: 700 });
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(50, size / height, 0.3, 3000);

  // time-of-day blend: 0 = midday, 1 = golden hour
  const day = { sky: new THREE.Color(PALETTE.sky), hor: new THREE.Color(PALETTE.skyHorizon), sun: new THREE.Color(0xfff6e8) };
  const gold = { sky: new THREE.Color('#f3b98a'), hor: new THREE.Color('#ffe2b8'), sun: new THREE.Color(0xffb46b) };
  let lastK = -1;
  function setGolden(k) {
    if (Math.abs(k - lastK) < 1e-3) return; lastK = k;
    const s = day.sky.clone().lerp(gold.sky, k), h = day.hor.clone().lerp(gold.hor, k);
    scene.background.dispose();
    scene.background = skyTexture('#' + s.getHexString(), '#' + h.getHexString());
    scene.fog.color.copy(h);
    sun.color.copy(day.sun.clone().lerp(gold.sun, k));
    sun.position.set(120 + 120 * k, 200 - 140 * k, 140);
    hemi.intensity = 1.5 - 0.5 * k;
  }
  return { renderer, scene, camera, sun, hemi, setGolden };
}
