// Page entry: builds the stage, loads projects/<slug>/scene.js + timing.json, exposes renderAt(t).
import * as THREE from 'three';
import * as kit from './kit.js';
import * as anim from './anim.js';
import * as style from './style.js';

const q = new URLSearchParams(location.search);
const slug = q.get('project'), size = +(q.get('size') || 1080);
try {
  await kit.loadFonts('');
  const stage = style.createStage(size);
  const timing = await (await fetch(`/projects/${slug}/timing.json`)).json();
  const words = await (await fetch(`/projects/${slug}/words.json`)).json().catch(() => []);
  const mod = await import(`/projects/${slug}/scene.js`);
  const S = await mod.default({ THREE, kit, anim, style, stage, timing, words });
  window.meta = { duration: timing.duration, cuts: S.director.cutTimes(), sfx: S.sfx || [] };
  window.renderAt = (t, quality = 0.9) => {
    restoreOverlays();
    S.update(t);
    S.director.apply(t);
    keepInFrame();
    stage.renderer.render(stage.scene, stage.camera);
    checkClipping(t);
    return stage.renderer.domElement.toDataURL('image/jpeg', quality);
  };
  // Safety net: slide/shrink overlay sprites (labels, bubbles: renderOrder 10) that would stick out of the frame.
  // Moves are undone before the next frame's update so scenes that place sprites once keep their own positions.
  const _moved = new Set();
  function restoreOverlays() {
    for (const o of _moved) { const U = o.userData; o.position.copy(U._kfP); o.scale.copy(U._kfS); }
    _moved.clear();
  }
  function keepInFrame() {
    const cam = stage.camera; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const f = new THREE.Vector3(); cam.getWorldDirection(f);
    const v = new THREE.Vector3(), M = 0.94;
    stage.scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      v.copy(wp).sub(cam.position);
      const d = v.dot(f); if (d <= cam.near) return;
      const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), lim = M * half;
      const ws = new THREE.Vector3().setFromMatrixScale(o.matrixWorld);
      let w = ws.x, h = ws.y; const cx = o.center.x, cy = o.center.y;
      const k = Math.min(1, 2 * lim / w, 2 * lim / h);
      const x = v.dot(r), y = v.dot(u);
      let L = x - cx * w * k, R = x + (1 - cx) * w * k, B = y - cy * h * k, T = y + (1 - cy) * h * k;
      if (!(R > -half && L < half && T > -half && B < half)) return; // fully off-screen: leave it
      let dx = 0, dy = 0;
      if (L < -lim) dx = -lim - L; else if (R > lim) dx = lim - R;
      if (B < -lim) dy = -lim - B; else if (T > lim) dy = lim - T;
      if (k === 1 && !dx && !dy) return;
      const U = o.userData; U._kfP = o.position.clone(); U._kfS = o.scale.clone(); _moved.add(o);
      if (k < 1) o.scale.multiplyScalar(k);
      if (dx || dy) {
        const off = new THREE.Vector3().addScaledVector(r, dx).addScaledVector(u, dy);
        if (o.parent) { const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert(); const a = wp.clone().add(off).applyMatrix4(pinv); o.position.copy(a); }
        else o.position.add(off);
      }
      o.updateMatrixWorld();
    });
  }
  // QA: record overlay sprites (labels, bubbles) that stick out of the frame
  window.clipped = [];
  const _v = new THREE.Vector3(), _box = new THREE.Box3();
  function checkClipping(t) {
    stage.scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      const w = o.scale.x / 2, h = o.scale.y / 2, c = o.center;
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, behind = false;
      const right = new THREE.Vector3().setFromMatrixColumn(stage.camera.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(stage.camera.matrixWorld, 1);
      const p0 = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      for (const [sx, sy] of [[-c.x * 2, -c.y * 2], [2 - c.x * 2, -c.y * 2], [-c.x * 2, 2 - c.y * 2], [2 - c.x * 2, 2 - c.y * 2]]) {
        _v.copy(p0).addScaledVector(right, sx * w).addScaledVector(up, sy * h).project(stage.camera);
        if (_v.z > 1) behind = true;
        minX = Math.min(minX, _v.x); maxX = Math.max(maxX, _v.x); minY = Math.min(minY, _v.y); maxY = Math.max(maxY, _v.y);
      }
      if (behind) return;
      const onScreen = maxX > -1 && minX < 1 && maxY > -1 && minY < 1;
      const inside = minX >= -1 && maxX <= 1 && minY >= -1 && maxY <= 1;
      if (onScreen && !inside) window.clipped.push(Math.round(t * 10) / 10);
    });
  }
  window.ready = true;
} catch (e) { window.loadError = String(e.stack || e); console.error(e); }
