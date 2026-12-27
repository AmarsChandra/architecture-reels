// Profile picture: Gus perched on the corner of a skyscraper roof, sky behind.
export default async function build({ THREE, kit, anim, stage }) {
  const { scene, camera, sun, setGolden } = stage;
  const q = new URLSearchParams(location.search);
  setGolden(+(q.get('gold') ?? 0));
  { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#4fa8e8'); gr.addColorStop(0.75, '#bfe2f8'); gr.addColorStop(1, '#e6f4fc');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.fog.near = 300; scene.fog.far = 1600;
  const Y = 160;
  sun.position.set(40, Y + 60, 70); sun.target.position.set(0, Y, 0); scene.add(sun.target);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 200 }); sun.shadow.camera.updateProjectionMatrix();
  // tower top: parapet + roof
  kit.box(scene, [3.2, Y, 3.2], 0xe7dccb, [0, 0, 0]);
  kit.box(scene, [3.6, 0.5, 3.6], 0xf6efe2, [0, Y, 0]);
  kit.city(scene, [-500, -500, 500, 500], { seed: 21, minH: 30, maxH: 150, cell: 34, fill: 0.7 });
  const gus = kit.pigeon(scene, 1);
  gus.position.set(0, Y + 0.5, 0);
  gus.rotation.y = +(q.get('rot') ?? 0.5);
  gus.userData.flap(0, false);
  const dir = new anim.Director(camera, { push: 0, drift: 0 });
  const shot = JSON.parse(q.get('cam') || 'null') || { pos: [3.3, Y + 1.55, 2.5], look: [0.4, Y + 0.95, 0.05] };
  dir.add({ t0: 0, from: shot, to: shot, fov: +(q.get('fov') ?? 41) });
  return { director: dir, update: () => {} };
}
